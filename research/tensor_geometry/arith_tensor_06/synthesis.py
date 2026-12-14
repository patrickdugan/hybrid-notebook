"""Joint-slope numerical discovery. The adaptive subdivision is from AT-05 search.py."""
from calendar06 import ROOT, verify, routes, CASES, t, Q, sys, json
from functools import lru_cache
from search import at04, L, E, qt, D, np, root, minimize, policy


def fixed(routes, alpha):
    # Keep the physical slope fixed and drop the fidelity stationarity equation.
    plan, _, _ = policy(routes)
    slope, _, fee = min(routes, key=lambda u: u[0]*Q(1, 3)+u[2])
    def equations(v):
        r = at04.equations(v)
        r[-2] += float(qt.R_FEE-fee/slope)
        r[-1] = v[5]-float(alpha/slope)
        return r
    opt = root(equations, [.41, .22, .13, .17, .06, 1.85, .55, .30, .42, .34, .12], tol=1.e-12)
    assert opt.success and np.max(abs(opt.fun)) < 1.e-10
    v = opt.x
    p = np.r_[v[6:8], 1-v[6:8].sum()]
    z = v[:3, None]+np.r_[v[3:5], 0.]
    price = float(alpha)*L*((1/z)@p)-float(slope)*(E@p)-float(fee)
    return plan, [Q(round(x*D)+100, D) for x in map(float, price)]


def solve(mode, routes, alpha):
    plan, y = fixed(routes, alpha)
    reserve = Q(65, 1000)
    a = float(alpha)
    extra = max(new[2]-old[2] for new, old in zip(routes, t.charges(mode)))
    tang, base = t.continuation(alpha, min(f for _, f, _ in routes)-extra-reserve)
    g = np.asarray(tang, float)
    @lru_cache(None)
    def vertex(point):
        p = np.array(point, float)
        cost = min(fee+s*t.dot(t.E, point) for s, _, fee in routes)
        limits = [(b+cost)/(alpha*l) for b, l in zip(y, t.L)]
        def slack(x):
            h = x[:3, None]+np.r_[x[3:5], 0.]
            return np.r_[a*L*(np.asarray(limits, float)-(1/h)@p)-x[5], 1-x[:5].sum(),
                         .99995-float(base)-g@h[:, 0], x[3]-x[4]]
        def jac(x):
            h = x[:3, None]+np.r_[x[3:5], 0.]
            u = a*L[:, None]*p/h**2
            return np.vstack([np.column_stack((np.diag(u.sum(1)), u[:, :2], -np.ones(3))),
                              [-1]*5+[0], np.r_[-g, -g.sum(), 0, 0], [0, 0, 0, 1, -1, 0]])
        opt = minimize(lambda x: -x[5], [.387, .244, .145, .164, .060, 0.],
                       bounds=[(.04, 1)]*3+[(0, 1)]*2+[(-1, 1)],
                       jac=lambda x: np.array([0.]*5+[-1.]), method="SLSQP",
                       constraints=dict(type="ineq", fun=slack, jac=jac),
                       options=dict(ftol=3.e-13, maxiter=150))
        cols = sorted([int(x*D) for x in opt.x[3:5]], reverse=True)+[0]
        v = []
        for limit in limits:
            lo, hi = 0, D
            while hi-lo > 1:
                m = (lo+hi)//2
                if sum(q*D/(m+b) for q, b in zip(point, cols)) <= limit:
                    hi = m
                else:
                    lo = m
            v.append(hi)
        extra = (D-sum(v)-sum(cols))//3
        assert extra > 0, (point, extra)
        return [x+extra for x in v]+cols[:2]

    leaves, table = [], {}
    def visit(tri, code=""):
        assert len(code) < 24
        rows = [vertex(p) for p in tri]
        if min(t.quartics(tri, rows, D, alpha, y, routes)) >= 0:
            table.update(zip(tri, rows))
            leaves.append(code)
        else:
            for j, child in enumerate(qt.split(tri)):
                visit(child, code+str(j))
    visit(qt.TRI)
    result = dict(plan=plan, alpha=alpha, root=y,
                  cover=dict(scale=D, vertices=sorted(table.items()), leaves=leaves))
    t.verify(mode, result, tariffs=routes)
    return result


if __name__ == "__main__":
    for mode in t.MODES:
        _, alpha, _ = policy(routes(mode, "ready"))
        data = {k: solve(mode, routes(mode, k), alpha) for k in CASES}
        report = verify(mode, data)
        raw = (json.dumps(data, default=str, sort_keys=True, indent=2)+"\n").encode()
        path = ROOT/(mode+".json")
        if sys.argv[1:] == ["--write"]:
            path.write_bytes(raw)
        assert raw == path.read_bytes()
        for case, row in report["cases"].items():
            print("PASS", mode, case, float(row["lower"]), row["regions"])
