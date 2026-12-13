"""Complete three-wire parity-network search for signed CCZ phase gadgets."""

from collections import deque
from functools import cache
from itertools import permutations

EDGES = ((0, 1), (0, 2), (1, 2))
MOVES = tuple(permutations(range(3), 2))
START = ((1, 2, 4), (1 << 1) | (1 << 2) | (1 << 4))
GOAL = ((1, 2, 4), 254)


def step(state, i, j):
    basis, mask = state
    rows = list(basis)
    rows[j] ^= rows[i]
    return tuple(rows), mask | (1 << rows[j])


def covers(row, k):
    a, b, c = k
    return any(x <= a and y <= b and z <= c for x, y, z in row)


@cache
def graph():
    rows = {START: {(0, 0, 0): ()}}
    q = deque([(START, (0, 0, 0))])
    while q:
        s, key = q.popleft()
        if key not in rows[s]:
            continue
        for i, j in MOVES:
            t = step(s, i, j)
            r = rows.setdefault(t, {})
            k = list(key)
            k[EDGES.index((min(i, j), max(i, j)))] += 1
            k = tuple(k)
            if covers(r, k):
                continue
            for old in list(r):
                if covers([k], old):
                    del r[old]
            r[k] = rows[s][key] + ((i, j),)
            q.append((t, k))
    return rows


def verify():
    rows = graph()
    for s, row in rows.items():
        for key, path in row.items():
            v = START
            for i, j in path:
                v = step(v, i, j)
            assert (
                v == s
                and tuple(sum({i, j} == set(e) for i, j in path) for e in EDGES) == key
            )
            for i, j in MOVES:
                k = list(key)
                k[EDGES.index((min(i, j), max(i, j)))] += 1
                assert covers(rows[step(s, i, j)], k)


def emit(path):
    """The first occurrence of each parity receives its integer phase."""
    gates = [("T", i) for i in range(3)]
    s = START
    for i, j in path:
        gates.append(("CX", i, j))
        t = step(s, i, j)
        if t[1] != s[1]:
            gates.append(("T" if t[0][j] == 7 else "Tdg", j))
        s = t
    assert s == GOAL
    return tuple(gates)


def check_ccz(gates):
    for x in range(8):
        y = x
        phase = 0
        for name, *ws in gates:
            if name == "CX":
                y ^= ((y >> ws[0]) & 1) << ws[1]
            else:
                phase += {"T": 1, "Tdg": -1}[name] * ((y >> ws[0]) & 1)
        assert y == x and phase % 8 == 4 * (x == 7)


@cache
def library():
    result = {}
    for key, path in sorted(graph()[GOAL].items()):
        gates = emit(path)
        check_ccz(gates)
        result[key] = gates
    return result


if __name__ == "__main__":
    print(len(graph()), sum(map(len, graph().values())), list(library()))
    verify()
