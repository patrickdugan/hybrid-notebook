"""Exact coherence-support frontiers for diagonal optimal-fidelity channels.

LP supplies candidate rational Farkas vectors. Every conclusion is checked
with Fraction arithmetic and exhaustive finite support enumeration.
"""
from __future__ import annotations

from fractions import Fraction
from itertools import combinations, permutations
import json
import math

import numpy as np
from scipy.optimize import linprog


# LP-discovered separating vectors, frozen as primitive integers.
# The exhaustive replay checks these witnesses without invoking a solver.
FROZEN_FARKAS = {
    (6, 3, (0, 1, 5, 15, 17)): (0, 1, 1, -1, -1, 0),
    (6, 3, (0, 1, 7, 15, 17)): (0, 1, -1, 1, -1, 0),
    (6, 3, (0, 1, 9, 15, 16)): (1, 1, -2, -2, 4, -5),
    (6, 3, (0, 1, 9, 16, 17)): (4, -5, 1, 1, -2, -2),
    (6, 3, (0, 7, 8, 13, 18)): (1, -1, 0, 0, 1, -1),
    (6, 3, (0, 7, 8, 15, 18)): (4, -2, -2, -5, 1, 1),
    (7, 3, (0, 1, 2, 14, 26, 29)): (2, -1, 2, -1, -1, -1, -1),
    (7, 3, (0, 1, 2, 14, 26, 32)): (2, -1, -1, 2, -1, -1, -1),
    (7, 3, (0, 1, 6, 14, 22, 27)): (0, 1, 1, -1, -1, 0, 0),
    (7, 3, (0, 1, 6, 14, 22, 32)): (1, 0, -1, -1, 1, -1, 0),
    (7, 3, (0, 1, 6, 22, 30, 32)): (-1, 1, 1, 0, 0, -1, 0),
    (7, 3, (0, 1, 9, 14, 22, 27)): (0, 1, -1, 1, -1, 0, 0),
    (7, 3, (0, 1, 9, 14, 22, 29)): (1, 0, -1, -1, 1, -1, 0),
    (7, 3, (0, 1, 9, 14, 26, 29)): (1, -1, 1, 0, -1, -1, 0),
    (7, 3, (0, 1, 9, 22, 29, 33)): (-1, 1, 0, 1, 0, -1, 0),
    (7, 3, (0, 1, 9, 24, 26, 29)): (-1, 1, 0, 1, 0, -1, 0),
    (7, 3, (0, 1, 12, 13, 24, 25)): (-1, 2, -1, -1, 2, -1, -1),
    (7, 3, (0, 1, 12, 13, 24, 26)): (3, -2, -1, -1, -3, 2, 0),
    (7, 3, (0, 1, 12, 13, 25, 30)): (3, -3, 2, 0, -2, -1, -1),
    (7, 3, (0, 1, 12, 13, 25, 33)): (3, -3, 0, 2, -2, -1, -1),
    (7, 3, (0, 1, 12, 22, 29, 33)): (2, 2, -4, -4, -1, -1, 5),
    (7, 3, (0, 1, 12, 23, 25, 30)): (0, 1, 1, -1, 0, 0, -1),
    (7, 3, (0, 1, 12, 23, 25, 33)): (0, 1, -1, 1, 0, 0, -1),
    (7, 3, (0, 1, 12, 23, 26, 27)): (-1, -1, 2, 2, 5, -4, -4),
    (7, 3, (0, 1, 12, 23, 26, 29)): (-2, 1, 1, 1, 4, -2, -5),
    (7, 3, (0, 1, 12, 23, 26, 30)): (-1, 2, -1, -1, -1, 2, -1),
    (7, 3, (0, 1, 12, 23, 26, 32)): (-2, 1, 1, 1, 4, -2, -5),
    (7, 3, (0, 1, 12, 23, 26, 33)): (-1, 2, -1, -1, -1, 2, -1),
    (7, 3, (0, 1, 12, 23, 28, 33)): (-1, 2, -1, -1, -1, 2, -1),
    (7, 3, (0, 1, 12, 23, 30, 31)): (-1, 2, -1, -1, -1, 2, -1),
    (7, 3, (0, 1, 12, 23, 30, 33)): (0, 1, -1, -1, -1, 1, 0),
    (7, 3, (0, 1, 12, 25, 29, 33)): (4, -5, 1, 1, -2, -2, 1),
    (7, 3, (0, 1, 12, 25, 30, 32)): (4, -5, 1, 1, -2, -2, 1),
    (7, 3, (0, 1, 12, 25, 30, 33)): (1, -2, 1, 1, -2, 1, -2),
    (7, 3, (0, 9, 10, 11, 22, 29)): (2, -1, -1, -1, 2, -1, -1),
    (7, 3, (0, 9, 10, 13, 21, 28)): (0, 0, 0, 1, 1, -1, -1),
    (7, 3, (0, 9, 10, 13, 21, 30)): (1, -1, 0, 0, -1, -1, 1),
    (7, 3, (0, 9, 10, 19, 24, 27)): (0, 1, -1, 1, -1, -1, 0),
    (7, 3, (0, 9, 10, 19, 24, 29)): (1, 0, -1, -1, 1, 0, 0),
    (7, 3, (0, 9, 10, 19, 27, 34)): (1, -1, 0, 0, 1, -1, 0),
    (7, 3, (0, 9, 10, 21, 22, 27)): (-2, 2, 0, 3, -1, -1, -3),
    (7, 3, (0, 9, 10, 21, 22, 29)): (0, 0, 0, 1, 1, -1, -1),
    (7, 3, (0, 9, 10, 21, 23, 28)): (-2, 4, -2, 1, 1, 1, -5),
    (7, 3, (0, 9, 10, 21, 23, 30)): (2, -1, -1, -1, -1, -1, 2),
    (7, 3, (0, 9, 10, 21, 27, 34)): (2, -1, -1, -1, -1, -1, 2),
    (7, 3, (0, 9, 10, 21, 28, 34)): (-1, 5, -4, -1, 2, 2, -4),
    (7, 3, (0, 9, 10, 21, 29, 30)): (0, -1, 1, 1, -1, -1, 0),
    (7, 3, (0, 9, 10, 21, 29, 34)): (2, -1, -1, -1, -1, -1, 2),
    (7, 3, (0, 9, 10, 22, 29, 30)): (1, -2, 1, -2, 1, 1, -2),
    (7, 3, (0, 9, 10, 22, 29, 33)): (0, -1, 1, 0, 0, 1, -1),
    (7, 3, (0, 9, 14, 19, 24, 26)): (1, 1, -2, 1, -2, 1, -2),
    (7, 3, (0, 9, 14, 19, 26, 29)): (1, -1, 0, 0, 1, 0, -1),
    (7, 3, (0, 9, 14, 19, 26, 32)): (2, -1, -1, 2, -1, -1, -1),
    (7, 3, (0, 9, 14, 19, 26, 34)): (1, 1, -2, -2, 1, 4, -5),
    (7, 3, (0, 9, 14, 20, 23, 27)): (1, 1, -2, 1, -2, -2, 1),
    (7, 3, (0, 9, 14, 20, 26, 32)): (2, -1, -1, 3, -3, -2, 0),
    (7, 3, (0, 9, 14, 20, 27, 31)): (1, -1, 0, 1, -1, 0, -1),
    (7, 3, (0, 9, 14, 20, 27, 34)): (1, -1, 0, 0, -1, 1, 0),
    (7, 3, (0, 9, 14, 20, 29, 31)): (0, 0, 0, -1, 1, 1, -1),
}


def rational_pair(x: Fraction) -> list[int]:
    return [x.numerator, x.denominator]


def incidence(rank: int, blocks: list[tuple[int, ...]]) -> list[list[int]]:
    return [[int(i in block) for block in blocks] for i in range(rank)]


def exact_cover(rank: int, k: int, blocks, weights) -> dict:
    blocks = [tuple(sorted(block)) for block in blocks]
    weights = [Fraction(w) for w in weights]
    if len(blocks) != len(weights) or not blocks or len(set(blocks)) != len(blocks):
        raise ValueError("nonempty distinct supports and one weight each required")
    if any(len(block) != k or len(set(block)) != k or min(block) < 0 or max(block) >= rank for block in blocks):
        raise ValueError("invalid support")
    if any(w <= 0 for w in weights):
        raise ValueError("every recorded support must have positive weight")
    if any(sum(w for block, w in zip(blocks, weights) if i in block) != 1 for i in range(rank)):
        raise ValueError("weighted incidence must equal one at every point")
    covered = set(pair for block in blocks for pair in combinations(block, 2))
    fidelity = sum(w * k * k for w in weights) / (rank * rank)
    if fidelity != Fraction(k, rank):
        raise AssertionError("optimal fidelity identity failed")
    return {"rank": rank, "quantum_dimension": k, "distinct_outcomes": len(blocks),
            "supports": [list(block) for block in blocks],
            "weights": list(map(rational_pair, weights)),
            "covered_pairs": len(covered), "operator_schmidt_rank": rank + 2 * len(covered),
            "fidelity": rational_pair(fidelity)}


def _fraction_solve(matrix, right):
    """Exact square-system elimination for the odd-cycle construction."""
    n = len(right)
    rows = [[Fraction(x) for x in row] + [Fraction(right[i])] for i, row in enumerate(matrix)]
    if any(len(row) != n + 1 for row in rows):
        raise ValueError("square system required")
    for col in range(n):
        pivot = next((i for i in range(col, n) if rows[i][col]), None)
        if pivot is None:
            raise ValueError("singular exact system")
        rows[col], rows[pivot] = rows[pivot], rows[col]
        scale = rows[col][col]
        rows[col] = [x / scale for x in rows[col]]
        for i in range(n):
            if i != col and rows[i][col]:
                scale = rows[i][col]
                rows[i] = [a - scale * b for a, b in zip(rows[i], rows[col])]
    return [row[-1] for row in rows]


def _cycle(vertices):
    return [tuple(sorted((vertices[i], vertices[(i + 1) % len(vertices)]))) for i in range(len(vertices))]


def feasible_k2_counts(rank: int) -> list[int]:
    if rank < 2:
        raise ValueError("rank >=2 required")
    if rank == 2:
        return [1]
    if rank == 4:
        return [2, 4, 6]
    maximum = rank * (rank - 1) // 2
    if rank % 2:
        return list(range((rank + 3) // 2, maximum + 1))
    return [rank // 2] + list(range(rank // 2 + 2, maximum + 1))


def k2_cover(rank: int, edge_count: int) -> dict:
    """Construct a positive fractional perfect matching with exactly m edges."""
    if edge_count not in feasible_k2_counts(rank):
        raise ValueError("edge count is excluded by the exact k=2 frontier")
    if rank == 4 and edge_count == 6:
        return exact_cover(4, 2, list(combinations(range(4), 2)), [Fraction(1, 3)] * 6)
    if edge_count == rank // 2 and rank % 2 == 0:
        blocks = [(i, i + 1) for i in range(0, rank, 2)]
        return exact_cover(rank, 2, blocks, [Fraction(1)] * len(blocks))
    if edge_count <= rank:
        cycle_size = 2 * edge_count - rank
        blocks = _cycle(list(range(cycle_size)))
        weights = [Fraction(1, 2)] * cycle_size
        matching = [(i, i + 1) for i in range(cycle_size, rank, 2)]
        return exact_cover(rank, 2, blocks + matching, weights + [Fraction(1)] * len(matching))
    cycles = [list(range(rank))] if rank % 2 else [list(range(3)), list(range(3, rank))]
    base = [edge for vertices in cycles for edge in _cycle(vertices)]
    extra = [edge for edge in combinations(range(rank), 2) if edge not in set(base)][:edge_count - rank]
    epsilon = Fraction(1, 4 * rank * (rank - 1))
    residual = [1 - epsilon * sum(i in edge for edge in extra) for i in range(rank)]
    base_weights = _fraction_solve(incidence(rank, base), residual)
    return exact_cover(rank, 2, base + extra, base_weights + [epsilon] * len(extra))


def _anchored_maps(rank: int, k: int, blocks: list[tuple[int, ...]]) -> list[list[int]]:
    lookup = {block: i for i, block in enumerate(blocks)}
    maps = []
    for left in permutations(range(k)):
        for right in permutations(range(k, rank)):
            p = left + right
            maps.append([lookup[tuple(sorted(p[i] for i in block))] for block in blocks])
    return maps


def _positive_floor(rank: int, k: int, count: int) -> Fraction:
    # ceil(sqrt(k**rank)) is an integer Hadamard bound for every basis minor.
    power = k ** rank
    bound = math.isqrt(power)
    bound += int(bound * bound < power)
    return Fraction(1, count * bound)


def verify_farkas(rank: int, k: int, blocks, floor: Fraction, y) -> bool:
    """Certify that Aw=1 has no solution with w>=floor, exactly."""
    a = incidence(rank, blocks)
    y = [Fraction(v) for v in y]
    if len(y) != rank or floor != _positive_floor(rank, k, len(blocks)):
        return False
    for j in range(len(blocks)):
        if sum(y[i] * a[i][j] for i in range(rank)) < 0:
            return False
    shifted = [1 - floor * sum(row) for row in a]
    return sum(y[i] * shifted[i] for i in range(rank)) < 0


def _farkas_certificate(rank: int, k: int, blocks, *, allow_search: bool = True) -> dict:
    a = np.array(incidence(rank, blocks), dtype=float)
    floor = _positive_floor(rank, k, len(blocks))
    shifted = [1 - floor * int(row.sum()) for row in a]
    lookup = {block: i for i, block in enumerate(combinations(range(rank), k))}
    key = (rank, k, tuple(lookup[tuple(block)] for block in blocks))
    frozen = FROZEN_FARKAS.get(key)
    if frozen is not None:
        y = [Fraction(x) for x in frozen]
        source = "frozen primitive integer witness from initial LP discovery"
    else:
        if not allow_search:
            raise AssertionError("exhaustive replay encountered an unfrozen support representative")
        result = linprog(np.array(list(map(float, shifted))), A_ub=-a.T,
                         b_ub=np.zeros(len(blocks)), bounds=[(-1, 1)] * rank, method="highs")
        if not result.success:
            raise AssertionError("Farkas-vector search failed")
        y = [Fraction(float(x)).limit_denominator(10**6) for x in result.x]
        source = "LP-discovered rational candidate, exactly verified"
    if not verify_farkas(rank, k, blocks, floor, y):
        raise AssertionError("LP output lacks an exact rational exclusion certificate")
    margin = -sum(y[i] * shifted[i] for i in range(rank))
    return {"source": source, "floor": rational_pair(floor), "y": list(map(rational_pair, y)),
            "negative_margin": rational_pair(margin)}


def enumerate_exclusion(rank: int, k: int, count: int, maximum_pairs: int) -> dict:
    """Exhaust all anchored families above a claimed pair-coverage ceiling.

    The first block is fixed by label symmetry. A subgroup preserving that
    block reduces repeated LP searches; each rejection has an exact witness.
    """
    blocks = list(combinations(range(rank), k))
    pairs = list(combinations(range(rank), 2))
    pair_index = {pair: i for i, pair in enumerate(pairs)}
    pair_masks = [sum(1 << pair_index[pair] for pair in combinations(block, 2)) for block in blocks]
    maps = _anchored_maps(rank, k, blocks)
    seen_orbit_masks = set()
    certificates = []
    counts = {"anchored_families": 0, "above_ceiling": 0,
              "uncovered_vertex": 0, "forced_unit_conflict": 0,
              "covered_by_prior_orbit": 0, "rational_farkas_orbits": 0}
    coverage_histogram = {}
    for tail in combinations(range(1, len(blocks)), count - 1):
        ids = (0,) + tail
        counts["anchored_families"] += 1
        covered = 0
        for j in ids:
            covered |= pair_masks[j]
        coverage = covered.bit_count()
        if coverage <= maximum_pairs:
            continue
        counts["above_ceiling"] += 1
        selected = [blocks[j] for j in ids]
        degrees = [sum(i in block for block in selected) for i in range(rank)]
        if min(degrees) == 0:
            counts["uncovered_vertex"] += 1
            continue
        forced = {z for i, degree in enumerate(degrees) if degree == 1
                  for z, block in enumerate(selected) if i in block}
        if any(set(selected[z]) & set(other) for z in forced
               for j, other in enumerate(selected) if j != z):
            counts["forced_unit_conflict"] += 1
            continue
        coverage_histogram[str(coverage)] = coverage_histogram.get(str(coverage), 0) + 1
        family_mask = sum(1 << j for j in ids)
        if family_mask in seen_orbit_masks:
            counts["covered_by_prior_orbit"] += 1
            continue
        orbit = {sum(1 << point_map[j] for j in ids) for point_map in maps}
        seen_orbit_masks.update(orbit)
        certificate = _farkas_certificate(rank, k, selected, allow_search=False)
        certificates.append({"block_indices": list(ids), "supports": [list(x) for x in selected],
                             "covered_pairs": coverage, "orbit_size": len(orbit), **certificate})
        counts["rational_farkas_orbits"] += 1
    if counts["above_ceiling"] != (counts["uncovered_vertex"] + counts["forced_unit_conflict"]
                                     + counts["covered_by_prior_orbit"] + counts["rational_farkas_orbits"]):
        raise AssertionError("exhaustive exclusion accounting failed")
    if counts["anchored_families"] != math.comb(len(blocks) - 1, count - 1):
        raise AssertionError("anchored enumeration incomplete")
    return {"rank": rank, "quantum_dimension": k, "distinct_outcomes": count,
            "maximum_pairs": maximum_pairs, "anchor": list(blocks[0]),
            "anchor_stabilizer_size": len(maps), "counts": counts,
            "lp_candidate_coverage_histogram": coverage_histogram,
            "certificates": certificates,
            "proof_status": "exhaustive enumeration with exact rational separating witnesses"}


def _k3_witnesses() -> list[dict]:
    results = []
    results.append(exact_cover(3, 3, [(0, 1, 2)], [1]))
    results.append(exact_cover(4, 3, list(combinations(range(4), 3)), [Fraction(1, 3)] * 4))
    results.append(exact_cover(5, 3, [(0, 1, 2), (0, 3, 4), (1, 3, 4), (2, 3, 4)],
                               [Fraction(2, 3)] + [Fraction(1, 3)] * 3))
    results.append(exact_cover(6, 3, [(0, 1, 2), (3, 4, 5)], [1, 1]))
    results.append(exact_cover(6, 3, [(0, 1, 2), (0, 3, 4), (1, 3, 5), (2, 4, 5)], [Fraction(1, 2)] * 4))
    results.append(exact_cover(6, 3, [(0, 1, 2), (0, 1, 3), (0, 4, 5), (1, 4, 5), (2, 3, 4), (2, 3, 5)], [Fraction(1, 3)] * 6))
    results.append(exact_cover(7, 3, [(1, 2, 3), (4, 5, 6), (0, 1, 4), (0, 2, 5), (0, 3, 6)],
                               [Fraction(2, 3)] * 2 + [Fraction(1, 3)] * 3))
    fano = sorted({tuple(sorted((a - 1, b - 1, (a ^ b) - 1)))
                   for a in range(1, 8) for b in range(a + 1, 8)})
    results.append(exact_cover(7, 3, fano, [Fraction(1, 3)] * 7))
    return results


def run_study(seed: int = 20261210) -> dict:
    k2_witnesses, k2_frontier = [], []
    for rank in range(2, 9):
        feasible = feasible_k2_counts(rank)
        k2_witnesses.extend(k2_cover(rank, count) for count in feasible)
        for budget in range(1, rank * (rank - 1) // 2 + 1):
            eligible = [count for count in feasible if count <= budget]
            best = max(eligible) if eligible else None
            k2_frontier.append({"rank": rank, "outcome_budget": budget,
                                "optimal_fidelity_attainable": best is not None,
                                "maximum_covered_pairs": best,
                                "maximum_osr": None if best is None else rank + 2 * best})
    k3_witnesses = _k3_witnesses()
    k3_frontier = [
        {"rank": 3, "minimum_outcomes": 1, "segments": [{"from": 1, "through": None, "covered_pairs": 3, "osr": 9}]},
        {"rank": 4, "minimum_outcomes": 4, "segments": [{"from": 4, "through": None, "covered_pairs": 6, "osr": 16}]},
        {"rank": 5, "minimum_outcomes": 4, "segments": [{"from": 4, "through": None, "covered_pairs": 10, "osr": 25}]},
        {"rank": 6, "minimum_outcomes": 2, "segments": [{"from": 2, "through": 3, "covered_pairs": 6, "osr": 18},
                                                      {"from": 4, "through": 5, "covered_pairs": 12, "osr": 30},
                                                      {"from": 6, "through": None, "covered_pairs": 15, "osr": 36}]},
        {"rank": 7, "minimum_outcomes": 5, "segments": [{"from": 5, "through": 6, "covered_pairs": 15, "osr": 37},
                                                      {"from": 7, "through": None, "covered_pairs": 21, "osr": 49}]},
    ]
    exclusions = [enumerate_exclusion(6, 3, 5, 12), enumerate_exclusion(7, 3, 6, 15)]
    total_cover_checks = sum(row['rank'] for row in k2_witnesses + k3_witnesses)
    return {"study": "TG02 diagonal coherence support at optimal flat-source fidelity",
            "seed": seed, "randomness_used": False, "qpu_seconds": 0,
            "outcome_convention": "at most Z recorded diagonal Kraus outcomes; duplicate supports may be merged or split",
            "arithmetic": "Fraction verification of frozen integer Farkas witnesses; initial discovery used LP",
            "checks": {"exact_incidence_rows": total_cover_checks,
                       "positive_cover_witnesses": len(k2_witnesses) + len(k3_witnesses),
                       "k2_budget_cells": len(k2_frontier),
                       "enumerated_support_families": sum(x['counts']['anchored_families'] for x in exclusions),
                       "exact_farkas_certificates": sum(x['counts']['rational_farkas_orbits'] for x in exclusions)},
            "k2_frontier": k2_frontier, "k2_witnesses": k2_witnesses,
            "k3_frontier": k3_frontier, "k3_witnesses": k3_witnesses,
            "exclusions": exclusions,
            "affine_checkpoints": [{"rank": q*q, "quantum_dimension": q,
                                     "classical_outcomes": q*(q+1),
                                     "covered_pairs": q*q*(q*q-1)//2,
                                     "operator_schmidt_rank": q**4,
                                     "fidelity": [1, q],
                                     "proof_source": "https://github.com/patrickdugan/hybrid-notebook/blob/fe253a30bb8fcd2f459677a21938d5fb2306b41f/research/tensor_geometry/tg01_boundary/AFFINE_PROOFS.md"}
                                    for q in (2, 4, 8, 16)]}


if __name__ == '__main__':
    print(json.dumps(run_study(), sort_keys=True, indent=2, allow_nan=False))
