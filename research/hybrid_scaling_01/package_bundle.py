"""Deterministic archive with the exact upstream files used by this study."""
from __future__ import annotations

import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import tarfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BUNDLE = HERE / "hybrid_scaling_01_repro.tar.gz"
MANIFEST = HERE / "BUNDLE_MANIFEST.json"
INTERNAL = "HYBRID_SCALING_01_PAYLOAD_MANIFEST.json"
BASE = "ec2013c1d8e8026cc686412d3e676856b0e8e820"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def canonical(data):
    return (json.dumps(data, indent=2, sort_keys=True) + "\n").encode()


def source_files():
    paths = [p for p in HERE.rglob("*") if p.is_file()
             and p not in (BUNDLE, MANIFEST)
             and "__pycache__" not in p.parts and p.suffix != ".pyc"]
    upstream = ROOT / "research/tensor_geometry/tg04_qpeak"
    paths += list(upstream.glob("*.py"))
    paths += [upstream / name for name in (
        "requirements.txt", "SCHEDULING_PROOFS.md", "RESULTS.md",
        "RESOURCE_DESIGN.md", "ARITHMETIC_NOTES.md", "PHASE_PROOFS.md",
        "results/summary.json", "results/native.json")]
    paths += [ROOT / "research/shor_toy_efficiency/shor01" / name for name in (
        "CPU_RESULTS.md", "hosted-registry-summary.json")]
    paths += [ROOT / ".github/workflows/hybrid-scaling-01.yml"]
    paths += [ROOT / "research/tensor_geometry/tg03_shor_bridge/PROOFS.md"]
    return sorted(set(paths), key=lambda p: str(p.relative_to(ROOT)))


def build():
    payload = {str(p.relative_to(ROOT)): p.read_bytes() for p in source_files()}
    hashes = {name: digest(data) for name, data in payload.items()}
    payload[INTERNAL] = canonical({"base_commit": BASE, "sha256": hashes})
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w", format=tarfile.PAX_FORMAT) as archive:
        for name, data in sorted(payload.items()):
            info = tarfile.TarInfo(name)
            info.size, info.mode, info.mtime = len(data), 0o644, 0
            info.uid = info.gid = 0
            info.uname = info.gname = ""
            archive.addfile(info, io.BytesIO(data))
    data = gzip.compress(buffer.getvalue(), mtime=0)
    BUNDLE.write_bytes(data)
    manifest = {"bundle": BUNDLE.name, "sha256": digest(data), "bytes": len(data),
                "base_commit": BASE, "payload_files": len(hashes), "payload_sha256": hashes}
    MANIFEST.write_bytes(canonical(manifest))
    return manifest


def verify():
    manifest = json.loads(MANIFEST.read_text())
    data = BUNDLE.read_bytes()
    if len(data) != manifest["bytes"] or digest(data) != manifest["sha256"]:
        raise AssertionError("Bundle hash or length mismatch")
    current = {str(p.relative_to(ROOT)) for p in source_files()}
    if current != set(manifest["payload_sha256"]):
        raise AssertionError("Current payload roster differs from archive manifest")
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as archive:
        names = [member.name for member in archive.getmembers()]
        if len(names) != len(set(names)) or set(names) != current | {INTERNAL}:
            raise AssertionError("Archive path roster mismatch")
        for member in archive.getmembers():
            if not member.isfile() or member.name.startswith("/") or ".." in Path(member.name).parts:
                raise AssertionError("Unsafe archive member")
            content = archive.extractfile(member).read()
            if member.name == INTERNAL:
                if json.loads(content) != {"base_commit": BASE, "sha256": manifest["payload_sha256"]}:
                    raise AssertionError("Internal manifest differs")
            elif (digest(content) != manifest["payload_sha256"][member.name]
                  or content != (ROOT/member.name).read_bytes()):
                raise AssertionError("Archive content mismatch: " + member.name)
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    manifest = verify() if args.verify else build()
    print(json.dumps({"status": "PASS", "mode": "verify" if args.verify else "build",
                      "sha256": manifest["sha256"], "bytes": manifest["bytes"],
                      "payload_files": manifest["payload_files"]}, sort_keys=True))
