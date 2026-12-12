"""Exact dependency depths for static arithmetic with reusable block summaries.

Each gate retains its order on every incident physical wire.  Disjoint gates may
overlap across arithmetic block boundaries.  The caller retains barriers around
the dynamic preparation and terminal-sampling stages, whose classical control
dependencies are outside this static profiler.

The max-plus matrix entry [i,j] is the greatest weighted path from the incoming
clock of local wire j to the outgoing clock of local wire i.  Summaries compose
exactly at arbitrary, potentially unequal incoming clocks.
"""
from collections import Counter
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
import sys

import numpy as np

PRIOR = Path(__file__).resolve().parent.parent / "tg08_fourier_sampler"
if str(PRIOR) not in sys.path:
    sys.path.insert(0, str(PRIOR))
from gates import lower as default_lower


# Unreachable paths stay at NEG exactly.  The explicit bounds below exclude
# int64 overflow; practical circuit depths are many orders smaller.
NEG = -(1 << 60)
LIMIT = 1 << 59
ARITIES = {"X": 1, "Z": 1, "H": 1, "S": 1, "Sdg": 1,
           "T": 1, "Tdg": 1, "CX": 2}


@dataclass(frozen=True, eq=False)
class Summary:
    width: int
    counts: tuple
    unit: np.ndarray
    magic: np.ndarray
    gate_count: int


def _gate(gate, width):
    name, *wires = gate
    if name not in ARITIES or len(wires) != ARITIES[name]:
        raise ValueError("Static profiler requires lowered finite unitary gates")
    if not wires or len(set(wires)) != len(wires):
        raise ValueError("Each static gate needs distinct incident wires")
    if any(not isinstance(w, (int, np.integer)) or w < 0 or w >= width for w in wires):
        raise ValueError("Gate wire outside its block")
    return name, wires


@lru_cache(maxsize=None)
def block_summary(block, lowering=default_lower):
    """Cache the exact two transfer matrices by block identity and lowering."""
    width = block.width
    if width < 1:
        raise ValueError("Positive block width required")
    unit = np.full((width, width), NEG, dtype=np.int64)
    magic = unit.copy()
    np.fill_diagonal(unit, 0)
    np.fill_diagonal(magic, 0)
    counts = Counter()
    total = 0
    for gate in lowering(block.gates):
        name, wires = _gate(gate, width)
        counts[name] += 1
        total += 1
        if total >= LIMIT:
            raise OverflowError("Block exceeds the exact int64 clock envelope")
        u = np.maximum.reduce(unit[wires], axis=0)
        u = np.where(u == NEG, NEG, u + 1)
        t = np.maximum.reduce(magic[wires], axis=0)
        if name in ("T", "Tdg"):
            t = np.where(t == NEG, NEG, t + 1)
        unit[wires] = u
        magic[wires] = t
    unit.flags.writeable = False
    magic.flags.writeable = False
    return Summary(width, tuple(sorted(counts.items())), unit, magic, total)


def _clocks(width, initial):
    if not isinstance(width, int) or width < 1:
        raise ValueError("Positive circuit width required")
    values = [0] * width if initial is None else list(initial)
    if len(values) != width or any(not isinstance(x, (int, np.integer))
                                   or x < 0 or x >= LIMIT for x in values):
        raise ValueError("Clocks must be nonnegative integers below LIMIT")
    return np.asarray(values, dtype=np.int64)


def _mapping(mapping, block_width, width):
    result = tuple(mapping)
    if (len(result) != block_width or len(set(result)) != block_width
            or any(not isinstance(w, (int, np.integer)) or w < 0 or w >= width for w in result)):
        raise ValueError("Invalid physical wire attachment")
    return result


def _apply(matrix, clocks):
    # Every row has a finite path, including the pass-through path of untouched
    # wires.  Masking preserves genuine max-plus minus infinity.
    return np.where(matrix == NEG, NEG, matrix + clocks[None, :]).max(axis=1)


def _report(counts, last, magic):
    return {
        "gates": dict(sorted(counts.items())),
        "operations": counts.total(),
        "unitaries": counts.total() - counts["M"] - counts["Reset"],
        "T_count": counts["T"] + counts["Tdg"],
        "depth": int(max(last)),
        "T_depth": int(max(magic)),
        "wire_depths": [int(x) for x in last],
        "wire_T_depths": [int(x) for x in magic],
    }


def profile_calls(calls, width, lowering=default_lower, barriers=False,
                  initial=None, t_initial=None):
    """Profile static (Block, physical mapping) calls using exact summaries.

    barriers=True synchronizes all physical wire clocks after every block,
    reproducing TGB-08's block schedule from zero initial clocks.
    """
    last, magic = _clocks(width, initial), _clocks(width, t_initial)
    counts = Counter()
    for block, mapping in calls:
        attachment = _mapping(mapping, block.width, width)
        indices = list(attachment)
        summary = block_summary(block, lowering)
        if max(int(last.max()), int(magic.max())) + summary.gate_count >= LIMIT:
            raise OverflowError("Circuit exceeds the exact int64 clock envelope")
        last[indices] = _apply(summary.unit, last[indices])
        magic[indices] = _apply(summary.magic, magic[indices])
        counts.update(dict(summary.counts))
        if barriers:
            last[:] = last.max()
            magic[:] = magic.max()
    return _report(counts, last, magic)


def stream_profile_calls(calls, width, lowering=default_lower, barriers=False,
                         initial=None, t_initial=None):
    """Independent direct finite-gate pass with O(width) dependency clocks."""
    last = [int(x) for x in _clocks(width, initial)]
    magic = [int(x) for x in _clocks(width, t_initial)]
    counts = Counter()
    for block, mapping in calls:
        attachment = _mapping(mapping, block.width, width)
        for gate in lowering(block.gates):
            name, local = _gate(gate, block.width)
            wires = [attachment[w] for w in local]
            ordinary = max(last[w] for w in wires) + 1
            non_clifford = max(magic[w] for w in wires) + int(name in ("T", "Tdg"))
            if max(ordinary, non_clifford) >= LIMIT:
                raise OverflowError("Circuit exceeds the exact int64 clock envelope")
            for w in wires:
                last[w], magic[w] = ordinary, non_clifford
            counts[name] += 1
        if barriers:
            last[:] = [max(last)] * width
            magic[:] = [max(magic)] * width
    return _report(counts, last, magic)
