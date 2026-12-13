"""One-process-at-a-time CPU verification for ARITH-TENSOR-02."""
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
import zipfile

for key in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS",
            "VECLIB_MAXIMUM_THREADS", "BLIS_NUM_THREADS", "NUMEXPR_NUM_THREADS",
            "LEAN_NUM_THREADS"):
    os.environ[key] = "1"

import calendar_cost
import energy
import frontier
import instruments
import limits
import link_tgb
import test_frontier

ROOT = Path(__file__).resolve().parent
ARCHIVE = "arith_tensor_02.zip"
PAYLOAD = sorted("""
README.md REPORT.md THEOREM.md ADAPTIVE.md ASSUMPTIONS.md
energy.py PREFLIGHT.json frontier.py limits.py instruments.py calendar_cost.py
link_tgb.py compiler_inputs.zip COMPILER.json Frontier.lean AXIOMS.txt
PINS.json requirements.txt replay.py test_frontier.py RECEIPT.json
""".split())


def get(name):
    return (ROOT/name).read_bytes()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def checkline(name, data):
    return f"{sha(data)}  {name}\n".encode()


def manifest():
    return b"".join(checkline(f, get(f)) for f in PAYLOAD)


def bundle():
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        for name in sorted(PAYLOAD+["SHA256SUMS"]):
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, get(name))
    return out.getvalue()


def audit_lean(compile_proof):
    text = get("Frontier.lean").decode()
    assert not re.search(r"\b(sorry|admit|axiom|unsafe|native_decide)\b", text)
    lines = get("AXIOMS.txt").decode().splitlines()
    names = re.findall(r"^theorem (\w+)", text, re.M)
    assert len(lines) == len(names) == 13
    for n, line in zip(names, lines):
        assert line.startswith(f"'Spectral.{n}' depends on axioms: [") and line.endswith("]")
        assert set(line.split("[")[-1][:-1].split(", ")) <= {
            "propext", "Classical.choice", "Quot.sound"}
    if compile_proof:
        exe = os.environ.get("LEAN", "lean")
        assert "4.35.0" in subprocess.check_output([exe, "--version"], text=True)
        report = subprocess.check_output([exe, "-j1", "-M", "2400", "Frontier.lean"],
                                         cwd=ROOT, encoding="utf8")
        assert report.splitlines() == lines, report
        print("PASS Lean compile and axiom comparison")
    else:
        print("PASS recorded axiom audit only")


def provenance(check_git):
    p = json.loads(get("PINS.json"))
    assert p["TGB18_geometry"] == link_tgb.PIN
    with zipfile.ZipFile(ROOT/"compiler_inputs.zip") as z:
        assert z.namelist() == sorted(link_tgb.HASHES)
        for name in z.namelist():
            link_tgb.checked(name, z.read(name))
    for name in ("energy.py", "PREFLIGHT.json"):
        assert sha(get(name)) == p["preparation_sha256"][name]
    if check_git:
        for name, h in p["preparation_sha256"].items():
            data = subprocess.check_output(["git", "show", p["start"]+":./"+name], cwd=ROOT)
            assert sha(data) == h, name
        for name, h in p["AT01_sha256"].items():
            assert sha(get("../arith_tensor_01/"+name)) == h, name
        print("PASS six preparation objects and AT-01 mathematical inputs")


def experiments():
    baseline = json.dumps(energy.report(), sort_keys=True, separators=(",", ":"))+"\n"
    assert baseline.encode() == get("PREFLIGHT.json"), "preparation replay drift"
    data = frontier.receipt()
    obj = dict(study="ARITH-TENSOR-02", qpu_seconds=0, colab_credits=0,
               optimization=data, limits=limits.receipt(),
               diagnostics=instruments.receipt(data["fixed"]),
               calendars=calendar_cost.receipt())
    return (json.dumps(obj, sort_keys=True, indent=2, default=str, allow_nan=False)+"\n").encode()


def main():
    if not __debug__:
        raise SystemExit("assertions must be enabled")
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--build", action="store_true")
    mode.add_argument("--payload", action="store_true")
    parser.add_argument("--full", action="store_true", help="compile Lean and rerun TGB search")
    parser.add_argument("--parent", action="store_true", help="also verify pinned Git inputs")
    args = parser.parse_args()
    if not args.build:
        assert get("SHA256SUMS") == manifest(), "payload changed"
    provenance(args.parent)
    audit_lean(args.full)
    if args.full:
        subprocess.run([sys.executable, "-B", "link_tgb.py"], cwd=ROOT, check=True)
    suite = unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(m)
                               for m in (energy, test_frontier))
    result = unittest.TextTestRunner().run(suite)
    assert result.wasSuccessful() and result.testsRun == 26
    raw = experiments()
    if args.build:
        (ROOT/"RECEIPT.json").write_bytes(raw)
        (ROOT/"SHA256SUMS").write_bytes(manifest())
        archive = bundle()
        (ROOT/ARCHIVE).write_bytes(archive)
        (ROOT/"BUNDLE.sha256").write_bytes(checkline(ARCHIVE, archive))
    assert raw == get("RECEIPT.json"), "experiment drift"
    assert manifest() == get("SHA256SUMS")
    print("PASS original and adaptive receipts", sha(raw))
    if not args.payload:
        data = get(ARCHIVE)
        assert checkline(ARCHIVE, data) == get("BUNDLE.sha256")
        assert data == bundle()
        print("PASS deterministic archive", sha(data), len(data))


if __name__ == "__main__":
    main()
