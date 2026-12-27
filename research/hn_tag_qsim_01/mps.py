"""Mixed-canonical adjacent gate simulation and independently checkable outputs."""
from math import isqrt
import numpy as np
from models import KICK, COUPLING, norm2, exact_observables

BITS = 44
SCALE = 1 << BITS
UNIT = 10**12  # outward rounding for probabilities or distances


def simulate(c, cap):
    if cap < 1:
        raise ValueError("Positive bond cap required")
    cores = [np.array([1., 0.], complex).reshape(1, 2, 1) for _ in range(c.n)]
    center = 0
    peak = 1
    tails = []
    a, b, d = KICK
    one = (np.array([[a, -1j*b], [-1j*b, a]])/d if c.t else
           np.array([[1, 1], [1, -1]]) / np.sqrt(2))
    if c.t:
        f, g, h = COUPLING[c.kind]
        phase = (f - 1j*g*np.array([[1, -1], [-1, 1]]))/h
    else:
        phase = np.array([[1., 1.], [1., -1.]])
    for gate, i, j in c.gates(route=True):
        if j is None:
            cores[i] = np.einsum("ab,lbr->lar", one, cores[i])
            continue
        if j != i+1:
            raise ValueError("Non-local MPS update")
        while center < i:
            u = cores[center]
            q, r = np.linalg.qr(u.reshape(-1, u.shape[2]))
            cores[center] = q.reshape(u.shape[0], 2, -1)
            cores[center+1] = np.tensordot(r, cores[center+1], axes=1)
            center += 1
        while center > j:
            u = cores[center]
            q, r = np.linalg.qr(u.reshape(u.shape[0], -1).T)
            cores[center] = q.T.reshape(-1, 2, u.shape[2])
            cores[center-1] = cores[center-1] @ r.T
            center -= 1
        pair = np.tensordot(cores[i], cores[j], axes=1)
        pair = pair.swapaxes(1, 2) if gate == "swap" else pair*phase[None, :, :, None]
        x, _, _, y = pair.shape
        u, s, v = np.linalg.svd(pair.reshape(2*x, 2*y), full_matrices=False)
        k = min(cap, max(1, int((s > 1e-13).sum())))
        tails.append(float(np.linalg.norm(s[k:])/np.linalg.norm(s)))
        s = s[:k]/np.linalg.norm(s[:k])
        cores[i] = u[:, :k].reshape(x, 2, k)
        cores[j] = (s[:, None]*v[:k]).reshape(k, 2, y)
        center = j
        peak = max(peak, k)
    # Make each saved state an exact dyadic tensor network.
    packed = [np.rint(np.stack((u.real, u.imag))*SCALE).astype(np.int64) for u in cores]
    return packed, peak, tails


def cmul(a, b):
    x, y = a
    u, v = b
    return x@u-y@v, x@v+y@u


def unpack(cores, cap):
    """Expand by balanced products over Python integers. Global scale cancels."""
    prev = 1
    blocks = []
    for u in cores:
        if (u.dtype != np.int64 or u.ndim != 4 or u.shape[:3] != (2, prev, 2)
                or not 1 <= u.shape[-1] <= cap):
            raise ValueError("Invalid MPS shapes or cap")
        prev = u.shape[-1]
        blocks.append(tuple(u.astype(object)))
    if prev != 1:
        raise ValueError("Nontrivial final bond")

    def join(arr):
        if len(arr) == 1:
            return arr[0]
        mid = len(arr)//2
        a = join(arr[:mid])
        b = join(arr[mid:])
        x, m, k = a[0].shape
        _, n, y = b[0].shape
        v = cmul([u.reshape(x*m, k) for u in a],
                 [u.reshape(k, n*y) for u in b])
        return tuple(u.reshape(x, m*n, y) for u in v)

    # MPS leg 0 is the most significant axis. Qiskit bit 0 is least significant.
    return tuple(u.reshape([2]*len(cores)).T.flatten() for u in join(blocks))


def ceil_root(a):
    if a < 0:
        raise ValueError("Negative squared norm")
    return isqrt(a) + (isqrt(a)**2 != a)


def distance_up(z, w):
    """Ceil of 10^12 times pure-state trace distance, computed entirely in Z."""
    a, b = z
    x, y = w
    total = norm2(z)*norm2(w)
    if not total:
        raise ValueError("Zero state")
    residual = total - int(a@x + b@y)**2 - int(a@y - b@x)**2
    return ceil_root((residual*UNIT**2 + total - 1)//total)


def certify(c, z, cores, cap):
    if len(cores) != c.n:
        raise ValueError("Wrong site count")
    w = unpack(cores, cap)
    d = distance_up(z, w)
    ref, est = exact_observables(c, z), exact_observables(c, w)
    largest = 0
    for key, (a, b) in ref.items():
        x, y = est[key]
        diff = (abs(a*y-b*x)*UNIT + b*y-1)//(b*y)
        if diff > 2*d:
            raise ArithmeticError("Observable outside trace-distance bound")
        largest = max(largest, diff)
    return {"D_up_1e12": d, "obs_error_up_1e12": largest,
            "max_bond": max(u.shape[-1] for u in cores),
            "entries": sum(u.size//2 for u in cores)}
