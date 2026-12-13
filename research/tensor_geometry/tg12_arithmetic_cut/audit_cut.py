"""Replay the frozen 120-wire fixture and certify the arithmetic bounds on CPU."""
import argparse
from fractions import Fraction as F
from hashlib import sha256
import json
from pathlib import Path
import sys

import numpy as np

from witness import (Q, CORR, MIX, WEIGHTS, branch_caps, check, correlation,
                     fixed_threshold, mixture, pivots, reflect, results)

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
TG07 = ROOT / "tg07_budgeted_cfs"
TG08 = ROOT / "tg08_fourier_sampler"
TG09 = ROOT / "tg09_depth_preflight"
sys.path.insert(0, str(TG08))
from phase import KIND, compile_phase
from resources import certificate
from sampler import Plan
from study import EXAMPLES
from validation import replay_phase
sys.path.insert(0, str(TG09))
from depth import profile_calls
from lowering import lower3

PIN = "c9c5b74c13cdf2fbd4c6f063651e9f809fc4ac90"


def frozen(path, digest):
    data = path.read_bytes()
    check(sha256(data).hexdigest() == digest, "Frozen input changed")
    return json.loads(data)


def profile():
    prior = frozen(TG09 / "results/audit.json",
                   "214703a73b6b0c9f8d8538b03d23eebf7e53e3e920a2ee81b5a8b769cafe78b4")
    return next(row for row in prior["profiles"]
                if row["q"] == Q and row["path"] == "minimum")


def replay(row):
    reference = frozen(TG07 / "results/optimized.json",
                       "d700292479ac00319350e0ea54479b56b34eb922e3cc80f28c7810e41a08edaa")
    base = next(case for case in reference["cases"]
                if case["q"] == Q and case["public"] == row["public"])
    curve, public, mode = EXAMPLES[2]
    check(curve.q == Q and list(public) == row["public"] and mode == "minimum",
          "Fixture mismatch")
    tape = compile_phase(curve, public, mode)
    check(tape.peak == row["width"]["whole"] == 120, "Wrong wire budget")
    check(tape.live == set(range(10)), "Unclean scalar interface")
    actual = replay_phase(tape, base["results"][KIND])
    check(actual.shape == (32, 32) and np.all(abs(actual) == 1), "Invalid sign table")
    # Row autocorrelation is enough. The line property is proved in TGB-08.
    observed = tuple(int(a) for a in actual[:Q, 0])
    check(correlation(observed) == reflect(CORR), "Quotient certificate mismatch")
    full = actual[:Q, :Q].astype(int)
    check(sum(np.array_equal(np.roll(full, (j, 1), axis=(0, 1)), full)
              for j in range(1, Q)) == 1, "Inconsistent cyclic orbits")
    for arm in row["arms"]:
        kwargs = {} if arm["lowering"] == "tgb08" else {"lowering": lower3}
        computed = profile_calls(tape.calls, tape.peak,
                                 barriers=arm["arithmetic_barriers"], **kwargs)
        check(arm["arithmetic"] == {k: computed[k] for k in arm["arithmetic"]},
              "Depth or histogram changed")
    return base["results"][KIND]["phase_sha256"]


def audit():
    row = profile()
    digest = replay(row)
    previous = frozen(ROOT / "tg11_sampler_cut/receipt.json",
                      "fc28a6c81897ff97bf1d63e2d20544b3f4db4bbf34fd7c6b57963bc68adeaa90")
    plan = Plan(Q)
    check(certificate(plan) == row["recovery_certificate"], "Different terminal channel")
    s = 1-plan.abort
    eta = F(certificate(plan)["per_label_upper"])
    check(4*eta < 1, "Decoder stability unavailable")
    ideal = results(plan.epsilon+2*eta)
    compiled = results(plan.epsilon/(s*(1-4*eta)))
    charge = previous["volumes"]
    non_phase = (charge["preparation"]["min_success"] + charge["two_active_readouts"]
                 + charge["wait_success"])
    schedules = []
    for arm in row["arms"]:
        ticks = arm["arithmetic"]["depth"]
        schedules.append(dict(lowering=arm["lowering"], barriers=arm["arithmetic_barriers"],
                              arithmetic_ticks=ticks,
                              arithmetic_fixed=7*ticks,
                              arithmetic_fixed_mean=s*7*ticks,
                              arithmetic_adaptive_mean_at_common_duration=(
                                  s*ideal["adaptive_mean_bits_lower"]*ticks),
                              arithmetic_full_channel=9*ticks,
                              fixed_template_success_total=7*ticks+non_phase))
    return dict(parent=PIN, qpu_seconds=0, q=Q, peak_profile=120,
                phase_sha256=digest, quotient_autocorrelation=reflect(CORR),
                preparation_success=s, per_label_error=eta,
                strict_predecoder_radius=fixed_threshold(),
                ideal_target=ideal, compiled_target=compiled,
                mixture_numerators=MIX, mixture_correlation_scaled_3536=mixture(),
                score_weights_times_five=WEIGHTS, score_pivots=pivots(),
                score_upper_by_width=branch_caps(), schedules=schedules)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    data = (json.dumps(audit(), sort_keys=True, indent=2, default=str)+"\n").encode()
    path = HERE / "receipt.json"
    if args.write:
        path.write_bytes(data)
    check(path.read_bytes() == data, "Receipt mismatch")
    print("PASS", path.name, sha256(data).hexdigest())
