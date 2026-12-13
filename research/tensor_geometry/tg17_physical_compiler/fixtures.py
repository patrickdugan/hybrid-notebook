"""Small synthetic modules. Tuples are in execution order. D denotes S inverse."""

from functools import cache

from clifford import internal, run
from compiler import Network

CASES = {
    "tradeoff": (
        ("D1", "H0", "D1", "CX01", "S0", "H0", "S0"),
        ("S0", "D1", "CX01", "H1"),
    ),
    "short": (("H1", "CX01"), ("CX10",)),
}
PHASE = ("S0", "H0") * 3


@cache
def instance(name, phased=False):
    a, b = CASES[name]
    return Network(run(a), run(b + PHASE if phased else b), internal())
