"""CPU preflight: arithmetic barriers and an exact Toffoli lowering.

Preparation, phase entry/exit, and all terminal measurement/control barriers
remain exactly as in TGB-08. Only the static arithmetic phase is changed.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
PRIOR = HERE.parent / "tg08_fourier_sampler"
PIN = "69189ab7019a0b50bfebd8837238025467bd4e0a"
sys.path.insert(0, str(PRIOR))
import gates
from phase import compile_phase
from resources import report as old_report
from sampler import Plan
from study import EXAMPLES
sys.path.insert(0, str(HERE))
from depth import profile_calls, stream_profile_calls
from lowering import lower3, phase_certificate


def encode(data):
    return (json.dumps(data, indent=2, sort_keys=True) + "\n").encode()


def public_cost(cost):
    return {key: cost[key] for key in
            ("gates", "operations", "unitaries", "depth", "T_depth", "T_count")}


def profile(index, stream=False):
    curve, point, mode = EXAMPLES[index]
    plan = Plan(curve.q)
    tape = compile_phase(curve, point, mode)
    baseline = old_report(plan, tape)
    frozen = json.loads((PRIOR / "results/resources.json").read_bytes())["profiles"][index]
    if baseline != {key: value for key, value in frozen.items()
                    if key not in ("p", "public", "path")}:
        raise AssertionError("TGB-08 resource receipt differs")
    arms = []
    for name, lowering in (("tgb08", gates.lower), ("parity3", lower3)):
        for barriers in (True, False):
            cost = public_cost(profile_calls(tape.calls, tape.peak,
                                            lowering=lowering, barriers=barriers))
            if name == "tgb08" and barriers and cost != baseline["arithmetic"]:
                raise AssertionError("Block schedule differs from baseline")
            if cost["T_count"] != baseline["arithmetic"]["T_count"]:
                raise AssertionError("Unexpected non-Clifford count change")
            expected = Counter(baseline["arithmetic"]["gates"])
            if name == "parity3":
                expected["CX"] += tape.gates["CCX"]
            if Counter(cost["gates"]) != expected:
                raise AssertionError("Candidate gate histogram differs")
            checked = False
            if stream and not barriers:
                direct = public_cost(stream_profile_calls(tape.calls, tape.peak,
                                                         lowering=lowering))
                if direct != cost:
                    raise AssertionError("Direct stream differs from transfer composition")
                checked = True
            other = (baseline["preparation"], baseline["sampling"])
            whole = {key: cost[key] + sum(row[key] for row in other)
                     for key in ("operations", "unitaries", "depth", "T_depth", "T_count")}
            whole["gates"] = dict(sum((Counter(row["gates"]) for row in other),
                                     Counter(cost["gates"])))
            arms.append({"lowering": name, "arithmetic_barriers": barriers,
                         "arithmetic": cost, "whole": whole})
            print(json.dumps({"p": curve.p, "q": curve.q, "path": mode,
                              "lowering": name, "barriers": barriers,
                              "T_depth": whole["T_depth"], "depth": whole["depth"],
                              "flat_stream_checked": checked}), flush=True)
    return {"p": curve.p, "q": curve.q, "public": list(point), "path": mode,
            "width": baseline["width"], "recovery_certificate": baseline["bound"],
            "phase_block_calls": len(tape.calls), "native_CCX": tape.gates["CCX"],
            "arms": arms}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--write", action="store_true")
    action.add_argument("--verify", action="store_true")
    parser.add_argument("--stream", action="store_true",
                        help="Also check both relaxed order-17 paths by direct finite-gate streaming")
    parser.add_argument("--larger", action="store_true",
                        help="Include all eight published public profiles")
    args = parser.parse_args()
    profiles = [profile(i, stream=args.stream and i in (2, 4))
                for i in range(len(EXAMPLES) if args.larger else 5)]
    result = {"baseline_commit": PIN, "qpu_seconds": 0,
              "scope": "arithmetic-only barrier relaxation and exact zero-ancilla lowering",
              "lowering_certificate": phase_certificate(),
              "profiles": profiles}
    path = HERE / "results" / ("larger.json" if args.larger else "audit.json")
    data = encode(result)
    if args.write:
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(data)
    if path.read_bytes() != data:
        raise AssertionError("Receipt differs")
    print("PASS", path.name, sha256(data).hexdigest(), flush=True)


if __name__ == "__main__":
    main()
