"""Finite, exact bad-family proofs. No state IDs or successor arrays are trusted."""
from collections import deque
from fractions import Fraction as Q
from itertools import combinations
from typing import NamedTuple


class Limit(Exception):
    """The caller must return UNKNOWN or a separately justified bound."""


def nat(x):
    assert type(x) is int and x >= 0
    return x


def integer(x):
    if type(x) is str:
        assert x.isascii() and x.isdecimal() and len(x) <= 200
        x = int(x)
    return nat(x)


class Graph(NamedTuple):
    m: int
    d: int
    edges: tuple
    out: tuple


def model(m, d, raw):
    assert 1 <= nat(m) <= 4096 and 1 <= nat(d) <= 64
    assert type(raw) in (list, tuple) and len(raw) <= 20000
    out, edges = [[] for _ in range(m)], []
    for s, t, rows in raw:
        assert nat(s) < m and nat(t) < m
        assert type(rows) in (list, tuple) and len(rows) == d
        assert all(type(r) in (list, tuple) and len(r) == d for r in rows)
        a = tuple(tuple(map(integer, r)) for r in rows)
        den = sum(a[0])
        assert den and all(sum(r) == den for r in a)
        out[s].append(len(edges))
        edges.append((s, t, tuple(tuple(Q(x, den) for x in r) for r in a)))
    return Graph(m, d, tuple(edges), tuple(map(tuple, out)))


def routes(g, starts):
    # Entry pruning covers every later suffix start, not just initial roots.
    assert starts and all(nat(s) < g.m for s in starts)
    path = {s: () for s in sorted(set(starts))}
    todo = deque(path)
    while todo:
        s = todo.popleft()
        for e in g.out[s]:
            t = g.edges[e][1]
            if t not in path:
                path[t] = path[s]+(e,)
                todo.append(t)
    return path


def roots(g, vertices, mode):
    assert mode in ('pair', 'reset')
    if g.d == 1:
        return
    single = tuple((i,) for i in range(g.d))
    for s in vertices:
        for rows in combinations(single, 2) if mode == 'pair' else [single]:
            yield s, rows


def step(g, state, e):
    s, rows = state
    assert nat(e) < len(g.edges)
    v, t, p = g.edges[e]
    assert v == s
    family = {tuple(j for j in range(g.d) if any(p[i][j] for i in row)) for row in rows}
    if not set.intersection(*(set(row) for row in family)):
        return t, tuple(sorted(family))
    return None


def proof(g, starts, mode, limit=20000, arcs=150000):
    """Iterative depth-first search. Store a rank or a root and a lasso."""
    reach = routes(g, starts)
    rank, active = {}, {}
    seen = 0
    nat(limit)
    nat(arcs)
    for root in roots(g, reach, mode):
        if root in rank:
            continue
        stack, path = [], []
        def enter(u):
            if len(rank)+len(active) >= limit:
                raise Limit
            active[u] = len(stack)
            stack.append([u, iter(g.out[u[0]]), 0])
        enter(root)
        while stack:
            u, it, r = stack[-1]
            e = next(it, None)
            if e is None:
                rank[u] = r
                del active[u]
                stack.pop()
                if stack:
                    path.pop()
                    stack[-1][2] = max(stack[-1][2], r+1)
                continue
            seen += 1
            if seen > arcs:
                raise Limit
            v = step(g, u, e)
            if v is None:
                continue
            if v in active:
                i = active[v]
                return dict(root=root, prefix=path[:i], cycle=path[i:]+[e])
            if v in rank:
                stack[-1][2] = max(stack[-1][2], 1+rank[v])
            else:
                path.append(e)
                enter(v)
    return dict(rank=[[s, f, r] for (s, f), r in rank.items()])


def family(g, s, sets):
    assert nat(s) < g.m
    f = tuple(tuple(row) for row in sets)
    assert 2 <= len(f) <= g.d and f == tuple(sorted(set(f)))
    assert all(row and tuple(sorted(set(row))) == row and
               all(nat(i) < g.d for i in row) for row in f)
    assert not set.intersection(*(set(row) for row in f))
    return s, f


def check(g, starts, mode, cert):
    """Verify all local obligations from the independent graph and scope."""
    reach = routes(g, starts)
    assert mode in ('pair', 'reset')
    if 'cycle' in cert:
        assert set(cert) == {'root', 'prefix', 'cycle'} and cert['cycle']
        u = family(g, *cert['root'])
        assert u[0] in reach and all(len(row) == 1 for row in u[1])
        assert len(u[1]) == (2 if mode == 'pair' else g.d)
        for e in cert['prefix']:
            u = step(g, u, e)
            assert u is not None
        start = u
        for e in cert['cycle']:
            u = step(g, u, e)
            assert u is not None
        assert u == start
        return dict(status='NO_UNIFORM_BLOCK', mode=mode)
    assert set(cert) == {'rank'}
    ranks = {family(g, s, f): nat(r) for s, f, r in cert['rank']}
    assert len(ranks) == len(cert['rank'])
    todo = set(roots(g, reach, mode))
    initial = set(todo)
    done = set()
    while todo:
        u = todo.pop()
        assert u in ranks
        done.add(u)
        succ = {v for e in g.out[u[0]] if (v := step(g, u, e)) is not None}
        assert succ <= ranks.keys()
        assert ranks[u] == max((1+ranks[v] for v in succ), default=0)
        todo.update(succ-done)
    assert done == ranks.keys()
    b = max((ranks[u]+1 for u in initial), default=1)
    q = min((x for s, _, p in g.edges if s in reach for r in p for x in r if x), default=Q(1))
    return dict(status='CERTIFIED', mode=mode, block=b, states=len(ranks), q=q, kappa=1-q**b)


def push(row, p):
    return tuple(sum(x*y for x, y in zip(row, col, strict=True)) for col in zip(*p))


def words(g, starts, length, budget=100000):
    nat(length)
    todo = [(s, s, (), tuple(tuple(Q(i == j) for j in range(g.d)) for i in range(g.d)))
            for s in sorted(starts)]
    while todo:
        if budget <= 0 or len(todo) > budget:
            raise Limit
        budget -= 1
        s, t, w, p = todo.pop()
        yield s, t, w, p
        if len(w) < length:
            if len(g.out[t]) > budget-len(todo):
                raise Limit
            for e in g.out[t]:
                _, v, a = g.edges[e]
                todo.append((s, v, w+(e,), tuple(push(r, a) for r in p)))


def coefficient(p, mode):
    assert mode in ('pair', 'reset')
    rows = combinations(p, 2) if mode == 'pair' else [p]
    return max((1-sum(min(col) for col in zip(*r)) for r in rows), default=Q(0))


def exact(g, starts, mode, b, budget=100000):
    return max((coefficient(p, mode) for _, _, w, p in
                words(g, routes(g, starts), b, budget) if len(w) == b), default=Q(0))


def evaluate(g, s, w, x):
    assert nat(s) < g.m and len(x) == g.d and sum(x) == 1 and min(x) >= 0
    for e in w:
        assert e in g.out[s]
        _, s, p = g.edges[e]
        x = push(x, p)
    return s, x


def suffix(g, start, x, rewards, length, budget=100000):
    """A row relaxation is valid even for a failed support test."""
    paths = routes(g, [start])
    assert len(rewards) == g.m
    for f in rewards:
        if f is not None:
            assert len(f) == g.d and all(0 <= y <= 1 and type(y) in (Q,int) for y in f)
    assert all(type(y) in (Q,int) for y in x)
    enter = {s:evaluate(g, start, w, x)[1] for s,w in paths.items()}
    lo, hi, plan = Q(0), Q(0), None
    for s, t, w, p in words(g, paths, length, budget):
        f = rewards[t]
        if f is None or (len(w) < length and s != start):
            continue
        values = [sum(a*b for a,b in zip(r, f)) for r in p]
        score = sum(a*b for a,b in zip(enter[s], values))
        if score > lo:
            lo, plan = score, paths[s]+w
        hi = max(hi, max(values) if len(w) == length else score)
    return dict(lower=lo, upper=hi, gap=hi-lo, word=plan)
