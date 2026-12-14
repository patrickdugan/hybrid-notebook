"""Deterministic receipt, regression suite and byte-stable three-study handoff."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile, ZipInfo

for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS",
            "NUMEXPR_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "LEAN_NUM_THREADS"):
    os.environ[key] = "1"

from calendar06 import ROOT, PARENT, t
from compile_at06 import compile_mode
import examples
import uniform
import proofs
import test_at06

PIN = "8e7fb942e4d56f31d8322ced4687a36ee6cd09fa"
ARCHIVE = "5634f033ac11d9bda3457c5cb553b938dee1ad77ddd6d30a6651076c8d5a13c6"
FILES = sorted("""
AXIOMS.txt Debit.lean DELIVERY.md GRAPH.md Instruments.lean MENU.json Network.lean
PROOFS.md Progress.lean README.md RESULTS.json RUN.md Schur.lean WITNESS.json
bellman.py calendar.json calendar06.py checks.py compile_at06.py distance.json
exact.py examples.py proofs.py replay.py synthesis.py test_at06.py uniform.py
""".split())


def sha(blob):
    return sha256(blob).hexdigest()


def manifest():
    return "".join(f"{sha((ROOT/path).read_bytes())}  {path}\n" for path in FILES).encode()


def run_parent(git, full):
    if git:
        subprocess.run(["git", "merge-base", "--is-ancestor", PIN, "HEAD"], cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory() as tmp:
        dest = Path(tmp)/"arith_tensor_05_complete.zip"
        cmd = [sys.executable, "-B", "-u", "replay.py", "--pack", str(dest)]
        if git:
            cmd.append("--parent")
        if full:
            cmd.append("--full")
        subprocess.run(cmd, cwd=PARENT, check=True)
        body = dest.read_bytes()
    assert sha(body) == ARCHIVE
    with ZipFile(BytesIO(body)) as z:
        data = {key: z.read(key) for key in z.namelist()}
    assert len(data) == 89
    if git:
        for key, blob in data.items():
            path = PIN+":research/tensor_geometry/"+key
            assert subprocess.check_output(["git", "show", path], cwd=ROOT) == blob
    print("PASS pinned 89 parent files", ARCHIVE, flush=True)
    return data


def pack(path, parent):
    entries = dict(parent)
    for key in FILES+["SHA256SUMS"]:
        entries[ROOT.name+"/"+key] = (ROOT/key).read_bytes()
    stream = BytesIO()
    with ZipFile(stream, "w") as z:
        for name in sorted(entries):
            member = ZipInfo(name)
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            z.writestr(member, entries[name])
    body = stream.getvalue()
    assert path.suffix == ".zip"
    checksum = f"{sha(body)}  {path.name}\n".encode()
    for f, blob in [(path, body), (path.with_suffix(".sha256"), checksum)]:
        if f.exists():
            assert f.read_bytes() == blob, f"existing file differs: {f.name}"
        else:
            with f.open("xb") as out:
                out.write(blob)
    print("PASS archive", len(entries), len(body), sha(body))


def receipt():
    payload = dict(study="ARITH-TENSOR-06", parent=PIN, parent_archive_sha256=ARCHIVE,
                   delivery={mode: {"cached": compile_mode(mode), "fresh": compile_mode(mode, True)}
                             for mode in t.MODES}, graph=examples.campaign(), uniform=uniform.campaign())
    return (json.dumps(payload, allow_nan=False, sort_keys=True, indent=2, default=str)+"\n").encode()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--build", action="store_true", help="refresh local receipt and manifest")
    parser.add_argument("--parent", action="store_true", help="also check Git ancestry and exact blobs")
    parser.add_argument("--full", action="store_true", help="compile Lean and replay numerical synthesis")
    parser.add_argument("--pack", type=Path, help="write a new ZIP or compare an existing one")
    args = parser.parse_args()
    if not args.build:
        assert (ROOT/"SHA256SUMS").read_bytes() == manifest()
    parent = run_parent(args.parent, args.full)
    proofs.check(args.full)
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_at06)
    report = unittest.TextTestRunner().run(suite)
    assert report.wasSuccessful() and report.testsRun == 31
    if args.full:
        for script in ("synthesis.py", "checks.py"):
            subprocess.run([sys.executable, "-B", "-u", script], cwd=ROOT, check=True)
    result = receipt()
    if args.build:
        (ROOT/"RESULTS.json").write_bytes(result)
        (ROOT/"SHA256SUMS").write_bytes(manifest())
    assert result == (ROOT/"RESULTS.json").read_bytes()
    assert manifest() == (ROOT/"SHA256SUMS").read_bytes()
    print("PASS AT-06 replay", sha(result))
    if args.pack:
        pack(args.pack, parent)


if __name__ == "__main__":
    main()
