"""Find and then certify interpolated witnesses for the binary model."""
from fractions import Fraction as Q
from functools import lru_cache
import os
import json
import sys
import graph

for name in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS"):
    os.environ[name] = "1"
import numpy as np
from scipy.optimize import minimize


def generate(restricted):
    y = list(map(Q, ["0.864", "0.735"] if restricted else
                     ["0.88593736022", "0.68201551244"]))
    Y = np.array(y, float)
    @lru_cache(None)
    def vertex(p):
        x = float(p)
        def constraints(u):
            lo = np.array([.8/u[0], .2/(1-u[1])])
            hi = np.array([.8/u[1], .2/(1-u[0])])
            a = Y+2*(1-x)-lo
            b = Y+2*x+.5-hi
            tests = [hi-lo, 2+lo-hi]
            if restricted:
                tests += [Y+(1-x)*.5-x*lo-(1-x)*hi]
            else:
                tests += [Y+2-hi, a, b, a*b-4*x*(1-x)]
            return np.concatenate(tests)-u[2]
        sol = minimize(lambda u: -u[2], [.85, .62, 0], method="SLSQP",
                       bounds=[(.2, .96), (.2, .96), (-1, 1)],
                       constraints=dict(type="ineq", fun=constraints), options=dict(ftol=1.e-13, maxiter=160))
        a, b = [Q(round(v*10**13), 10**13) for v in map(float, sol.x[:2])]
        rows = [[Q(4, 5)/a, Q(4, 5)/b], [Q(1, 5)/(1-b), Q(1, 5)/(1-a)]]
        return p, rows
    def build(p, q, depth=0):
        assert depth < 32, (p,q)
        l, r = vertex(p), vertex(q)
        if min(graph.coefficients(y, 2, l, r, 0, Q(1, 2), restricted)) >= 0:
            return [l]
        mid = (p+q)/2
        return build(p, mid, depth+1)+build(mid, q, depth+1)
    knots = build(Q(0), Q(1))+[vertex(Q(1))]
    proof = graph.binary_proof(y, knots)
    result = graph.check(graph.binary_contract(restricted), proof)
    print("PASS product-only" if restricted else "PASS unrestricted", len(knots), float(result["bound"]))
    return proof


if __name__ == "__main__":
    proofs = {name: generate(flag) for name, flag in [("full", False), ("product", True)]}
    data = (json.dumps(proofs, sort_keys=True, default=str, indent=2)+"\n").encode()
    path = graph.ROOT/"BINARY.json"
    if sys.argv[1:] == ["--write"]:
        path.write_bytes(data)
    assert data == path.read_bytes()
