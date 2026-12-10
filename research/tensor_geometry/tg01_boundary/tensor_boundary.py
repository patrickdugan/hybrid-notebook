"""CPU checks for algebraic tensor prices at a coherent boundary.

All density operators use local bra/ket grouping for operator Schmidt rank.
Exact support counts use the stipulated zeros in a fixture; numerical matrix
rank is a separate diagnostic with an explicit tolerance.
"""

from __future__ import annotations

from collections.abc import Iterator, Sequence
from itertools import combinations
import json
import math

import numpy as np


TOLERANCE = 1e-10


def probabilities(values: Sequence[float]) -> np.ndarray:
    """Return a strictly positive, normalized probability vector."""
    p = np.asarray(values, dtype=float)
    if p.ndim != 1 or len(p) == 0 or not np.all(np.isfinite(p)):
        raise ValueError("probabilities must be a nonempty finite vector")
    if np.any(p <= 0) or abs(float(p.sum()) - 1.0) > TOLERANCE:
        raise ValueError("restrict to positive support and normalize probabilities")
    return p


def correlated_matrix(p: Sequence[float], correlation: np.ndarray) -> np.ndarray:
    """Matrix of rho_C on span{|ii>}, after checking the physical state model."""
    p = probabilities(p)
    c = np.asarray(correlation, dtype=complex)
    if c.shape != (len(p), len(p)) or not np.all(np.isfinite(c)):
        raise ValueError("correlation matrix has the wrong shape or nonfinite entries")
    if not np.allclose(c, c.conj().T, atol=TOLERANCE, rtol=0):
        raise ValueError("correlation matrix must be Hermitian")
    if not np.allclose(np.diag(c), 1, atol=TOLERANCE, rtol=0):
        raise ValueError("correlation diagonal must equal one")
    if float(np.linalg.eigvalsh(c)[0]) < -TOLERANCE:
        raise ValueError("correlation matrix must be positive semidefinite")
    a = np.sqrt(p)
    return a[:, None] * c * a[None, :]


def dense_state(p: Sequence[float], correlation: np.ndarray) -> np.ndarray:
    """Embed a correlated-support matrix into the full bipartite Hilbert space."""
    m = correlated_matrix(p, correlation)
    r = len(m)
    result = np.zeros((r * r, r * r), dtype=complex)
    indices = np.arange(r) * (r + 1)
    result[np.ix_(indices, indices)] = m
    return result


def realign(operator: np.ndarray, dim_a: int, dim_b: int) -> np.ndarray:
    """Rows are (a,a'); columns are (b,b')."""
    operator = np.asarray(operator, dtype=complex)
    if operator.shape != (dim_a * dim_b, dim_a * dim_b):
        raise ValueError("operator dimension disagrees with the bipartition")
    return operator.reshape(dim_a, dim_b, dim_a, dim_b).transpose(0, 2, 1, 3).reshape(
        dim_a * dim_a, dim_b * dim_b
    )


def operator_schmidt_values(p: Sequence[float], correlation: np.ndarray) -> np.ndarray:
    """Exact formula for singular values of the locally grouped density tensor."""
    return np.sort(np.abs(correlated_matrix(p, correlation)).ravel())[::-1]


def stipulated_operator_rank(correlation: np.ndarray) -> int:
    """Count syntactically nonzero entries; this assumes every p_i is positive."""
    return int(np.count_nonzero(np.asarray(correlation)))


def support_fidelity(p: Sequence[float], correlation: np.ndarray) -> float:
    p = probabilities(p)
    correlated_matrix(p, correlation)
    return float(np.real(p @ np.asarray(correlation) @ p))


def optimal_pure_fidelity(p: Sequence[float], schmidt_rank: int) -> float:
    """Best squared overlap of a normalized pure state of the specified rank."""
    p = probabilities(p)
    if not 1 <= schmidt_rank <= len(p):
        raise ValueError("Schmidt rank must lie between one and the support size")
    return float(np.sort(p)[::-1][:schmidt_rank].sum())


def smooth_pure_rank(p: Sequence[float], infidelity: float) -> int:
    p = probabilities(p)
    if not 0 <= infidelity < 1:
        raise ValueError("infidelity must lie in [0,1)")
    cumulative = np.cumsum(np.sort(p)[::-1])
    return min(len(p), int(np.searchsorted(cumulative, 1.0 - infidelity)) + 1)


def optimal_operator_hs_error_squared(
    p: Sequence[float], correlation: np.ndarray, rank: int
) -> float:
    """Unconstrained tensor approximation; Hermiticity and positivity are free."""
    values = operator_schmidt_values(p, correlation)
    if not 0 <= rank <= len(values):
        raise ValueError("operator rank must lie between zero and the squared support size")
    return float(np.dot(values[rank:], values[rank:]))


def partition_correlation(size: int, blocks: Sequence[Sequence[int]]) -> np.ndarray:
    flat = [int(i) for block in blocks for i in block]
    if any(len(block) == 0 for block in blocks) or sorted(flat) != list(range(size)):
        raise ValueError("blocks must form a partition of all labels")
    result = np.zeros((size, size))
    for block in blocks:
        result[np.ix_(block, block)] = 1.0
    return result


def partition_statistics(p: Sequence[float], blocks: Sequence[Sequence[int]]) -> dict:
    p = probabilities(p)
    partition_correlation(len(p), blocks)
    masses = [float(p[list(block)].sum()) for block in blocks]
    return {
        "block_sizes": [len(block) for block in blocks],
        "block_masses": masses,
        "branch_count": len(blocks),
        "max_branch_schmidt_rank": max(map(len, blocks)),
        "operator_schmidt_rank": sum(len(block) ** 2 for block in blocks),
        "fidelity": sum(mass * mass for mass in masses),
    }


def optimal_hard_partition(p: Sequence[float], capacity: int) -> list[list[int]]:
    p = probabilities(p)
    if not 1 <= capacity <= len(p):
        raise ValueError("capacity must lie between one and the support size")
    order = np.argsort(-p, kind="stable").tolist()
    return [order[i : i + capacity] for i in range(0, len(p), capacity)]


def set_partitions(size: int) -> Iterator[list[list[int]]]:
    """Canonical exhaustive enumeration, used only on small independent controls."""
    if size < 1:
        raise ValueError("size must be positive")
    blocks: list[list[int]] = []

    def visit(label: int) -> Iterator[list[list[int]]]:
        if label == size:
            yield [block.copy() for block in blocks]
            return
        for block in blocks:
            block.append(label)
            yield from visit(label + 1)
            block.pop()
        blocks.append([label])
        yield from visit(label + 1)
        blocks.pop()

    yield from visit(0)


def _profiles(size: int, rng: np.random.Generator) -> dict[str, np.ndarray]:
    geometric = np.power(0.63, np.arange(size))
    geometric /= geometric.sum()
    heavy = np.ones(size) if size == 1 else np.array([0.71] + [0.29 / (size - 1)] * (size - 1))
    return {
        "flat": np.ones(size) / size,
        "geometric": geometric,
        "one_heavy": heavy,
        "seeded_dirichlet": rng.dirichlet(np.ones(size)),
    }


def _rounded(value):
    if isinstance(value, dict):
        return {key: _rounded(item) for key, item in value.items()}
    if isinstance(value, (tuple, list)):
        return [_rounded(item) for item in value]
    if isinstance(value, (float, np.floating)):
        return round(float(value), 14)
    if isinstance(value, np.integer):
        return int(value)
    return value


def run_study(seed: int = 20261210) -> dict:
    """Return a deterministic, JSON-serializable receipt; every check raises on failure."""
    rng = np.random.default_rng(seed)
    checks = {"dense_realignment": 0, "partition_optimum": 0, "pure_truncation": 0,
              "partition_identity": 0, "continuity": 0, "counterexamples": 0}
    largest_error = 0.0

    def close(left, right, category: str) -> float:
        nonlocal largest_error
        error = float(np.max(np.abs(np.asarray(left) - np.asarray(right))))
        if error > TOLERANCE:
            raise AssertionError(f"{category} error {error} exceeds {TOLERANCE}")
        largest_error = max(largest_error, error)
        checks[category] += 1
        return error

    realignment_cases = []
    partition_cases = []
    pure_cases = []
    partition_enumeration = []
    for size in range(1, 9):
        all_partitions = list(set_partitions(size))
        partition_enumeration.append({"rank": size, "partition_count": len(all_partitions)})
        profiles = _profiles(size, rng)
        for name, p in profiles.items():
            all_stats = [partition_statistics(p, blocks) for blocks in all_partitions]
            for capacity in range(1, size + 1):
                greedy = partition_statistics(p, optimal_hard_partition(p, capacity))
                admissible = [s for s in all_stats if s["max_branch_schmidt_rank"] <= capacity]
                exhaustive = max(s["fidelity"] for s in admissible)
                close(greedy["fidelity"], exhaustive, "partition_optimum")
                partition_cases.append({"rank": size, "profile": name, "capacity": capacity,
                    "admissible_partitions": len(admissible), "optimal_fidelity": exhaustive,
                    "greedy_operator_rank": greedy["operator_schmidt_rank"],
                    "pure_rank_fidelity": optimal_pure_fidelity(p, capacity)})
                # Enumerate every coordinate support, independently of sorting.
                brute_pure = max(float(p[list(support)].sum())
                                 for support in combinations(range(size), capacity))
                close(optimal_pure_fidelity(p, capacity), brute_pure, "pure_truncation")
                # SVD optimality is a theorem. Check its explicit normalized state.
                chosen = np.argsort(-p)[:capacity]
                amplitude = np.zeros(size)
                amplitude[chosen] = np.sqrt(p[chosen] / brute_pure)
                achieved = float(np.dot(np.sqrt(p), amplitude) ** 2)
                close(achieved, brute_pure, "pure_truncation")
                pure_cases.append({"rank": size, "profile": name, "capacity": capacity,
                                   "optimal_squared_fidelity": brute_pure})
            if name == "flat":
                for stats in all_stats:
                    close(stats["operator_schmidt_rank"], size * size * stats["fidelity"],
                          "partition_identity")
            phases = np.exp(2j * np.pi * np.arange(size) / size)
            vectors = rng.normal(size=(size, 3)) + 1j * rng.normal(size=(size, 3))
            vectors /= np.linalg.norm(vectors, axis=1)[:, None]
            correlations = {
                "coherent": np.ones((size, size)),
                "dephased": np.eye(size),
                "equicorrelated_quarter": 0.75 * np.eye(size) + 0.25 * np.ones((size, size)),
                "phase_rotated": phases[:, None] * phases.conj()[None, :],
                "hard_partition_2": partition_correlation(size, optimal_hard_partition(p, min(2, size))),
                "complex_gram": vectors @ vectors.conj().T,
            }
            for disturbance, c in correlations.items():
                rho = dense_state(p, c)
                reshaped = realign(rho, size, size)
                measured = np.linalg.svd(reshaped, compute_uv=False)
                predicted = operator_schmidt_values(p, c)
                close(measured, predicted, "dense_realignment")
                psi = np.zeros(size * size)
                psi[np.arange(size) * (size + 1)] = np.sqrt(p)
                close(float(np.real(psi @ rho @ psi)), support_fidelity(p, c), "dense_realignment")
                close(float(np.real(np.trace(rho @ rho))), float(np.dot(predicted, predicted)),
                      "dense_realignment")
                numerical_rank = int(np.linalg.matrix_rank(reshaped, tol=TOLERANCE))
                exact_rank = stipulated_operator_rank(c)
                close(numerical_rank, exact_rank, "dense_realignment")
                realignment_cases.append({"rank": size, "profile": name, "disturbance": disturbance,
                    "fidelity": support_fidelity(p, c), "operator_schmidt_rank": exact_rank,
                    "density_rank_at_tolerance": int(np.linalg.matrix_rank(rho, tol=TOLERANCE)),
                    "minimum_nonzero_operator_singular_value": float(predicted[predicted > 0][-1])})

    continuity_cases = []
    for size in (2, 3, 4, 8, 16, 64):
        p = np.ones(size) / size
        for alpha in (0.0, 1e-12, 1e-9, 1e-6, 0.25, 1.0):
            c = (1.0 - alpha) * np.eye(size) + alpha * np.ones((size, size))
            m = correlated_matrix(p, c)
            difference = m - np.diag(p)
            trace_distance = float(np.sum(np.abs(np.linalg.eigvalsh(difference))) / 2)
            expected_distance = alpha * (size - 1) / size
            expected_fidelity = (1 + (size - 1) * alpha) / size
            close(trace_distance, expected_distance, "continuity")
            close(support_fidelity(p, c), expected_fidelity, "continuity")
            close(stipulated_operator_rank(c), size if alpha == 0 else size * size, "continuity")
            singular_values = operator_schmidt_values(p, c)
            expected_hs_error = alpha * alpha * (size - 1) / size
            close(optimal_operator_hs_error_squared(p, c, size), expected_hs_error, "continuity")
            continuity_cases.append({"rank": size, "alpha": alpha,
                "operator_schmidt_rank_stipulated": stipulated_operator_rank(c),
                "operator_rank_threshold_1e_minus_10": int(np.count_nonzero(singular_values > TOLERANCE)),
                "price_per_unit_distance": math.log2(stipulated_operator_rank(c)),
                "target_fidelity": expected_fidelity,
                "trace_distance_from_full_dephasing": trace_distance,
                "rank_R_unconstrained_HS_error_squared": expected_hs_error})

    # An optimal unconstrained entry truncation can fail physical positivity.
    mask = np.array([[1.0, 1.0, 0.0], [1.0, 1.0, 1.0], [0.0, 1.0, 1.0]])
    truncated = mask / 3
    min_eigenvalue = float(np.linalg.eigvalsh(truncated)[0])
    close(min_eigenvalue, (1 - math.sqrt(2)) / 3, "counterexamples")
    close(float(np.sum(np.abs(np.ones((3, 3)) / 3 - truncated) ** 2)), 2 / 9,
          "counterexamples")
    close(optimal_operator_hs_error_squared(np.ones(3) / 3, np.ones((3, 3)), 7), 2 / 9,
          "counterexamples")
    if min_eigenvalue >= 0:
        raise AssertionError("positivity counterexample failed")
    checks["counterexamples"] += 1
    phase_cases = []
    for size in (2, 4, 8, 16, 64):
        p = np.ones(size) / size
        phases = np.array([1.0] * (size // 2) + [-1.0] * (size // 2))
        c = np.outer(phases, phases)
        close(support_fidelity(p, c), 0.0, "counterexamples")
        close(stipulated_operator_rank(c), size * size, "counterexamples")
        phase_cases.append({"rank": size, "target_fidelity": 0.0,
                            "operator_schmidt_rank": size * size,
                            "price_per_unit_distance": 2 * math.log2(size)})

    return _rounded({
        "schema": "tg01_tensor_boundary_v1", "seed": seed, "status": "PASS",
        "arithmetic": "complex128 CPU; analytical support counts use fixture zeros",
        "tolerance": TOLERANCE, "qpu_seconds": 0,
        "checks": checks, "total_checks": sum(checks.values()),
        "largest_absolute_check_error": largest_error,
        "exact_price_scope": "diagonal shared-label tensors with local bra/ket grouping",
        "pure_approximation_scope": "normalized pure state, squared overlap threshold",
        "operator_approximation_scope": "unconstrained tensor Frobenius norm",
        "realignment_cases": realignment_cases,
        "partition_enumeration": partition_enumeration,
        "partition_optima": partition_cases, "pure_optima": pure_cases,
        "continuity_cases": continuity_cases,
        "phase_counterexamples": phase_cases,
        "positivity_counterexample": {"support_size": 3, "operator_rank": 7,
            "optimal_unconstrained_HS_error_squared": 2 / 9,
            "minimum_eigenvalue": min_eigenvalue,
            "decision": "simple optimal tensor truncation is nonphysical"},
    })


if __name__ == "__main__":
    print(json.dumps(run_study(), indent=2, sort_keys=True, allow_nan=False))
