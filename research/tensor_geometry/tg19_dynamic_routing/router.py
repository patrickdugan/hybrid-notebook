"""Independent reversible-token router. No Qiskit layout or routing passes."""

from functools import cache
from random import Random

from rewrite import distances, graph


@cache
def paths(n):
    d = distances(n)[0]
    adj = [[] for _ in range(n)]
    for a, b in graph(n):
        adj[a].append(b)
    return [
        [
            [
                (p, q)
                for p, r in ((a, b), (b, a))
                for q in adj[p]
                if d[q][r] == d[a][b] - 1
            ]
            for b in range(n)
        ]
        for a in range(n)
    ]


def route(n, gates, seed):
    """Look ahead on CX pairs, then keep the resulting permutation.

    Refine an initial placement by forward/backward sweeps of a short prefix.
    Scores count next interactions, discounting more distant ones. Routing a
    single CX never moves an endpoint away from the other. SWAP is expanded
    immediately to prevent a downstream permutation-elision pass.
    """
    rand = Random(seed)
    loc = list(range(n))
    rand.shuffle(loc)
    token = [0] * n
    for i, q in enumerate(loc):
        token[q] = i
    dist = distances(n)[0]
    options = paths(n)
    future = [(a, b) for op, *w in gates if op == "CX" for a, b in [w]]
    out = []
    count = 0
    weights = (9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1, 1)

    def move(p, q):
        a, b = token[p], token[q]
        token[p], token[q] = b, a
        loc[a], loc[b] = q, p

    def bring(a, b, sequence, i, emit):
        nonlocal count
        if dist[loc[a]][loc[b]] == 1:
            return
        window = sequence[i + 1 : i + 1 + len(weights)]
        while dist[loc[a]][loc[b]] > 1:
            choices = options[loc[a]][loc[b]]
            best = None
            ties = []
            for p, q in choices:
                move(p, q)
                score = sum(
                    w * dist[loc[u]][loc[v]] for w, (u, v) in zip(weights, window)
                )
                move(p, q)
                if best is None or score < best:
                    ties = [(p, q)]
                    best = score
                elif score == best:
                    ties.append((p, q))
            p, q = rand.choice(ties)
            move(p, q)
            if emit:
                out.extend((("CX", p, q), ("CX", q, p), ("CX", p, q)))
                count += 1

    prefix = future[:1024]
    for seq in [prefix, prefix[::-1]] * 2:
        for i, (a, b) in enumerate(seq):
            bring(a, b, seq, i, False)
    start = loc.copy()
    i = 0
    for op, *w in gates:
        if op == "CX":
            bring(*w, future, i, True)
            i += 1
        elif len(w) != 1:
            raise ValueError(op)
        out.append((op, *(loc[q] for q in w)))
    return out, start, loc, count
