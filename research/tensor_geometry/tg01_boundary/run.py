#!/usr/bin/env python3
"""Generate or independently replay the TGB-01 CPU research receipts."""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import math
from pathlib import Path
import platform
import sys
import time

import numpy as np
import scipy

import affine_instrument
import graph_witness
import measurement_probe
import memory_channel
import tensor_boundary


HERE = Path(__file__).resolve().parent
BASE = "406bf48446f63b64417d46a8933ffdc20acff831"
SEED = 20261210


def dumps(value):
    return (json.dumps(value, indent=2, sort_keys=True, allow_nan=False) + "\n").encode()


def cross_contracts():
    rows, curves, checks = [], [], 0
    for p, k in (([0.5, 0.25, 0.25], 2), ([0.9, 0.05, 0.05], 2), ([0.2]*5, 3)):
        p = np.asarray(p)
        solution = memory_channel.optimal_assisted_channel(p, k)
        blocks = tensor_boundary.optimal_hard_partition(p, k)
        f_block = tensor_boundary.partition_statistics(p, blocks)["fidelity"]
        c = solution["correlation"]
        f_direct = tensor_boundary.support_fidelity(p, c)
        assert abs(f_direct - solution["fidelity"]) < 1e-10
        checks += 1
        rows.append({"p": p.tolist(), "quantum_dimension": k,
                     "pure_rank_k_approximation": tensor_boundary.optimal_pure_fidelity(p, k),
                     "unassisted_channel": float(np.sort(p)[-k:].sum())**2,
                     "hard_block_channel": f_block, "assisted_channel": solution["fidelity"],
                     "actual_classical_branch_probabilities": solution["branch_probabilities"].tolist()})
    rank = 64
    profiles = {"flat": np.ones(rank) / rank,
                "ramp_amplitudes": np.arange(1, rank+1, dtype=float)**2,
                "concentrated_amplitudes": np.r_[float(rank*rank), np.ones(rank-1)]}
    for name, p in profiles.items():
        p = p / p.sum()
        all_fidelities = [memory_channel.optimal_assisted_fidelity(p, k)["fidelity"]
                          for k in range(1, rank+1)]
        curve = []
        for qubits in range(7):
            k = 2**qubits
            sol = memory_channel.optimal_assisted_channel(p, k)
            kraus = sol["kraus_diagonals"]
            error = float(np.max(np.abs((kraus*kraus).sum(axis=0)-1)))
            f_replay = float(np.sum((kraus @ p)**2))
            assert error < 2e-9 and abs(f_replay-all_fidelities[k-1]) < 2e-9
            checks += 2
            curve.append({"qubits": qubits, "dimension": k,
                          "assisted_fidelity": all_fidelities[k-1],
                          "unassisted_fidelity": float(np.sort(p)[-k:].sum())**2,
                          "best_block_fidelity": tensor_boundary.partition_statistics(
                              p, tensor_boundary.optimal_hard_partition(p, k))["fidelity"],
                          "branch_count": len(kraus), "completeness_error": error})
        minima = []
        for threshold in (0.9, 0.95, 0.99):
            k = next(i+1 for i, f in enumerate(all_fidelities) if f >= threshold-1e-12)
            minima.append({"threshold_squared_fidelity": threshold, "dimension": k,
                           "qubits": math.ceil(math.log2(k)),
                           "fidelity": all_fidelities[k-1],
                           "previous_dimension_fidelity": all_fidelities[k-2] if k > 1 else None})
        curves.append({"rank": rank, "profile": name, "p": p.tolist(),
                       "classical_only_fidelity": float(p @ p), "curve": curve,
                       "minimum_memory": minima})
    p = np.ones(64)/64
    partition = tensor_boundary.partition_correlation(64, [list(range(i,i+8)) for i in range(0,64,8)])
    overlapping = np.eye(64)+(np.ones((64,64))-np.eye(64))*7/63
    same = []
    for name, c in (("eight_disjoint_blocks", partition), ("uniform_over_all_eight_subsets", overlapping)):
        f = tensor_boundary.support_fidelity(p, c)
        osr = tensor_boundary.stipulated_operator_rank(c)
        assert abs(f-0.125) < 1e-12
        checks += 1
        same.append({"instrument": name, "rank": 64, "quantum_dimension": 8,
                     "quantum_qubits": 3, "fidelity": f, "operator_schmidt_rank": osr,
                     "price_per_unit_distance": math.log2(osr),
                     "validation": "correlation matrix and analytical Kraus construction; subset ensemble explicitly enumerated at ranks <=8 in memory study"})
    return {"study": "TGB-01 cross-contract comparisons", "checks": checks,
            "small_examples": rows, "rank64_memory": curves,
            "equal_memory_equal_fidelity_different_tensor_price": same}


def compute():
    tensor = tensor_boundary.run_study(SEED)
    graph = graph_witness.run_study(SEED)
    memory = memory_channel.run_study(SEED)
    affine = affine_instrument.run_study(SEED)
    measurement = measurement_probe.run_study(SEED)
    raw = measurement.pop("raw_counts")
    cross = cross_contracts()
    assertion_count = tensor["total_checks"] + sum(graph["checks"].values()) + memory["total_checks"] + affine["total_checks"] + sum(measurement["checks"].values()) + cross["checks"]
    summary = {"study": "TGB-01 tensor geometry of hybrid boundaries", "base_commit": BASE,
               "seed": SEED, "qpu_seconds": 0, "cpu_assertion_count": assertion_count,
               "tensor_checks": tensor["total_checks"], "graph_checks": sum(graph["checks"].values()),
               "memory_checks": memory["total_checks"], "memory_cases": memory["case_count"],
               "affine_checks": affine["total_checks"], "affine_planes": len(affine["rows"]),
               "dense_channel_replays": memory["dense_replay_count"],
               "measurement_checks": sum(measurement["checks"].values()),
               "cross_contract_checks": cross["checks"],
               "measurement_trials": measurement["trials"],
               "measurement_total_copies": measurement["synthetic_copies"]["total_estimator"],
               "pair_coverage_misses": sum(g["pair"]["trials"]-g["pair"]["covered"] for g in measurement["summary"].values()),
               "pair_false_threshold_decisions": sum(g["pair"]["false_accept"]+g["pair"]["false_reject"] for g in measurement["summary"].values()),
               "largest_budget": measurement["summary"]["2048"],
               "verification": "analytical proofs plus finite float64/complex128 CPU controls; no formal proof-assistant or directed-rounding certification"}
    return {"tensor.json": tensor, "graph.json": graph, "memory.json": memory, "affine.json": affine,
            "measurement.json": measurement, "cross_contracts.json": cross,
            "summary.json": summary}, raw


def compare(expected, actual, location="root"):
    if isinstance(expected, dict):
        if not isinstance(actual, dict) or expected.keys() != actual.keys():
            raise AssertionError(f"key mismatch at {location}")
        for key in expected:
            compare(expected[key], actual[key], location + "/" + key)
    elif isinstance(expected, list):
        if not isinstance(actual, (list, tuple)) or len(expected) != len(actual):
            raise AssertionError(f"list mismatch at {location}")
        for i, (a, b) in enumerate(zip(expected, actual)):
            compare(a, b, location + f"/{i}")
    elif isinstance(expected, float):
        if not isinstance(actual, (int, float)) or not math.isclose(expected, actual, rel_tol=2e-8, abs_tol=2e-10):
            raise AssertionError(f"float mismatch at {location}: {expected} vs {actual}")
    elif expected != actual:
        raise AssertionError(f"value mismatch at {location}: {expected} vs {actual}")


def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--out", type=Path)
    group.add_argument("--verify", type=Path)
    args = parser.parse_args()
    start = time.perf_counter()
    receipts, raw = compute()
    if args.verify:
        for name, value in receipts.items():
            compare(json.loads((args.verify/name).read_text()), value, name)
        with gzip.open(args.verify/"measurement_counts.json.gz", "rt") as f:
            archived = json.load(f)
        if archived != raw:
            raise AssertionError("raw sufficient counts differ from replay")
        status = "verified"
    else:
        args.out.mkdir(parents=True, exist_ok=True)
        for name, value in receipts.items():
            (args.out/name).write_bytes(dumps(value))
        (args.out/"measurement_counts.json.gz").write_bytes(gzip.compress(dumps(raw), mtime=0))
        environment = {"python": platform.python_version(), "numpy": np.__version__,
                       "scipy": scipy.__version__, "system": platform.system(),
                       "machine": platform.machine(), "seed": SEED,
                       "elapsed_seconds": time.perf_counter()-start,
                       "timing_scope": "one full CPU audit; excludes later tests, replays, and repository checks"}
        (args.out/"environment.json").write_bytes(dumps(environment))
        status = "generated"
    print(json.dumps({"status": status, **receipts["summary.json"]}, indent=2))


if __name__ == "__main__":
    main()
