"""Small readouts with batched exact probabilities and reverse-mode derivatives."""

import numpy as np
from scipy.optimize import minimize

SIZES = {"phase": 31, "mixer": 31, "cheap": 20, "refit": 20}
SEEDS = (11, 23, 37, 41, 53, 67, 79, 97)
EPS = 1.0e-12
L2 = 1.0e-3
FLIP = [np.arange(4) ^ (1 << q) for q in range(2)]
Z = np.array([[1, -1, 1, -1], [1, 1, -1, -1], [1, -1, -1, 1]])


def strip(w):
    """Remove the RZ affine rows and the scalar RZZ angle."""
    return np.r_[w[:10], w[20:30]]


def initial(name, seed):
    w = np.random.default_rng(seed).normal(0, 0.45, 31)
    return strip(w) if name == "refit" else w[: SIZES[name]]


def affine(x, w):
    return x @ w[:, :-1].T + w[:, -1]


def pullback(x, g):
    return np.column_stack((g.T @ x, g.sum(axis=0))).ravel()


def encode(name, w, x):
    """First affine map. x is a batch of normalized recurrent states."""
    if name == "phase":
        w = w[:-1]
    elif name == "mixer":
        w = w[:15]
    return affine(x, w.reshape(-1, 5))


def rotate(s, angle, q, axis):
    c, d = np.cos(angle[:, None] / 2), np.sin(angle[:, None] / 2)
    factor = -1j if axis == "x" else -Z[q]
    return c * s + factor * d * s[:, FLIP[q]]


def simulate(w, a):
    phase = len(w) == 31
    s = np.zeros((len(a), 4), dtype=complex)
    s[:, 0] = 1.0
    ys = []
    for q in (0, 1):
        s = rotate(s, a[:, q], q, "y")
        ys.append(s)
    if phase:
        # The three commuting diagonal rotations in one pass.
        # Preserve the pre-phase state in ys for the reverse pass.
        s = s * np.exp(-0.5j * (a[:, 2:4] @ Z[:2] + w[-1] * Z[2]))
    xs = []
    for q in (0, 1):
        s = rotate(s, a[:, q - 2], q, "x")
        xs.append(s)
    return np.abs(s) ** 2, (ys, xs)


def backward(w, a, cache, g):
    ys, xs = cache
    adj = 2 * g * xs[-1]
    da = np.empty_like(a)
    for q in (1, 0):
        tangent = -0.5j * xs[q][:, FLIP[q]]
        da[:, q - 2] = (adj.conj() * tangent).real.sum(axis=1)
        adj = rotate(adj, -a[:, q - 2], q, "x")
    dzz = None
    if len(w) == 31:
        angles = a[:, 2:4] @ Z[:2] + w[-1] * Z[2]
        adj *= np.exp(0.5j * angles)
        diag = (adj.conj() * (-0.5j * ys[-1])).real @ Z.T
        da[:, 2:4] = diag[:, :2]
        dzz = diag[:, 2].sum()
    for q in (1, 0):
        tangent = -0.5 * Z[q] * ys[q][:, FLIP[q]]
        da[:, q] = (adj.conj() * tangent).real.sum(axis=1)
        adj = rotate(adj, -a[:, q], q, "y")
    return da, dzz


def score(name, w, a):
    if name in ("phase", "refit", "removed"):
        return simulate(w, a)
    hidden = None
    if name == "mixer":
        hidden = np.tanh(a)
        a = affine(hidden, w[15:].reshape(4, 4))
    e = np.exp(a - a.max(axis=1, keepdims=True))
    return e / e.sum(axis=1, keepdims=True), hidden


def predict(name, w, x):
    return score(name, w, encode(name, w, x))[0]


def nll(p, y):
    return -np.log(p[np.arange(len(y)), y] + EPS).mean()


def objective(w, name, x, y):
    a = encode(name, w, x)
    p, cache = score(name, w, a)
    g = np.zeros_like(p)
    i = np.arange(len(y))
    g[i, y] = -1 / (len(y) * (p[i, y] + EPS))
    if name in ("phase", "refit"):
        da, dzz = backward(w, a, cache, g)
        grad = pullback(x, da)
        if dzz is not None:
            grad = np.r_[grad, dzz]
    else:
        dz = p * (g - (p * g).sum(axis=1, keepdims=True))
        if name == "mixer":
            dh = (dz @ w[15:].reshape(4, 4)[:, :3]) * (1 - cache**2)
            grad = np.r_[pullback(x, dh), pullback(cache, dz)]
        else:
            grad = pullback(x, dz)
    return nll(p, y) + 0.5 * L2 * (w @ w), grad + L2 * w


def fit(name, seed, x, y):
    return minimize(
        objective,
        initial(name, seed),
        args=(name, x, y),
        method="L-BFGS-B",
        jac=True,
        options={"maxiter": 200},
    )


def circuit(w, x, measure=False):
    """One normalized row. Independent Qiskit construction for parity and layout."""
    from qiskit import QuantumCircuit

    a = encode("phase" if len(w) == 31 else "refit", w, x[None])[0]
    qc = QuantumCircuit(2)
    for q in (0, 1):
        qc.ry(a[q], q)
    if len(w) == 31:
        for q in (0, 1):
            qc.rz(a[2 + q], q)
        qc.rzz(w[-1], 0, 1)
    for q in (0, 1):
        qc.rx(a[q - 2], q)
    if measure:
        qc.measure_all()
    return qc
