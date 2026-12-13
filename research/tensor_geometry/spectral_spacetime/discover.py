"""Optional numerical rediscovery. Only geometry.certify decides acceptance.

A cutting-plane LP proposes a score and active support vectors. Each returned
certificate is validated using integers and fractions before any output.
Numerical choices can vary with the LP solver and linear algebra libraries.
"""
import json
import sys

import numpy as np
from scipy.optimize import linprog

from geometry import CAPS, EPS, HERE, N, Q, TARGET, bits, certify, patterns

SCALE = 10**12
LAGS = np.arange(9)
WAVES = np.cos(LAGS[:, None]*LAGS*np.pi*2/Q)
WAVES[:, 1:] *= 2
GOAL = np.array(TARGET[:9], dtype=float)
GOAL[1:] *= 2


class Support:
    """Batch all extreme supports at one message dimension."""

    def __init__(self, k):
        self.k = k
        self.ids = np.array([ids for ids, _ in patterns(k)], dtype=int)
        self.s = np.ones(self.ids.shape[1])
        self.s[0] = np.sqrt((k % Q or Q) / Q)
        delta = abs(self.ids[:, :, None] - self.ids[:, None, :])
        self.lag = np.minimum(delta, Q-delta)

    def separate(self, h, outside, limit, threshold, batch):
        matrices = h[self.lag] * self.s[:, None] * self.s[None, :]
        matrices += outside * np.diag(1-self.s**2)
        maxima = np.linalg.eigvalsh(matrices)[:, -1]
        constraints = []
        for j in np.argsort(maxima)[::-1][:batch]:
            if maxima[j] < limit + threshold:
                break
            v = np.linalg.eigh(matrices[j])[1][:, -1]
            z = v * self.s
            coeffs = np.bincount(self.lag[j].ravel(), weights=np.outer(z, z).ravel(), minlength=9)
            constraints.append((coeffs, 1-z@z, (self.k, self.ids[j].tolist(), v)))
        return maxima.max() - limit, constraints


def solve(obj, rows, bounds, tolerance):
    matrix, rhs, _ = zip(*rows)
    sol = linprog(-obj, A_ub=matrix, b_ub=rhs, bounds=bounds, method="highs",
                  options={"primal_feasibility_tolerance": tolerance,
                           "dual_feasibility_tolerance": tolerance})
    if not sol.success:
        raise ArithmeticError(sol.message)
    return sol


def active(sol, rows):
    return [(weight, *meta) for weight, (_, _, meta) in zip(-sol.ineqlin.marginals, rows)
            if meta is not None and weight > 0]


def fixed(k):
    """Maximize the target score minus its maximum over k-sparse vectors."""
    rows = []
    support = Support(k)
    for wave in WAVES:
        rows.extend([(np.r_[wave, 0], 1, None), (np.r_[-wave, 0], 0, None)])
    for _ in range(200):
        sol = solve(np.r_[GOAL, -1], rows, [(-5, 5)]*9 + [(0, 1)], 1e-10)
        gap, cuts = support.separate(sol.x[:9], 0, sol.x[-1], 1e-10, 4)
        if gap < 2e-10:
            return sol.x, active(sol, rows)
        rows.extend((np.r_[a, -1], 0, meta) for a, _, meta in cuts)
    raise ArithmeticError("dimension search did not converge")


def mean(exact):
    """For nonzero error, also optimize the off-line score and maximum score."""
    eps = float(EPS)
    obj = GOAL if exact else np.r_[GOAL, eps, -eps]
    supports = {}
    for b in range(5 if exact else 0, 10):
        k = min(N, 1 << b)
        supports[b] = Support(k - k % Q if exact else k)
    rows = []
    if not exact:
        for wave in WAVES:
            rows.extend([(np.r_[wave, 0, -1], 0, None), (np.r_[-wave, 1, 0], 0, None)])
    for wave in WAVES:
        rows.append((wave if exact else np.r_[wave, 0, 0], 9, None))
    bounds = [(-100, 100)] * 9 + ([] if exact else [(-1000, 0), (0, 100)])
    for _ in range(200):
        sol = solve(obj, rows, bounds, 1e-9)
        new, gaps = [], []
        for b, support in supports.items():
            gap, cuts = support.separate(sol.x[:9], 0 if exact else sol.x[9], b, 4e-10, 6)
            gaps.append(gap)
            for a, loss, meta in cuts:
                new.append((a if exact else np.r_[a, loss, 0], b, meta))
        if max(gaps) < 2e-9:
            return sol.x, active(sol, rows)
        rows += new
    raise ArithmeticError("mean cost search did not converge")


def pack(sol, exact, mean_cost):
    x, atoms = sol
    result = {}
    if mean_cost:
        offset = 10 if exact else -x[9]
        h = [round(SCALE*v) for v in x[:9]]
        h[0] += round(SCALE*offset) - 6500
        result.update(score=h, offset=round(SCALE*offset),
                      bound=18*SCALE if exact else round(SCALE*(x[10]+offset))+1000)
    elif not exact:
        h = [round((1-4e-9)*SCALE*v) for v in x[:9]]
        h[0] += 2000
        result.update(score=h, bound=round(SCALE*x[-1])+3000)
    rows, line, total = [], np.zeros(Q), 0
    for weight, k, ids, vector in atoms:
        sizes = [k % Q or Q] + [Q]*(len(ids)-1)
        amps = [round(SCALE*a/np.sqrt(n)) for a, n in zip(vector, sizes, strict=True)]
        w = round(weight*SCALE)
        rows.append([k, ids, amps] if exact else [k, ids, amps, w])
        agg = np.zeros(Q)
        agg[ids] = np.array(amps, dtype=float) * sizes
        norm = np.dot(sizes, np.array(amps, dtype=float)**2)
        line += w*(np.array([np.roll(agg, j)@agg for j in range(Q)])/(Q*norm))
        total += w
    result["atoms"] = rows
    if not exact:
        deficit = np.array(TARGET, dtype=float) - line/total
        positive = np.maximum(0, np.fft.fft(deficit).real)
        env = [round(a*SCALE) for a in np.fft.ifft(positive).real[:9]]
        env[0] += 20
        result["envelope"] = env
    return result


def discover():
    data = {"scale": SCALE,
            "thresholds": {str(k): pack(fixed(k), k == 68, False) for k in CAPS},
            "mean_exact": pack(mean(True), True, True),
            "mean_0.001": pack(mean(False), False, True)}
    result, _, _ = certify(data)
    print(json.dumps(result, indent=2))
    saved = json.loads((HERE / "certificates.json").read_text(encoding="utf-8"))
    print("Same witnesses as the saved file:", data == saved)
    if len(sys.argv) == 2:
        with open(sys.argv[1], "x", encoding="utf-8") as out:
            json.dump(data, out, indent=2)
            out.write("\n")


if __name__ == "__main__":
    discover()
