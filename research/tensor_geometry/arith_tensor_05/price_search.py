"""Numerical discovery of a rational physical policy, with exact acceptance."""
from fractions import Fraction as Q
import json
import sys
import xor_policy as x
from traffic import cc, qt, E, L, dot, ROOT


def optimize(mode, route, serial):
    import numpy as np
    from scipy.optimize import minimize
    rates = cc.rates(mode)
    seed0 = (Q(1), Q(0), Q(0))
    fixed = [float(dot(cc.ledger(x.ledger(route, seed0, serial, skip)), rates)) for skip in (True, False)]
    slope = float(rates[5]+route[1]*rates[6])
    lam = np.array(L, float)
    def unpack(v):
        return v[0], np.r_[v[1:3], 1-v[1:3].sum()], v[3:]
    def cost(v):
        k, p, _ = unpack(v)
        return k*fixed[0]+(1-k)*(fixed[1]+slope*(p[1]*.5+p[2]))
    def fidelity(v):
        k, p, d = unpack(v)
        m = lam-[k, 0, 0]
        f = .5*k
        for u in range(4):
            col = [x.label(i, u) for i in range(3)]
            w = d if u == 0 else np.array([1-d[i] if i == j else 1 for i,j in enumerate(col)])
            f += np.sum(np.sqrt(lam*m*p[col]*w))**2
        return f
    ans = minimize(cost, [.12, .52, .3, .21, .18, .18],
                   constraints=dict(type="ineq", fun=lambda v: fidelity(v)-.9),
                   bounds=[(.01, .25), (.45, .59), (.26, .33)]+[(.025, .4)]*3,
                   method="SLSQP", options=dict(ftol=1.e-13, maxiter=300))
    assert abs(fidelity(ans.x)-.9) < 1.e-9
    _, p, d = unpack(ans.x)
    def fraction(v):
        return Q(round(float(v)*10**8), 10**8)
    p = list(map(fraction, p[:2]))
    plan = dict(seed=p+[1-sum(p)], diagonal=list(map(fraction, d)))
    # For these fixed parameters fidelity decreases with skip locally.
    # Acceptance is rechecked at the actual point by integer square roots.
    lo, hi = 0, 25*10**10
    while hi-lo > 1:
        mid = (lo+hi)//2
        try:
            x.exact(dict(plan, skip=Q(mid, 10**12)))
            lo = mid
        except AssertionError:
            hi = mid
    plan["skip"] = Q(lo, 10**12)
    exact = x.exact(plan)
    assert exact["fidelity_floor"] >= qt.TARGET
    return plan


def candidates(mode):
    out = []
    for serial in (False, True):
        for route in cc.LINKS:
            plan = optimize(mode, route, serial)
            row = next(r for r in x.schedules(mode, x.exact(plan))
                       if r["serial"] == serial and r["route"] == route)
            out.append(dict(plan=plan, serial=serial, route=route, price=row["cost"]))
    return out


if __name__ == "__main__":
    data = {m: candidates(m) for m in ("calendar", "distance")}
    raw = (json.dumps(data, default=str, indent=2, sort_keys=True)+"\n").encode()
    dest = ROOT/"POLICIES.json"
    if sys.argv[1:] == ["--write"]:
        dest.write_bytes(raw)
    assert dest.read_bytes() == raw
    print("PASS eight schedule-specific rational candidates")
