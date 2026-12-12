"""CPU certificates for the TGB-08 terminal measurement. No hardware calls."""
import argparse
from collections import Counter
from fractions import Fraction as F
from functools import lru_cache
from hashlib import sha256
from itertools import product
import json
from pathlib import Path
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
TG08 = HERE.parent / "tg08_fourier_sampler"
TG09 = HERE.parent / "tg09_depth_preflight"
sys.path.insert(0, str(TG08))
from sampler import Plan, axis, nearest, quadrant, refine
from resources import certificate
from study import EXAMPLES
from validation import confusion, ideal

PIN = "9ced7dc71d288074a52f2726eda3fd613e513e29"


def require(ok, why):
    if not ok:
        raise ValueError(why)


def dimension_floor(q, row_lower, mismatch_upper, delta):
    """Integer ceiling of q - (off + delta)/(minRow - delta)."""
    require(q >= 1 and min(row_lower, mismatch_upper, delta) >= 0, "Invalid bound")
    if row_lower <= delta:
        return 1
    return max(1, q - (mismatch_upper+delta)//(row_lower-delta))


def fixed_bits(size, labels):
    require(size > 0 and labels > 0, "Positive alphabet sizes required")
    return ((size-1)//labels).bit_length()


def targets(plan):
    """Exact analytic bounds. The nominal comparison includes preparation abort."""
    eta = F(certificate(plan)["per_label_upper"])
    s = 1-plan.abort
    result = {}
    for name, mass, off in (("ideal", F(1, plan.q**2), F(0)),
                            ("compiled", s*(1-eta)/plan.q**2, s*2*eta)):
        dimension = dimension_floor(plan.q, mass, off, plan.epsilon)
        result[name] = dict(row_lower=mass, mismatch_upper=off,
                            strict_radius=(mass-off)/2, minimum_slots=dimension,
                            widths_by_labels={str(z): fixed_bits(dimension, z)
                                              for z in [1, 2, 3, 4, 5, 8, 9, 16, 17]})
    return result


@lru_cache(None)
def block_stats(block):
    """Replay the finite-gate layer recurrence and count wire incidences."""
    last = [0]*block.width
    hits = 0
    used = set()
    for op, *wires in block.emit(range(block.width)):
        require(len(wires) == (2 if op == "CX" else 1), "Unexpected gate arity")
        hits += len(wires)
        used.update(wires)
        t = 1 + max(last[i] for i in wires)
        for i in wires:
            last[i] = t
    require(max(last) == block.cost.depth, "Block layer mismatch")
    require(hits == block.cost.counts.total()+block.cost.counts["CX"], "Arity mismatch")
    return max(last), hits, used


def readout(plan, side):
    """Exercise the actual controller once per sign word. No probability pruning."""
    rows = []
    other = set(plan.port(1-side))
    for signs in product((0, 1), repeat=len(plan.reps)):
        y = quadrant(*signs[:2])
        axes = [0, 2]
        for bit in signs[2:]:
            axes.append(axis(y))
            y = refine(y, bit)
        gen = plan.measure(side)
        block = next(gen)
        ticks = incidences = 0
        for k, j, count, bit in zip(axes, plan.powers, plan.reps, signs, strict=True):
            probe = plan.probe(side, j, k)
            dt, dw, used = block_stats(probe)
            require(used.isdisjoint(other), "Spectator touched by probe")
            for _ in range(count):
                require(block is probe, "Unexpected controller path")
                reset = gen.send(bit ^ int(k >= 3))
                require(reset.gates == (("Reset", 2*plan.m),), "Probe cleanup")
                block = gen.send(None)
            ticks += count*(dt+1)
            incidences += count*(dw+1)
        require(block.gates == tuple(("Reset", w) for w in plan.port(side)), "Retirement")
        try:
            next(gen)
        except StopIteration as stop:
            require(stop.value == nearest(plan.q*y) % plan.q, "Unexpected terminal label")
        else:
            raise ValueError("Extra readout block")
        rows.append(dict(ticks=ticks+1, wire_gates=incidences+plan.m, axes=axes))
    minimum = min(x["ticks"] for x in rows)
    return dict(paths=len(rows), min_ticks=minimum,
                max_ticks=max(x["ticks"] for x in rows),
                min_wire_gates=min(x["wire_gates"] for x in rows),
                tick_histogram={str(k): v for k, v in Counter(x["ticks"] for x in rows).items()},
                shortest_axes=min(x["axes"] for x in rows if x["ticks"] == minimum))


def prep_incidence(plan):
    """Exact mean across all retries, including the two abort locations."""
    fail = plan.miss**plan.tries
    attempts = (1-fail)/(1-plan.miss)*(2-fail)
    attempt = [block_stats(plan.attempt(side))[1]+1 for side in (0, 1)]
    require(attempt[0] == attempt[1], "Asymmetric preparation")
    # Reset a rejected candidate. Also clear a retained first scalar on second-arm abort.
    avg = attempts*(attempt[0]+plan.m*plan.miss) + plan.m*(1-fail)*fail
    return dict(min_success=2*attempt[0], mean=avg)


def schedule_bounds(plan, timing, frozen, bits):
    """Separate the template-specific gate contribution from the waiting cost."""
    prep = prep_incidence(plan)
    wait = bits*timing["min_ticks"]
    schedules = {}
    for row in frozen["arms"]:
        if row["arithmetic_barriers"] != (row["lowering"] == "tgb08"):
            continue
        gates = row["arithmetic"]["gates"]
        require(set(gates) <= {"X", "Z", "H", "CX", "T", "Tdg"}, "Unknown arithmetic gate")
        arithmetic = sum(gates.values()) + gates["CX"]
        post = arithmetic + 2*timing["min_wire_gates"] + wait
        schedules[row["lowering"]] = dict(barriers=row["arithmetic_barriers"],
                                           arithmetic_incidence=arithmetic,
                                           min_success_volume_bound=prep["min_success"]+post,
                                           expected_volume_bound=prep["mean"]+(1-plan.abort)*post)
    return dict(wait_success=wait, wait_mean_bound=wait*(1-plan.abort),
                two_active_readouts=2*timing["min_wire_gates"], preparation=prep,
                schedules=schedules)


def numerical_check(plan, frozen):
    """Cross-check only. The theorem and receipt do not rely on rounded spectra."""
    curve, public, mode = EXAMPLES[2]
    require((curve.q, list(public), mode) == (plan.q, frozen["public"], "minimum"),
            "Different phase example")
    target = ideal(curve, public)
    perm = np.argmax(target, axis=1)
    require(len(set(perm)) == plan.q and abs(target.max(axis=1).sum()-1) < 1e-12,
            "Expected a permutation graph")
    require(abs(target.sum(axis=1).min()-plan.q**-2) < 1e-12, "Row floor")
    a, b = [confusion(plan, i) for i in (0, 1)]
    actual = a @ target @ b.T
    # Measure the waiting Fourier index, keep only its classical slot and restore.
    by_slot = sum(np.outer(a @ target[:, i], b[:, i]) for i in range(plan.q))
    require(np.max(np.abs(by_slot-actual)) < 1e-13, "Dephased simulation")
    tv = (np.abs((1-float(plan.abort))*actual-target).sum()+float(plan.abort))/2
    fixtures = json.loads((TG08 / "results/joint.json").read_bytes())["fixtures"]
    stored = next(x for f in fixtures if f["q"] == plan.q for x in f["cases"]
                  if x["peak"] == 120 and x["public"] == list(public))
    require(abs(tv-stored["joint_tv"]) < 5e-12, "TGB-08 joint receipt mismatch")
    return tv


def audit():
    plan = Plan(17)
    raw = (TG09 / "results/audit.json").read_bytes()
    require(sha256(raw).hexdigest() ==
            "214703a73b6b0c9f8d8538b03d23eebf7e53e3e920a2ee81b5a8b769cafe78b4",
            "Frozen TGB-09 profile changed")
    frozen = next(x for x in json.loads(raw)["profiles"]
                  if x["q"] == 17 and x["path"] == "minimum")
    require(frozen["width"]["whole"] == 120 and frozen["recovery_certificate"] ==
            certificate(plan), "Mismatched schedule")
    timing = readout(plan, 0)
    require(timing == readout(plan, 1), "Different readouts")
    full = json.loads((TG08 / "results/resources.json").read_bytes())["profiles"][2]
    require(full["sampling"]["depth"] == 2*timing["max_ticks"], "Longest schedule changed")
    comparisons = targets(plan)
    bits = comparisons["ideal"]["widths_by_labels"]["1"]
    require(bits == plan.m, "Only part of the register certified")
    return dict(baseline=PIN, qpu_seconds=0, q=plan.q, peak=frozen["width"]["whole"],
                delta=plan.epsilon, abort=plan.abort, probes_per_label=sum(plan.reps),
                comparisons=comparisons, first_readout=timing,
                volumes=schedule_bounds(plan, timing, frozen, bits))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    receipt = (json.dumps(audit(), default=str, indent=2, sort_keys=True)+"\n").encode()
    path = HERE / "receipt.json"
    if args.write:
        path.write_bytes(receipt)
    require(receipt == path.read_bytes(), "Receipt changed")
    print("PASS", path.name, sha256(receipt).hexdigest())
