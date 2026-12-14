"""Blind rational probabilistic automata as one free, local AT-06 node."""
from math import isqrt
from fractions import Fraction as Q
from cones import graph


def amplitudes(p):
    # p=m/n is a sum of rational squares: split m*n by greedy integer squares.
    assert 0 <= p <= 1
    k = p.numerator*p.denominator
    while k:
        w = isqrt(k)
        yield Q(w, p.denominator)
        k -= w*w


def compile_pfa(start, letters, final):
    n = len(start)
    assert n > 0 and len(final) == n and all(0 <= x <= 1 for x in final)
    assert min(start) >= 0 and sum(start) == 1
    def cell(i, j, v):
        return [[str(v) if (r, c) == (i, j) else 0 for c in range(n)] for r in range(n)]
    def diagonal(xs):
        return [[str(xs[i]) if i == j else 0 for j in range(n)] for i in range(n)]
    def operation(M):
        assert len(M) == n and all(len(row) == n and sum(row) == 1 for row in M)
        hidden = [cell(j, i, v) for i, row in enumerate(M)
                  for j, p in enumerate(row) for v in amplitudes(Q(p))]
        return dict(kind="A", charge=diagonal([0]*n), branches=[["q", hidden]])
    node = dict(A=n, B=1, stop={"accept": diagonal(final)},
                actions={name: operation(M) for name, M in letters.items()})
    result = dict(reference=1, input=diagonal(start), start="q", nodes={"q": node})
    graph.parse(result)
    return result


def program(word):
    return [["q", "accept", []]]+[["q", t, [i]] for i, t in enumerate(reversed(word))]


def chance(start, letters, final, word):
    p = start
    for t in word:
        p = [sum(x*y for x, y in zip(p, col, strict=True)) for col in zip(*letters[t])]
    return sum(x*y for x, y in zip(p, final, strict=True))


def regression():
    from itertools import product
    data = ([Q(2, 3), Q(1, 3)], {"x": [[Q(1, 3), Q(2, 3)], [Q(1, 5), Q(4, 5)]],
              "y": [[1, 0], [Q(3, 7), Q(4, 7)]]}, [0, 1])
    p = compile_pfa(*data)
    tested = 0
    for k in range(5):
        for word in product("xy", repeat=k):
            assert chance(*data, word) == graph.execute(p, program(word))["score"]
            tested += 1
    return dict(words=tested, menu=p, empty=chance(*data, ""), xy=chance(*data, "xy"))
