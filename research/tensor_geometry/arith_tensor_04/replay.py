"""AT-04 reproducibility entry point. All checks are offline and serial."""
import argparse
from fractions import Fraction as Q
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import unittest
from zipfile import ZipFile, ZipInfo

for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS",
            "NUMEXPR_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "LEAN_NUM_THREADS"):
    os.environ[key] = "1"

import bounds
import constrained
import filters
import qutrit
import stopping

ROOT = Path(__file__).resolve().parent
ZIP = "arith_tensor_04.zip"
FILES = sorted("""
README.md REPORT.md THEOREM.md CONTINUATION.md STOP.md DIRECTION.md MATRIX.md CALENDAR.md
PINS.json INPUTS.zip Stopping.lean AXIOMS.txt stopping.py PREFLIGHT.json constrained.py
CONSTRAINED.json CONSTRAINED.sha256 qutrit.py synthesize.py COVER.json filters.py
instruments.py bounds.py compile_at04.py tgb_replay.py TGB.json requirements.txt
test_certificates.py RECEIPT.json replay.py
""".split())


def raw(n):
    return (ROOT/n).read_bytes()


def sha(b):
    return hashlib.sha256(b).hexdigest()


def checkline(b, n):
    return f"{sha(b)}  {n}\n".encode()


def manifest():
    return b"".join(checkline(raw(n), n) for n in FILES)


def archive():
    body = io.BytesIO()
    with ZipFile(body, "w") as z:
        for name in sorted(FILES+["SHA256SUMS"]):
            entry = ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, raw(name))
    return body.getvalue()


def canonical(d):
    return (json.dumps(d, indent=2, sort_keys=True, default=str, allow_nan=False)+"\n").encode()


def prep(git):
    p = json.loads(raw("PINS.json"))
    assert sha(raw("INPUTS.zip")) == p["inputs_sha256"]
    for name, h in p["prep"].items():
        if name not in ("README.md", "REPORT.md", "THEOREM.md", "SHA256SUMS"):
            assert sha(raw(name)) == h
    for n in raw("CONSTRAINED.sha256").decode().splitlines():
        h, name = n.split()
        assert sha(raw(name)) == h
    for script, n in [("stopping.py", "PREFLIGHT.json"), ("constrained.py", "CONSTRAINED.json")]:
        b = subprocess.check_output([sys.executable, "-B", script], cwd=ROOT)
        assert b.replace(b"\r\n", b"\n") == raw(n)
    if git:
        def obj(*args):
            return subprocess.check_output(["git", *args], cwd=ROOT)
        prefix = "research/tensor_geometry/"
        assert obj("rev-parse", p["start"]+"~3").decode().strip() == p["parent"]
        for n, h in p["prep"].items():
            assert sha(obj("show", p["start"]+":./"+n)) == h
        for n, h in p["prior"].items():
            assert sha(obj("show", p["parent"]+":"+prefix+"arith_tensor_03/"+n)) == h
            assert sha(raw("../arith_tensor_03/"+n)) == h
        print("PASS Git starting tree, predecessor and input hashes")
    print("PASS both preparation receipts and continuation manifest")


def lean(full):
    code = raw("Stopping.lean").decode()
    assert not re.search(r"\b(sorry|admit|unsafe|native_decide|axiom)\b", code)
    names = re.findall(r"^theorem (\w+)", code, re.M)
    lines = raw("AXIOMS.txt").decode().splitlines()
    assert len(names) == len(set(names)) == len(lines) == 27
    for n, line in zip(names, lines):
        assert line == f"'Stop.{n}' depends on axioms: [propext, Classical.choice, Quot.sound]"
    if full:
        executable = os.environ.get("LEAN", "lean")
        assert "4.35.0" in subprocess.check_output([executable, "--version"], text=True)
        log = subprocess.check_output([executable, "-j1", "-M", "2400", "Stopping.lean"],
                                      cwd=ROOT, encoding="utf8")
        assert log.splitlines() == lines
        print("PASS Lean 4.35.0 compilation and all 27 axiom lines")
    else:
        print("PASS stored Lean dependency list only")


def examples(q, data):
    import instruments
    import test_certificates
    tests = unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(m)
                               for m in (stopping, constrained, test_certificates))
    r = unittest.TextTestRunner().run(tests)
    assert r.wasSuccessful() and r.testsRun == 28
    near = qutrit.primal(dict(data["plan"], skip="0.117364"))
    stopping_data = bounds.receipt(q["lower"], near)
    cases = []
    for rank in range(3, 7):
        forward = [0, Q(1, 2)]
        reverse = forward if rank <= 4 else [0, 1, Q(3, 2)]
        witness = filters.flat([forward, reverse], rank, 2 if rank == 3 else 1)
        assert instruments.flat_circuit(witness) == rank**2
        cases.append(witness)
    grid = filters.grid()
    assert grid["feasible"] == 285 and grid["largest_fixed_width"] < Q(159, 10**9)
    assert grid["checked"]["width"] < Q(223, 10**15)
    return dict(study="ARITH-TENSOR-04", tests=r.testsRun, stopping=stopping_data,
                rank_three=q, mixed=cases, fixed_grid=grid, controls=filters.controls(),
                matrix=dict(filters=instruments.pinching(), flags=instruments.flags(),
                            two_way=instruments.trajectories(),
                            controller=instruments.flagged_policy(q["circuit"]),
                            menu_maps=instruments.menu_circuit(stopping_data["menu"])))


def frozen(q):
    receipt = json.loads(raw("RECEIPT.json"))
    assert canonical(q) == canonical(receipt["rank_three"])
    row = receipt["fixed_grid"]
    checked = filters.verify(qutrit.L, filters.MENU, row["proof"])
    assert canonical(checked) == canonical(row["checked"])
    assert Q(row["price_lower"]) == Q(row["proof"]["alpha"])*qutrit.TARGET-checked["upper"]
    print("PASS rational qutrit cover, circuit and stored convex witness")


def main():
    if not __debug__:
        raise SystemExit("enable Python assertions")
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--payload", action="store_true", help="extracted self-contained archive")
    mode.add_argument("--build", action="store_true", help="regenerate receipts and ZIP")
    parser.add_argument("--parent", action="store_true", help="check pinned Git inputs")
    parser.add_argument("--full", action="store_true", help="also recompile Lean")
    parser.add_argument("--exact", action="store_true", help="stdlib frozen rational checks only")
    args = parser.parse_args()
    assert not (args.exact and (args.build or args.full))
    if not args.build:
        assert raw("SHA256SUMS") == manifest()
    prep(args.parent)
    data = json.loads(raw("COVER.json"))
    q = qutrit.verify(data)
    if not args.exact:
        lean(args.full)
        for script in ("synthesize.py", "tgb_replay.py"):
            command = [sys.executable, "-B", script]
            if args.build and script == "tgb_replay.py":
                command.append("--write")
            subprocess.run(command, cwd=ROOT, check=True)
        result = canonical(examples(q, data))
        if args.build:
            (ROOT/"RECEIPT.json").write_bytes(result)
            (ROOT/"SHA256SUMS").write_bytes(manifest())
            body = archive()
            (ROOT/ZIP).write_bytes(body)
            (ROOT/"BUNDLE.sha256").write_bytes(checkline(body, ZIP))
        assert raw("RECEIPT.json") == result, "replay drift"
    frozen(q)
    assert raw("SHA256SUMS") == manifest()
    print("PASS payload hashes", len(FILES), sha(raw("RECEIPT.json")))
    if not args.payload:
        body = archive()
        assert raw(ZIP) == body and raw("BUNDLE.sha256") == checkline(body, ZIP)
        print("PASS deterministic archive", len(body), sha(body))


if __name__ == "__main__":
    main()
