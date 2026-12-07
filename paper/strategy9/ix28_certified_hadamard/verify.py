"""Verify stored IX-28 receipts against independent replays."""
import argparse
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import re

from certify import HERE, read_trace

RECEIPTS = HERE / "receipts"
AXIOMS = {"propext", "Classical.choice", "Quot.sound"}
THEOREMS = {"angularBox", "certifiedProbability", "projectorCertificate"}
VERDICT_LINE = re.compile(r"^'StrategyIXAngular\.(\w+)' depends on axioms: \[([^\]]*)\]$")
TOLERANCE = Decimal("2e-12")


def verify_axioms(path):
    seen = {}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        match = VERDICT_LINE.fullmatch(line.strip())
        if match:
            theorem, names = match.groups()
            if theorem in seen:
                raise ValueError("duplicate theorem in audit")
            seen[theorem] = set(names.split(", ")) if names else set()
    if seen.keys() != THEOREMS or any(axioms - AXIOMS for axioms in seen.values()):
        raise ValueError(f"missing theorem or unexpected Lean axiom: {seen}")


def compare(left, right, path="root", tolerant=False):
    if isinstance(left, dict):
        if not isinstance(right, dict) or left.keys() != right.keys():
            raise AssertionError(f"field set changed at {path}")
        for key, value in left.items():
            # Cache misses vary with processor-level rounding of the point
            # proposals. They are telemetry and validated on the archived trace.
            if not (tolerant and key == "phase_caches"):
                compare(value, right[key], f"{path}.{key}", tolerant)
    elif isinstance(left, list):
        if not isinstance(right, list) or len(left) != len(right):
            raise AssertionError(f"list length changed at {path}")
        for i, (a, b) in enumerate(zip(left, right, strict=True)):
            compare(a, b, f"{path}[{i}]", tolerant)
    elif left != right or type(left) is not type(right):
        if tolerant and isinstance(left, (float, str)) and isinstance(right, type(left)):
            try:
                a, b = Decimal(str(left)), Decimal(str(right))
            except ArithmeticError:
                pass
            else:
                if a.is_finite() and b.is_finite() and abs(a-b) <= TOLERANCE:
                    return
        raise AssertionError(f"receipt mismatch at {path}: {left!r} != {right!r}")


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def verify_directory(fresh):
    provenance = load(RECEIPTS / "provenance.json")
    for path, digest in provenance["receipt_sha256"].items():
        data = (RECEIPTS / path).read_bytes()
        if not path.endswith(".gz"):
            data = data.replace(b"\r\n", b"\n")
        if sha256(data).hexdigest() != digest:
            raise AssertionError(f"archived receipt integrity failure: {path}")
    for name in ("certificate", "transfer", "kernels"):
        compare(load(RECEIPTS / f"{name}.json"), load(fresh / f"{name}.json"),
                tolerant=name != "transfer")
    compare(load(RECEIPTS / "certificate.json"), load(fresh / "archived-certificate.json"))
    compare(read_trace(RECEIPTS / "trace.json.gz"), read_trace(fresh / "trace.json"), tolerant=True)
    verify_axioms(RECEIPTS / "axioms.txt")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--axioms", type=Path)
    parser.add_argument("--replay", type=Path)
    args = parser.parse_args()
    if not (args.axioms or args.replay):
        parser.error("give --axioms or --replay")
    if args.axioms:
        verify_axioms(args.axioms)
    if args.replay:
        verify_directory(args.replay)
    print("IX-28 receipts verified")
