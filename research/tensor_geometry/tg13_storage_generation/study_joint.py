"""Check TGB-12 input, regenerate TGB-13 CPU receipts and compare finite optima."""
import argparse
from fractions import Fraction as F
from hashlib import sha256
from itertools import product
import json
from pathlib import Path
import sys

from tradeoff import (amplitude_bounds, bits, calendar, continuous_area, frontier,
                      mean_area, require)

HERE = Path(__file__).resolve().parent
PRIOR = HERE.parent / "tg12_arithmetic_cut"
sys.path.insert(0, str(PRIOR))
import witness

PIN = "edcf7f520c9aecb26c3eeb348fe0df28ac54ff01"


def lower_pivots():
    # TGB-12 factors 25 I - circ(w). Shift and negate the first row
    # to check 35 I + circ(w) using the very same exact elimination.
    negated = [-v for v in witness.WEIGHTS]
    negated[0] -= 10
    return witness.pivots(tuple(negated))


def prior():
    raw = (PRIOR / "receipt.json").read_bytes()
    require(sha256(raw).hexdigest() ==
            "03e2b5ed31861b11fe166c851aea7895d05528c80d00fbd94cf612db0e74e5a1",
            "Frozen arithmetic receipt changed")
    data = json.loads(raw)
    require(list(witness.reflect(witness.CORR)) == data["quotient_autocorrelation"],
            "Changed spectral target")
    require([str(x) for x in witness.pivots()] == data["score_pivots"], "Spectral cap")
    require(witness.mixture() == data["mixture_correlation_scaled_3536"], "Achievability")
    require(witness.fixed_threshold() == F(data["strict_predecoder_radius"]), "Radius")
    witness.branch_caps()
    return data


def brute(target, ticks, rate):
    """Forward search by exact occupied dimension, independent of the cut sum.

    For fixed input size and capacities, it suffices to keep the cheapest
    prefix reaching each next size. Extra columns can be left unused.
    """
    table = {}
    for charges in product(range(rate+1), repeat=ticks):
        budget = sum(charges)
        if budget in table and table[budget] == bits(target):
            continue
        # Work forward with a free initial state of any size. A tick holds
        # both sides of an in-place update, charged at their maximum.
        prices = [0]*(target+1)
        for c in charges:
            new = [0]*(target+1)
            for out in range(1, target+1):
                new[out] = min(prices[n]+bits(max(n, out))
                               for n in range(1, target+1) if n*(1 << c) >= out)
            prices = new
        table[budget] = min(table.get(budget, 10**9), prices[target])
    return [min(v for g, v in table.items() if g <= budget)
            for budget in range(ticks*rate+1)]


def audit():
    data = prior()
    targets = {}
    for name in ("ideal_target", "compiled_target"):
        row = data[name]
        delta = F(row["predecoder_TV_bound"])
        restored = witness.results(delta)
        require(restored["required_support"] == row["required_support"] == 68, "Threshold")
        targets[name] = dict(delta=delta, support_mean=restored["adaptive_mean_bits_lower"],
                             continuous=amplitude_bounds(delta))
    d = next(x["arithmetic_ticks"] for x in data["schedules"]
             if x["lowering"] == "parity3" and not x["barriers"])
    dependency = HERE.parent / "tg09_depth_preflight/results/audit.json"
    raw = dependency.read_bytes()
    require(sha256(raw).hexdigest() ==
            "214703a73b6b0c9f8d8538b03d23eebf7e53e3e920a2ee81b5a8b769cafe78b4",
            "Arithmetic dependency receipt changed")
    fixture = next(x for x in json.loads(raw)["profiles"]
                   if x["q"] == 17 and x["path"] == "minimum")
    arm = next(x["arithmetic"] for x in fixture["arms"]
               if x["lowering"] == "parity3" and not x["arithmetic_barriers"])
    require(arm["depth"] == d and set(arm["gates"]) == {"H", "T", "Tdg", "CX", "X", "Z"},
            "Frozen elementary model changed")
    h = targets["ideal_target"]["support_mean"]
    sweep = []
    for g in range(8):
        row = frontier(68, d, g, 1)
        sweep.append(dict(budget=g, rate_one=row, rate_two=frontier(68, d, g, 2),
                          mean_rate_one_lower=mean_area(h, d, g, 1)))
    counts = 0
    for n, ticks, rate in [(5, 4, 2), (17, 4, 1), (68, 3, 2), (68, 3, 3)]:
        for g, price in enumerate(brute(n, ticks, rate)):
            require(frontier(n, ticks, g, rate)["volume"] == price,
                    "Forward search disagrees")
            counts += 1
    lower = targets["ideal_target"]["continuous"]["adaptive_bits_lower"]
    return dict(parent=PIN, qpu_seconds=0, cases=targets, target_support=68,
                frozen_arithmetic_elementary_generation=arm["gates"]["H"],
                lower_score_pivots=lower_pivots(),
                clock_only_ticks=d, binary_budget_sweep=sweep,
                verified_forward_optima=counts,
                arbitrary_calendar=calendar(68, [1, 3, 2, 1, 5]),
                continuous_example=dict(assumed_duration=8, assumed_rate=1,
                                        assumed_budget=8, mean_volume_lower=
                                        continuous_area(lower, 8, 8, 1)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    data = (json.dumps(audit(), indent=2, sort_keys=True, default=str)+"\n").encode()
    path = HERE / "receipt.json"
    if args.write:
        path.write_bytes(data)
    require(path.read_bytes() == data, "Receipt mismatch")
    print("PASS", path.name, sha256(data).hexdigest())
