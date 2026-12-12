"""Numerical LP discovery with small rational primal and dual certificates."""
from fractions import Fraction as F
from itertools import combinations
from math import isclose

import numpy as np
from scipy.optimize import linprog


def discovery(costs, laws, target, eps, constraints=()):
    """Mix finite strategies subject to a single TV ball and linear side conditions."""
    m, n = len(costs), len(target)
    eq = [[1]*m + [0]*n]
    rhs = [1]
    for row, value in constraints:
        eq.append(list(row) + [0]*n)
        rhs.append(float(value))
    ub = [[0]*m + [1]*n]
    lim = [2*float(eps)]
    for y, py in enumerate(target):
        for sign in (-1, 1):
            ub.append([sign*float(q[y]) for q in laws] + [-int(i == y) for i in range(n)])
            lim.append(sign*float(py))
    result = linprog(list(map(float, costs)) + [0]*n, A_ub=ub, b_ub=lim,
                     A_eq=eq, b_eq=rhs, method="highs")
    if result.status == 2:
        return None
    if not result.success:
        raise ArithmeticError(result.message)
    return result.fun


def atomic_price(rho, effects, vectors, prices, target, eps, tol=1e-10):
    """Finite-column restriction of (1), with S in its positive Schmidt basis.

    Each coefficient matrix has rows indexed by S, columns by the output.
    Hidden environments must already be included in S and the effects.
    This numerical search never certifies global infeasibility.
    """
    rho = np.asarray(rho, complex)
    effects = np.asarray(effects, complex)
    vectors = np.asarray(vectors, complex)
    _, s, b = vectors.shape
    if (rho.shape != (s, s) or effects.shape != (len(target), s*b, s*b)
            or abs(sum(target)-1) > tol or min(target) < 0 or not 0 <= eps <= 1
            or abs(rho.trace()-1) > tol or np.min(rho.diagonal().real) <= 0
            or np.max(np.abs(rho-np.diag(rho.diagonal().real))) > tol
            or np.max(np.abs(effects-effects.conj().transpose(0, 2, 1))) > tol
            or np.min(np.linalg.eigvalsh(effects)) < -tol
            or np.max(np.abs(effects.sum(axis=0)-np.eye(s*b))) > tol):
        raise ValueError("Invalid Schmidt marginal, POVM or target")
    marginals = vectors @ vectors.conj().transpose(0, 2, 1)
    if np.max(np.abs(marginals.trace(axis1=1, axis2=2)-1)) > tol:
        raise ValueError("Expected normalized atoms")
    ranks = np.linalg.matrix_rank(vectors, tol=tol)
    widths = [(int(r)-1).bit_length() for r in ranks]
    ids = [i for i, d in enumerate(widths) if d in prices]
    if not ids:
        return None
    laws = []
    for i in ids:
        v = vectors[i].ravel()
        laws.append((v.conj() @ effects @ v).real)
    sides = [(part(marginals[ids, j, k]), part(rho[j, k])) for j in range(s)
             for k in range(j, s) for part in (np.real, np.imag)]
    return discovery([prices[widths[i]] for i in ids], laws, target, eps, sides)


def certify(points, goal, result):
    """Weak duality suffices. Each point is (best pass probability, volume)."""
    if result is None:
        if any(p >= goal for p, _ in points):
            raise ValueError("False infeasibility")
        return
    weights, slope, offset = (result[key] for key in ("weights", "slope", "offset"))
    value = result["volume"]
    if (len(weights) != len(points) or sum(weights) != 1 or min(weights) < 0
            or sum(w*p for w, (p, _) in zip(weights, points)) < goal
            or sum(w*c for w, (_, c) in zip(weights, points)) != value
            or slope < 0 or slope*goal + offset != value
            or any(slope*p + offset > c for p, c in points)):
        raise ValueError("Bad convex envelope certificate")


def envelope(points, eps):
    """Numerical LP cross-checked by enumerating supports and supporting lines."""
    if not 0 <= eps <= 1 or not points:
        raise ValueError("Expected nonempty menu and valid TV tolerance")
    goal = 1-F(eps)
    numerical = discovery([c for _, c in points], [[p, 1-p] for p, _ in points],
                          [1, 0], eps)
    if max(p for p, _ in points) < goal:
        if numerical is not None:
            raise ArithmeticError("LP missed infeasibility")
        return None
    mixes, slopes = [], {F(0)}
    for i, (p, _) in enumerate(points):
        if p >= goal:
            mixes.append([F(i == j) for j in range(len(points))])
    for i, j in combinations(range(len(points)), 2):
        p, a = points[i]
        q, b = points[j]
        if p == q:
            continue
        slopes.add(F(b-a)/(q-p))
        t = (goal-p)/(q-p)
        if 0 <= t <= 1:
            weights = [F(0)]*len(points)
            weights[i], weights[j] = 1-t, t
            mixes.append(weights)
    value, weights = min((sum(w*c for w, (_, c) in zip(row, points)), row) for row in mixes)
    if numerical is None or not isclose(numerical, float(value), rel_tol=1e-10, abs_tol=1e-10):
        raise ArithmeticError("LP disagrees with rational optimum")
    for slope in sorted(slopes):
        if slope >= 0 and all(value + slope*(p-goal) <= c for p, c in points):
            answer = dict(weights=weights, volume=value, slope=slope, offset=value-slope*goal)
            certify(points, goal, answer)
            return answer
    raise ArithmeticError("Missing supporting line")


def flagged(eps=F(1, 8)):
    """Trusted fair flag. Ordered outcomes are (short +/- , long +/-)."""
    if not 0 <= eps <= F(1, 2):
        raise ValueError("Use the nonconstant part of the frontier")
    half = F(1, 2)
    laws = [[half, half, 0, 0], [1, 0, 0, 0], [0, 0, half, half], [0, 0, 1, 0]]
    costs = [0, 1, 0, 3]
    target = [half, 0, half, 0]
    value = discovery(costs, laws, target, eps, [([1, 1, 0, 0], half)])
    long = min(half, 2*eps)
    short = 2*eps - long
    weights = [short, half-short, long, half-long]
    # Affine potentials at the random-flag edge and then at the memory edges.
    slope = 6 if eps <= F(1, 4) else 2
    middle = [1, -1, slope//2, -slope//2]
    base = 2 if slope == 6 else 1
    start = [base, base-slope, base, base-slope]

    def dot(a, b):
        return sum(x*y for x, y in zip(a, b))

    p = [dot(col, weights) for col in zip(*laws)]
    gap = [x-y for x, y in zip(start, middle)]
    if (max(gap[:2]) + max(gap[2:]) > 0
            or any(dot(middle, law) > c for law, c in zip(laws, costs))
            or sum(abs(x-y) for x, y in zip(p, target)) > 2*eps
            or dot(costs, weights) != dot(start, target)-eps*(max(start)-min(start))
            or not isclose(value, float(dot(costs, weights)), abs_tol=1e-10)):
        raise ArithmeticError("Flagged flow certificate failed")
    return dict(epsilon=eps, branch_weights=weights, law=p, volume=dot(costs, weights),
                potentials=[start, middle, [0]*4], separate_bound=4*max(F(), half-2*eps))
