#!/usr/bin/env python3
"""Create and verify a deterministic, self-contained CPU reproduction archive."""
from __future__ import annotations

import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import tarfile


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BUNDLE = HERE / "tgb02_cpu_repro.tar.gz"
MANIFEST = HERE / "BUNDLE_MANIFEST.json"
INTERNAL_MANIFEST = "TGB02_PAYLOAD_MANIFEST.json"
BASE = "fe253a30bb8fcd2f459677a21938d5fb2306b41f"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def json_bytes(value):
    return (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()


def source_files():
    found = [p for p in HERE.rglob("*") if p.is_file()
             and p not in (BUNDLE, MANIFEST)
             and "__pycache__" not in p.parts and p.suffix != ".pyc"]
    found.append(ROOT / ".github/workflows/tgb02-finite-transcript-cpu.yml")
    return sorted(found, key=lambda p: p.relative_to(ROOT).as_posix())


def build():
    payload = {p.relative_to(ROOT).as_posix(): p.read_bytes() for p in source_files()}
    hashes = {name: sha(content) for name, content in payload.items()}
    payload[INTERNAL_MANIFEST] = json_bytes({"base_commit": BASE, "sha256": hashes})
    tar_bytes = io.BytesIO()
    with tarfile.open(fileobj=tar_bytes, mode="w", format=tarfile.PAX_FORMAT) as tar:
        for name, content in sorted(payload.items()):
            info = tarfile.TarInfo(name)
            info.size, info.mode, info.mtime = len(content), 0o644, 0
            info.uid = info.gid = 0
            info.uname = info.gname = ""
            tar.addfile(info, io.BytesIO(content))
    data = gzip.compress(tar_bytes.getvalue(), mtime=0)
    BUNDLE.write_bytes(data)
    manifest = {"bundle": BUNDLE.name, "sha256": sha(data), "bytes": len(data),
                "base_commit": BASE, "payload_files": len(hashes), "payload_sha256": hashes}
    MANIFEST.write_bytes(json_bytes(manifest))
    return manifest


def verify():
    manifest = json.loads(MANIFEST.read_text())
    data = BUNDLE.read_bytes()
    if sha(data) != manifest["sha256"] or len(data) != manifest["bytes"]:
        raise AssertionError("Archive hash or size mismatch")
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        actual_names = {member.name for member in tar.getmembers()}
        expected_names = set(manifest["payload_sha256"]) | {INTERNAL_MANIFEST}
        if actual_names != expected_names or len(tar.getmembers()) != len(expected_names):
            raise AssertionError("Archive path roster mismatch")
        for member in tar.getmembers():
            if not member.isfile() or member.name.startswith("/") or ".." in Path(member.name).parts:
                raise AssertionError("Unexpected archive entry")
            content = tar.extractfile(member).read()
            if member.name == INTERNAL_MANIFEST:
                internal = json.loads(content)
                if internal != {"base_commit": BASE, "sha256": manifest["payload_sha256"]}:
                    raise AssertionError("Internal manifest mismatch")
                continue
            expected = manifest["payload_sha256"][member.name]
            if sha(content) != expected or sha((ROOT/member.name).read_bytes()) != expected:
                raise AssertionError("Payload differs: " + member.name)
    return manifest


def verify_extracted_payload():
    manifest = json.loads((ROOT / INTERNAL_MANIFEST).read_text())
    if manifest["base_commit"] != BASE:
        raise AssertionError("Unexpected base commit")
    for name, expected in manifest["sha256"].items():
        if name.startswith("/") or ".." in Path(name).parts:
            raise AssertionError("Unexpected payload path")
        if sha((ROOT / name).read_bytes()) != expected:
            raise AssertionError("Payload hash mismatch: " + name)
    return {"status": "PASS", "payload_files": len(manifest["sha256"]), "base_commit": BASE}


def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--build", action="store_true")
    group.add_argument("--verify", action="store_true")
    group.add_argument("--verify-payload", action="store_true")
    args = parser.parse_args()
    if args.verify_payload:
        print(json.dumps(verify_extracted_payload(), indent=2))
        return
    if args.build:
        build()
    manifest = verify()
    print(json.dumps({"status": "PASS", **{k:v for k,v in manifest.items() if k != "payload_sha256"}}, indent=2))


if __name__ == "__main__":
    main()
