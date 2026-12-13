"""Recompute every TGB-15 exact receipt. CPU only, no network access."""
import argparse
from fractions import Fraction as F
from hashlib import sha256
import json
from pathlib import Path

from bounds import TV, check, gap_bracket, price, spectrum, special17, witness_cases
from instruments import TOYS, fixture
from networks import network_receipt, endpoint

HERE = Path(__file__).resolve().parent
BASE = "8c47bf3ed24dc6fcf8b3bc13d2b8249b6384a958"
RECOVERY = [
    "c9c5b74c13cdf2fbd4c6f063651e9f809fc4ac90",
    "edcf7f520c9aecb26c3eeb348fe0df28ac54ff01",
    "7f40c52d9a1e7a757e645dd31d0a3a5efdc50786",
]


def trial(curve):
    g, report = fixture(curve)
    c = report["costs"]
    spec = spectrum(g)
    outcomes = witness_cases(spec, F(c["F"]["error_per_port"]))
    check(outcomes["honest_joint_tv_upper"] <= TV, "inadequate honest accuracy")
    for label in ["mirror", "row"]:
        met = c[label]
        active = outcomes["settings"][label+"_finite"]
        threshold = active["excluded_width_reject"]
        honest = outcomes["honest_joint_tv_upper"]
        rounds = active["all_pass_trials_95"]
        active["honest_all_pass_lower"] = max(0, 1-rounds*honest)
        active["tv_budget_vs_compiled_target_strict"] = threshold-honest
        active["calibrated_price"] = price(
            spec["top"], max(0, 1-(TV+honest)/active["gap"]))
        extra = met["combined_operations"] if label == "mirror" else met["worst_combined_operations"]
        met["uniform_mean_operations_upper"] = F(
            c["F"]["serial_two_ports"]["operations"] + c["C"]["operations"] + extra, 3)
        met["uniform_mean_with_checks"] = (met["uniform_mean_operations_upper"]
                                           + 2*c["optional_check_per_port"]["operations"])
        met["fixed_trials_expected_operations_upper"] = rounds*met["uniform_mean_with_checks"]
    return dict(q=curve.q, signs=g, spectrum=spec, witnesses=outcomes, **report)


def audit():
    trials = [trial(c) for c in TOYS]
    check([t["q"] for t in trials] == [11, 13, 17, 29], "missing order")
    check(sum(len(t["phase_checks"]) for t in trials) == 66, "public points")
    t = trials[2]
    data = t["witnesses"]["settings"]
    check(t["spectrum"]["purity"] == F(433, 4913), "q=17 purity")
    check(data["row_binary_pair"]["mean"] == special17()["mean"], "exact two-test LP")
    projector = price(t["spectrum"]["top"], 1-TV)
    check(projector["mean"] == F(4711, 1000), "preflight mismatch")
    net = network_receipt()
    trace = net["calendar"]
    calendar_bounds = {}
    for key, value in data.items():
        h = value["mean"]
        T, tau, slots = trace["T"], trace["latency"], trace["slots"]
        a = endpoint(T, h, slots)
        b = endpoint(T, h, [t+tau for t in slots])
        calendar_bounds[key] = dict(A=a, B=b, flight=tau*h, total=a+b+tau*h)
    check(calendar_bounds["row_binary_pair"] == trace["expected"], "calendar")
    return dict(pinned_parent=BASE, recovery=RECOVERY, qpu_seconds=0, tv=TV,
                mirror_gap_interval=gap_bracket(), toys=trials,
                ideal_binary_order17=special17(), projector_control17=projector,
                calendar_bounds17=calendar_bounds, networks=net,
                bell_reference=dict(fixed_marginal=[F(1, 2)]*2,
                                    quantum_mean=price([F(1, 2), F(1)], 1-2*TV)["mean"]))


def encoded(report):
    return (json.dumps(report, default=str, sort_keys=True, indent=2)+"\n").encode()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="regenerate the local receipt")
    args = parser.parse_args()
    raw = encoded(audit())
    path = HERE / "receipt.json"
    if args.write:
        path.write_bytes(raw)
    check(raw == path.read_bytes(), "receipt differs from exact replay")
    print("PASS TGB-15", sha256(raw).hexdigest())
