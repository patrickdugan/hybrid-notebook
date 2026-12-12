"""Finite gate expansion and explicit block-barrier dependency schedules."""
from collections import Counter
from dataclasses import dataclass
from functools import cached_property
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
PRIOR = ROOT.parent / "tg07_budgeted_cfs"
sys.path.insert(0, str(PRIOR))
import budgeted  # also installs the frozen sibling modules' import paths
sys.path.insert(0, str(ROOT))  # prefer this study's entry points over older namesakes


def toffoli(a, b, t):
    return (("H", t), ("CX", b, t), ("Tdg", t), ("CX", a, t), ("T", t),
            ("CX", b, t), ("Tdg", t), ("CX", a, t), ("T", b), ("T", t),
            ("H", t), ("CX", a, b), ("T", a), ("Tdg", b), ("CX", a, b))


def lower(gates):
    for gate in gates:
        if gate[0] == "CCX":
            yield from toffoli(*gate[1:])
        else:
            yield gate


def native(gates):
    return tuple((g.name, *g.controls, g.target) for g in gates)


@dataclass(frozen=True)
class Cost:
    counts: Counter
    depth: int
    t_depth: int

    def __add__(self, other):
        return Cost(self.counts + other.counts, self.depth + other.depth,
                    self.t_depth + other.t_depth)

    def times(self, count):
        return Cost(Counter({k: n*count for k, n in self.counts.items()}),
                    self.depth*count, self.t_depth*count)

    def report(self):
        return {"gates": dict(self.counts), "operations": self.counts.total(),
                "unitaries": self.counts.total()-self.counts["M"]-self.counts["Reset"],
                "depth": self.depth, "T_depth": self.t_depth,
                "T_count": self.counts["T"]+self.counts["Tdg"]}


EMPTY = Cost(Counter(), 0, 0)


def schedule(gates, width):
    """Earliest layers on shared wires. Classical feedback uses block barriers."""
    last, magic = [0]*width, [0]*width
    counts = Counter()
    for name, *wires in lower(gates):
        counts[name] += 1
        i = wires[0]
        j = wires[-1]
        last[i] = last[j] = max(last[i], last[j])+1
        magic[i] = magic[j] = max(magic[i], magic[j]) + (name in ("T", "Tdg"))
    return Cost(counts, max(last), max(magic))


@dataclass(eq=False, frozen=True)
class Block:
    """Immutable subroutine on local wire IDs, with an implicit end barrier."""
    width: int
    gates: tuple

    def __post_init__(self):
        for op, *ws in self.gates:
            if (len(ws) != {"CCX": 3, "CX": 2}.get(op, 1) or min(ws) < 0
                    or max(ws) >= self.width or len(set(ws)) != len(ws)):
                raise ValueError((op, ws))

    @cached_property
    def cost(self):
        return schedule(self.gates, self.width)

    @cached_property
    def histogram(self):
        return Counter(g[0] for g in self.gates)

    def emit(self, mapping):
        for op, *ws in lower(self.gates):
            yield (op, *(mapping[w] for w in ws))
