"""Physical pair-observable fidelity estimator, CPU-only synthetic experiment.

The model uses ideal independent projective measurements on an unknown density
operator. Each randomized pair measurement has outcomes +1, -1, 0. No quantum
device, credential, or network operation is used. See MEASUREMENT_PROOFS.md.
"""
from __future__ import annotations

import json
import math
from fractions import Fraction
from pathlib import Path

import numpy as np


ALPHA = 0.05
THRESHOLD = 0.9
REPS = 96
PROFILE_IDS = {"flat": 0, "ramp": 1, "concentrated": 2}
FIXTURE_IDS = {"ideal": 0, "dephase25": 1, "leakage25": 2, "reversed": 3,
               "split_flip": 4, "missing_anchor": 5, "full_leakage": 6}
ARM_IDS = {"population": 0, "pair": 1, "projector": 2}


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


def exact_fixture(rank, profile, name):
    """Exact integer-amplitude laws for the archived 63-fixture roster.

    Fractions are converted to binary64 only at the sampling boundary. The
    arbitrary-density implementation above remains an independent control.
    """
    if not isinstance(rank, int) or rank < 2:
        raise ValueError("An integer support rank >=2 is required")
    if profile not in PROFILE_IDS or name not in FIXTURE_IDS:
        raise ValueError("Unknown archived fixture profile or disturbance")
    a = ([1] * rank if profile == "flat" else list(range(1, rank + 1))
         if profile == "ramp" else [rank] + [1] * (rank - 1))
    b = a[::-1] if name == "reversed" else a.copy()
    if name == "missing_anchor":
        b[0] = 0
    if name == "split_flip":
        b[rank // 2:] = [-value for value in b[rank // 2:]]
    a_norm = sum(value * value for value in a)
    b_norm = sum(value * value for value in b)
    pairs = [(i, j) for i in range(rank) for j in range(i + 1, rank)]
    pair_total = sum(a[i] * a[j] for i, j in pairs)
    diagonal_total = sum(x * x * y * y for x, y in zip(a, b))
    overlap_total = sum(x * y for x, y in zip(a, b))
    pair_mass_total = sum(a) * sum(x * y * y for x, y in zip(a, b)) - diagonal_total
    survival = Fraction(3, 4) if name == "leakage25" else Fraction(int(name != "full_leakage"))
    coherence = Fraction(3, 4) if name == "dephase25" else Fraction(1)
    population = tuple(survival * Fraction(value * value, b_norm) for value in b) + (1 - survival,)
    cross = coherence * (overlap_total * overlap_total - diagonal_total)
    pair_law = (survival * (pair_mass_total + cross) / (2 * b_norm * pair_total),
                survival * (pair_mass_total - cross) / (2 * b_norm * pair_total),
                1 - survival * Fraction(pair_mass_total, b_norm * pair_total))
    truth = survival * (coherence * overlap_total * overlap_total
                        + (1 - coherence) * diagonal_total) / (a_norm * b_norm)
    target = tuple(Fraction(value * value, a_norm) for value in a)
    z = Fraction(pair_total, a_norm)
    q = tuple(Fraction(a[i] * a[j], pair_total) for i, j in pairs)
    incident = tuple(Fraction(value * (sum(a) - value), pair_total) for value in a)
    variance_bound = z * z * max(incident)
    variance = z * z * (pair_law[0] + pair_law[1] - (pair_law[0] - pair_law[1]) ** 2)
    d = {"p": np.array(list(map(float, target))),
         "i": np.array([i for i, _ in pairs]), "j": np.array([j for _, j in pairs]),
         "q": np.array(list(map(float, q))), "z": float(z),
         "incident": np.array(list(map(float, incident))), "variance_bound": float(variance_bound)}
    return {"a": a, "b": b, "A": a_norm, "B": b_norm, "Q": pair_total,
            "target": target, "population": population, "pair": pair_law,
            "truth": truth, "z": z, "variance": variance,
            "variance_bound": variance_bound, "design": d}


def cell_stream_ids(seed, rank, profile, name, shots_per_setting, arm):
    """Stable IDs independent of iteration order and every other arm's draws."""
    return [int(seed), int(rank), PROFILE_IDS[profile], FIXTURE_IDS[name],
            int(shots_per_setting), ARM_IDS[arm]]


def sample_arm_counts(seed, rank, profile, name, shots_per_setting, arm,
                      reps=REPS, exact=None):
    """Sample one arm with its own explicitly addressed PCG64 stream."""
    if shots_per_setting <= 0 or reps <= 0:
        raise ValueError("Positive shot and repetition counts required")
    exact = exact_fixture(rank, profile, name) if exact is None else exact
    stream = cell_stream_ids(seed, rank, profile, name, shots_per_setting, arm)
    rng = np.random.Generator(np.random.PCG64(np.random.SeedSequence(stream)))
    total = rank * shots_per_setting
    if arm == "projector":
        return rng.binomial(total, float(exact["truth"]), size=reps)
    copies = total // 8 if arm == "population" else total - total // 8
    # The Fraction laws already sum to one. Renormalization would introduce
    # a new floating-point reduction before the rejection sampler.
    law = np.array([float(value) for value in exact[arm]])
    return rng.multinomial(copies, law, size=reps)


def exact_count_estimates(exact, population_counts, pair_counts, n_population, n_pair):
    """Evaluate each score from integer sufficient counts, rounding once."""
    if len(population_counts) != len(pair_counts):
        raise ValueError("Population and pair arrays must have the same number of trials")
    estimates = []
    for population_row, pair_row in zip(population_counts, pair_counts):
        numerator = sum(int(count) * amplitude * amplitude
                        for count, amplitude in zip(population_row[:-1], exact["a"]))
        pair_numerator = exact["Q"] * (int(pair_row[0]) - int(pair_row[1]))
        score = (Fraction(numerator, exact["A"] * n_population)
                 + Fraction(pair_numerator, exact["A"] * n_pair))
        estimates.append(float(score))
    return np.array(estimates)


def _rational_pair(value):
    return [value.numerator, value.denominator]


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
    rows, raw, exact_laws = [], [], []
    checks = {"matched_fixtures": 0, "matched_cells": 0, "decomposition_equalities": 0,
              "variance_controls": 0, "random_complex_state_controls": 0,
              "exact_probability_normalization": 0, "exact_fidelity_decompositions": 0,
              "exact_law_generic_controls": 0, "integer_score_generic_controls": 0}
    errors, exact_control_errors = [], []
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
                generic_d = design(p)
                generic_truth = float(np.clip(np.sqrt(p) @ rho @ np.sqrt(p), 0, 1))
                diagonal = np.diag(rho)
                generic_pair_law = pair_distribution(generic_d, rho)
                decomposition = float(p @ diagonal + generic_d["z"] * (generic_pair_law[0] - generic_pair_law[1]))
                errors.append(abs(generic_truth - decomposition))
                assert errors[-1] < 2e-12
                exact = exact_fixture(rank, profile, name)
                for law in (exact["target"], exact["population"], exact["pair"]):
                    assert sum(law) == 1 and all(value >= 0 for value in law)
                    checks["exact_probability_normalization"] += 1
                exact_population_mean = sum(weight * mass for weight, mass in zip(exact["target"], exact["population"][:-1]))
                assert exact_population_mean + exact["z"] * (exact["pair"][0] - exact["pair"][1]) == exact["truth"]
                assert 0 <= exact["truth"] <= 1
                checks["exact_fidelity_decompositions"] += 1
                d, truth = exact["design"], float(exact["truth"])
                generic_population = np.r_[diagonal, max(0, 1 - diagonal.sum())]
                controls = [(list(map(float, exact["population"])), generic_population),
                            (list(map(float, exact["pair"])), generic_pair_law),
                            (truth, generic_truth), (d["p"], p),
                            (d["q"], generic_d["q"]), (d["z"], generic_d["z"]),
                            (d["incident"], generic_d["incident"]),
                            (d["variance_bound"], generic_d["variance_bound"])]
                for exact_value, generic_value in controls:
                    error = float(np.max(np.abs(np.asarray(exact_value) - np.asarray(generic_value))))
                    assert error < 2e-12
                    exact_control_errors.append(error)
                    checks["exact_law_generic_controls"] += 1
                variance = float(exact["variance"])
                assert exact["variance"] <= exact["variance_bound"]
                exact_laws.append({"rank": rank, "profile": profile, "fixture": name,
                                   "target_amplitudes": exact["a"], "state_amplitudes": exact["b"],
                                   "population_rationals": list(map(_rational_pair, exact["population"])),
                                   "pair_rationals": list(map(_rational_pair, exact["pair"])),
                                   "truth_rational": _rational_pair(exact["truth"])})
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
                    pop_counts = sample_arm_counts(seed, rank, profile, name, n, "population", exact=exact)
                    pair_counts = sample_arm_counts(seed, rank, profile, name, n, "pair", exact=exact)
                    projector_counts = sample_arm_counts(seed, rank, profile, name, n, "projector", exact=exact)
                    estimates = exact_count_estimates(exact, pop_counts, pair_counts, n_pop, n_pair)
                    generic_estimates = (pop_counts[:, :-1] @ p / n_pop
                                         + generic_d["z"] * (pair_counts[:, 0] - pair_counts[:, 1]) / n_pair)
                    assert np.max(np.abs(estimates - generic_estimates)) < 2e-12
                    checks["integer_score_generic_controls"] += 1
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
                    raw.append({**key, "stream_ids": {arm: cell_stream_ids(seed, rank, profile, name, n, arm)
                                                       for arm in ARM_IDS},
                                "population_counts": pop_counts.tolist(),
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
            "seed": seed, "rng": "numpy.PCG64 with explicit per-cell per-arm SeedSequence IDs",
            "sampling_revision": "rational_laws_and_addressed_streams_v2",
            "stream_scheme": {"entropy_order": ["seed", "rank", "profile_id", "fixture_id", "historical_shots_per_setting", "arm_id"],
                              "profile_ids": PROFILE_IDS, "fixture_ids": FIXTURE_IDS, "arm_ids": ARM_IDS},
            "sampling_probability_scope": "exact fixture rationals converted once to binary64 for NumPy sampling",
            "alpha_per_trial": ALPHA,
            "threshold": THRESHOLD, "reps": REPS, "cells": len(rows), "trials": len(rows) * REPS,
            "population_budget_fraction": 0.125, "checks": checks,
            "max_decomposition_error": max(errors),
            "max_exact_law_generic_error": max(exact_control_errors),
            "synthetic_copies": {"population": shots_population, "pair": shots_pair,
                                  "total_estimator": shots_population + shots_pair, "projector_comparator": shots_projector},
            "summary": summary, "rows": rows, "exact_fixture_laws": exact_laws, "raw_counts": raw}


if __name__ == "__main__":
    result = run_study()
    print(json.dumps({k: v for k, v in result.items() if k not in ("raw_counts", "rows")}, indent=2))
