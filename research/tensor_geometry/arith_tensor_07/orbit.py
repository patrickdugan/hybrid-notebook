"""An exact free-loop regression. No trigonometric or floating-point decisions."""
from fractions import Fraction as Q
from functools import cmp_to_key
from math import isqrt
import json


def menu():
    # The only quantum register is A. Measurement is a terminal reward.
    return {"reference": 1, "input": [["1/2", 0], [0, "1/2"]], "start": "a",
            "nodes": {"a": {"A": 2, "B": 1, "stop": {"test": [["1/2"]*2]*2},
                "actions": {"turn": {"kind": "A", "charge": [[0, 0]]*2,
                    "branches": [["a", [[[1, 0], [0, ["3/5", "4/5"]]]]]]}}}}}


def powers(n):
    assert type(n) == int and n >= 0
    a, b, d = 1, 0, 1
    for k in range(n+1):
        assert a*a+b*b == d*d and (k == 0 or (2*a) % 5 == 1)
        yield (a, b, d, k)
        a, b, d = 3*a-4*b, 4*a+3*b, 5*d


def orientation(x, y):
    return x[0]*y[1]-x[1]*y[0]


def compare(x, y):
    def half(z):
        return int(z[1] < 0 or z[1] == 0 and z[0] < 0)
    if half(x) != half(y):
        return half(x)-half(y)
    c = orientation(x, y)
    return int(c < 0)-int(c > 0)


def enclosure(n):
    points = sorted(powers(n), key=cmp_to_key(compare))
    gaps = []
    for x, y in zip(points, points[1:]+points[:1]):
        assert orientation(x, y) > 0, "need every angular gap strictly below pi"
        dot = x[0]*y[0]+x[1]*y[1]
        den = x[2]*y[2]
        gaps.append((Q(den+dot, 2*den), x[3], y[3]))
    g, left, right = min(gaps)
    scale = 10**15
    m = isqrt((g.numerator*scale**2)//g.denominator)
    assert Q(m, scale)**2 <= g < Q(m+1, scale)**2
    return dict(turns=n, widest_arc=[left, right], uniform_error_at_most=(1-Q(m, scale))/2)


def witness():
    rows = [enclosure(n) for n in (8, 32, 128, 512)]
    assert all(a["uniform_error_at_most"] >= b["uniform_error_at_most"]
               for a, b in zip(rows, rows[1:]))
    assert rows[-1]["uniform_error_at_most"] < Q(1, 1000)
    return dict(menu=menu(), initial_value=Q(1, 2), finite_plane_infimum=1,
                obstruction=Q(1, 2), cone="Tr(rho)/2 + abs(rho[0,1])", horizons=rows)


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("enable assertions")
    print(json.dumps(witness(), sort_keys=True, default=str))
