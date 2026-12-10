#!/usr/bin/env python3
"""Generate or replay the finite-transcript CPU study and its exact witnesses."""
from __future__ import annotations

import argparse
from fractions import Fraction
import json
import math
from pathlib import Path
import platform
import time

import numpy as np
import scipy
import sympy

import coherence_frontier
import diagonal_frontier
import fusion_frames
import general_channel


BASE = "fe253a30bb8fcd2f459677a21938d5fb2306b41f"
SEED = 20261210


def json_bytes(value):
    return (json.dumps(value, indent=2, sort_keys=True, allow_nan=False) + "\n").encode()


def integration_checks():
    frames, checks = [], 0
    for frame in fusion_frames.construction_chain():
        channel = fusion_frames.euclidean_channel(frame)
        weights = [float(c) for c in frame["weights"]]
        projectors = [operator / math.sqrt(c) for operator, c in zip(channel["kraus"], weights)]
        protocol = general_channel.projector_resolution_protocol(projectors, weights)
        receipt = general_channel.audit_protocol(protocol, dense=True)
        rank = frame["metric"].rows
        dimension = int(sympy.trace(frame["projectors"][0]))
        assert abs(receipt["squared_entanglement_fidelity"] - dimension/rank) < 2e-10
        assert receipt["actual_outcomes"] == 4
        checks += 2
        frames.append({"name": frame["name"], **receipt})
    return {"scope": "Independent general-channel audit of all exact fusion-frame protocols",
            "checks": checks, "frames": frames}


def compute():
    general = general_channel.run_study(SEED)
    diagonal = diagonal_frontier.run_study(SEED)
    coherence = coherence_frontier.run_study(SEED)
    fusion = fusion_frames.run_study()
    cross = integration_checks()
    rank7 = diagonal["rank7_capacity3_outcomes4"]
    lo, hi = (Fraction(*rank7[key]) for key in ("certified_lower", "certified_upper"))
    summary = {"study": "TGB-02 finite classical transcripts and noncommuting code subspaces",
               "base_commit": BASE, "seed": SEED, "qpu_seconds": 0,
               "general_assertions": general["total_checks"],
               "general_disjoint_cases": general["disjoint_cases"],
               "general_mixed_branch_cases": general["mixed_branch_cases"],
               "fusion_recorded_checks": fusion["checks"],
               "exact_fusion_certificates": len(fusion["certificates"]),
               "dense_high_fidelity_lifts": len(fusion["high_fidelity_lifts"]),
               "diagonal_check_categories": diagonal["checks"],
               "diagonal_recorded_checks": diagonal["total_checks"],
               "coherence_check_categories": coherence["checks"],
               "independent_integration_checks": cross["checks"],
               "rank7_four_outcome_diagonal_fidelity": {"lower": float(lo), "upper": float(hi),
                                                       "gap_from_general_lower_bound": float(Fraction(3,7)-hi)},
               "high_fidelity_example": next(x for x in fusion["high_fidelity_lifts"] if x["source_rank"] == 8),
               "scope": "Written proofs and exact rational certificates with finite floating CPU replays; no proof-assistant formalization or hardware gate-cost claim"}
    high = diagonal["high_fidelity_rank8_capacity4_outcomes4"]
    summary["high_fidelity_diagonal_bracket"] = {key: high[key] for key in (
        "certified_lower", "certified_upper", "gap_below_unlimited_optimum",
        "target_squared_fidelity", "minimum_diagonal_outcomes_at_target")}
    threshold = Fraction(*high["target_squared_fidelity"])
    assert Fraction(*high["certified_upper"]) < threshold
    assert threshold < Fraction(*high["unlimited_fidelity"]["lower"])
    assert threshold < Fraction(*high["five_outcome_threshold_witness"]["fidelity_lower"])
    lift = summary["high_fidelity_example"]
    assert lift["optimal_squared_fidelity"] > float(threshold)
    assert (lift["source_rank"], lift["quantum_dimension"], lift["actual_outcomes"]) == (8, 4, 4)
    assert (lift["head_probability"], lift["each_tail_probability"]) == ("99/100", "1/700")
    summary["finite_error_outcome_comparison"] = {
        "source_probabilities": high["probabilities"], "quantum_dimension": 4,
        "target_squared_fidelity": high["target_squared_fidelity"],
        "general_sufficient_outcomes": 4, "schur_minimum_outcomes": 5,
        "general_minimum_outcomes_at_target": "unresolved",
        "proof": "GENERAL_PROOFS.md Schur reduction and DIAGONAL_PROOFS.md exact support certificates",
        "integration_checks": 6}
    return {"general.json": general, "diagonal.json": diagonal, "coherence.json": coherence,
            "fusion.json": fusion, "integration.json": cross, "summary.json": summary}


def compare(expected, actual, location="root"):
    if isinstance(expected, dict):
        if not isinstance(actual, dict) or expected.keys() != actual.keys():
            raise AssertionError("Key mismatch at " + location)
        for key in expected:
            compare(expected[key], actual[key], location + "/" + key)
    elif isinstance(expected, list):
        if not isinstance(actual, (list, tuple)) or len(expected) != len(actual):
            raise AssertionError("Sequence mismatch at " + location)
        for i, (left, right) in enumerate(zip(expected, actual)):
            compare(left, right, location + f"/{i}")
    elif isinstance(expected, float):
        if not isinstance(actual, (float, int)) or not math.isclose(expected, actual, rel_tol=2e-8, abs_tol=2e-10):
            raise AssertionError(f"Float mismatch at {location}: {expected} vs {actual}")
    elif expected != actual:
        raise AssertionError(f"Value mismatch at {location}: {expected} vs {actual}")


def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--out", type=Path)
    group.add_argument("--verify", type=Path)
    args = parser.parse_args()
    start = time.perf_counter()
    receipts = compute()
    if args.verify:
        for name, value in receipts.items():
            compare(json.loads((args.verify/name).read_text()), value, name)
        status = "verified"
    else:
        args.out.mkdir(parents=True, exist_ok=True)
        for name, value in receipts.items():
            (args.out/name).write_bytes(json_bytes(value))
        environment = {"python": platform.python_version(), "numpy": np.__version__,
                       "scipy": scipy.__version__, "sympy": sympy.__version__,
                       "system": platform.system(), "machine": platform.machine(),
                       "elapsed_seconds": time.perf_counter()-start,
                       "timing_scope": "one complete CPU audit; excludes later replays and unit tests"}
        (args.out/"environment.json").write_bytes(json_bytes(environment))
        status = "generated"
    summary = receipts["summary.json"]
    print(json.dumps({"status": status, "qpu_seconds": 0,
                      "general_assertions": summary["general_assertions"],
                      "fusion_recorded_checks": summary["fusion_recorded_checks"],
                      "diagonal_check_categories": summary["diagonal_check_categories"],
                      "coherence_check_categories": summary["coherence_check_categories"],
                      "rank7_four_outcome_diagonal_fidelity": summary["rank7_four_outcome_diagonal_fidelity"]}, indent=2))


if __name__ == "__main__":
    main()
