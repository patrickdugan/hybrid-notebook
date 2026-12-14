"""Deterministic AT-05 preparation checks. No writes by default."""
from pathlib import Path
import os
for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS",
            "NUMEXPR_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "LEAN_NUM_THREADS"):
    os.environ[key] = "1"

import argparse
from fractions import Fraction as Q
import hashlib
from io import BytesIO
import json
import re
import subprocess
import sys
import unittest
from zipfile import ZipFile, ZipInfo

import calendar05
import repeated
import test_preparation
from traffic import ROOT, PARENT

FILES = sorted("""
README.md REPORT.md THEOREM.md CONTINUATION.md PINS.json AXIOMS.txt Operators.lean
calendar.json distance.json traffic.py search.py calendar05.py repeated.py
test_preparation.py PREFLIGHT.json replay.py
""".split())


def sha(body):
    return hashlib.sha256(body).hexdigest()


def pins(git):
    pin = json.loads((ROOT/"PINS.json").read_bytes())
    for name, digest in pin["inputs"].items():
        assert sha((PARENT/name).read_bytes()) == digest, name
        if git:
            rev = pin["parent"]+":research/tensor_geometry/arith_tensor_04/"+name
            assert sha(subprocess.check_output(["git", "show", rev], cwd=ROOT)) == digest
    if git:
        subprocess.run(["git", "merge-base", "--is-ancestor", pin["parent"], "HEAD"],
                       cwd=ROOT, check=True)
    print("PASS pinned AT-04 inputs", len(pin["inputs"]), "Git" if git else "offline")


def lean(full):
    source = (ROOT/"Operators.lean").read_text(encoding="utf8")
    assert not re.search(r"\b(sorry|admit|axiom|unsafe|native_decide)\b", source)
    names = re.findall(r"^theorem (\w+)", source, re.M)
    assert len(names) == len(set(names)) == 7
    lines = (ROOT/"AXIOMS.txt").read_text().splitlines()
    assert lines == [f"'AT05.{n}' depends on axioms: [propext, Classical.choice, Quot.sound]"
                     for n in names]
    if full:
        exe = os.environ.get("LEAN", "lean")
        assert "4.35.0" in subprocess.check_output([exe, "--version"], text=True)
        log = subprocess.check_output([exe, "-j1", "-M", "2400", "Operators.lean"],
                                      cwd=ROOT, encoding="utf8", stderr=subprocess.STDOUT)
        assert log.splitlines() == lines, log
    print("PASS 7 matrix theorems", "compiled" if full else "stored dependencies only")


def payload():
    old = json.loads((PARENT/"TGB.json").read_bytes())["delivery"]
    rows = calendar05.results()
    for mode, row in rows.items():
        row["parent_gap"] = Q(old[mode]["result"]["cost_improvement"])
    data = dict(study="ARITH-TENSOR-05 preparation", physical=rows, repeated=repeated.extension())
    return (json.dumps(data, sort_keys=True, indent=2, default=str, allow_nan=False)+"\n").encode()


def manifest():
    return "".join(f"{sha((ROOT/n).read_bytes())}  {n}\n" for n in FILES).encode()


def pack(dest):
    """Make one self-contained handoff with the exact preceding study."""
    parent_archive = (PARENT/"arith_tensor_04.zip").read_bytes()
    assert sha(parent_archive) == (PARENT/"BUNDLE.sha256").read_text().split()[0]
    data = {ROOT.name+"/"+n: (ROOT/n).read_bytes() for n in FILES+["SHA256SUMS"]}
    with ZipFile(BytesIO(parent_archive)) as z:
        for n in z.namelist():
            assert Path(n).name == n and (PARENT/n).read_bytes() == z.read(n)
            data[PARENT.name+"/"+n] = z.read(n)
    for n in ("arith_tensor_04.zip", "BUNDLE.sha256"):
        data[PARENT.name+"/"+n] = (PARENT/n).read_bytes()
    stream = BytesIO()
    with ZipFile(stream, "w") as z:
        for name in sorted(data):
            member = ZipInfo(name)
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            z.writestr(member, data[name])
    body = stream.getvalue()
    path = Path(dest)
    assert path.suffix == ".zip"
    checksum = f"{sha(body)}  {path.name}\n".encode()
    for p, b in [(path, body), (path.with_suffix(".sha256"), checksum)]:
        if p.exists():
            assert p.read_bytes() == b, f"existing file differs: {p.name}"
        else:
            with p.open("xb") as f:
                f.write(b)
    print("PASS archive", len(data), len(body), sha(body))


def main():
    if not __debug__:
        raise SystemExit("enable assertions")
    parser = argparse.ArgumentParser()
    parser.add_argument("--full", action="store_true", help="also compile Lean and repeat numerical search")
    parser.add_argument("--parent", action="store_true", help="verify Git ancestry and input blobs")
    parser.add_argument("--build", action="store_true", help="regenerate receipt and manifest")
    parser.add_argument("--pack", metavar="PATH", help="write a new self-contained ZIP or compare bytes")
    args = parser.parse_args()
    if not args.build:
        assert (ROOT/"SHA256SUMS").read_bytes() == manifest()
    pins(args.parent)
    lean(args.full)
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_preparation)
    r = unittest.TextTestRunner().run(suite)
    assert r.wasSuccessful() and r.testsRun == 10
    if args.full:
        subprocess.run([sys.executable, "-B", "search.py"], cwd=ROOT, check=True)
        calendar05.results(matrices=True)
        tests = repeated.matrix_checks()
        assert tests == dict(reverse_rows=180, noncommuting=60, tail_projections=240)
        print("PASS both 16-map channels and matrix diagnostics", tests)
    rec = payload()
    if args.build:
        (ROOT/"PREFLIGHT.json").write_bytes(rec)
        (ROOT/"SHA256SUMS").write_bytes(manifest())
    assert rec == (ROOT/"PREFLIGHT.json").read_bytes()
    assert (ROOT/"SHA256SUMS").read_bytes() == manifest()
    print("PASS replay", sha(rec))
    if args.pack:
        pack(args.pack)


if __name__ == "__main__":
    main()
