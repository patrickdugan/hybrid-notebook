"""Exact finite-affine-plane instrument with a charged classical transcript.

The point-incidence representation avoids constructing exponential-size dense
bipartite density matrices. See AFFINE_PROOFS.md for both instrument contracts.
"""
from __future__ import annotations

from fractions import Fraction
import json
import math

import numpy as np

# Monic irreducible binary polynomials, represented by coefficient bits.
FIELD_POLYNOMIALS = {2: 0b11, 4: 0b111, 8: 0b1011, 16: 0b10011}
FIELD_POLYNOMIAL_NAMES = {2: "x+1", 4: "x^2+x+1", 8: "x^3+x+1", 16: "x^4+x+1"}


def gf_mul(a: int, b: int, q: int) -> int:
    """Multiply polynomial-basis elements in the specified GF(2^s)."""
    if q not in FIELD_POLYNOMIALS or not (0 <= a < q and 0 <= b < q):
        raise ValueError("unsupported field or element outside its range")
    polynomial = FIELD_POLYNOMIALS[q]
    result = 0
    while b:
        if b & 1:
            result ^= a
        b >>= 1
        a <<= 1
        if a & q:
            a ^= polynomial
    return result


def affine_lines(q: int) -> list[tuple[int, ...]]:
    """All q(q+1) lines on points indexed by x*q+y.

    The first q lines are vertical; the next q groups contain the q intercepts
    for each slope. GF addition is XOR.
    """
    if q not in FIELD_POLYNOMIALS:
        raise ValueError("supported q are 2, 4, 8 and 16")
    lines = [tuple(x * q + y for y in range(q)) for x in range(q)]
    for slope in range(q):
        for intercept in range(q):
            lines.append(tuple(x * q + (gf_mul(slope, x, q) ^ intercept)
                               for x in range(q)))
    return lines


def incidence_matrix(lines: list[tuple[int, ...]], rank: int) -> np.ndarray:
    out = np.zeros((len(lines), rank), dtype=np.int64)
    for z, line in enumerate(lines):
        if len(set(line)) != len(line) or any(i < 0 or i >= rank for i in line):
            raise ValueError("invalid line support")
        out[z, list(line)] = 1
    return out


def _fraction(value: Fraction) -> dict:
    return {"numerator": value.numerator, "denominator": value.denominator}


def _field_checks(q: int) -> dict:
    table = np.array([[gf_mul(a, b, q) for b in range(q)] for a in range(q)])
    counts = {"inverses": 0, "distributivity": 0, "associativity": 0,
              "multiplication_symmetry": 0, "identities": 0}
    for a in range(q):
        if table[a, 0] != 0 or table[a, 1] != a:
            raise AssertionError("field identity failed")
        counts["identities"] += 2
        if a:
            if np.count_nonzero(table[a] == 1) != 1:
                raise AssertionError("nonzero field element lacks a unique inverse")
            counts["inverses"] += 1
        for b in range(q):
            if table[a, b] != table[b, a]:
                raise AssertionError("field multiplication is not commutative")
            counts["multiplication_symmetry"] += 1
            for c in range(q):
                if table[a, b ^ c] != (table[a, b] ^ table[a, c]):
                    raise AssertionError("field distributivity failed")
                if table[table[a, b], c] != table[a, table[b, c]]:
                    raise AssertionError("field associativity failed")
                counts["distributivity"] += 1
                counts["associativity"] += 1
    return counts


def _dense_q2_validation(lines: list[tuple[int, ...]]) -> dict:
    q, rank = 2, 4
    ket = np.zeros(rank * rank)
    ket[::rank + 1] = 1 / math.sqrt(rank)
    rho = np.zeros((rank * rank, rank * rank))
    completeness = np.zeros((rank, rank))
    for line in lines:
        local = np.zeros((rank, rank))
        local[list(line), list(line)] = 1 / math.sqrt(q + 1)
        full = np.kron(np.eye(rank), local)
        branch = full @ ket
        rho += np.outer(branch, branch)
        completeness += local.T @ local
    fidelity = float(ket @ rho @ ket)
    realigned = rho.reshape(rank, rank, rank, rank).transpose(0, 2, 1, 3).reshape(rank * rank, rank * rank)
    singular_values = np.linalg.svd(realigned, compute_uv=False)
    operator_schmidt_rank = int(np.count_nonzero(singular_values > 1e-12))
    expected = np.eye(rank * rank) * (1 / (rank * (q + 1)))
    expected[np.arange(rank) * (rank + 1), np.arange(rank) * (rank + 1)] = 1 / rank
    realignment_error = float(np.max(np.abs(realigned - expected)))
    completeness_error = float(np.max(np.abs(completeness - np.eye(rank))))
    if abs(fidelity - Fraction(1, q)) > 1e-12 or operator_schmidt_rank != rank ** 2:
        raise AssertionError("dense channel validation failed")
    if realignment_error > 1e-12 or completeness_error > 1e-12:
        raise AssertionError("dense channel identities failed")
    return {"rank": rank, "fidelity": fidelity, "operator_schmidt_rank": operator_schmidt_rank,
            "realignment_max_error": realignment_error,
            "completeness_max_error": completeness_error, "checks": 4}


def run_study(seed: int = 20261210) -> dict:
    """Deterministic exact arithmetic; seed retained only for harness compatibility."""
    rows = []
    totals = {"field_inverses": 0, "field_distributivity": 0, "field_associativity": 0,
              "field_multiplication_symmetry": 0, "field_identities": 0,
              "line_sizes": 0, "point_degrees": 0, "ordered_pair_coverage": 0,
              "fraction_trace_preservation": 0, "fraction_branch_probabilities": 0,
              "fraction_fidelity": 0, "diagonal_outcome_lower_bound": 0,
              "parallel_partition": 0, "channel_equivalence": 0, "dense_checks": 0}
    for q in (2, 4, 8, 16):
        rank, k = q * q, q
        field = _field_checks(q)
        for name, count in field.items():
            totals['field_' + name] += count
        lines = affine_lines(q)
        matrix = incidence_matrix(lines, rank)
        line_sizes = matrix.sum(axis=1)
        point_degrees = matrix.sum(axis=0)
        pair_counts = matrix.T @ matrix
        expected = np.ones((rank, rank), dtype=np.int64) + q * np.eye(rank, dtype=np.int64)
        if len(lines) != q * (q + 1) or len(set(lines)) != len(lines):
            raise AssertionError("affine line count/uniqueness failed")
        if not np.all(line_sizes == q) or not np.all(point_degrees == q + 1):
            raise AssertionError("incidence sizes failed")
        if not np.array_equal(pair_counts, expected):
            raise AssertionError("each distinct ordered pair must share exactly one line")
        totals['line_sizes'] += len(lines)
        totals['point_degrees'] += rank
        totals['ordered_pair_coverage'] += rank * (rank - 1)

        squared_scale = Fraction(1, q + 1)
        for degree in point_degrees:
            if int(degree) * squared_scale != 1:
                raise AssertionError("Kraus completeness failed")
            totals['fraction_trace_preservation'] += 1
        probabilities = [Fraction(int(size), rank) * squared_scale for size in line_sizes]
        if any(prob != Fraction(1, len(lines)) for prob in probabilities) or sum(probabilities) != 1:
            raise AssertionError("uniform branch probabilities failed")
        totals['fraction_branch_probabilities'] += len(lines) + 1
        fidelity = Fraction(int(pair_counts.sum()), rank * rank) * squared_scale
        branch_fidelity = Fraction(k, rank)
        if fidelity != branch_fidelity or fidelity != sum(prob * branch_fidelity for prob in probabilities):
            raise AssertionError("assisted fidelity identity failed")
        totals['fraction_fidelity'] += 2
        lower_z = (rank * (rank - 1) + k * (k - 1) - 1) // (k * (k - 1))
        if lower_z != len(lines):
            raise AssertionError("outcome lower bound not attained")
        totals['diagonal_outcome_lower_bound'] += 1

        # A single vertical parallel class partitions all labels into q blocks.
        parallel_matrix = matrix[:q]
        parallel_counts = parallel_matrix.T @ parallel_matrix
        if not np.all(parallel_matrix.sum(axis=0) == 1):
            raise AssertionError("parallel class does not partition the point set")
        parallel_osr = int(np.count_nonzero(parallel_counts))
        parallel_fidelity = Fraction(int(parallel_counts.sum()), rank * rank)
        if parallel_osr != q ** 3 or parallel_fidelity != fidelity:
            raise AssertionError("parallel-class control failed")
        totals['parallel_partition'] += rank + 2

        subset_outcomes = math.comb(rank, k)
        subset_point_incidence = math.comb(rank - 1, k - 1)
        subset_pair_incidence = math.comb(rank - 2, k - 2)
        subset_coherence = Fraction(subset_pair_incidence, subset_point_incidence)
        if subset_coherence != squared_scale:
            raise AssertionError("all-subsets channel differs from affine channel")
        totals['channel_equivalence'] += 1
        rows.append({"q": q, "rank": rank, "quantum_dimension": k,
                     "quantum_qubits": q.bit_length() - 1,
                     "field_polynomial": FIELD_POLYNOMIAL_NAMES[q],
                     "field_polynomial_bits": bin(FIELD_POLYNOMIALS[q]),
                     "kraus_squared_scale": _fraction(squared_scale),
                     "flat_fidelity": _fraction(fidelity),
                     "branch_probability": _fraction(probabilities[0]),
                     "classical_outcomes": len(lines),
                     "classical_fixed_bits": (len(lines) - 1).bit_length(),
                     "classical_entropy_bits": math.log2(len(lines)),
                     "operator_schmidt_rank": rank ** 2,
                     "bipartite_unit_distance_log2_osr": 2 * (rank.bit_length() - 1),
                     "diagonal_outcome_lower_bound": lower_z,
                     "general_outcome_lower_bound_from_osr": (rank * rank + k * k - 1) // (k * k),
                     "parallel_class": {"classical_outcomes": q,
                                        "classical_fixed_bits": q.bit_length() - 1,
                                        "operator_schmidt_rank": parallel_osr,
                                        "flat_fidelity": _fraction(parallel_fidelity)},
                     "all_subsets": {"classical_outcomes_decimal": str(subset_outcomes),
                                     "classical_fixed_bits": (subset_outcomes - 1).bit_length(),
                                     "point_incidence_decimal": str(subset_point_incidence),
                                     "pair_incidence_decimal": str(subset_pair_incidence),
                                     "off_diagonal_coherence": _fraction(subset_coherence)},
                     "incidence_shape": list(matrix.shape),
                     "incidence_identity": "B^T B = q I + J",
                     "field_checks": field})
    dense = _dense_q2_validation(affine_lines(2))
    totals['dense_checks'] = dense['checks']
    return {"study": "TG01 finite affine-plane instrument", "qpu_seconds": 0,
            "seed": seed, "randomness_used": False,
            "arithmetic": "exact binary-field and integer incidence arithmetic; Fraction channel identities; dense q=2 float64 control",
            "checks": totals, "total_checks": sum(totals.values()),
            "rows": rows, "dense_validation": dense}


if __name__ == '__main__':
    print(json.dumps(run_study(), indent=2, sort_keys=True, allow_nan=False))
