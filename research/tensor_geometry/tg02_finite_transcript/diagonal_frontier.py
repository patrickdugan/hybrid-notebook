"""Exact finite-outcome frontiers for diagonal pure-branch instruments.

Each recorded outcome has one diagonal Kraus operator of rank at most k.
Fractions certify completeness and minimum support. Floating optimization
only proposes candidates for a fixed support family; exact rational bounds
certify the resulting interval.
"""
from __future__ import annotations

import bisect
from collections import Counter
from fractions import Fraction as F
import hashlib
import itertools
import json
import math

import numpy as np
from scipy.optimize import minimize


def probabilities(values):
    result = tuple(value if isinstance(value, F) else F(str(value)) for value in values)
    if not result or min(result) <= 0 or sum(result) != 1:
        raise ValueError("Use positive exact rational probabilities summing to one")
    return result


def from_weights(values):
    return probabilities([F(value, sum(values)) for value in values])


def fraction_json(value):
    value = F(value)
    return [value.numerator, value.denominator]


def sqrt_interval(value, digits=18):
    """Exact rational enclosure using integer square roots."""
    value = F(value)
    if value < 0:
        raise ValueError("A square-root radicand must be nonnegative")
    scale = 10 ** digits
    root = math.isqrt((value.numerator * scale * scale) // value.denominator)
    lower = F(root, scale)
    upper = lower if lower * lower == value else F(root + 1, scale)
    return lower, upper


def compare_surd(left, right):
    """Sign of (a+sqrt(b))-(c+sqrt(d)), using only exact rational arithmetic."""
    a, b = map(F, left)
    c, d = map(F, right)
    if min(b, d) < 0:
        raise ValueError("Radicands must be nonnegative")
    delta = a - c
    if delta < 0:
        return -compare_surd(right, left)
    if delta == 0:
        return (b > d) - (b < d)
    if b >= d:
        return 1
    remaining = d - b - delta * delta
    if remaining < 0:
        return 1
    comparison = remaining * remaining - 4 * delta * delta * b
    return (comparison < 0) - (comparison > 0)


def surd_record(value):
    rational, radicand = map(F, value)
    lo, hi = sqrt_interval(radicand)
    return {"rational_part": fraction_json(rational), "radicand": fraction_json(radicand),
            "lower": fraction_json(rational + lo), "upper": fraction_json(rational + hi),
            "approximate": float(rational) + math.sqrt(float(radicand))}


def verify_squared_instrument(rows, rank, capacity):
    if not rows or any(len(row) != rank for row in rows):
        raise ValueError("Squared Kraus diagonals have the wrong dimensions")
    if any(min(row) < 0 or sum(value > 0 for value in row) > capacity for row in rows):
        raise ValueError("A branch violates positivity or the quantum capacity")
    if any(sum(row[i] for row in rows) != 1 for i in range(rank)):
        raise ValueError("The proposed instrument is not exactly trace preserving")
    return True


def instrument_fidelity_interval(p, squared_rows, digits=18):
    p = probabilities(p)
    lower = upper = F(0)
    for row in squared_rows:
        intervals = [sqrt_interval(value, digits) for value in row]
        lo = sum(weight * bounds[0] for weight, bounds in zip(p, intervals))
        hi = sum(weight * bounds[1] for weight, bounds in zip(p, intervals))
        lower += lo * lo
        upper += hi * hi
    return lower, upper


def instrument_record(p, squared_rows, capacity):
    verify_squared_instrument(squared_rows, len(p), capacity)
    lo, hi = instrument_fidelity_interval(p, squared_rows)
    return {"outcomes": len(squared_rows), "capacity": capacity,
            "squared_kraus_diagonals": [[fraction_json(x) for x in row] for row in squared_rows],
            "fidelity_lower": fraction_json(lo), "fidelity_upper": fraction_json(hi)}


def two_outcome_optimum(p, capacity):
    """Global optimum in the stated diagonal class with at most two outcomes."""
    p = probabilities(p)
    rank = len(p)
    if not 1 <= capacity <= rank:
        raise ValueError("Invalid quantum capacity")
    if capacity == rank:
        return {"feasible": True, "value": (F(1), F(0)), "squared_rows": [tuple(F(1) for _ in p)]}
    if 2 * capacity < rank:
        return {"feasible": False, "reason": "two supports cannot cover the source support"}
    order = sorted(range(rank), key=lambda i: (-p[i], i))
    shared_count, exclusive_count = 2 * capacity - rank, rank - capacity
    shared = order[:shared_count]
    first = order[shared_count:shared_count + exclusive_count]
    second = order[shared_count + exclusive_count:]
    h, a, b = (sum(p[i] for i in indices) for indices in (shared, first, second))
    norm = a * a + b * b
    rows = [[F(0)] * rank for _ in range(2)]
    for i in first:
        rows[0][i] = 1
    for i in second:
        rows[1][i] = 1
    for i in shared:
        rows[0][i], rows[1][i] = a * a / norm, b * b / norm
    verify_squared_instrument(rows, rank, capacity)
    return {"feasible": True, "value": (h * h + norm, 4 * h * h * norm),
            "shared": shared, "first_exclusive": first, "second_exclusive": second,
            "squared_rows": rows}


def _all_supports(rank, capacity):
    return [s for size in range(1, capacity + 1) for s in itertools.combinations(range(rank), size)]


def _support_pair_value(p, first, second):
    first, second = set(first), set(second)
    if first | second != set(range(len(p))):
        return None
    h = sum(p[i] for i in first & second)
    a = sum(p[i] for i in first - second)
    b = sum(p[i] for i in second - first)
    norm = a * a + b * b
    return h * h + norm, 4 * h * h * norm


def exhaustive_two_outcomes(p, capacity):
    p = probabilities(p)
    expected = two_outcome_optimum(p, capacity)
    if not expected["feasible"] or capacity == len(p):
        raise ValueError("This exhaustive control uses feasible nonidentity cases")
    considered = covered = ties = 0
    best = None
    for first, second in itertools.combinations(_all_supports(len(p), capacity), 2):
        considered += 1
        value = _support_pair_value(p, first, second)
        if value is None:
            continue
        covered += 1
        assert compare_surd(value, expected["value"]) <= 0
        if best is None or compare_surd(value, best) > 0:
            best, ties = value, 1
        elif compare_surd(value, best) == 0:
            ties += 1
    assert best is not None and compare_surd(best, expected["value"]) == 0
    return {"candidate_support_families": considered, "covering_families": covered,
            "maximizing_families": ties, "exact_optimum": surd_record(best)}


def odd_pair_minimum_feasible(p):
    """Exact optimum for odd R, k=2, Z=(R+1)/2, for arbitrary positive p."""
    p = probabilities(p)
    rank = len(p)
    if rank < 3 or rank % 2 == 0:
        raise ValueError("An odd rank >=3 is required")

    def matching(indices):
        ordered = sorted(indices, key=lambda i: (-p[i], i))
        return [ordered[i:i + 2] for i in range(0, len(ordered), 2)]

    best, best_rows, shape = None, None, None
    # A singleton plus a matching uses R total incidences.
    for singleton in range(rank):
        blocks = [[singleton]] + matching(i for i in range(rank) if i != singleton)
        value = (sum(sum(p[i] for i in block) ** 2 for block in blocks), F(0))
        rows = [[F(int(i in block)) for i in range(rank)] for block in blocks]
        if best is None or compare_surd(value, best) > 0:
            best, best_rows, shape = value, rows, "singleton_and_matching"
    # With R+1 incidences, one vertex has degree two and all others degree one.
    for shared in range(rank):
        for first, second in itertools.combinations([i for i in range(rank) if i != shared], 2):
            blocks = matching(i for i in range(rank) if i not in (shared, first, second))
            norm = p[first] ** 2 + p[second] ** 2
            value = (sum(sum(p[i] for i in block) ** 2 for block in blocks)
                     + p[shared] ** 2 + norm, 4 * p[shared] ** 2 * norm)
            rows = [[F(0)] * rank for _ in range(2)]
            rows[0][first], rows[1][second] = 1, 1
            rows[0][shared], rows[1][shared] = p[first] ** 2 / norm, p[second] ** 2 / norm
            rows += [[F(int(i in block)) for i in range(rank)] for block in blocks]
            if compare_surd(value, best) > 0:
                best, best_rows, shape = value, rows, "path_and_matching"
    verify_squared_instrument(best_rows, rank, 2)
    return {"value": best, "squared_rows": best_rows, "shape": shape,
            "outcome_budget": (rank + 1) // 2}


def exhaustive_odd_pair_boundary(p):
    p = probabilities(p)
    rank = len(p)
    optimum = odd_pair_minimum_feasible(p)
    outcome_count = (rank + 1) // 2
    shapes = Counter()
    candidates = 0
    best = None
    for family in itertools.combinations(_all_supports(rank, 2), outcome_count):
        candidates += 1
        degree = [sum(i in support for support in family) for i in range(rank)]
        if min(degree) == 0:
            continue
        doubled = [i for i, count in enumerate(degree) if count == 2]
        if not doubled:
            assert sorted(map(len, family)) == [1] + [2] * (outcome_count - 1)
            value = (sum(sum(p[i] for i in support) ** 2 for support in family), F(0))
            shapes["singleton_and_matching"] += 1
        else:
            assert len(doubled) == 1 and max(degree) == 2 and all(len(s) == 2 for s in family)
            shared = doubled[0]
            leaves = [next(i for i in support if i != shared) for support in family if shared in support]
            norm = sum(p[i] ** 2 for i in leaves)
            separate = sum(sum(p[i] for i in support) ** 2 for support in family if shared not in support)
            value = (separate + p[shared] ** 2 + norm, 4 * p[shared] ** 2 * norm)
            shapes["path_and_matching"] += 1
        assert compare_surd(value, optimum["value"]) <= 0
        if best is None or compare_surd(value, best) > 0:
            best = value
    assert compare_surd(best, optimum["value"]) == 0
    return {"candidate_support_families": candidates, "covering_shapes": dict(shapes),
            "exact_optimum": surd_record(best)}


def _unique_weights(family, target):
    """Exact RREF; dependent feasible families reduce to a smaller support."""
    columns = len(family)
    matrix = [[F(int(i in support)) for support in family] + [F(target[i])]
              for i in range(len(target))]
    row = 0
    pivots = []
    for column in range(columns):
        pivot = next((j for j in range(row, len(matrix)) if matrix[j][column]), None)
        if pivot is None:
            continue
        matrix[row], matrix[pivot] = matrix[pivot], matrix[row]
        coefficient = matrix[row][column]
        matrix[row] = [value / coefficient for value in matrix[row]]
        for j in range(len(matrix)):
            if j != row and matrix[j][column]:
                coefficient = matrix[j][column]
                matrix[j] = [a - coefficient * b for a, b in zip(matrix[j], matrix[row])]
        pivots.append(column)
        row += 1
    if any(all(value == 0 for value in line[:-1]) and line[-1] != 0 for line in matrix):
        return "inconsistent", None
    if len(pivots) < columns:
        return "dependent_reducible", None
    weights = [F(0)] * columns
    for j, column in enumerate(pivots):
        weights[column] = matrix[j][-1]
    if min(weights) <= 0:
        return "nonpositive", None
    return "positive", tuple(weights)


def verify_vertex_distribution(target, cardinality, distribution):
    target = tuple(map(F, target))
    if not target or min(target) < 0 or max(target) > 1 or sum(target) != cardinality:
        raise ValueError("Invalid hypersimplex target")
    if sum(weight for _, weight in distribution) != 1:
        raise ValueError("Vertex weights must sum to one")
    if any(weight <= 0 or len(support) != cardinality or len(set(support)) != cardinality
           for support, weight in distribution):
        raise ValueError("A vertex or its weight is invalid")
    if any(sum(weight for support, weight in distribution if i in support) != target[i]
           for i in range(len(target))):
        raise ValueError("Exact inclusion marginals disagree")
    return True


def systematic_distribution(target, cardinality):
    target = tuple(map(F, target))
    if min(target) < 0 or max(target) > 1 or sum(target) != cardinality:
        raise ValueError("Target must belong to the stated hypersimplex")
    cumulative = list(itertools.accumulate(target))
    boundaries = sorted({F(0), F(1)} | {value - value.numerator // value.denominator for value in cumulative})
    result = {}
    for left, right in zip(boundaries[:-1], boundaries[1:]):
        offset = (left + right) / 2
        subset = tuple(bisect.bisect_right(cumulative, offset + j) for j in range(cardinality))
        result[subset] = result.get(subset, F(0)) + right - left
    distribution = sorted(result.items())
    verify_vertex_distribution(target, cardinality, distribution)
    return distribution


def minimum_vertex_count(target, cardinality, hint=None, max_candidates=250000):
    """Exact minimal support, with exhaustive lower levels and optional symmetry."""
    target = tuple(map(F, target))
    witness = systematic_distribution(target, cardinality) if hint is None else hint
    verify_vertex_distribution(target, cardinality, witness)
    mandatory = tuple(i for i, value in enumerate(target) if value == 1)
    fractional = tuple(i for i, value in enumerate(target) if 0 < value < 1)
    slots = cardinality - len(mandatory)
    vertices = [tuple(sorted(mandatory + subset)) for subset in itertools.combinations(fractional, slots)]
    symmetry = len(set(target)) == 1 and 0 < target[0] < 1
    positive_labels = {i for i, value in enumerate(target) if value > 0}
    levels, examined = [], 0
    digest = hashlib.sha256()
    for count in range(1, len(witness)):
        families = ((0,) + rest for rest in itertools.combinations(range(1, len(vertices)), count - 1)) if symmetry else itertools.combinations(range(len(vertices)), count)
        reasons = Counter()
        found = None
        for indices in families:
            examined += 1
            if examined > max_candidates:
                raise RuntimeError("Exact candidate limit reached; no minimum claim produced")
            family = [vertices[i] for i in indices]
            if set().union(*map(set, family)) != positive_labels:
                status, weights = "uncovered_label", None
            else:
                status, weights = _unique_weights(family, target)
            reasons[status] += 1
            digest.update((str(indices) + ":" + status + "\n").encode())
            if status == "positive":
                found = list(zip(family, weights))
                break
        levels.append({"outcomes": count, "exhausted": found is None,
                       "candidate_count": sum(reasons.values()), "decisions": dict(reasons)})
        if found is not None:
            witness = found
            break
    verify_vertex_distribution(target, cardinality, witness)
    return {"minimum_outcomes": len(witness), "witness": witness, "levels": levels,
            "candidates_examined": examined, "decision_sha256": digest.hexdigest(),
            "uniform_first_vertex_symmetry": symmetry, "vertex_count": len(vertices)}


def flat_hint(rank, capacity):
    if rank % capacity == 0:
        return [(tuple(range(i, i + capacity)), F(capacity, rank)) for i in range(0, rank, capacity)]
    if capacity == 2 and rank % 2:
        return [((0, 1), F(1, rank)), ((0, 2), F(1, rank)), ((1, 2), F(1, rank))] + [
            ((i, i + 1), F(2, rank)) for i in range(3, rank, 2)]
    if rank - capacity in (1, 2):
        complement = flat_hint(rank, rank - capacity)
        return [(tuple(i for i in range(rank) if i not in support), weight) for support, weight in complement]
    if (rank, capacity) == (7, 3):
        return [((0, 1, 2), F(3, 7))] + [(subset, F(1, 7)) for subset in itertools.combinations(range(3, 7), 3)]
    return None


def source_minimum_outcomes(p, capacity, max_candidates=250000):
    p = probabilities(p)
    rank = len(p)
    if not 1 <= capacity <= rank:
        raise ValueError("Invalid quantum capacity")
    order = sorted(range(rank), key=lambda i: (-p[i], i))
    sorted_p = [p[i] for i in order]
    if capacity == rank:
        return {"head_count": rank, "minimum_outcomes": 1,
                "optimal_fidelity": surd_record((1, 0)),
                "instrument": instrument_record(p, [[F(1)] * rank], capacity), "search": None}
    for head_count in range(capacity):
        slots = capacity - head_count
        threshold_squared = sum(value * value for value in sorted_p[head_count:]) / slots
        if sorted_p[head_count] ** 2 <= threshold_squared:
            break
    target = tuple(value * value / threshold_squared for value in sorted_p[head_count:])
    hint = flat_hint(rank, capacity) if len(set(p)) == 1 else None
    search = minimum_vertex_count(target, slots, hint, max_candidates)
    rows = []
    for subset, weight in search["witness"]:
        row_sorted = [weight] * head_count + [F(0)] * (rank - head_count)
        for tail_index in subset:
            row_sorted[head_count + tail_index] = weight / target[tail_index]
        row = [F(0)] * rank
        for sorted_index, original_index in enumerate(order):
            row[original_index] = row_sorted[sorted_index]
        rows.append(row)
    head_mass = sum(sorted_p[:head_count])
    value = (head_mass * head_mass + slots * slots * threshold_squared,
             4 * head_mass * head_mass * slots * slots * threshold_squared)
    search_record = {**{key: value for key, value in search.items() if key != "witness"},
                     "witness": [{"subset": list(support), "weight": fraction_json(weight)}
                                 for support, weight in search["witness"]]}
    return {"head_count": head_count, "sort_order": order,
            "threshold_squared": fraction_json(threshold_squared),
            "tail_inclusion": list(map(fraction_json, target)),
            "minimum_outcomes": search["minimum_outcomes"], "optimal_fidelity": surd_record(value),
            "instrument": instrument_record(p, rows, capacity), "search": search_record}


def fixed_support_certificate(p, supports, grid=1000000):
    """Numerical candidate search with exact primal/dual certificate bounds.

    The certificate remains valid regardless of optimizer status. The interval
    concerns this support family; it does not search other families.
    """
    p = probabilities(p)
    rank = len(p)
    supports = [tuple(sorted(set(s))) for s in supports]
    if not supports or set().union(*map(set, supports)) != set(range(rank)):
        raise ValueError("Support family must cover every source label")
    pf = np.array(list(map(float, p)))
    incidence = np.array([[int(i in support) for support in supports] for i in range(rank)], dtype=float)
    initial = np.ones(len(supports)) / len(supports)

    def objective(weights):
        roots = np.sqrt(np.maximum(incidence @ weights, 1e-30))
        return -float(pf @ roots), -0.5 * (incidence.T @ (pf / roots))

    proposal = minimize(lambda x: objective(x)[0], initial, jac=lambda x: objective(x)[1],
                        method="SLSQP", bounds=[(0, 1)] * len(supports),
                        constraints=[{"type": "eq", "fun": lambda x: sum(x) - 1,
                                      "jac": lambda x: np.ones(len(supports))}],
                        options={"ftol": 1e-13, "maxiter": 400})
    raw = [F(max(1, round(float(value) * grid)), grid) for value in proposal.x]
    return {**certificate_from_weights(p, supports, raw), "optimizer_success": bool(proposal.success),
            "optimizer_role": "proposes branch weights for exact primal/dual checks", "rational_grid": grid}


def certificate_from_weights(p, supports, weights):
    """Replay a fixed-support primal/dual bracket entirely in exact arithmetic."""
    p = probabilities(p)
    rank = len(p)
    supports = [tuple(sorted(set(s))) for s in supports]
    raw = list(map(F, weights))
    if len(raw) != len(supports) or min(raw) <= 0:
        raise ValueError("Positive weights are required for every support")
    if set().union(*map(set, supports)) != set(range(rank)):
        raise ValueError("Every source label must be covered")
    weights = [value / sum(raw) for value in raw]
    totals = [sum(weight for support, weight in zip(supports, weights) if i in support) for i in range(rank)]
    rows = [[weight / totals[i] if i in support else F(0) for i in range(rank)]
            for support, weight in zip(supports, weights)]
    verify_squared_instrument(rows, rank, max(map(len, supports)))
    # y_i proportional to p_i sqrt((A x)_i). An exact common rescale makes
    # every support constraint sum(p_i^2/y_i)<=1 hold as a rational identity.
    roots = [sum(sqrt_interval(value)) / 2 for value in totals]
    y = [weight * root for weight, root in zip(p, roots)]
    scale = max(sum(p[i] ** 2 / y[i] for i in support) for support in supports)
    y = [value * scale for value in y]
    assert all(sum(p[i] ** 2 / y[i] for i in support) <= 1 for support in supports)
    lower, primal_upper = instrument_fidelity_interval(p, rows)
    upper = sum(y)
    assert lower <= upper
    return {"supports": list(map(list, supports)),
            "branch_weights": list(map(fraction_json, weights)),
            "squared_kraus_diagonals": [[fraction_json(x) for x in row] for row in rows],
            "dual_y": list(map(fraction_json, y)), "dual_feasibility_scale": fraction_json(scale),
            "certified_lower": fraction_json(lower), "certified_upper": fraction_json(upper),
            "certified_gap": fraction_json(upper - lower), "gap_approximate": float(upper - lower)}


# Numerical candidates, frozen as primitive integer ratios. Replay checks all
# orbit coverage and certificate inequalities with Fractions, without a solver.
R7K3Z4_WEIGHTS = {
    (7, 11, 13, 112): (189786, 189786, 189786, 430643),
    (7, 11, 19, 97): (31004, 31004, 31004, 49845),
    (7, 11, 19, 100): (1, 282155, 282155, 435691),
    (7, 11, 19, 104): (282155, 1, 282155, 435691),
    (7, 11, 21, 97): (1, 333333, 333333, 333333),
    (7, 11, 21, 98): (1, 249839, 375080, 375080),
    (7, 11, 21, 104): (203491, 93017, 296509, 406983),
    (7, 11, 25, 97): (333333, 1, 333333, 333333),
    (7, 11, 25, 98): (249839, 1, 375080, 375080),
    (7, 11, 25, 100): (93017, 203491, 296509, 406983),
    (7, 11, 25, 104): (375080, 1, 249839, 375080),
    (7, 11, 25, 112): (296509, 203491, 93017, 406983),
    (7, 11, 28, 97): (141884, 141884, 349701, 366531),
    (7, 11, 28, 100): (1, 375080, 249839, 375080),
    (7, 11, 28, 104): (375080, 1, 249839, 375080),
    (7, 11, 28, 112): (227638, 227638, 158542, 386181),
    (7, 11, 49, 81): (1, 1, 1, 1),
    (7, 11, 49, 82): (7106, 7106, 8519, 8519),
    (7, 11, 49, 84): (1, 375080, 249839, 375080),
    (7, 11, 49, 88): (375080, 1, 249839, 375080),
    (7, 11, 49, 112): (282155, 282155, 1, 435691),
    (7, 11, 52, 84): (1, 435691, 282155, 282155),
    (7, 11, 52, 88): (203491, 203491, 296509, 296509),
    (7, 11, 52, 112): (166667, 333333, 166667, 333333),
    (7, 11, 56, 88): (435691, 1, 282155, 282155),
    (7, 11, 56, 112): (333333, 166667, 166667, 333333),
    (7, 25, 26, 97): (249839, 1, 375080, 375080),
    (7, 25, 26, 100): (158542, 227638, 227638, 386181),
    (7, 25, 26, 104): (349701, 141884, 141884, 366531),
    (7, 25, 41, 73): (49845, 31004, 31004, 31004),
    (7, 25, 41, 74): (8519, 7106, 7106, 8519),
    (7, 25, 41, 81): (333333, 1, 333333, 333333),
    (7, 25, 41, 82): (249839, 1, 375080, 375080),
    (7, 25, 41, 88): (375080, 1, 249839, 375080),
    (7, 25, 41, 112): (366531, 141884, 141884, 349701),
    (7, 25, 42, 76): (56148, 92395, 92395, 92395),
    (7, 25, 42, 82): (92395, 56148, 92395, 92395),
    (7, 25, 42, 84): (166667, 166667, 333333, 333333),
    (7, 25, 42, 88): (375080, 1, 249839, 375080),
    (7, 25, 42, 112): (333333, 166667, 166667, 333333),
    (7, 25, 56, 88): (435691, 1, 282155, 282155),
    (7, 25, 56, 97): (375080, 1, 375080, 249839),
    (7, 25, 56, 98): (296509, 203491, 203491, 296509),
    (7, 25, 56, 104): (406983, 93017, 203491, 296509),
    (7, 25, 104, 112): (386181, 158542, 227638, 227638),
    (7, 56, 88, 104): (430643, 189786, 189786, 189786),
}


def rank7_capacity3_four_outcomes():
    """Global restricted-class bracket via exhaustive orbit coverage."""
    rank = 7
    p = from_weights([1] * rank)
    masks = [sum(1 << i for i in subset) for subset in itertools.combinations(range(rank), 3)]
    anchored = {tuple(sorted((7,) + rest)) for rest in itertools.combinations([m for m in masks if m != 7], 3)}
    covering = {family for family in anchored if set().union(*[
        {i for i in range(rank) if mask >> i & 1} for mask in family]) == set(range(rank))}
    permutations = [first + second for first in itertools.permutations(range(3))
                    for second in itertools.permutations(range(3, 7))]
    maps = [{mask: sum(1 << permutation[i] for i in range(rank) if mask >> i & 1) for mask in masks}
            for permutation in permutations]
    remaining, rows = set(covering), []
    lower = upper = F(0)
    best_masks = None
    for representative, weights in sorted(R7K3Z4_WEIGHTS.items()):
        assert representative == min(remaining)
        orbit = {tuple(sorted(mapping[mask] for mask in representative)) for mapping in maps}
        assert orbit <= remaining
        remaining -= orbit
        supports = [tuple(i for i in range(rank) if mask >> i & 1) for mask in representative]
        certificate = certificate_from_weights(p, supports, weights)
        lo, hi = F(*certificate["certified_lower"]), F(*certificate["certified_upper"])
        if lo > lower:
            lower, best_masks = lo, representative
        upper = max(upper, hi)
        rows.append({"representative_masks": list(representative), "orbit_size": len(orbit),
                     "certificate": certificate})
    assert not remaining and sum(row["orbit_size"] for row in rows) == len(covering)
    assert lower <= upper < F(3, 7)
    return {"rank": rank, "capacity": 3, "outcome_budget": 4,
            "anchored_families": len(anchored), "covering_families": len(covering),
            "symmetry_group_size": len(permutations), "orbit_count": len(rows),
            "certified_lower": fraction_json(lower), "certified_upper": fraction_json(upper),
            "certified_bracket_width": fraction_json(upper - lower),
            "gap_below_unlimited_optimum": fraction_json(F(3, 7) - upper),
            "best_masks": list(best_masks), "orbits": rows}


# Frozen candidates for p=(99/100,1/700,...,1/700), capacity four.
# All proposals are replayed through exact primal/dual inequalities.
R8K4Z4_HIGH_FIDELITY_WEIGHTS = {
    (15, 23, 27, 225): (948928867, 948928867, 948928867, 2153213399),
    (15, 23, 27, 226): (302956321, 302956321, 302956321, 221946),
    (15, 23, 27, 228): (3333209199, 3333209199, 3333395401, 186202),
    (15, 23, 30, 225): (2821546505, 2821546505, 1, 4356906989),
    (15, 23, 30, 226): (4999911333, 4999902554, 1, 186113),
    (15, 23, 30, 232): (4997852012, 4999706582, 1, 2441406),
    (15, 23, 39, 195): (2170285132, 2170285132, 2170285132, 3489144605),
    (15, 23, 39, 198): (3333305708, 3333305708, 3333305708, 82875),
    (15, 23, 39, 201): (1, 2821540747, 2821540747, 4356918507),
    (15, 23, 39, 202): (3329730072, 3333914261, 3333914261, 2441406),
    (15, 23, 39, 216): (1665562401, 1665562401, 1667654495, 1220703),
    (15, 23, 43, 195): (1, 3333333322, 3333333322, 3333333356),
    (15, 23, 43, 197): (1, 2498375039, 3750822043, 3750802919),
    (15, 23, 43, 198): (1, 4999936397, 4999980651, 82952),
    (15, 23, 43, 204): (1, 4999957958, 4999958993, 83049),
    (15, 23, 43, 209): (2034925643, 930148037, 2965094095, 4069832225),
    (15, 23, 43, 210): (1169977, 4997571315, 4998817302, 2441406),
    (15, 23, 43, 212): (1, 4997563041, 4999995553, 2441406),
    (15, 23, 43, 216): (1, 4999611982, 4997946611, 2441406),
    (15, 23, 43, 240): (41551, 2499958462, 2499958462, 41525),
    (15, 23, 46, 195): (2965084540, 2965081283, 20826, 4069813350),
    (15, 23, 46, 198): (4998778949, 4998758819, 20830, 2441402),
    (15, 23, 46, 201): (288, 4999985965, 20822, 4999992924),
    (15, 23, 46, 202): (4991397588, 5000026391, 69149, 8506872),
    (15, 23, 46, 209): (4997566702, 1, 2441406, 4999991892),
    (15, 23, 46, 210): (4999896397, 4997641375, 20826, 2441403),
    (15, 23, 46, 216): (4999934396, 4999961630, 20826, 83149),
    (15, 23, 46, 225): (2821546253, 2821546256, 1, 4356907491),
    (15, 23, 46, 226): (4999911984, 4999901920, 1, 186096),
    (15, 23, 46, 232): (4995758896, 5001799698, 1, 2441406),
    (15, 23, 46, 240): (5000002301, 4999811385, 1, 186314),
    (15, 23, 57, 195): (472954087, 472954087, 1165660502, 1221764657),
    (15, 23, 57, 198): (2783744333, 2783749149, 4430065111, 2441406),
    (15, 23, 57, 201): (1, 3750794697, 2498389271, 3750816032),
    (15, 23, 57, 202): (2783163052, 2785202107, 4429193436, 2441406),
    (15, 23, 57, 216): (1392309185, 1392314401, 2214155711, 1220703),
    (15, 23, 57, 225): (2276395958, 2276395958, 1585418001, 3861790083),
    (15, 23, 57, 226): (1392256862, 1392269569, 2214252866, 1220703),
    (15, 23, 57, 232): (2783966786, 2785983775, 4427608032, 2441406),
    (15, 23, 58, 195): (2963776721, 2963783799, 2441406, 4069998074),
    (15, 23, 58, 197): (2963570428, 2963576417, 2441406, 4070411749),
    (15, 23, 58, 198): (4998750617, 4998724989, 2441344, 83049),
    (15, 23, 58, 201): (1, 4998364265, 2441406, 4999194329),
    (15, 23, 58, 202): (4997516411, 5000021336, 20851, 2441402),
    (15, 23, 58, 204): (4991453127, 4999959478, 72442, 8514952),
    (15, 23, 58, 216): (4998742741, 4998732668, 2441347, 83244),
    (15, 23, 58, 225): (2821546509, 2821546509, 1, 4356906981),
    (15, 23, 58, 226): (4998372396, 4998372396, 1, 3255208),
    (15, 23, 58, 228): (4999910460, 4999903440, 1, 186099),
    (15, 23, 58, 232): (4999813684, 4999999994, 1, 186323),
    (15, 23, 99, 163): (1, 1, 1, 1),
    (15, 23, 99, 165): (1136960227, 1136960227, 1363039773, 1363039773),
    (15, 23, 99, 166): (1482259218, 1482259306, 2034260773, 1220703),
    (15, 23, 99, 169): (1, 3750799557, 2498389726, 3750810717),
    (15, 23, 99, 170): (1481421139, 1483012253, 2034345905, 1220703),
    (15, 23, 99, 172): (2965077034, 2965075355, 4069826750, 20862),
    (15, 23, 99, 184): (2964134237, 2964148158, 4069276199, 2441406),
    (15, 23, 99, 225): (2821546633, 2821546633, 1, 4356906734),
    (15, 23, 99, 226): (2965092873, 2965093740, 4067371981, 2441406),
    (15, 23, 99, 228): (2965069876, 2965114715, 4069794577, 20833),
    (15, 23, 99, 232): (2963199718, 2966394402, 4067964473, 2441406),
    (15, 23, 102, 166): (2499969783, 2499969783, 30217, 30217),
    (15, 23, 102, 169): (1, 4998371607, 2441406, 4999186987),
    (15, 23, 102, 170): (4997569481, 4999962341, 28150, 2440027),
    (15, 23, 102, 184): (4997558594, 4997558594, 2409911, 2472902),
    (15, 23, 102, 225): (2821546514, 2821546514, 1, 4356906972),
    (15, 23, 102, 226): (4999906950, 4999906950, 1, 186100),
    (15, 23, 102, 232): (4999172057, 5000641622, 1, 186322),
    (15, 23, 105, 170): (1, 4999181633, 4998376961, 2441406),
    (15, 23, 105, 177): (508728407, 508728407, 741271593, 741271593),
    (15, 23, 105, 178): (10700, 4999978984, 4999989493, 20822),
    (15, 23, 105, 184): (195126, 1666263052, 1666061353, 813802),
    (15, 23, 105, 225): (208335711, 416664289, 208335711, 416664289),
    (15, 23, 105, 226): (587304, 4998798649, 4998172641, 2441406),
    (15, 23, 105, 232): (1, 5000007802, 4997550792, 2441406),
    (15, 23, 105, 240): (10404, 2499989595, 2499989593, 10408),
    (15, 23, 106, 170): (4994539673, 5000577514, 2441406, 2441406),
    (15, 23, 106, 172): (4999879422, 4999999567, 60506, 60506),
    (15, 23, 106, 178): (2499969747, 2499969747, 30253, 30253),
    (15, 23, 106, 180): (2498779297, 2498779297, 1220703, 1220703),
    (15, 23, 106, 184): (4997545686, 4999987696, 2441388, 25229),
    (15, 23, 106, 225): (2821546254, 2821546257, 1, 4356907489),
    (15, 23, 106, 226): (4996686180, 5000872412, 1, 2441407),
    (15, 23, 106, 228): (4999910298, 4999903605, 1, 186096),
    (15, 23, 106, 232): (4999825016, 4999988650, 1, 186334),
    (15, 23, 106, 240): (4997966832, 4997964158, 1, 4069010),
    (15, 23, 120, 184): (4997558593, 4997558594, 2441406, 2441406),
    (15, 23, 120, 225): (2821546514, 2821546514, 1, 4356906973),
    (15, 23, 120, 226): (4998779296, 4998779296, 1, 2441407),
    (15, 23, 120, 232): (5000133604, 4999680073, 1, 186323),
    (15, 23, 225, 226): (2821546518, 2821546518, 4356906964, 1),
    (15, 23, 225, 232): (2821546255, 2821546258, 4356907487, 1),
    (15, 23, 226, 228): (4997558594, 4997558594, 2439873, 2442940),
    (15, 23, 226, 232): (4999813678, 5000000000, 1, 186322),
    (15, 23, 232, 240): (4999994438, 4999819243, 1, 186319),
    (15, 30, 46, 195): (1665042927, 813802, 813802, 1666662802),
    (15, 30, 46, 198): (9999875306, 20822, 20822, 83049),
    (15, 30, 46, 209): (4997551939, 1, 2441406, 5000006655),
    (15, 30, 46, 210): (9999792856, 1, 20822, 186322),
    (15, 30, 46, 240): (9999669716, 1, 1, 330284),
    (15, 30, 51, 195): (3333334606, 1, 3333330778, 3333334616),
    (15, 30, 51, 197): (2498389148, 1, 3750805416, 3750805437),
    (15, 30, 51, 198): (4999937787, 1, 4999979262, 82951),
    (15, 30, 51, 204): (4997559136, 1, 4999999457, 2441406),
    (15, 30, 51, 209): (3750804340, 1, 2498391319, 3750804341),
    (15, 30, 51, 210): (4999979168, 1, 4999937888, 82944),
    (15, 30, 51, 212): (4998795165, 1, 4998763429, 2441406),
    (15, 30, 51, 225): (3750804310, 1, 2498391382, 3750804309),
    (15, 30, 51, 226): (4998779297, 1, 4998779297, 2441406),
    (15, 30, 51, 228): (4997852012, 1, 4999706582, 2441406),
    (15, 30, 51, 240): (4999706582, 1, 4997852012, 2441406),
    (15, 30, 54, 195): (4997255158, 1, 3662109, 4999082733),
    (15, 30, 54, 198): (9999809888, 1, 107074, 83039),
    (15, 30, 54, 201): (4999908202, 1, 83051, 5000008747),
    (15, 30, 54, 202): (9999833902, 1, 83049, 83049),
    (15, 30, 54, 209): (4999986104, 1, 20822, 4999993073),
    (15, 30, 54, 210): (9999783076, 1, 43530, 173394),
    (15, 30, 54, 216): (9999783076, 1, 43530, 173394),
    (15, 30, 54, 225): (4995406983, 4217700, 665113, 4999710204),
    (15, 30, 54, 226): (9999783076, 1, 43529, 173394),
    (15, 30, 54, 232): (9999709332, 1, 136596, 154072),
    (15, 30, 54, 240): (9999669717, 1, 1, 330283),
    (15, 30, 99, 165): (3330902835, 2441406, 3333329774, 3333325985),
    (15, 30, 99, 166): (4997557607, 2441399, 4999980154, 20840),
    (15, 30, 99, 172): (1248935627, 606405, 1249843670, 614298),
    (15, 30, 99, 177): (3750804539, 1, 2498390918, 3750804543),
    (15, 30, 99, 178): (4999106590, 1, 4997231301, 3662109),
    (15, 30, 99, 180): (4999974264, 1, 4999942684, 83052),
    (15, 30, 99, 226): (2498779297, 1220703, 2498779297, 1220703),
    (15, 30, 99, 228): (4996631768, 2425639, 4998485419, 2457173),
    (15, 30, 99, 240): (4999976498, 1, 4997582095, 2441407),
    (15, 30, 102, 166): (4999929083, 10411, 30253, 30253),
    (15, 30, 102, 170): (9999851994, 26996, 60505, 60505),
    (15, 30, 102, 177): (4998372054, 1, 2441406, 4999186540),
    (15, 30, 102, 178): (9999783076, 1, 43530, 173394),
    (15, 30, 102, 184): (9999783076, 1, 43530, 173394),
    (15, 30, 102, 225): (4999979179, 20822, 1, 4999999999),
    (15, 30, 102, 226): (9999792856, 20822, 1, 186322),
    (15, 30, 102, 232): (9996662644, 37491, 1, 3299865),
    (15, 30, 102, 240): (9999669716, 1, 1, 330284),
    (15, 30, 113, 178): (4999198246, 1, 4998360347, 2441406),
    (15, 30, 113, 226): (4999201016, 1, 4998357578, 2441406),
    (15, 30, 113, 240): (4999706582, 1, 4997852012, 2441406),
    (15, 30, 114, 178): (9999758676, 1, 120662, 120662),
    (15, 30, 114, 180): (9999758676, 1, 120662, 120662),
    (15, 30, 114, 225): (4995996845, 3775799, 1107013, 4999120342),
    (15, 30, 114, 226): (9999758675, 1, 120663, 120662),
    (15, 30, 114, 228): (9999758676, 1, 120662, 120662),
    (15, 30, 114, 240): (9999669731, 1, 1, 330269),
    (15, 30, 225, 240): (4999998172, 1, 4999981005, 20822),
    (15, 30, 226, 228): (9999792856, 20822, 93161, 93161),
    (15, 30, 226, 240): (9999669719, 1, 1, 330281),
    (15, 51, 60, 195): (3333334071, 3333334071, 1, 3333331858),
    (15, 51, 60, 197): (2498391111, 3750804443, 1, 3750804446),
    (15, 51, 60, 198): (4999937472, 4999979578, 1, 82950),
    (15, 51, 60, 204): (4999896433, 5000020532, 1, 83035),
    (15, 51, 60, 212): (4999959102, 4999957849, 1, 83049),
    (15, 51, 85, 150): (302956321, 302956321, 302956321, 221946),
    (15, 51, 85, 153): (1684468185, 2771843938, 2771843938, 2771843938),
    (15, 51, 85, 154): (3331521667, 3332695672, 3333341255, 2441406),
    (15, 51, 85, 169): (208335711, 208335711, 416664289, 416664289),
    (15, 51, 85, 170): (3331701598, 3331711213, 3334145783, 2441406),
    (15, 51, 85, 172): (3333326274, 3333330824, 3333322046, 20855),
    (15, 51, 85, 232): (302956321, 302956321, 302956321, 221946),
    (15, 51, 86, 150): (4998766952, 4998770813, 2441396, 20839),
    (15, 51, 86, 154): (2498779327, 2498779267, 1220703, 1220703),
    (15, 51, 86, 156): (4998756929, 4998780813, 2441395, 20863),
    (15, 51, 86, 170): (4998774929, 4998762832, 20841, 2441397),
    (15, 51, 86, 172): (4996631768, 4998485419, 2425620, 2457193),
    (15, 51, 86, 195): (3333333333, 3333333333, 1, 3333333333),
    (15, 51, 86, 197): (2498406098, 3750796951, 1, 3750796951),
    (15, 51, 86, 198): (4997241887, 4999096004, 1, 3662109),
    (15, 51, 86, 201): (2498407168, 3751253355, 1, 3750339477),
    (15, 51, 86, 202): (4998194171, 4999364422, 1, 2441407),
    (15, 51, 86, 204): (4999916972, 4999999978, 1, 83049),
    (15, 51, 86, 212): (4998779297, 4998779297, 1, 2441407),
    (15, 51, 86, 216): (4999958476, 4999958475, 1, 83049),
    (15, 51, 86, 232): (4999967636, 4999949318, 1, 83047),
    (15, 51, 92, 156): (4998143216, 4999394525, 20862, 2441398),
    (15, 51, 92, 172): (4998159070, 4999378667, 2441394, 20869),
    (15, 51, 92, 180): (4999979153, 4999979153, 20847, 20847),
    (15, 51, 92, 195): (3333332964, 3333333518, 1, 3333333518),
    (15, 51, 92, 198): (4999943038, 4999974005, 1, 82956),
    (15, 51, 92, 204): (4999913509, 5000003428, 1, 83063),
    (15, 51, 92, 209): (3750802493, 2498381281, 1, 3750816227),
    (15, 51, 92, 210): (4999979262, 4999937787, 1, 82951),
    (15, 51, 92, 212): (4999974642, 4999942313, 1, 83045),
    (15, 51, 92, 225): (3750805585, 2498388807, 1, 3750805608),
    (15, 51, 92, 226): (4998168945, 4998168945, 1, 3662109),
    (15, 51, 92, 228): (4999958083, 4999958867, 1, 83049),
    (15, 51, 92, 240): (4999096004, 4997241887, 1, 3662109),
    (15, 51, 197, 240): (2498406394, 3750796803, 3750796803, 1),
    (15, 51, 198, 202): (4999937788, 4999979262, 82448, 501),
    (15, 51, 198, 204): (4999957742, 4999959206, 1, 83053),
    (15, 51, 198, 210): (499992984, 499998721, 8034, 261),
    (15, 51, 198, 212): (4999958496, 4999958454, 1, 83049),
    (15, 51, 198, 216): (4999938459, 4999978487, 1, 83054),
    (15, 51, 198, 240): (4999646527, 4995470660, 1, 4882812),
    (15, 51, 204, 212): (4999951975, 4999964965, 912, 82148),
    (15, 51, 204, 240): (4997558594, 4997558594, 2441391, 2441421),
    (15, 51, 212, 216): (4997533348, 4997583840, 2442551, 2440261),
    (15, 51, 212, 232): (2498779297, 2498779297, 1220517, 1220889),
    (15, 54, 58, 198): (9999833902, 41514, 41535, 83049),
    (15, 54, 58, 204): (9999833902, 41524, 41524, 83049),
    (15, 54, 58, 209): (4996744285, 2442395, 2440417, 4998372903),
    (15, 54, 58, 210): (9999783076, 21765, 21765, 173394),
    (15, 54, 58, 212): (9999783076, 21761, 21768, 173394),
    (15, 54, 58, 240): (9999669716, 1, 1, 330284),
    (15, 54, 86, 150): (3333281676, 17219, 17219, 17219),
    (15, 54, 86, 154): (3333281676, 17219, 17219, 17219),
    (15, 54, 86, 166): (9999833902, 1, 83049, 83049),
    (15, 54, 86, 170): (9999833902, 1, 83048, 83049),
    (15, 54, 86, 177): (4999986120, 1, 20820, 4999993059),
    (15, 54, 86, 178): (9999783076, 1, 43530, 173394),
    (15, 54, 86, 184): (9999783076, 1, 43530, 173394),
    (15, 54, 86, 225): (4996745021, 2442040, 2440772, 4998372167),
    (15, 54, 86, 226): (9999782655, 22904, 22904, 171537),
    (15, 54, 86, 232): (9999782655, 22904, 22904, 171537),
    (15, 54, 86, 240): (9999669717, 1, 1, 330283),
    (15, 54, 90, 156): (3333281676, 17219, 17219, 17219),
    (15, 54, 90, 170): (9999833903, 1, 83048, 83049),
    (15, 54, 90, 172): (9999833902, 1, 83048, 83048),
    (15, 54, 90, 177): (4998364201, 1, 2441406, 4999194393),
    (15, 54, 90, 178): (9999783076, 1, 43530, 173394),
    (15, 54, 90, 180): (9999783077, 1, 43529, 173394),
    (15, 54, 90, 184): (9999783076, 1, 43530, 173394),
    (15, 54, 90, 225): (4996753601, 2440305, 2442508, 4998363586),
    (15, 54, 90, 226): (9999776793, 18010, 27668, 177530),
    (15, 54, 90, 228): (9999782654, 22902, 22907, 171537),
    (15, 54, 90, 240): (9999669716, 1, 1, 330284),
    (15, 54, 113, 184): (4999993214, 1, 4999985963, 20823),
    (15, 54, 113, 202): (4997852012, 1, 4999706582, 2441406),
    (15, 54, 114, 178): (9999758675, 1, 120662, 120662),
    (15, 54, 114, 180): (9999758676, 1, 120662, 120662),
    (15, 54, 114, 184): (9999758676, 1, 120662, 120662),
    (15, 54, 114, 198): (9999783076, 1, 173394, 43530),
    (15, 54, 114, 202): (9999783076, 1, 173394, 43530),
    (15, 54, 114, 204): (9999783076, 1, 173394, 43530),
    (15, 54, 114, 209): (2498779297, 1220815, 1220591, 2498779297),
    (15, 54, 114, 210): (9999758676, 1, 120662, 120662),
    (15, 54, 114, 212): (9999758677, 1, 120663, 120660),
    (15, 54, 114, 216): (9999758668, 1, 120665, 120667),
    (15, 54, 114, 240): (9999669717, 1, 1, 330283),
    (15, 54, 120, 184): (9999758674, 1, 120658, 120669),
    (15, 54, 120, 198): (9999783076, 1, 173394, 43530),
    (15, 54, 120, 202): (9999783076, 1, 173394, 43529),
    (15, 54, 120, 209): (4997387324, 2770394, 2112418, 4997729863),
    (15, 54, 120, 210): (9999758676, 1, 120662, 120662),
    (15, 54, 120, 216): (9999758676, 1, 120662, 120662),
    (15, 54, 120, 240): (9999669716, 1, 1, 330284),
    (15, 54, 198, 240): (9999669717, 1, 1, 330283),
    (15, 54, 202, 240): (9999669716, 1, 1, 330284),
    (15, 54, 209, 232): (4999978104, 1, 5000001074, 20822),
    (15, 54, 210, 212): (9999783076, 43530, 86697, 86697),
    (15, 54, 210, 216): (9999783076, 43530, 86665, 86729),
    (15, 54, 210, 226): (9999722027, 1, 177620, 100353),
    (15, 54, 210, 228): (9999758676, 1, 120662, 120662),
    (15, 54, 210, 232): (9999758658, 1, 120672, 120671),
    (15, 54, 210, 240): (9999669717, 1, 1, 330283),
    (15, 54, 216, 232): (9999758676, 1, 120662, 120662),
    (15, 54, 216, 240): (9999669745, 1, 1, 330255),
    (15, 114, 116, 178): (9999758676, 60317, 60346, 120662),
    (15, 114, 116, 184): (9999758676, 60331, 60331, 120662),
    (15, 114, 116, 240): (9999669748, 1, 1, 330252),
    (15, 114, 178, 210): (9999753664, 82098, 82105, 82134),
    (15, 114, 178, 212): (9999753663, 82112, 82112, 82112),
    (15, 114, 178, 240): (9999669746, 1, 1, 330254),
    (15, 114, 180, 216): (9999753659, 82111, 82117, 82114),
    (15, 114, 180, 240): (9999669716, 1, 1, 330284),
}


def rank8_high_fidelity_four_outcomes():
    """Exact global diagonal bracket, including branches without the heavy head."""
    rank = 8
    p = probabilities([F(99, 100)] + [F(1, 700)] * 7)
    masks = [sum(1 << i for i in subset) for subset in itertools.combinations(range(rank), 4)]
    anchored = {tuple(sorted((15,) + rest)) for rest in itertools.combinations([m for m in masks if m != 15], 3)}
    covering = {family for family in anchored if set().union(*[
        {i for i in range(rank) if mask >> i & 1} for mask in family]) == set(range(rank))}
    remaining, rows = set(covering), []
    lower = upper = F(0)
    best_masks = None
    for representative, weights in sorted(R8K4Z4_HIGH_FIDELITY_WEIGHTS.items()):
        assert representative == min(remaining)
        orbit = set()
        # Every source-covering instrument has a branch containing the head.
        # Any such branch can be sent to the anchored head-plus-three-tail set.
        for chosen in representative:
            if not chosen & 1:
                continue
            chosen_tail = [i for i in range(1, rank) if chosen >> i & 1]
            other_tail = [i for i in range(1, rank) if not chosen >> i & 1]
            for first in itertools.permutations(range(1, 4)):
                for second in itertools.permutations(range(4, 8)):
                    permutation = {0: 0, **dict(zip(chosen_tail, first)), **dict(zip(other_tail, second))}
                    image = tuple(sorted(sum(1 << permutation[i] for i in range(rank) if mask >> i & 1)
                                         for mask in representative))
                    orbit.add(image)
        assert orbit <= remaining
        remaining -= orbit
        supports = [tuple(i for i in range(rank) if mask >> i & 1) for mask in representative]
        certificate = certificate_from_weights(p, supports, weights)
        lo, hi = F(*certificate["certified_lower"]), F(*certificate["certified_upper"])
        if lo > lower:
            lower, best_masks = lo, representative
        upper = max(upper, hi)
        rows.append({"representative_masks": list(representative), "orbit_size": len(orbit),
                     "certificate": certificate})
    assert not remaining and sum(row["orbit_size"] for row in rows) == len(covering)
    head, epsilon = F(99, 100), F(1, 100)
    unlimited = (head * head + epsilon * epsilon * F(3, 7),
                 4 * head * head * epsilon * epsilon * F(3, 7))
    unlimited_lo, unlimited_hi = sqrt_interval(unlimited[1])
    unlimited_lo += unlimited[0]
    unlimited_hi += unlimited[0]
    assert lower <= upper < unlimited_lo
    threshold = F(99309, 100000)
    assert upper < threshold < unlimited_lo
    five_rows = [[weight] + [weight * F(7, 3) if i in support else F(0) for i in range(7)]
                 for support, weight in flat_hint(7, 3)]
    five_witness = instrument_record(p, five_rows, 4)
    assert F(*five_witness["fidelity_lower"]) > threshold
    return {"rank": rank, "capacity": 4, "outcome_budget": 4,
            "probabilities": list(map(fraction_json, p)),
            "anchored_families": len(anchored), "covering_families": len(covering),
            "tail_permutation_group_size": math.factorial(7), "anchored_orbit_count": len(rows),
            "certified_lower": fraction_json(lower), "certified_upper": fraction_json(upper),
            "certified_bracket_width": fraction_json(upper - lower),
            "unlimited_fidelity": surd_record(unlimited),
            "gap_below_unlimited_optimum": fraction_json(unlimited_lo - upper),
            "target_squared_fidelity": fraction_json(threshold),
            "diagonal_four_outcomes_below_target": True,
            "unlimited_optimum_above_target": True,
            "minimum_diagonal_outcomes_at_target": 5,
            "five_outcome_threshold_witness": five_witness,
            "best_masks": list(best_masks), "orbits": rows}


def run_study(seed=20261210):
    checks = Counter()
    two_rows, odd_rows, minima = [], [], []
    for rank in range(2, 7):
        spectra = {"flat": from_weights([1] * rank), "ramp": from_weights(list(range(1, rank + 1))),
                   "one_heavy": from_weights([2 * rank] + [1] * (rank - 1))}
        for capacity in range((rank + 1) // 2, rank):
            for profile, p in spectra.items():
                result = two_outcome_optimum(p, capacity)
                exhaustive = exhaustive_two_outcomes(p, capacity)
                lo, hi = instrument_fidelity_interval(p, result["squared_rows"])
                expected_lo, expected_hi = sqrt_interval(result["value"][1])
                expected_lo += result["value"][0]
                expected_hi += result["value"][0]
                assert lo <= expected_hi and expected_lo <= hi
                checks["two_outcome_families"] += exhaustive["covering_families"]
                checks["two_outcome_instruments"] += 1
                two_rows.append({"rank": rank, "capacity": capacity, "profile": profile,
                                 "probabilities": list(map(fraction_json, p)), **exhaustive})
    for rank in (3, 5, 7):
        for profile, p in {"flat": from_weights([1] * rank), "ramp": from_weights(list(range(1, rank + 1)))}.items():
            result = odd_pair_minimum_feasible(p)
            exhaustive = exhaustive_odd_pair_boundary(p)
            if profile == "flat":
                expected = (F(2 * rank - 3, rank * rank), F(8, rank ** 4))
                assert compare_surd(result["value"], expected) == 0
                checks["flat_pair_boundary_formula"] += 1
            checks["odd_pair_covering_families"] += sum(exhaustive["covering_shapes"].values())
            odd_rows.append({"rank": rank, "capacity": 2, "outcome_budget": (rank + 1) // 2,
                             "profile": profile, **exhaustive,
                             "instrument": instrument_record(p, result["squared_rows"], 2)})
    uniform_cases = [(3, 2), (4, 2), (5, 2), (6, 2), (7, 2), (4, 3), (5, 3), (6, 3), (7, 3), (6, 4)]
    nonuniform_cases = [([2, 1, 1], 2), ([18, 1, 1], 2), ([4, 3, 2, 1], 2),
                        ([3, 3, 2, 2], 2), ([3, 2, 2, 1], 2), ([4, 3, 3, 2, 2], 2),
                        ([5, 4, 3, 2, 1], 2), ([5, 4, 3, 2, 1], 3)]
    for weights, capacity, profile in [([1] * rank, k, "flat") for rank, k in uniform_cases] + [
            (weights, k, "nonuniform") for weights, k in nonuniform_cases]:
        p = from_weights(weights)
        result = source_minimum_outcomes(p, capacity)
        checks["minimum_outcome_instruments"] += 1
        checks["exact_minimum_candidates"] += result["search"]["candidates_examined"]
        minima.append({"rank": len(p), "capacity": capacity, "profile": profile,
                       "probabilities": list(map(fraction_json, p)), **result})
    supports9 = [(0, 1, 2, 3), (4, 5, 6, 7), (4, 5, 6, 8), (0, 1, 7, 8), (2, 3, 7, 8)]
    coefficients9 = [F(3, 4), F(1, 2), F(1, 2), F(1, 4), F(1, 4)]
    rows9 = [[coefficient if i in support else F(0) for i in range(9)]
             for support, coefficient in zip(supports9, coefficients9)]
    verify_squared_instrument(rows9, 9, 4)
    denominator_exclusions = []
    for count in range(1, 5):
        left, right = 4 ** 2 * 4 ** count, (count + 1) ** (count + 1)
        assert left > right
        denominator_exclusions.append({"outcomes": count, "required_left": left, "hadamard_right": right})
        checks["denominator_exclusions"] += 1
    certified = []
    for weights, supports, candidate in [([1] * 5, [(0, 1), (1, 2), (3, 4)], [296509, 296509, 406983]),
                              ([5, 2, 1, 1, 1], [(0, 1), (1, 2), (3, 4)], [890832, 35633, 73535]),
                              ([1] * 5, [(0, 1, 2), (2, 3, 4)], [1, 1])]:
        p = from_weights(weights)
        certificate = certificate_from_weights(p, supports, candidate)
        assert certificate["gap_approximate"] < 2e-5
        checks["fixed_support_exact_brackets"] += 1
        certified.append({"probabilities": list(map(fraction_json, p)), **certificate})
    rank7_bracket = rank7_capacity3_four_outcomes()
    checks["rank7_orbit_coverage_families"] = rank7_bracket["covering_families"]
    checks["rank7_exact_primal_dual_brackets"] = rank7_bracket["orbit_count"]
    high_fidelity_bracket = rank8_high_fidelity_four_outcomes()
    checks["rank8_orbit_coverage_families"] = high_fidelity_bracket["covering_families"]
    checks["rank8_exact_primal_dual_brackets"] = high_fidelity_bracket["anchored_orbit_count"]
    checks["high_fidelity_threshold_checks"] = 3
    return {"study": "TGB-02 diagonal finite-transcript frontier", "seed": seed,
            "scope": "at most Z outcomes, exactly one diagonal Kraus operator per recorded outcome, rank at most k",
            "arithmetic": "Fraction and integer certificates; numerical proposals use SLSQP with exact post-checks",
            "checks": dict(checks), "total_checks": sum(checks.values()), "qpu_seconds": 0,
            "two_outcome_frontier": two_rows, "odd_pair_boundary": odd_rows,
            "minimum_outcomes": minima, "fixed_support_certificates": certified,
            "rank7_capacity3_outcomes4": rank7_bracket,
            "high_fidelity_rank8_capacity4_outcomes4": high_fidelity_bracket,
            "rank9_capacity4": {"minimum_outcomes": 5, "denominator_exclusions": denominator_exclusions,
                                 "instrument": instrument_record(from_weights([1] * 9), rows9, 4)}}


if __name__ == "__main__":
    print(json.dumps(run_study(), indent=2, sort_keys=True, allow_nan=False))
