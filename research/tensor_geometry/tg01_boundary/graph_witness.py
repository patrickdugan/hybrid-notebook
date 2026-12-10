"""CPU graph certificates for Gram-state fidelity; no device dependencies.

See GRAPH_PROOFS.md for assumptions and the distinction between observations
of a state and a separately stipulated normalized-coherence oracle.
"""
from __future__ import annotations

import json
import math
from typing import Iterable

import numpy as np
from scipy.optimize import minimize_scalar
from scipy.stats import beta, binom

ATOL = 2e-10


def probability_vector(p: Iterable[float]) -> np.ndarray:
    p = np.asarray(p, dtype=float)
    if p.ndim != 1 or len(p) < 2 or not np.all(np.isfinite(p)):
        raise ValueError("p must be a finite vector of length at least two")
    if np.any(p <= 0) or not np.isclose(p.sum(), 1.0, atol=1e-12, rtol=0):
        raise ValueError("p must be strictly positive and sum to one")
    return p


def check_correlation(c: np.ndarray, n: int) -> np.ndarray:
    c = np.asarray(c, dtype=complex)
    if c.shape != (n, n) or not np.all(np.isfinite(c)):
        raise ValueError("C has invalid shape or nonfinite entries")
    if not np.allclose(c, c.conj().T, atol=ATOL, rtol=0):
        raise ValueError("C must be Hermitian")
    if not np.allclose(np.diag(c), 1, atol=ATOL, rtol=0):
        raise ValueError("C must have unit diagonal")
    if np.linalg.eigvalsh(c)[0] < -ATOL:
        raise ValueError("C must be positive semidefinite")
    return c


def graph_edges(kind: str, n: int) -> list[tuple[int, int]]:
    if n < 2:
        raise ValueError("graph needs at least two vertices")
    if kind == "complete":
        return [(i, j) for i in range(n) for j in range(i + 1, n)]
    if kind == "star":
        return [(0, j) for j in range(1, n)]
    if kind == "path":
        return [(i, i + 1) for i in range(n - 1)]
    if kind == "ring":
        return sorted({tuple(sorted((i, (i + 1) % n))) for i in range(n)})
    if kind == "hypercube":
        if n & (n - 1):
            raise ValueError("hypercube size must be a power of two")
        return [(i, i ^ (1 << k)) for i in range(n)
                for k in range(n.bit_length() - 1) if i < (i ^ (1 << k))]
    raise ValueError(f"unknown graph: {kind}")


def laplacian(n: int, edges: list[tuple[int, int]], weights: Iterable[float]) -> np.ndarray:
    w = np.asarray(weights, dtype=float)
    if w.shape != (len(edges),) or not np.all(np.isfinite(w)) or np.any(w < 0):
        raise ValueError("weights must be finite and nonnegative")
    if len({tuple(sorted(e)) for e in edges}) != len(edges):
        raise ValueError("duplicate undirected edge")
    out = np.zeros((n, n))
    for (i, j), wij in zip(edges, w):
        if i == j or i < 0 or j < 0 or i >= n or j >= n:
            raise ValueError("invalid edge")
        out[i, i] += wij
        out[j, j] += wij
        out[i, j] -= wij
        out[j, i] -= wij
    return out


def generalized_spectrum(p: Iterable[float], edges: list[tuple[int, int]],
                         weights: Iterable[float]) -> tuple[np.ndarray, np.ndarray]:
    p = probability_vector(p)
    inv = 1 / np.sqrt(p)
    b = laplacian(len(p), edges, weights) * inv[:, None] * inv[None, :]
    return np.linalg.eigh(b)


def graph_is_connected(n: int, edges: list[tuple[int, int]], weights: Iterable[float]) -> bool:
    adjacency = [set() for _ in range(n)]
    for (i, j), w in zip(edges, weights):
        if w > 0:
            adjacency[i].add(j)
            adjacency[j].add(i)
    seen, todo = {0}, [0]
    while todo:
        for v in adjacency[todo.pop()]:
            if v not in seen:
                seen.add(v)
                todo.append(v)
    return len(seen) == n


def graph_certificate(p: Iterable[float], c: np.ndarray,
                      edges: list[tuple[int, int]], weights: Iterable[float],
                      *, validate: bool = True) -> dict:
    p = probability_vector(p)
    c = check_correlation(c, len(p)) if validate else np.asarray(c, dtype=complex)
    weights = np.asarray(weights, dtype=float)
    eig, _ = generalized_spectrum(p, edges, weights)
    connected = graph_is_connected(len(p), edges, weights)
    gap = max(0.0, float(eig[1])) if connected else 0.0
    top = max(0.0, float(eig[-1]))
    if connected and gap <= 128 * np.finfo(float).eps * max(1.0, top):
        raise FloatingPointError("positive graph gap unresolved at float64 precision")
    energy = float(sum(w * (1 - c[i, j].real) for (i, j), w in zip(edges, weights)))
    fidelity = float(np.real(p @ c @ p))
    loss_lower = max(0.0, 2 * energy / top) if top > 0 else 0.0
    loss_upper = min(1.0, max(0.0, 2 * energy / gap)) if connected else 1.0
    return {"connected": connected, "lambda2": gap, "lambda_max": top,
            "energy": energy, "fidelity": fidelity,
            "fidelity_lower": 1 - loss_upper, "fidelity_upper": 1 - loss_lower}


def population_certificate(target: Iterable[float], conditional_population: Iterable[float],
                           survival: float, c: np.ndarray,
                           edges: list[tuple[int, int]], weights: Iterable[float]) -> dict:
    """A.3 scale times graph theorem. c/edges index positive-population labels."""
    target = probability_vector(target)
    q = np.asarray(conditional_population, dtype=float)
    if q.shape != target.shape or np.any(q < 0) or not np.all(np.isfinite(q)):
        raise ValueError("invalid conditional population")
    if not np.isclose(q.sum(), 1, atol=1e-12, rtol=0) or not 0 <= survival <= 1:
        raise ValueError("conditional population/survival invalid")
    keep = q > 0
    a = np.sqrt(target[keep] * q[keep])
    h = float(a.sum())
    scale = survival * h * h
    if len(a) == 1:
        check_correlation(c, 1)
        return {"scale": scale, "fidelity": scale,
                "fidelity_lower": scale, "fidelity_upper": scale}
    cert = graph_certificate(a / h, c, edges, weights)
    return {"scale": scale, "fidelity": scale * cert["fidelity"],
            "fidelity_lower": scale * cert["fidelity_lower"],
            "fidelity_upper": scale * cert["fidelity_upper"]}


def optimal_complete(p: Iterable[float], budget: float = 1.0) -> tuple[list, np.ndarray]:
    p = probability_vector(p)
    if not np.isfinite(budget) or budget <= 0:
        raise ValueError("budget must be positive")
    edges = graph_edges("complete", len(p))
    weights = np.array([p[i] * p[j] for i, j in edges])
    weights *= budget / weights.sum()
    return edges, weights


def physical_pair_moments(p: Iterable[float], c: np.ndarray,
                          edges: list[tuple[int, int]], weights: Iterable[float]) -> dict:
    """Single-shot importance estimator for E using Q_ij outcomes +1,-1,0.

    Populations are exact inputs. Pair probability is proportional to
    w_ij/(2 sqrt(p_i p_j)), minimizing the worst-case importance range.
    No gate-count, routing, or preparation cost is assigned.
    """
    p = probability_vector(p)
    c = check_correlation(c, len(p))
    w = np.asarray(weights, dtype=float)
    laplacian(len(p), edges, w)
    terms = np.array([ww / (2 * math.sqrt(p[i] * p[j]))
                      for (i, j), ww in zip(edges, w)])
    amplitude = float(terms.sum())
    if amplitude <= 0:
        raise ValueError("positive measurement budget required")
    sampling = terms / amplitude
    coherence = float(sum(ww * c[i, j].real for (i, j), ww in zip(edges, w)))
    second = amplitude ** 2 * sum(qq * (p[i] + p[j])
                                  for (i, j), qq in zip(edges, sampling))
    return {"range_amplitude": amplitude, "energy_mean": float(w.sum() - coherence),
            "single_shot_variance": max(0.0, float(second - coherence ** 2)),
            "edge_probabilities": sampling.tolist()}


def cp_upper(k: int, n: int, alpha: float = 0.05) -> float:
    if not (0 <= k <= n and n > 0 and 0 < alpha < 1):
        raise ValueError("invalid binomial interval input")
    return 1.0 if k == n else float(beta.ppf(1 - alpha, k + 1, n - k))


def _complex_gram(rng: np.random.Generator, n: int, dim: int) -> np.ndarray:
    v = rng.normal(size=(n, dim)) + 1j * rng.normal(size=(n, dim))
    v /= np.linalg.norm(v, axis=1)[:, None]
    return v @ v.conj().T


def _assert_contains(cert: dict, atol: float = ATOL) -> None:
    if cert["fidelity_lower"] > cert["fidelity"] + atol:
        raise AssertionError(f"invalid lower bound: {cert}")
    if cert["fidelity_upper"] < cert["fidelity"] - atol:
        raise AssertionError(f"invalid upper bound: {cert}")


def uniform_endpoint_mode(kind: str, n: int, mode: str) -> tuple[np.ndarray, float]:
    """Fixed analytical eigenmodes for the uniform power-of-two study graphs.

    Repeated eigenvalues permit LAPACK to return different bases on different
    CPU kernels. Those rotations change finite-amplitude phase corrections.
    These explicit modes define the same physical fixture on every platform.
    """
    if n < 4 or n & (n - 1) or mode not in ("gap", "top"):
        raise ValueError("study modes require a power of two >=4 and gap/top")
    if kind == "star":
        if mode == "gap":
            v = np.zeros(n)
            v[1:3] = [1, -1]
            return v, n / (n - 1)
        return np.r_[n - 1, -np.ones(n - 1)], n * n / (n - 1)
    if kind == "path":
        m = 1 if mode == "gap" else n - 1
        v = np.array([math.cos(math.pi * m * (j + 0.5) / n) for j in range(n)])
        return v, 4 * n / (n - 1) * math.sin(math.pi * m / (2 * n)) ** 2
    if kind == "ring":
        if mode == "gap":
            v = np.array([math.cos(2 * math.pi * j / n) for j in range(n)])
            return v, 4 * math.sin(math.pi / n) ** 2
        return np.array([1 if j % 2 == 0 else -1 for j in range(n)]), 4.0
    if kind == "hypercube":
        dimension = n.bit_length() - 1
        parity = [(j & 1) if mode == "gap" else j.bit_count() % 2 for j in range(n)]
        return np.array([1 - 2 * bit for bit in parity]), 4 / dimension if mode == "gap" else 4.0
    if kind == "complete":
        v = np.zeros(n)
        v[:2] = [1, -1]
        return v, 2 * n / (n - 1)
    raise ValueError(f"unknown graph: {kind}")


def phase_energy_loss(p: Iterable[float], theta: Iterable[float],
                      edges: list[tuple[int, int]], weights: Iterable[float]) -> tuple[float, float]:
    """Evaluate E and 1-F with squared sines, including sub-roundoff phases."""
    p = probability_vector(p)
    theta = np.asarray(theta, dtype=float)
    weights = np.asarray(weights, dtype=float)
    if theta.shape != p.shape or not np.all(np.isfinite(theta)):
        raise ValueError("phase vector has invalid shape or nonfinite entries")
    laplacian(len(p), edges, weights)
    loss = 4 * math.fsum(float(p[i] * p[j]) * math.sin((theta[i] - theta[j]) / 2) ** 2
                         for i in range(len(p)) for j in range(i + 1, len(p)))
    energy = 2 * math.fsum(float(w) * math.sin((theta[i] - theta[j]) / 2) ** 2
                           for (i, j), w in zip(edges, weights))
    return energy, loss


def run_study(seed: int = 20261210) -> dict:
    rng = np.random.default_rng(seed)
    containment_checks, identity_checks, budget_checks = 0, 0, 0
    max_complete_error, min_slack = 0.0, 1.0
    # Genuine complex Gram inputs, independent random p, and rank-one phases.
    for n in (3, 4, 8, 16, 32):
        for case in range(12):
            p = rng.dirichlet(np.full(n, 0.7))
            c = _complex_gram(rng, n, (1, 3, n)[case % 3])
            for kind in ("star", "path", "ring", "complete"):
                edges = graph_edges(kind, n)
                w = rng.uniform(0.1, 2.0, len(edges))
                w /= w.sum()
                cert = graph_certificate(p, c, edges, w)
                _assert_contains(cert)
                containment_checks += 2
                min_slack = min(min_slack, cert["fidelity"] - cert["fidelity_lower"],
                                cert["fidelity_upper"] - cert["fidelity"])
                ceiling = 2 / (1 - float(p @ p))
                if cert["lambda2"] > ceiling + ATOL * max(1, ceiling):
                    raise AssertionError("gap exceeds total-weight optimum")
                budget_checks += 1
            edges, w = optimal_complete(p)
            cert = graph_certificate(p, c, edges, w)
            _assert_contains(cert)
            error = max(abs(cert["fidelity_lower"] - cert["fidelity"]),
                        abs(cert["fidelity_upper"] - cert["fidelity"]))
            max_complete_error = max(max_complete_error, error)
            if error > ATOL:
                raise AssertionError("complete-graph identity failed")
            identity_checks += 1

    graphs = []
    sharpness = []
    for n in (4, 8, 16, 32, 64):
        p = np.full(n, 1 / n)
        for kind in ("star", "path", "ring", "hypercube", "complete"):
            edges = graph_edges(kind, n)
            w = np.full(len(edges), 1 / len(edges))
            eig, _ = generalized_spectrum(p, edges, w)
            gap, top = float(eig[1]), float(eig[-1])
            oracle_factor = 2 / gap
            pair_amplitude = float(sum(ww / (2 * math.sqrt(p[i] * p[j]))
                                       for (i, j), ww in zip(edges, w)))
            graphs.append({"rank": n, "graph": kind, "edges": len(edges),
                           "total_weight": float(w.sum()), "lambda2": gap,
                           "lambda_max": top, "condition": top / gap,
                           "normalized_oracle_error_multiplier": oracle_factor,
                           "physical_pair_error_multiplier": 2 * pair_amplitude / gap})
            for mode, idx in (("gap", 1), ("top", n - 1)):
                v, reference_eigenvalue = uniform_endpoint_mode(kind, n, mode)
                if not math.isclose(float(eig[idx]), reference_eigenvalue, rel_tol=1e-11, abs_tol=1e-12):
                    raise AssertionError("analytical endpoint differs from numerical spectrum")
                residual = laplacian(n, edges, w) @ v - reference_eigenvalue * p * v
                if np.max(np.abs(residual)) > 1e-11:
                    raise AssertionError("fixed endpoint mode is not an eigenvector")
                theta = 1e-3 * v / np.max(np.abs(v))
                energy, loss = phase_energy_loss(p, theta, edges, w)
                ratio = 2 * energy / loss
                relative = abs(ratio - reference_eigenvalue) / reference_eigenvalue
                if relative > 2e-6:
                    raise AssertionError("local sharpness fixture failed")
                sharpness.append({"rank": n, "graph": kind, "mode": mode,
                                  "rayleigh_ratio": float(ratio),
                                  "eigenvalue": reference_eigenvalue, "relative_error": float(relative)})

    # Two disconnected internally coherent components can have zero global fidelity.
    p = np.full(8, 1 / 8)
    phases = np.r_[np.ones(4), -np.ones(4)]
    c = np.outer(phases, phases)
    edges = [(i, i + 1) for i in range(3)] + [(i, i + 1) for i in range(4, 7)]
    disconnected = graph_certificate(p, c, edges, np.full(6, 1 / 6))
    if disconnected["connected"] or abs(disconnected["energy"]) > ATOL or abs(disconnected["fidelity"]) > ATOL:
        raise AssertionError("disconnected counterexample failed")
    _assert_contains(disconnected)

    # Known population drift, leakage and missing target-support levels.
    population_checks = 0
    population_max_direct_error = 0.0
    for n in (4, 8, 16):
        for case in range(12):
            target = rng.dirichlet(np.ones(n))
            q = rng.dirichlet(np.ones(n))
            if case % 3 == 0:
                q[0] = 0
                q /= q.sum()
            keep = q > 0
            m = int(keep.sum())
            c = _complex_gram(rng, m, 3)
            survival = (0.0, 0.25, 0.75, 1.0)[case % 4]
            edges = graph_edges("star", m)
            w = np.full(m - 1, 1 / (m - 1))
            cert = population_certificate(target, q, survival, c, edges, w)
            _assert_contains(cert)
            rho = survival * np.sqrt(q[keep, None] * q[None, keep]) * c
            direct = float(np.real(np.sqrt(target[keep]) @ rho @ np.sqrt(target[keep])))
            error = abs(direct - cert["fidelity"])
            population_max_direct_error = max(population_max_direct_error, error)
            if error > ATOL:
                raise AssertionError("population rescaling failed")
            population_checks += 3

    # A reproducible sparse allocation search. It is a numerical candidate;
    # no interval-certified global optimization claim is made.
    p = np.array([0.5, 0.49, 0.01])
    edges = [(0, 1), (0, 2)]
    gap = lambda x: float(generalized_spectrum(p, edges, [x, 1 - x])[0][1])
    opt = minimize_scalar(lambda x: -gap(x), bounds=(1e-8, 1 - 1e-8),
                          method="bounded", options={"xatol": 1e-13})
    sparse = {"p": p.tolist(), "edges": edges,
              "equal_gap": gap(0.5), "population_proportional_gap": gap(0.98),
              "candidate_weights": [float(opt.x), float(1 - opt.x)],
              "candidate_gap": gap(opt.x),
              "complete_optimum_gap": 2 / (1 - float(p @ p)),
              "optimization_status": "numerical_one_dimensional_candidate"}
    if not opt.success or sparse["candidate_gap"] < max(sparse["equal_gap"], sparse["population_proportional_gap"]):
        raise AssertionError("sparse allocation candidate did not improve baselines")

    # Matched acquisition accounting at one frozen synthetic state.
    n, gamma, shots, alpha = 64, 0.02, 4096, 0.05
    p = np.full(n, 1 / n)
    c = (1 - gamma) * np.ones((n, n)) + gamma * np.eye(n)
    normalized_mean = 1 - gamma
    oracle_variance = 1 - normalized_mean ** 2
    shot_rows = []
    k = np.arange(shots + 1)
    upper = np.r_[beta.ppf(1 - alpha, k[:-1] + 1, shots - k[:-1]), 1.0]
    mass = binom.pmf(k, shots, gamma / 2)
    expected_k = int(round(shots * gamma / 2))
    for kind in ("star", "path", "ring", "hypercube", "complete"):
        edges = graph_edges(kind, n)
        w = np.full(len(edges), 1 / len(edges))
        cert = graph_certificate(p, c, edges, w)
        physical = physical_pair_moments(p, c, edges, w)
        loss_upper = np.minimum(1.0, 4 * upper / cert["lambda2"])
        exact_model_coverage = float(mass[loss_upper >= 1 - cert["fidelity"] - ATOL].sum())
        shot_rows.append({"graph": kind, "fidelity": cert["fidelity"],
                          "exact_information_fidelity_lower": cert["fidelity_lower"],
                          "oracle_illustrative_failures": expected_k,
                          "oracle_fidelity_lower_at_illustrative_count": max(0.0, 1 - 4 * cp_upper(expected_k, shots, alpha) / cert["lambda2"]),
                          "oracle_exact_binomial_coverage": exact_model_coverage,
                          "oracle_single_shot_variance": oracle_variance,
                          "physical_pair_single_shot_variance": physical["single_shot_variance"],
                          "physical_to_oracle_variance_ratio": physical["single_shot_variance"] / oracle_variance,
                          "physical_pair_range_amplitude": physical["range_amplitude"]})
        if exact_model_coverage < 1 - alpha - 1e-10:
            raise AssertionError("model coverage below nominal")
        if abs(physical["energy_mean"] - gamma) > ATOL:
            raise AssertionError("physical importance estimator mean incorrect")

    return {"study": "TG01 graph witness", "seed": seed, "qpu_seconds": 0,
            "arithmetic": "float64/complex128 numerical checks; analytical proofs in GRAPH_PROOFS.md",
            "checks": {"random_bound_containment": containment_checks,
                       "complete_identity": identity_checks,
                       "weight_budget_upper_bound": budget_checks,
                       "near_eigenmode_sharpness": len(sharpness),
                       "population_leakage": population_checks,
                       "disconnected_counterexample": 1,
                       "measurement_model_checks": 2 * len(shot_rows)},
            "max_complete_identity_error": max_complete_error,
            "minimum_random_bound_slack": min_slack,
            "population_max_direct_error": population_max_direct_error,
            "equal_total_weight_graphs": graphs, "local_sharpness": sharpness,
            "disconnected_counterexample": disconnected,
            "sparse_weight_allocation": sparse,
            "shot_model": {"rank": n, "uniform_dephasing_strength": gamma,
                           "total_shots": shots, "alpha": alpha,
                           "oracle": "balanced two-label probes of a fixed Schur channel, or stipulated normalized oracle",
                           "state_measurement": "abstract Q_ij joint observables with outcomes +1,-1,0; exact populations supplied",
                           "illustrative_count_is_sampled": False,
                           "physical_compilation_cost": "unspecified",
                           "results": shot_rows}}


if __name__ == "__main__":
    print(json.dumps(run_study(), indent=2, sort_keys=True, allow_nan=False))
