"""Reproduce AT-07 preparation from pinned adjacent directories."""
import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipInfo, ZipFile

import audit07
import kernel07
import orbit
import test_prepare

ROOT, PARENT = audit07.ROOT, audit07.PARENT
PIN = "264c84ec078ae29f82c3c4cff98df6b845690336"
TAG = "c580d6396c7c5a6aa22e20aca49fb04b0780ba28"
ARCHIVE = "f6a0cf6e5d199d35d2db3410908e0bc9340519595bbccabcdafe6528d9924e9d"
FILES = sorted("""
README.md CONTINUATION.md AUDIT.md LOOPS.md PROOFS.md AXIOMS.txt
Private.lean Schedule.lean Orbit.lean audit07.py fixed_port.py orbit.py
kernel07.py test_prepare.py replay.py PREPARATION.json
""".split())


def sha(b):
    return hashlib.sha256(b).hexdigest()


def package(entries):
    b = BytesIO()
    with ZipFile(b, "w") as z:
        for name, value in sorted(entries.items()):
            h = ZipInfo(name)
            h.create_system = 3
            h.external_attr = 0o100644 << 16
            z.writestr(h, value)
    return b.getvalue()


def parent_files(git):
    data = {}
    for stage in ("04", "05", "06"):
        folder = ROOT.parent/("arith_tensor_"+stage)
        if stage == "04":
            with ZipFile(folder/"arith_tensor_04.zip") as z:
                names = z.namelist()+["arith_tensor_04.zip", "BUNDLE.sha256"]
        else:
            names = [line.split("  ", 1)[1] for line in
                     (folder/"SHA256SUMS").read_text().splitlines()]+["SHA256SUMS"]
        for name in names:
            assert name and Path(name).name == name and name not in (".", "..")
            data[folder.name+"/"+name] = (folder/name).read_bytes()
    assert len(data) == 117 and sha(package(data)) == ARCHIVE
    if git:
        subprocess.run(["git", "merge-base", "--is-ancestor", PIN, "HEAD"], cwd=ROOT, check=True)
        listing = subprocess.check_output(["git", "ls-tree", "-r", PIN, "--", "../arith_tensor_04",
            "../arith_tensor_05", "../arith_tensor_06"], cwd=ROOT, text=True)
        ids = {}
        for line in listing.splitlines():
            meta, path = line.split("\t", 1)
            ids[path.removeprefix("../")] = meta.split()[-1]
        for path, b in data.items():
            assert ids[path] == hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest(), path
    print("PASS parent", PIN, len(data), ARCHIVE, flush=True)
    return data


def stored(path, blob, write):
    if write:
        path.write_bytes(blob)
    assert path.read_bytes() == blob, path.name


def pack(path, data):
    assert path.suffix == ".zip"
    data.update({ROOT.name+"/"+k: (ROOT/k).read_bytes() for k in FILES+["SHA256SUMS"]})
    body = package(data)
    for dest, blob in [(path, body), (path.with_suffix(".sha256"), f"{sha(body)}  {path.name}\n".encode())]:
        if not dest.exists():
            with dest.open("xb") as handle:
                handle.write(blob)
        assert dest.read_bytes() == blob, dest.name
    print("PASS archive", len(data), len(body), sha(body))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--build", action="store_true", help="update receipt and manifest")
    parser.add_argument("--git", action="store_true", help="also compare Git parent blobs")
    parser.add_argument("--parent", action="store_true", help="also run the separate AT-06 regression")
    parser.add_argument("--lean", action="store_true", help="recompile the preparation proofs")
    parser.add_argument("--pack", type=Path, help="write or compare ZIP with detached SHA-256")
    args = parser.parse_args()
    parent = parent_files(args.git)
    if args.parent:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/"arith_tensor_06_complete.zip"
            subprocess.run([sys.executable, "-B", "-S", "replay.py", "--pack", str(path)],
                           cwd=PARENT, check=True)
            assert sha(path.read_bytes()) == ARCHIVE
    kernel07.check(args.lean)
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_prepare)
    result = unittest.TextTestRunner().run(suite)
    assert result.wasSuccessful() and result.testsRun == 15
    report = dict(study="ARITH-TENSOR-07 preparation", parent=PIN, packaging=TAG,
                  parent_sha256=ARCHIVE, conditional_on="AUDIT.md",
                  delivery=test_prepare.campaign(), free_loop=orbit.witness())
    blob = (json.dumps(report, indent=2, sort_keys=True, allow_nan=False, default=str)+"\n").encode()
    stored(ROOT/"PREPARATION.json", blob, args.build)
    manifest = "".join(f"{sha((ROOT/name).read_bytes())}  {name}\n" for name in FILES).encode()
    stored(ROOT/"SHA256SUMS", manifest, args.build)
    print("PASS preparation", sha(blob))
    if args.pack:
        pack(args.pack, parent)


if __name__ == "__main__":
    main()
