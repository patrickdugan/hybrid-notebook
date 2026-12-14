"""Deterministic AT-05 campaign checks. No writes by default."""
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
import subprocess
import sys
import unittest
from zipfile import ZipFile, ZipInfo

import delivery
import graph
import kernel
import switches
import test_campaign
import calendar05
import repeated
import test_preparation
from traffic import ROOT, PARENT

FILES = sorted("""
README.md REPORT.md THEOREM.md CONTINUATION.md PINS.json AXIOMS.txt Operators.lean
calendar.json distance.json traffic.py search.py calendar05.py repeated.py
test_preparation.py PREFLIGHT.json replay.py START.json
Constrained.lean Cover.lean History.lean Layers.lean Overlap.lean Pinching.lean Release.lean
Separation.lean Terminal.lean kernel.py BINARY.json POLICIES.json
binary_search.py delivery.py delivery_search.py graph.py price_search.py switches.py
xor_policy.py test_campaign.py tgb_check.py RESULTS.json DELIVERY.md MIXED.md PROOFS.md RUN.md
""".split()+[m+"_"+k+".json" for m in ("calendar","distance") for k in delivery.TIERS])


def sha(body):
    return hashlib.sha256(body).hexdigest()


def pins(git):
    pin = json.loads((ROOT/"PINS.json").read_bytes())
    for name, digest in pin["inputs"].items():
        assert sha((PARENT/name).read_bytes()) == digest, name
        if git:
            rev = pin["parent"]+":research/tensor_geometry/arith_tensor_04/"+name
            assert sha(subprocess.check_output(["git", "show", rev], cwd=ROOT)) == digest
    start = json.loads((ROOT/"START.json").read_bytes())
    assert start["commit"] == "17ba5befd3c75c0f692cd6677f586dc9e24156a7"
    assert len(start["files"]) == 17
    if git:
        for name, digest in start["files"].items():
            rev = start["commit"]+":research/tensor_geometry/arith_tensor_05/"+name
            assert sha(subprocess.check_output(["git", "show", rev], cwd=ROOT)) == digest
        subprocess.run(["git", "merge-base", "--is-ancestor", start["commit"], "HEAD"],
                       cwd=ROOT, check=True)
        subprocess.run(["git", "merge-base", "--is-ancestor", pin["parent"], "HEAD"],
                       cwd=ROOT, check=True)
    print("PASS pinned AT-04 inputs", len(pin["inputs"]), "Git" if git else "offline")


def campaign():
    data = dict(study="ARITH-TENSOR-05", start=json.loads((ROOT/"START.json").read_bytes())["commit"],
                calendars={m: delivery.compile_mode(m) for m in ("calendar","distance")},
                repeated=switches.binary(), alternating=graph.alternating(),
                late=switches.improved_cover(), early=switches.early_offer(),
                stopping=switches.caps())
    return (json.dumps(data, sort_keys=True, indent=2, default=str, allow_nan=False)+"\n").encode()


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
    kernel.check(args.full)
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_preparation)
    suite.addTests(unittest.defaultTestLoader.loadTestsFromModule(test_campaign))
    r = unittest.TextTestRunner().run(suite)
    assert r.wasSuccessful() and r.testsRun == 26
    if args.full:
        for script in ("search", "price_search", "binary_search", "delivery_search"):
            subprocess.run([sys.executable, "-B", script+".py"], cwd=ROOT, check=True)
        import tgb_check
        tgb_check.check()
        assert switches.simulate() == 16
        print("PASS binary and early protocols, complex Gram rows", switches.gram_checks())
        calendar05.results(matrices=True)
        tests = repeated.matrix_checks()
        assert tests == dict(reverse_rows=180, noncommuting=60, tail_projections=240)
        print("PASS both 16-map channels and matrix diagnostics", tests)
    assert payload() == (ROOT/"PREFLIGHT.json").read_bytes()
    rec = campaign()
    if args.build:
        (ROOT/"RESULTS.json").write_bytes(rec)
        (ROOT/"SHA256SUMS").write_bytes(manifest())
    assert rec == (ROOT/"RESULTS.json").read_bytes()
    assert (ROOT/"SHA256SUMS").read_bytes() == manifest()
    print("PASS replay", sha(rec))
    if args.pack:
        pack(args.pack)


if __name__ == "__main__":
    main()
