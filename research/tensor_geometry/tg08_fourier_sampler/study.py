"""Regenerate TGB-08 deterministic receipts, plus optional cold compiler timings."""
import argparse
from concurrent.futures import ProcessPoolExecutor
import hashlib
import json
from pathlib import Path
import platform
import subprocess
import sys
from time import perf_counter

from gates import PRIOR, ROOT
from phase import KIND, compile_phase
from projective_phase import CURVES, Curve
from resources import report
from sampler import Plan
from validation import check, confusion, replay_phase, evaluate, verify_attempt

PIN = "6ea3513a5fdd1b2c265629a047194abdcc982535"
TOYS = [*CURVES, Curve(31, 1, 23, (1, 5), 29)]
# Public benchmark inputs. test_sampler.py checks the full-order promise
# using the Hasse interval and the prime-order generator witness.
LARGER = [(Curve(251, 1, 4, (0, 249), 271), (7, 176)),
          (Curve(4091, 1, 60, (0, 3552), 4091), (5, 2364)),
          (Curve(65519, 1, 74, (2, 55556), 65407), (3, 51096))]
DISPLAYS = [(curve, curve.multiply(3, curve.generator)) for curve in TOYS]
EXAMPLES = [(curve, point, "minimum") for curve, point in DISPLAYS] + [
    (TOYS[2], (8, 9), "eight")] + [(curve, point, "bennett") for curve, point in LARGER]


def profile(index):
    curve, point, mode = EXAMPLES[index]
    plan = Plan(curve.q)
    tape = compile_phase(curve, point, mode)
    return {"p": curve.p, "public": point, "path": mode, **report(plan, tape)}


def benchmark(index):
    import numpy as np
    start = perf_counter()
    row = profile(index)
    elapsed = perf_counter()-start
    if sys.platform == "win32":
        import psutil
        peak = psutil.Process().memory_info().peak_wset
    else:
        import resource
        peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        if sys.platform != "darwin":
            peak *= 1024
    return {"p": row["p"], "q": row["q"], "path": row["path"],
            "process_peak_bytes": peak, "seconds": round(elapsed, 4),
            "python": platform.python_version(), "numpy": np.__version__, "os": sys.platform}


def run_curve(curve):
    plan = Plan(curve.q)
    for side in (0, 1):
        verify_attempt(plan, side, finite=True)
    channels = tuple(confusion(plan, side) for side in (0, 1))
    frozen = json.loads((PRIOR / "results/optimized.json").read_bytes())
    cases = [case for case in frozen["cases"] if case["q"] == curve.q]
    check(sorted(c["fixture_index"] for c in cases) == list(range(1, curve.q)), "coverage")
    records = []
    for case in cases:
        key = tuple(case["public"])
        check(key == curve.multiply(case["fixture_index"], curve.generator), "public key")
        tape = compile_phase(curve, key, "minimum")
        ref = case["results"][KIND]
        data = replay_phase(tape, ref)
        result = evaluate(plan, curve, key, data, channels)
        records.append({"public": key, "phase_sha256": ref["phase_sha256"],
                        "padded_pairs": data.size, "peak": tape.peak, **result})
        if curve.q == 17 and key == (8, 9):
            fast = compile_phase(curve, key, "eight")
            old = json.loads((PRIOR.parent / "tg05_clean_mac/results/fixed.json").read_bytes())
            other = next(x for x in old["cases"] if x["q"] == 17 and x["public"] == list(key))
            check((data == replay_phase(fast, other["results"][KIND])).all(), "fast phase mismatch")
    return {"p": curve.p, "q": curve.q, "cases": records,
            "max_joint_tv": max(r["joint_tv"] for r in records),
            "max_conditional_tv": max(r["conditional_tv"] for r in records),
            "min_recovery": min(r["verified_recovery"] for r in records)}


def encode(obj):
    return (json.dumps(obj, indent=2, sort_keys=True) + "\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--write", action="store_true")
    modes.add_argument("--verify", action="store_true")
    modes.add_argument("--benchmark", type=int)
    modes.add_argument("--timings", type=Path)
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()
    if args.benchmark is not None:
        print(json.dumps(benchmark(args.benchmark)))
        return
    if args.timings:
        rows = [json.loads(subprocess.check_output(
            [sys.executable, "-B", __file__, "--benchmark", str(i)])) for i in range(len(EXAMPLES))]
        args.timings.write_bytes(encode(rows))
        return

    def receipt(name, result):
        directory = ROOT / "results"
        if args.write:
            directory.mkdir(exist_ok=True)
        dest = directory / (name + ".json")
        data = encode({"baseline": PIN, "qpu_seconds": 0, **result})
        if args.write:
            dest.write_bytes(data)
        check(dest.read_bytes() == data, ("receipt", name))
        print(name, hashlib.sha256(data).hexdigest(), flush=True)

    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        results = list(pool.map(run_curve, TOYS))
        cases = [c for r in results for c in r["cases"]]
        count = sum(c["padded_pairs"] for c in cases)
        check((len(cases), count) == (66, 50688), "key census")
        receipt("joint", {"fixtures": results, "padded_pairs": count, "keys": len(cases)})
        profiles = list(pool.map(profile, range(len(EXAMPLES))))
        receipt("resources", {"profiles": profiles})
    print("PASS: 66 keys, 50688 padded pairs plus the 124-wire control, 8 profiles")


if __name__ == "__main__":
    main()
