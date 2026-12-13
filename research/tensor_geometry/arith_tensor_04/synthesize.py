"""Find the rank-three circuit and a piecewise affine reverse witness.
Search is numerical. The independent qutrit.py checks all claims exactly.
"""
import os
for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS"):
    os.environ[key] = "1"

from functools import lru_cache
from fractions import Fraction as Q
import json
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import minimize, nnls, root
import qutrit as qt

L, E = np.array(qt.L, float), np.array(qt.E, float)
D = 10**14


def equations(v):
    """Stationarity for skipping part of label 0 and a full-rank seed."""
    z = v[:3, None]+np.r_[v[3:5], 0.]
    alpha, k = v[5], v[10]
    p = np.r_[v[6:8], 1-v[6:8].sum()]
    s = np.r_[v[8:10], 1-v[8:10].sum()]
    prices = alpha*L[:, None]/z
    H = L[:, None]*s[:, None]*p/z**2
    Y = prices@p-E@p-.75
    f = H.sum()/3*(1-k)+k*L[0]
    return np.r_[v[:5].sum()-1, np.diff(H.sum(0)), np.diff(H.sum(1)),
                 np.diff(s@prices-E), ((1-k)*s-L)[:2]+[k, 0], Y[0]-alpha*L[0], f-.9]


def find_plan():
    start = [.41, .22, .13, .17, .06, 1.85, .55, .30, .42, .34, .12]
    sol = root(equations, start, tol=1.e-12)
    assert sol.success and np.max(abs(sol.fun)) < 1.e-11
    v = sol.x
    z = v[:3, None]+np.r_[v[3:5], 0.]
    p = np.r_[v[6:8], 1-v[6:8].sum()]
    s = np.r_[v[8:10], 1-v[8:10].sum()]
    H = L[:, None]*s[:, None]*p/z**2
    # Fix a five-permutation face for reproducibility.
    B = np.array([np.eye(3)[list(pi)].ravel() for pi in qt.PERMS[:5]]).T
    weights, residual = nnls(B, H.ravel())
    assert residual < 1.e-9
    def rounded(x):
        return Q(round(x*10**12), 10**12)
    plan = dict(skip=Q(int(v[10]*10**12), 10**12),
                seed=[rounded(p[0]), rounded(p[1]), 1-rounded(p[0])-rounded(p[1])],
                flow=[rounded(float(w)) for w in weights]+[0])
    qt.primal(plan)
    a = Q("1.99960763207774")
    Y = list(map(Q, ("0.99980381604089", "0.71919526891508", "0.67402634561138")))
    assert abs(float(a)-v[5]) < 1.e-10
    assert np.max(np.abs(v[5]*L*((1/z)@p)-E@p-.75-np.asarray(Y, float))) < 1.e-10
    return plan, a, Y


def generate():
    plan, alpha, y = find_plan()
    a, Y = float(alpha), np.array(y, float)
    z0 = np.array([.55, .41, .31])
    t = (a*L/(a*L+.5*z0))**2
    offset = np.sum(z0*np.sqrt(t))-t@z0

    @lru_cache(None)
    def vertex(point):
        p = np.array(point, float)
        def slack(x):
            h = x[:3, None]+np.r_[x[3:5], 0]
            return np.r_[Y+.75+E@p-a*L*(1/h@p)-x[5], 1-x[:5].sum(),
                         .99995-offset-t@h[:, 0], x[3]-x[4]]

        def jac(x):
            h = x[:3, None]+np.r_[x[3:5], 0]
            u = a*L[:, None]*p/h**2
            return np.vstack([np.column_stack((np.diag(u.sum(1)), u[:, :2], -np.ones(3))),
                              [-1]*5+[0], np.r_[-t, -t.sum(), 0, 0], [0, 0, 0, 1, -1, 0]])
        opt = minimize(lambda x: -x[5], [.387, .244, .145, .164, .060, 0.],
                       bounds=[(.04, 1)]*3+[(0, 1)]*2+[(-1, 1)],
                       jac=lambda x: np.array([0.]*5+[-1.]), method="SLSQP",
                       constraints=dict(type="ineq", fun=slack, jac=jac),
                       options=dict(ftol=3.e-13, maxiter=100))
        v = [int(np.floor(k*D)) for k in opt.x[:5]]
        v[3] = max(v[3], v[4])
        # Polish the primal constraints directly with fixed column offsets.
        # A tiny residual left by the nonlinear solver need not have the right sign.
        budget = y.copy()
        for i in qt.I:
            target = (budget[i]+qt.R_FEE+qt.dot(point, qt.E))/(alpha*qt.L[i])
            lo, hi = 0, D
            for _ in range(48):
                if lo+1 == hi:
                    break
                m = (lo+hi)//2
                if sum(point[j]*D/(m+t0) for j, t0 in enumerate(v[3:]+[0])) <= target:
                    hi = m
                else:
                    lo = m
            v[i] = hi
        extra = (D-sum(v))//3
        assert extra > 0, (point, extra)
        for i in qt.I:
            v[i] += extra
        return v

    table, leaves = {}, []
    def visit(tri, code=""):
        assert len(code) < 24, (code,tri[0],vertex(tri[0]))
        rows = [vertex(p) for p in tri]
        if min(qt.residuals(tri, rows, D, alpha, y)) > 0:
            table.update(zip(tri, rows))
            leaves.append(code)
        else:
            for k, child in enumerate(qt.split(tri)):
                visit(child, code+str(k))
    visit(qt.TRI)
    data = dict(plan=plan, alpha=alpha, root=y,
                reverse=dict(scale=D, vertices=sorted(table.items()), leaves=leaves))
    qt.verify(data)
    return data


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("assertions required")
    raw = (json.dumps(generate(), sort_keys=True, indent=2, default=str)+"\n").encode()
    out = Path(__file__).with_name("COVER.json")
    if sys.argv[1:] == ["--write"]:
        out.write_bytes(raw)
    assert out.read_bytes() == raw
    print("PASS resynthesized policy and uniform reverse cover")
