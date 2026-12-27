"""Logical gates, an integer state oracle, and the common Qiskit representation."""
from dataclasses import dataclass
from math import atan2
import numpy as np
from qiskit import QuantumCircuit

# exp(-i theta X) with (cos theta, sin theta) = (4,3)/5.
KICK = (4, 3, 5)
COUPLING = {"weak": (99, 20, 101), "strong": (4, 3, 5)}
GRAPH = ("path", "star", "clique", "paired", "crossed")


@dataclass(frozen=True)
class Case:
    kind: str
    n: int
    t: int = 0

    def __post_init__(self):
        if self.n < 2 or self.n % 2:
            raise ValueError("Use an even number of sites")
        if not ((self.kind in GRAPH and self.t == 0) or
                (self.kind in COUPLING and self.t > 0)):
            raise ValueError("Unknown family or layer count")

    @property
    def name(self):
        return f"{self.kind}-{self.n}-{self.t}"

    @property
    def edges(self):
        n = self.n
        if self.kind == "paired":
            return [(i, i+1) for i in range(0, n, 2)]
        if self.kind == "crossed":
            return [(i, i+n//2) for i in range(n//2)]
        if self.kind == "star":
            return [(0, i) for i in range(1, n)]
        if self.kind == "clique":
            return [(i, j) for i in range(n) for j in range(i+1, n)]
        return [(i, i+1) for parity in [0, 1] for i in range(parity, n-1, 2)]

    def gates(self, route=False):
        for _ in range(self.t or 1):
            for i in range(self.n):
                yield ("rx" if self.t else "h", i, None)
            for i, j in self.edges:
                moves = list(range(i, j-1)) if route else []
                for k in moves:
                    yield "swap", k, k+1
                yield ("rzz" if self.t else "cz"), i+len(moves), j
                for k in reversed(moves):
                    yield "swap", k, k+1

    def circuit(self, route=False, basis=None):
        qc = QuantumCircuit(self.n, name=self.name)
        for gate, i, j in self.gates(route):
            if gate == "rx":
                qc.rx(2*atan2(KICK[1], KICK[0]), i)
            elif gate == "rzz":
                a, b, _ = COUPLING[self.kind]
                qc.rzz(2*atan2(b, a), i, j)
            elif gate == "h":
                qc.h(i)
            elif gate == "cz":
                qc.cz(i, j)
            else:
                qc.swap(i, j)
        if basis is not None:
            if basis not in ("Z", "X"):
                raise ValueError("Unknown measurement basis")
            if basis == "X":
                qc.h(range(self.n))
            qc.measure_all()
        return qc


def suite():
    for n in (4, 6, 8, 10, 12):
        for kind in COUPLING:
            for t in (1, 2, 4):
                yield Case(kind, n, t)
        for kind in GRAPH:
            yield Case(kind, n)


def norm2(z):
    a, b = z
    return int((a*a + b*b).sum())


def normalized(z):
    a, b = z
    # Remove the common scale before binary64 conversion.
    s = max(abs(a).max(), abs(b).max())
    v = (a/s).astype(float) + 1j*(b/s).astype(float)
    return v / np.linalg.norm(v)


def exact(c):
    """Unnormalized Gaussian integers. Site i is bit i, as in Qiskit."""
    x = np.arange(2**c.n)
    if not c.t:
        parity = np.zeros_like(x)
        for i, j in c.edges:
            parity ^= (x >> i) & (x >> j) & 1
        return (1-2*parity).astype(object), np.zeros(len(x), dtype=object)
    re = (x == 0).astype(int).astype(object)
    im = np.zeros(len(x), dtype=object)
    a, b, d = KICK
    f, g, h = COUPLING[c.kind]
    for _ in range(c.t):
        for i in range(c.n):
            flip = x ^ (1 << i)
            re, im = a*re + b*im[flip], a*im - b*re[flip]
        for i, j in c.edges:
            v = g*(1-2*(((x >> i) ^ (x >> j)) & 1)).astype(object)
            re, im = f*re + v*im, f*im - v*re
    if norm2((re, im)) != (d**c.n * h**(c.n-1))**(2*c.t):
        raise ArithmeticError("Incorrect unitary normalization")
    return re, im


def exact_observables(c, z):
    """Return (numerator, denominator) for each Pauli average."""
    a, b = z
    x = np.arange(len(a))
    p = a*a + b*b
    norm = int(p.sum())
    signs = [1-2*((x >> i) & 1) for i in range(c.n)]
    if c.t:
        zz = sum(signs[i]*signs[i+1] for i in range(c.n-1))
        mx = sum(int((a*a[x ^ (1 << i)] + b*b[x ^ (1 << i)]).sum())
                 for i in range(c.n))
        return {"Z": (int((p*sum(signs)).sum()), norm*c.n),
                "ZZ": (int((p*zz).sum()), norm*(c.n-1)),
                "X": (mx, norm*c.n)}
    stabilizers = 0
    for i in range(c.n):
        s = np.ones_like(x)
        for u, v in c.edges:
            if i in (u, v):
                s *= signs[u+v-i]
        flip = x ^ (1 << i)
        stabilizers += int((s*(a*a[flip]+b*b[flip])).sum())
    return {"K": (stabilizers, norm*c.n)}


def observables(c, z):
    return {key: a/b for key, (a, b) in exact_observables(c, z).items()}


def aer_vector(qc, simulator):
    experiment = qc.copy()
    experiment.save_statevector()
    result = simulator.run(experiment, shots=1).result()
    if not result.success:
        raise RuntimeError(result.status)
    return np.asarray(result.get_statevector())


def aligned_error(a, b):
    phase = np.vdot(a, b)
    if not abs(phase):
        return float(np.linalg.norm(a) + np.linalg.norm(b))
    return float(np.linalg.norm(b - a*(phase/abs(phase))))
