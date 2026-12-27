"""Verified Schmidt probability enclosures. LAPACK only proposes witnesses."""
import numpy as np
from models import norm2
from mps import SCALE, ceil_root, cmul

EPS_DEN = 20  # trace distance 1/20


def cut_rank(c, i):
    """Row elimination over GF(2) for the crossing adjacency."""
    rows = [0]*i
    for x, y in c.edges:
        if x < i <= y:
            rows[x] ^= 1 << (y-i)
    basis = {}
    for row in rows:
        while row:
            bit = row.bit_length()-1
            if bit not in basis:
                basis[bit] = row
                break
            row ^= basis[bit]
    return len(basis)


def adjoint(a):
    return a[0].T, -a[1].T


def gram(z, i):
    a = tuple(u.reshape(-1, 1 << i) for u in z)
    if a[0].shape[0] > a[0].shape[1]:
        a = adjoint(a)
    return cmul(a, adjoint(a))


def propose(g, norm):
    rho = (g[0]/norm).astype(float) + 1j*(g[1]/norm).astype(float)
    p, v = np.linalg.eigh(rho)
    v = v[:, ::-1]
    return (np.rint(p[::-1].clip(0, 1)*SCALE).astype(np.int64),
            np.rint(np.stack((v.real, v.imag))*SCALE).astype(np.int64))


def verify(g, norm, p, v):
    """Return a common absolute radius in units 1/SCALE using integer residuals."""
    m = len(g[0])
    if (v.shape != (2, m, m) or p.shape != (m,) or
            v.dtype != np.int64 or p.dtype != np.int64 or
            np.any(p[:-1] < p[1:]) or min(p) < 0 or max(p) > SCALE):
        raise ValueError("Invalid spectrum proposal")
    p, v = p.astype(object), tuple(v.astype(object))
    x, y = cmul(adjoint(v), v)
    x -= SCALE**2*np.eye(m, dtype=object)
    defect = ceil_root(norm2((x, y)))
    if defect >= SCALE**2:
        raise ValueError("Singular basis not excluded")
    r = tuple(a*SCALE - b*p*norm for a, b in zip(cmul(g, v), v))
    residual = ceil_root(norm2(r))
    return (residual+2*norm*defect+norm*SCALE-1)//(norm*SCALE)


def rank_bracket(p, radius, budget_den):
    """Bracket least rank whose probability tail is <= 1/budget_den."""
    lower = upper = None
    prefix = 0
    for k, val in enumerate(p, 1):
        prefix += int(val)
        lo, hi = SCALE-prefix-k*radius, SCALE-prefix+k*radius
        if lo*budget_den <= SCALE and lower is None:
            lower = k
        if hi*budget_den <= SCALE and upper is None:
            upper = k
    return lower or len(p), upper or len(p)


def scan(c, z, witnesses, replay=False):
    out = []
    for i in range(1, c.n):
        if c.t:
            g, norm = gram(z, i), norm2(z)
            pk, vk = f"{c.name}.{i}.p", f"{c.name}.{i}.v"
            if not replay:
                witnesses[pk], witnesses[vk] = propose(g, norm)
            p = witnesses[pk]
            r = verify(g, norm, p, witnesses[vk])
            structural = 2**min(i, c.n-i, c.t)
        else:
            structural = 1 << cut_rank(c, i)
            p = [SCALE//structural]*structural
            r = 0
        lo, hi = rank_bracket(p, r, EPS_DEN**2)
        _, sufficient = rank_bracket(p, r, EPS_DEN**2*(c.n-1))
        if not 1 <= lo <= hi <= sufficient <= structural:
            raise ArithmeticError("Inconsistent thresholds")
        out.append({"cut": i, "geometry_cap": structural, "p_scaled": list(map(int, p)),
                    "radius_scaled": int(r), "necessary": lo,
                    "cut_sufficient": hi, "tt_sufficient": sufficient})
    return out
