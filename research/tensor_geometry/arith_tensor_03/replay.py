"""Deterministic CPU replay. No network, accelerators or remote backends."""
import argparse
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

for key in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "BLIS_NUM_THREADS",
            "VECLIB_MAXIMUM_THREADS", "NUMEXPR_NUM_THREADS", "LEAN_NUM_THREADS"):
    os.environ[key] = "1"

import frontier
import prices

ROOT = Path(__file__).resolve().parent
ZIP = "arith_tensor_03.zip"
FILES = sorted("""
README.md REPORT.md THEOREM.md NETWORK.md FORWARD.md DIRECTIONS.md ORDERED.md
ASSUMPTIONS.md CALENDAR.md PINS.json frontier.py PREFLIGHT.json prices.py rf.py
directions.py network.py matrix_audit.py channel.py CHANNEL.json compiler_inputs.zip
Reference.lean AXIOMS.txt RECEIPT.json replay.py test_transfer.py requirements.txt
""".split())


def raw(n):
    return (ROOT/n).read_bytes()


def digest(b):
    return hashlib.sha256(b).hexdigest()


def checkline(blob, name):
    return f"{digest(blob)}  {name}\n".encode()


def manifest():
    return b"".join(checkline(raw(n), n) for n in FILES)


def archive():
    stream = io.BytesIO()
    with ZipFile(stream, "w") as z:
        for n in sorted(FILES+["SHA256SUMS"]):
            entry = ZipInfo(n)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, raw(n))
    return stream.getvalue()


def provenance(git):
    pins = json.loads(raw("PINS.json"))
    for n in ("frontier.py", "PREFLIGHT.json"):
        assert digest(raw(n)) == pins["preparation"][n]
    assert digest(raw("compiler_inputs.zip")) == pins["inputs"]["arith_tensor_02/compiler_inputs.zip"]
    assert json.loads(raw("CHANNEL.json"))["pin"] == pins["tgb18"]
    assert (json.dumps(frontier.report(), sort_keys=True, separators=(",", ":"))+"\n").encode() == raw("PREFLIGHT.json")
    if git:
        def obj(ref):
            return subprocess.check_output(["git", "show", ref], cwd=ROOT)
        start = pins["start"]
        assert subprocess.check_output(["git", "rev-parse", start+"^"], cwd=ROOT,
                                       text=True).strip() == pins["parent"]
        for n, h in pins["preparation"].items():
            assert digest(obj(start+":./"+n)) == h
        for n, h in pins["inputs"].items():
            assert digest(raw("../"+n)) == h
            assert digest(obj(pins["parent"]+":research/tensor_geometry/"+n)) == h
        print("PASS five pinned inputs, parent and predecessor files")


def lean(full):
    code = raw("Reference.lean").decode()
    assert not re.search(r"\b(sorry|admit|unsafe|native_decide|axiom)\b", code)
    names = re.findall(r"^theorem (\w+)", code, re.M)
    lines = raw("AXIOMS.txt").decode().splitlines()
    assert len(set(names)) == len(names) == len(lines) == 24
    for n, line in zip(names, lines):
        assert line == f"'Reference.{n}' depends on axioms: [propext, Classical.choice, Quot.sound]"
    if full:
        exe = os.environ.get("LEAN", "lean")
        assert "4.35.0" in subprocess.check_output([exe, "--version"], text=True)
        output = subprocess.check_output([exe, "-j1", "-M", "2400", "Reference.lean"],
                                         cwd=ROOT, encoding="utf8")
        assert output.splitlines() == lines
        print("PASS Lean compilation and axiom comparison")
    else:
        print("PASS stored axiom list only")


def experiments():
    import directions
    import matrix_audit
    import network
    import rf
    import test_transfer
    suite = unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(m)
                               for m in (frontier, test_transfer))
    r = unittest.TextTestRunner().run(suite)
    assert r.wasSuccessful() and r.testsRun == 28
    core = prices.certificates()
    return dict(study="ARITH-TENSOR-03", hard=matrix_audit.hard(),
                leakage=matrix_audit.leakage(), complex=matrix_audit.forward(core),
                cases=core, stress=test_transfer.stress(),
                endpoints=[prices.endpoint(["1/2", "1/4", "1/8", "1/8"], e)
                           for e in ([0, 1], [0, 1, 4], [0, 1, 2, 3])],
                directions=directions.receipt(), ordered=rf.receipt(),
                weighted_tests=test_transfer.monotonicity(), mixed=network.receipt(),
                rare_phase=test_transfer.channel_probe(), qpu_seconds=0, colab_credits=0)


def encode(data):
    return (json.dumps(data, sort_keys=True, indent=2, default=str, allow_nan=False)+"\n").encode()


def verify_prices(data):
    assert len(data["cases"]) == 8 and len(data["stress"]) == 30
    for i, d in enumerate(data["cases"]+data["stress"]):
        checked = prices.verify(d["proof"])
        assert json.loads(encode(checked)) == d["checked"]
        assert checked["gap"] < (prices.Q(2, 10**10) if i < 8 else prices.Q(1, 10**6))
    print("PASS 38 rational price certificates")


def main():
    if not __debug__:
        raise SystemExit("enable Python assertions")
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--payload", action="store_true", help="verify an extracted ZIP")
    mode.add_argument("--build", action="store_true", help="intentionally rebuild outputs")
    parser.add_argument("--parent", action="store_true", help="check the Git history and adjacent studies")
    parser.add_argument("--full", action="store_true", help="also recompile Lean and regenerate TGB results")
    parser.add_argument("--prices-only", action="store_true", help="stdlib verifier on frozen forward witnesses")
    args = parser.parse_args()
    if args.prices_only:
        assert not (args.build or args.full or args.parent)
        verify_prices(json.loads(raw("RECEIPT.json")))
        return
    if not args.build:
        assert raw("SHA256SUMS") == manifest()
    provenance(args.parent)
    lean(args.full)
    if args.full:
        subprocess.run([sys.executable, "-B", "channel.py"], cwd=ROOT, check=True)
    result = encode(experiments())
    verify_prices(json.loads(result))
    if args.build:
        (ROOT/"RECEIPT.json").write_bytes(result)
        (ROOT/"SHA256SUMS").write_bytes(manifest())
        body = archive()
        (ROOT/ZIP).write_bytes(body)
        (ROOT/"BUNDLE.sha256").write_bytes(checkline(body, ZIP))
    assert result == raw("RECEIPT.json"), "witness or numeric drift"
    assert manifest() == raw("SHA256SUMS")
    print("PASS replay and manifest", digest(result))
    if not args.payload:
        body = archive()
        assert raw(ZIP) == body
        assert raw("BUNDLE.sha256") == checkline(body, ZIP)
        print("PASS deterministic archive", digest(body), len(body))


if __name__ == "__main__":
    main()
