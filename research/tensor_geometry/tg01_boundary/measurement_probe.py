"""Physical pair-observable fidelity estimator, CPU-only synthetic experiment.

The model uses ideal independent projective measurements on an unknown density
operator. Each randomized pair measurement has outcomes +1, -1, 0. No quantum
device, credential, or network operation is used. See MEASUREMENT_PROOFS.md.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np


ALPHA = 0.05
THRESHOLD = 0.9
REPS = 96


def design(p):
    p = np.asarray(p, dtype=float)
    if p.ndim != 1 or len(p) < 2 or not np.all(np.isfinite(p)):
        raise ValueError("A finite probability vector of length >=2 is required")
    if np.min(p) <= 0 or abs(p.sum() - 1) > 1e-12:
        raise ValueError("Strictly positive normalized target probabilities required")
    i, j = np.triu_indices(len(p), 1)
    weights = np.sqrt(p[i] * p[j])
    z = float(weights.sum())
    q = weights / z
    incident = np.bincount(i, weights=q, minlength=len(p))
    incident += np.bincount(j, weights=q, minlength=len(p))
    return {"p": p, "i": i, "j": j, "q": q, "z": z,
            "incident": incident, "variance_bound": z * z * float(incident.max())}


def radius(d, n_population, n_pair, alpha=ALPHA):
    """Union of a Hoeffding band and inverted two-sided Bernstein band."""
    if n_population <= 0 or n_pair <= 0 or not 0 < alpha < 1:
        raise ValueError("Positive shot counts and alpha in (0,1) required")
    ell = math.log(4 / alpha)
    pop = float(d["p"].max()) * math.sqrt(ell / (2 * n_population))
    centered_bound = 2 * d["z"]
    linear = centered_bound * ell / (3 * n_pair)
    pair = linear + math.sqrt(linear * linear + 2 * d["variance_bound"] * ell / n_pair)
    return pop, pair


def pair_distribution(d, rho):
    """Marginal outcome law after independently choosing each pair with q."""
    rho = np.asarray(rho, dtype=complex)
    p = d["p"]
    if rho.shape != (len(p), len(p)):
        raise ValueError("Projected density has wrong dimensions")
    if not np.all(np.isfinite(rho)):
        raise ValueError("Projected density must contain finite entries")
    if np.max(np.abs(rho - rho.conj().T)) > 1e-10:
        raise ValueError("Projected density must be Hermitian")
    diagonal = np.diag(rho).real
    if np.linalg.eigvalsh(rho).min() < -1e-10 or diagonal.sum() > 1 + 1e-10:
        raise ValueError("Projected density must be positive with trace <=1")
    i, j, q = d["i"], d["j"], d["q"]
    real_coherence = 2 * rho[i, j].real
    mass = diagonal[i] + diagonal[j]
    plus = float(q @ ((mass + real_coherence) / 2))
    minus = float(q @ ((mass - real_coherence) / 2))
    prob = np.array([plus, minus, 1 - plus - minus])
    if prob.min() < -1e-10:
        raise ValueError("Invalid pair probabilities")
    prob = np.maximum(prob, 0)
    prob /= prob.sum()
    return prob


def fixture(rank, profile, name):
    if profile == "flat":
        a = np.ones(rank)
    elif profile == "ramp":
        a = np.arange(1, rank + 1, dtype=float)
    elif profile == "concentrated":
        a = np.r_[rank, np.ones(rank - 1)]
    else:
        raise ValueError(profile)
    p = a * a / (a @ a)
    b = a[::-1].copy() if name == "reversed" else a.copy()
    if name == "missing_anchor":
        b[0] = 0
    survival = 0.75 if name == "leakage25" else 0 if name == "full_leakage" else 1
    v = b / np.linalg.norm(b)
    if name == "split_flip":
        v[rank // 2:] *= -1
    rho = survival * np.outer(v, v)
    if name == "dephase25":
        rho = 0.75 * rho + 0.25 * np.diag(np.diag(rho))
    return p, rho


def _empty():
    return {k: 0 for k in ("trials", "covered", "accepted", "rejected", "inconclusive",
                           "false_accept", "false_reject", "high_truth", "low_truth",
                           "width_sum")}


def _record(g, lo, hi, truth):
    g["trials"] += 1
    g["covered"] += int(lo - 1e-12 <= truth <= hi + 1e-12)
    high = truth >= THRESHOLD - 1e-12
    g["high_truth"] += int(high)
    g["low_truth"] += int(not high)
    accept = lo >= THRESHOLD
    reject = hi < THRESHOLD
    g["accepted"] += int(accept)
    g["rejected"] += int(reject)
    g["inconclusive"] += int(not accept and not reject)
    g["false_accept"] += int(accept and not high)
    g["false_reject"] += int(reject and high)
    g["width_sum"] += hi - lo


def _finish(g):
    return {**{k: v for k, v in g.items() if k != "width_sum"},
            "mean_width": g["width_sum"] / g["trials"],
            "coverage": g["covered"] / g["trials"]}


def run_study(seed=20261210):
    rng = np.random.default_rng(seed)
    root = Path(__file__).resolve().parents[3]
    historical_path = root / "paper/finite_order_finding/distributed_boundary/finite_shot_receipt.json"
    historical = json.loads(historical_path.read_text())
    old_rows = {(x["R"], x["profile"], x["fixture"], x["shots_per_setting"]): x
                for x in historical["rows"]}
    totals = {str(n): {"pair": _empty(), "projector": _empty()} for n in (128, 512, 2048)}
    rows, raw = [], []
    checks = {"matched_fixtures": 0, "matched_cells": 0, "decomposition_equalities": 0,
              "variance_controls": 0, "random_complex_state_controls": 0}
    errors = []
    # Independent random density matrices include complex off-diagonal entries
    # and arbitrary population drift, with a separate leakage outcome.
    for rank in (2, 3, 4, 8, 16):
        for _ in range(12):
            p = rng.dirichlet(np.ones(rank))
            g = rng.normal(size=(rank, rank)) + 1j * rng.normal(size=(rank, rank))
            rho = g @ g.conj().T
            rho *= rng.uniform(0.05, 1) / np.trace(rho).real
            d = design(p)
            law = pair_distribution(d, rho)
            direct = float((np.sqrt(p) @ rho @ np.sqrt(p)).real)
            decomposed = float(p @ np.diag(rho).real + d["z"] * (law[0] - law[1]))
            errors.append(abs(direct - decomposed))
            assert errors[-1] < 1e-12
            variance = d["z"] ** 2 * (law[0] + law[1] - (law[0] - law[1]) ** 2)
            assert variance <= d["variance_bound"] + 1e-12
            checks["random_complex_state_controls"] += 1
    shots_population = shots_pair = shots_projector = 0
    for rank in (4, 8, 16):
        for profile in ("flat", "ramp", "concentrated"):
            for name in ("ideal", "dephase25", "leakage25", "reversed", "split_flip", "missing_anchor", "full_leakage"):
                p, rho = fixture(rank, profile, name)
                d = design(p)
                truth = float(np.clip(np.sqrt(p) @ rho @ np.sqrt(p), 0, 1))
                diagonal = np.diag(rho)
                pop_law = np.r_[diagonal, max(0, 1 - diagonal.sum())]
                pop_law /= pop_law.sum()
                pair_law = pair_distribution(d, rho)
                decomposition = float(p @ diagonal + d["z"] * (pair_law[0] - pair_law[1]))
                errors.append(abs(truth - decomposition))
                assert errors[-1] < 2e-12
                variance = d["z"] ** 2 * (pair_law[0] + pair_law[1] - (pair_law[0] - pair_law[1]) ** 2)
                assert variance <= d["variance_bound"] + 1e-12
                checks["matched_fixtures"] += 1
                checks["decomposition_equalities"] += 1
                checks["variance_controls"] += 1
                for n in (128, 512, 2048):
                    old = old_rows[(rank, profile, name, n)]
                    assert abs(truth - old["truth"]) < 1e-11
                    checks["matched_cells"] += 1
                    total = rank * n
                    n_pop = total // 8
                    n_pair = total - n_pop
                    h_pop, h_pair = radius(d, n_pop, n_pair)
                    projector_halfwidth = math.sqrt(math.log(2 / ALPHA) / (2 * total))
                    cell = {"pair": _empty(), "projector": _empty()}
                    pop_counts = rng.multinomial(n_pop, pop_law, size=REPS)
                    pair_counts = rng.multinomial(n_pair, pair_law, size=REPS)
                    projector_counts = rng.binomial(total, truth, size=REPS)
                    estimates = pop_counts[:, :-1] @ p / n_pop + d["z"] * (pair_counts[:, 0] - pair_counts[:, 1]) / n_pair
                    for rep in range(REPS):
                        lo, hi = np.clip([estimates[rep] - h_pop - h_pair, estimates[rep] + h_pop + h_pair], 0, 1)
                        plo, phi = np.clip([projector_counts[rep] / total - projector_halfwidth,
                                            projector_counts[rep] / total + projector_halfwidth], 0, 1)
                        for target in (cell, totals[str(n)]):
                            _record(target["pair"], float(lo), float(hi), truth)
                            _record(target["projector"], float(plo), float(phi), truth)
                    key = {"rank": rank, "profile": profile, "fixture": name, "historical_shots_per_setting": n}
                    rows.append({**key, "truth": truth, "total_copies_per_trial": total,
                                 "population_copies": n_pop, "pair_copies": n_pair,
                                 "possible_pair_settings": rank * (rank - 1) // 2,
                                 "pair_variance": variance, "pair_variance_upper": d["variance_bound"],
                                 "population_radius": h_pop, "pair_radius": h_pair,
                                 **{k: _finish(v) for k, v in cell.items()},
                                 "archived_star": old["star"]})
                    raw.append({**key, "population_counts": pop_counts.tolist(),
                                "pair_counts_plus_minus_zero": pair_counts.tolist(),
                                "projector_counts": projector_counts.tolist()})
                    shots_population += n_pop * REPS
                    shots_pair += n_pair * REPS
                    shots_projector += total * REPS
    summary = {n: {**{k: _finish(v) for k, v in groups.items()},
                   "archived_star": historical["summary"][n]["star"]}
               for n, groups in totals.items()}
    return {"scope": "Ideal physical pair POVMs; CPU synthetic i.i.d. copies; all-pairs randomized design; unknown populations and leakage allowed",
            "prior_work": "Importance sampling follows the direct-fidelity-estimation idea; this implementation uses correlated-basis pair observables, not Pauli measurements",
            "seed": seed, "rng": "numpy.default_rng PCG64", "alpha_per_trial": ALPHA,
            "threshold": THRESHOLD, "reps": REPS, "cells": len(rows), "trials": len(rows) * REPS,
            "population_budget_fraction": 0.125, "checks": checks,
            "max_decomposition_error": max(errors),
            "synthetic_copies": {"population": shots_population, "pair": shots_pair,
                                  "total_estimator": shots_population + shots_pair, "projector_comparator": shots_projector},
            "summary": summary, "rows": rows, "raw_counts": raw}


if __name__ == "__main__":
    result = run_study()
    print(json.dumps({k: v for k, v in result.items() if k not in ("raw_counts", "rows")}, indent=2))
