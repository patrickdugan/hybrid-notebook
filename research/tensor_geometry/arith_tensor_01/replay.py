"""Deterministic CPU replay. Default checks the checkout and its archive."""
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

import controls
import filters
import preflight
import quotient
import spectrum
import terminal
import test_campaign

ROOT = Path(__file__).resolve().parent
ARCHIVE = "arith_tensor_01.zip"
PAYLOAD = sorted("""
README.md REPORT.md THEOREM.md ASSUMPTIONS.md GEOMETRY.md
preflight.py PREFLIGHT.json controls.py filters.py terminal.py quotient.py
spectrum.py test_campaign.py replay.py timing.py TIMING.json
Capacity.lean AXIOMS.txt SOURCES.json RECEIPT.json
""".split())


def require(test, message):
    if not test:
        raise ValueError(message)


def data(name):
    return (ROOT/name).read_bytes()


def digest(content):
    return hashlib.sha256(content).hexdigest()


def encode(obj):
    return (json.dumps(obj, indent=2, sort_keys=True, allow_nan=False)+"\n").encode()


def checksum(name, content):
    return f"{digest(content)}  {name}\n".encode()


def manifest():
    return b"".join(checksum(f, data(f)) for f in PAYLOAD)


def bundle():
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_STORED) as z:
        for name in sorted(PAYLOAD+["SHA256SUMS"]):
            entry = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data(name))
    return out.getvalue()


def lean_audit(run):
    source = data("Capacity.lean").decode()
    require(not re.search(r"\b(sorry|admit|axiom|unsafe|native_decide)\b", source),
            "unexpected Lean declaration or proof escape")
    names = re.findall(r"^theorem (\w+)", source, re.M)
    lines = data("AXIOMS.txt").decode().splitlines()
    require(len(lines) == len(names) == 17, "incomplete axiom report")
    for name, line in zip(names, lines):
        require(line.startswith(f"'ArithTensor.{name}' depends on axioms: [") and
                line.endswith("]"), "bad axiom report")
        require(set(line.split("[")[-1][:-1].split(", ")) <=
                {"propext", "Quot.sound", "Classical.choice"}, "unexpected axiom")
    if run:
        exe = os.getenv("LEAN", "lean")
        version = subprocess.check_output([exe, "--version"], text=True)
        require("4.35.0" in version, "use the pinned Lean version")
        result = subprocess.run([exe, "-j1", "-M", "2400", "Capacity.lean"],
                                cwd=ROOT, stdout=subprocess.PIPE, encoding="utf-8")
        require(result.returncode == 0 and result.stdout.splitlines() == lines,
                f"Lean output mismatch\n{result.stdout}")
        print("PASS Lean kernel and 17 axiom reports")
    else:
        print("PASS recorded axiom audit (use --lean to compile)")


def experiments():
    require(encode(preflight.report()) == data("PREFLIGHT.json"), "preflight drift")
    result = dict(study="ARITH-TENSOR-01", qpu_seconds=0, colab_credits=0,
                  arithmetic=filters.receipt(), spectral=spectrum.receipt(),
                  quotient=quotient.receipt(), terminal=terminal.receipt(),
                  controls=controls.receipt())
    for x, y in zip(preflight.report()["toy_costs"], result["spectral"]["main"]):
        require(all(x[k] == y[k] for k in ("budget", "modes", "states")), "prefix mismatch")
    return encode(result)


def main():
    require(__debug__, "assertions must be enabled")
    p = argparse.ArgumentParser()
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--build", action="store_true", help="regenerate receipt and bundle")
    mode.add_argument("--payload", action="store_true", help="run in the extracted ZIP")
    p.add_argument("--lean", action="store_true", help="also check Lean in an existing mathlib env")
    p.add_argument("--parent", action="store_true", help="verify adjacent TGB-15 inputs")
    args = p.parse_args()
    sources = json.loads(data("SOURCES.json"))
    for name in ("PREFLIGHT.json", "preflight.py"):
        require(digest(data(name)) == sources["preparation"]["sha256"][name], name)
    if args.parent:
        for f, h in sources["tgb15"]["sha256"].items():
            require(digest(data("../tg15_terminal_locality/"+f)) == h, f)
        print("PASS pinned TGB-15 study inputs")
    if not args.build:
        require(data("SHA256SUMS") == manifest(), "payload SHA-256 mismatch")
    lean_audit(args.lean)
    suite = unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(m)
                               for m in (preflight, test_campaign))
    result = unittest.TextTestRunner().run(suite)
    require(result.wasSuccessful() and result.testsRun == 31, "test failure")
    receipt = experiments()
    if args.build:
        (ROOT/"RECEIPT.json").write_bytes(receipt)
        (ROOT/"SHA256SUMS").write_bytes(manifest())
        raw = bundle()
        (ROOT/ARCHIVE).write_bytes(raw)
        (ROOT/"BUNDLE.sha256").write_bytes(checksum(ARCHIVE, raw))
    require(data("RECEIPT.json") == receipt, "receipt mismatch")
    require(data("SHA256SUMS") == manifest(), "manifest mismatch")
    print("PASS preflight and campaign receipts", digest(receipt))
    if not args.payload:
        raw = data(ARCHIVE)
        require(data("BUNDLE.sha256") == checksum(ARCHIVE, raw), "bundle digest")
        require(raw == bundle(), "archive differs from deterministic rebuild")
        print("PASS archive", digest(raw), len(raw), "bytes")


if __name__ == "__main__":
    main()
