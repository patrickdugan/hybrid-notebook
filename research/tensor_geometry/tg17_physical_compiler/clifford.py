"""Phase-exact two-qubit synthesis over H, S, S† and both directions of CX.

A 4 x 4 matrix is a row-major bytes object. Entry 0 means zero, entry
1+8d+k means omega^k / sqrt(2)^d. Arithmetic derives from Z[omega],
omega^4 = -1. Unexpected amplitudes raise instead of being rounded.
"""

from array import array
from collections import deque
from functools import cache
from heapq import heappop, heappush
from itertools import product

ZERO = (0, 0, 0, 0)
ONE = (1, 0, 0, 0)
ROOT = (0, 1, 0, -1)  # sqrt(2)


def times(x, y):
    out = [0] * 4
    for i, a in enumerate(x):
        for j, b in enumerate(y):
            out[(i + j) % 4] += a * b if i + j < 4 else -a * b
    return tuple(out)


def phase(k):
    return tuple((-1) ** ((k % 8) // 4) if i == k % 4 else 0 for i in range(4))


# Coefficients at denominator two. All products below use denominator four.
COEFF = [ZERO] + [
    times(scale, phase(k)) for scale in ((2, 0, 0, 0), ROOT, ONE) for k in range(8)
]
CODE = {tuple(2 * a for a in x): i for i, x in enumerate(COEFF)}
PROD = [[times(x, y) for y in COEFF] for x in COEFF]
ROT = [
    bytes([0] + [1 + 8 * d + (k + j) % 8 for d in range(3) for k in range(8)])
    + bytes(range(25, 256))
    for j in range(8)
]
CONJ = bytes([0] + [1 + 8 * d + (-k) % 8 for d in range(3) for k in range(8)])
ADD = {
    (i, j): CODE[v]
    for i, x in enumerate(COEFF)
    for j, y in enumerate(COEFF)
    if (v := times(tuple(a + b for a, b in zip(x, y)), ROOT)) in CODE
}
E = bytes(int(i == j) for i in range(4) for j in range(4))


def adjoint(u):
    return bytes(CONJ[u[4 * j + i]] for i in range(4) for j in range(4))


def mm(a, b):
    """Multiply Clifford matrices only. Rightmost acts first."""
    out = bytearray()
    for i in range(0, 16, 4):
        row = [(4 * k, PROD[a[i + k]]) for k in range(4) if a[i + k]]
        for j in range(4):
            x = y = z = w = 0
            for k, table in row:
                p, q, r, s = table[b[k + j]]
                x, y, z, w = x + p, y + q, z + r, w + s
            out.append(CODE[x, y, z, w])
    return bytes(out)


def apply(u, gate):
    """Left multiply one primitive. Wire 0 is the most significant bit."""
    a, b, c, d = u[:4], u[4:8], u[8:12], u[12:]
    if gate == "CX01":
        return a + b + d + c
    if gate == "CX10":
        return a + d + c + b
    op, wire = gate
    if wire not in "01":
        raise ValueError("bad wire")
    if op == "H":
        x, y = (a + b, c + d) if wire == "0" else (a + c, b + d)
        plus = bytes(ADD[t] for t in zip(x, y))
        minus = bytes(ADD[t] for t in zip(x, y.translate(ROT[4])))
        if wire == "0":
            return plus + minus
        return plus[:4] + minus[:4] + plus[4:] + minus[4:]
    rot = ROT[{"S": 2, "D": 6}[op]]
    if wire == "0":
        return a + b + (c + d).translate(rot)
    return a + b.translate(rot) + c + d.translate(rot)


def run(word, start=E):
    for g in word:
        start = apply(start, g)
    return start


def inverse(word):
    return tuple({"S": "D", "D": "S"}.get(g[0], g[0]) + g[1:] for g in reversed(word))


def project(u):
    """For orbit counting only. Never used for the synthesis lookup."""
    k = next(x - 1 for x in u if x)
    return u.translate(ROT[-k % 8])


LOCAL = tuple(tuple(g + q for g in "HSD") for q in "01")
SERIAL = [(g,) for g in LOCAL[0] + LOCAL[1] + ("CX01", "CX10")]
LAYERS = SERIAL + list(product(*LOCAL))
DURATION = [3 if layer[0].startswith("CX") else 1 for layer in LAYERS]


@cache
def group():
    """Complete Cayley graph. Build parallel layers by composing row indices."""
    index, values = {E: 0}, [E]
    edges = [array("I") for _ in SERIAL]
    for u in values:
        for col, (g,) in zip(edges, SERIAL):
            v = apply(u, g)
            if v not in index:
                index[v] = len(values)
                values.append(v)
            col.append(index[v])
    for i, j in product(range(3), range(3, 6)):
        edges.append(array("I", (edges[j][k] for k in edges[i])))
    return index, values, edges


class Synthesis:
    """Dijkstra on actual unitaries. Tie break by work, then ticks."""

    def __init__(self, rate):
        if type(rate) is not int or rate < 0:
            raise ValueError("nonnegative integer time price required")
        index, _, edges = group()
        self.rate = rate
        # A simple path uses fewer than |G| layers of price at most 2+3r.
        self.dist = [(len(index) * (2 + 3 * rate), 0, 0)] * len(index)
        self.prev = [None] * len(index)
        self.dist[0] = (0, 0, 0)
        queue = [(self.dist[0], 0)]
        steps = [(len(g) + rate * d, len(g), d) for g, d in zip(LAYERS, DURATION)]
        while queue:
            best, i = heappop(queue)
            if self.dist[i] != best:
                continue
            for j, (ds, dw, dt) in enumerate(steps):
                k = edges[j][i]
                new = best[0] + ds, best[1] + dw, best[2] + dt
                if new < self.dist[k]:
                    self.dist[k], self.prev[k] = new, (i, j)
                    heappush(queue, (new, k))

    def metric(self, u):
        return self.dist[group()[0][u]]

    def layers(self, u):
        i = group()[0][u]
        result = []
        while i:
            i, j = self.prev[i]
            result.append(LAYERS[j])
        return tuple(reversed(result))

    def check(self):
        """All potential inequalities and tight parents certify every optimum."""
        index, values, edges = group()
        assert len(index) == 92160 and self.dist[0] == (0, 0, 0)
        for i, (s, w, t) in enumerate(self.dist):
            assert s == w + self.rate * t
            for j, layer in enumerate(LAYERS):
                k, d = edges[j][i], DURATION[j]
                bound = s + len(layer) + self.rate * d, w + len(layer), t + d
                assert self.dist[k] <= bound
                if self.prev[k] == (i, j):
                    assert self.dist[k] == bound
            if i:
                p, j = self.prev[i]
                assert edges[j][p] == i and self.dist[p] < self.dist[i]
                assert run(LAYERS[j], values[p]) == values[i]


@cache
def synth(rate):
    return Synthesis(rate)


@cache
def one_wire():
    words, todo = {E: ()}, deque([E])
    while todo:
        u = todo.popleft()
        for g in LOCAL[0]:
            v = apply(u, g)
            if v not in words:
                words[v] = words[u] + (g,)
                todo.append(v)
    return words


@cache
def internal():
    """All distinct A tensor B, including every central phase exactly once."""
    reps = {}
    for u, w in one_wire().items():
        reps.setdefault(project(u), tuple(g[0] + "1" for g in w))
    return tuple(run(w, u) for u, w in product(one_wire(), reps.values()))
