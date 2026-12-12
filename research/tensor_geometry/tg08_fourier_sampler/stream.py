"""Stream the finite 120-wire circuit for a deterministic maximal control transcript."""
from collections import Counter
from hashlib import sha256
import argparse
import json

from gates import ROOT
from phase import compile_phase
from projective_phase import Curve
from resources import report
from sampler import Plan, emit

# Every record is three bytes. Unused operands are 255. These IDs are fixture-only.
NAMES = ("Barrier", "M", "Reset", "X", "Z", "CX", "H", "T", "Tdg", "Sdg")
OPCODE = {name: i for i, name in enumerate(NAMES)}


def scan(output=None):
    plan = Plan(17)
    tape = compile_phase(Curve(11, 2, 4, (0, 2), 17), (8, 9), "minimum")
    expected = report(plan, tape)["whole"]
    code = emit(plan, tape)
    answers = iter(([0]*(plan.tries-1)+[1])*2 + [1]*(2*sum(plan.reps)))
    bit = None
    counts = Counter()
    digest = sha256()
    raw = bytearray()
    while True:
        try:
            gate = code.send(bit)
        except StopIteration as done:
            decoded = done.value
            break
        op = gate[0]
        counts[op] += 1
        raw.extend((OPCODE[op], gate[1] if len(gate)>1 else 255, gate[2] if len(gate)>2 else 255))
        bit = next(answers) if op == "M" else None
        if len(raw) >= 65536:
            digest.update(raw)
            if output is not None:
                output.write(raw)
            raw.clear()
    digest.update(raw)
    if output is not None:
        output.write(raw)
    barriers = counts.pop("Barrier")
    if list(answers) or dict(counts) != expected["gates"] or decoded is None:
        raise AssertionError("Flat finite stream differs from the block ledger")
    return {"bytes": 3*(counts.total()+barriers), "sha256": digest.hexdigest(),
            "histogram": dict(counts), "barriers": barriers, "opcodes": OPCODE,
            "transcript": "last accepted attempt for each scalar, then all raw probe bits one",
            "decoded": decoded}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", help="Optional raw three-byte records")
    parser.add_argument("--write", action="store_true", help="Regenerate the checked digest")
    args = parser.parse_args()
    if args.output:
        with open(args.output, "xb") as out:
            result = scan(out)
    else:
        result = scan()
    path = ROOT / "results/stream.json"
    data = (json.dumps(result, indent=2, sort_keys=True)+"\n").encode()
    if args.write:
        path.write_bytes(data)
    if data != path.read_bytes():
        raise AssertionError("Gate stream digest mismatch")
    print("Verified finite stream", result["sha256"])
