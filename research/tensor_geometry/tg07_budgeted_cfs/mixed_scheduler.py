"""Exact CCX scheduling under a hard live-wire cap with clean macro choices.

The scheduling state is a public checkpoint mask. A macro choice changes an
edge's scratch and gate cost while implementing the same clean point map.
Persistent readout bits occupy wires throughout the cleanup path.
"""
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
import heapq


def _integer(value, description, minimum=0):
    if type(value) is not int or value < minimum:
        raise ValueError(f"{description} must be an integer >= {minimum}")


@dataclass(frozen=True)
class MacroChoice:
    name: str
    scratch: int
    ccx: int

    def __post_init__(self):
        if not isinstance(self.name, str) or not self.name:
            raise ValueError("A macro needs a nonempty public name")
        _integer(self.scratch, "Macro scratch")
        _integer(self.ccx, "Macro CCX cost")


@dataclass(frozen=True)
class MixedProblem:
    steps: int
    point_bits: int
    fixed_bits: int
    choices: tuple[tuple[MacroChoice, ...], ...]
    readout_extra: int
    output_bits: int
    readout_gates: int = 0
    node_bits: tuple[int, ...] | None = None

    def __post_init__(self):
        _integer(self.steps, "Path length", 1)
        _integer(self.point_bits, "Default checkpoint width", 1)
        for name in ("fixed_bits", "readout_extra", "output_bits", "readout_gates"):
            _integer(getattr(self, name), name)
        if self.readout_extra < self.output_bits:
            raise ValueError("Readout scratch must include its persistent output")
        groups = tuple(tuple(group) for group in self.choices)
        if len(groups) != self.steps or any(not group for group in groups):
            raise ValueError("Each step needs at least one macro choice")
        for group in groups:
            if any(not isinstance(choice, MacroChoice) for choice in group):
                raise ValueError("Choices must be MacroChoice instances")
            if len({choice.name for choice in group}) != len(group):
                raise ValueError("Macro names must be distinct within a step")
        object.__setattr__(self, "choices", groups)
        if self.node_bits is not None:
            weights = tuple(self.node_bits)
            if len(weights) != self.steps:
                raise ValueError("Each checkpoint needs one width")
            for weight in weights:
                _integer(weight, "Checkpoint width", 1)
            object.__setattr__(self, "node_bits", weights)

    def width(self, mask):
        if self.node_bits is None:
            return mask.bit_count() * self.point_bits
        return sum(weight for j, weight in enumerate(self.node_bits) if mask & (1 << j))

    def neighbors(self, mask):
        for j in range(self.steps):
            if j == 0 or mask & (1 << (j - 1)):
                yield mask ^ (1 << j), j

    def edge_peak(self, mask, j, choice, retained_output=0):
        return self.fixed_bits + self.width(mask | (1 << j)) + choice.scratch + retained_output

    def readout_peak(self, mask):
        return self.fixed_bits + self.width(mask) + self.readout_extra

    def best_choice(self, mask, j, cap, retained_output=0):
        feasible = (choice for choice in self.choices[j]
                    if self.edge_peak(mask, j, choice, retained_output) <= cap)
        return min(feasible, key=lambda c: (c.ccx, c.scratch, c.name), default=None)


def _minimax(problem):
    """Least prefix peak when only feasibility, rather than CCX, matters."""
    scratch = tuple(min(c.scratch for c in group) for group in problem.choices)
    distances = {0: problem.fixed_bits}
    queue = [(problem.fixed_bits, 0)]
    while queue:
        peak, mask = heapq.heappop(queue)
        if distances[mask] != peak:
            continue
        for nxt, j in problem.neighbors(mask):
            edge = problem.fixed_bits + problem.width(mask | (1 << j)) + scratch[j]
            proposal = max(peak, edge)
            if nxt not in distances or proposal < distances[nxt]:
                distances[nxt] = proposal
                heapq.heappush(queue, (proposal, nxt))
    return distances


def _shortest(problem, cap):
    """CCX first, toggle count second; all remaining choices are deterministic."""
    if cap < problem.fixed_bits:
        return {}, {}
    distances = {0: (0, 0)}
    parents = {}
    queue = [(0, 0, 0)]
    while queue:
        gates, length, mask = heapq.heappop(queue)
        if distances[mask] != (gates, length):
            continue
        for nxt, j in problem.neighbors(mask):
            choice = problem.best_choice(mask, j, cap)
            if choice is None:
                continue
            proposal = (gates + choice.ccx, length + 1)
            if nxt not in distances or proposal < distances[nxt]:
                distances[nxt] = proposal
                parents[nxt] = (mask, j, choice.name)
                heapq.heappush(queue, (*proposal, nxt))
    return distances, parents


def _path(parents, target):
    toggles, choices = [], []
    while target:
        previous, j, choice = parents[target]
        toggles.append(j + 1 if target & (1 << j) else -(j + 1))
        choices.append(choice)
        target = previous
    return toggles[::-1], choices[::-1]


def audit_schedule(problem, forward, cleanup, apex, cap, peak_claim=None, *,
                   forward_choices=None, cleanup_choices=None):
    """Validate a full path and charge its actual choices through cleanup.

    Omitted choice lists select the cheapest feasible macro separately at
    every edge. Explicit lists audit historical or externally supplied plans.
    The returned capacity is the declared limit; peak_qubits is the measured
    maximum of the allocation ledger for this particular path.
    """
    _integer(cap, "Capacity")
    if type(apex) is not int or not 0 <= apex < 1 << problem.steps:
        raise AssertionError("Invalid apex mask")
    forward, cleanup = tuple(forward), tuple(cleanup)
    planned = []
    for path, supplied in ((forward, forward_choices), (cleanup, cleanup_choices)):
        if supplied is not None:
            supplied = tuple(supplied)
            if len(supplied) != len(path):
                raise AssertionError("Choice list does not match toggle list")
        planned.append(supplied)
    mask, peak, gates = 0, problem.fixed_bits, 0
    selected = [[], []]
    if peak > cap:
        raise AssertionError("Fixed input registers exceed capacity")
    for stage, path in enumerate((forward, cleanup)):
        retained = problem.output_bits if stage else 0
        if stage:
            if mask != apex or not mask & (1 << (problem.steps - 1)):
                raise AssertionError("Readout does not contain the declared final checkpoint")
            readout_peak = problem.readout_peak(mask)
            if readout_peak > cap:
                raise AssertionError("Readout exceeds capacity")
            peak = max(peak, readout_peak)
            gates += problem.readout_gates
        for i, signed in enumerate(path):
            if type(signed) is not int or signed == 0 or abs(signed) > problem.steps:
                raise AssertionError("Invalid signed checkpoint toggle")
            j = abs(signed) - 1
            if ((j and not mask & (1 << (j - 1)))
                    or bool(mask & (1 << j)) != (signed < 0)):
                raise AssertionError("Illegal " + ("cleanup" if stage else "forward") + " toggle")
            if planned[stage] is None:
                choice = problem.best_choice(mask, j, cap, retained)
                if choice is None:
                    raise AssertionError("No macro fits the capacity at this toggle")
            else:
                name = planned[stage][i]
                choice = next((c for c in problem.choices[j] if c.name == name), None)
                if choice is None:
                    raise AssertionError((j + 1, name, "Unknown macro choice"))
            charged = problem.edge_peak(mask, j, choice, retained)
            if charged > cap:
                raise AssertionError((stage, signed, choice.name, charged, cap, "Macro exceeds capacity"))
            peak = max(peak, charged)
            gates += choice.ccx
            selected[stage].append(choice.name)
            mask ^= 1 << j
    if mask:
        raise AssertionError("Cleanup left live point checkpoints")
    if peak_claim is not None and peak != peak_claim:
        raise AssertionError((peak, peak_claim, "Peak claim mismatch"))
    counts = Counter(selected[0] + selected[1])
    return {"peak_qubits": peak, "weighted_gate_cost": gates, "capacity": cap,
            "forward_toggles": len(forward), "cleanup_toggles": len(cleanup),
            "forward_choices": selected[0], "cleanup_choices": selected[1],
            "choice_counts": dict(sorted(counts.items()))}


def solve_at_peak(problem, cap):
    """Least whole-oracle CCX count among all declared schedules below cap."""
    _integer(cap, "Capacity")
    fdist, fparents = _shortest(problem, cap)
    bdist, bparents = _shortest(problem, cap - problem.output_bits)
    last = 1 << (problem.steps - 1)
    eligible = [mask for mask in fdist
                if mask & last and mask in bdist and problem.readout_peak(mask) <= cap]
    if not eligible:
        return None
    apex = min(eligible, key=lambda m: (fdist[m][0] + bdist[m][0],
                                      fdist[m][1] + bdist[m][1], m.bit_count(), m))
    forward, fchoices = _path(fparents, apex)
    backward, bchoices = _path(bparents, apex)
    cleanup = [-signed for signed in reversed(backward)]
    audit = audit_schedule(problem, forward, cleanup, apex, cap,
                           forward_choices=fchoices, cleanup_choices=bchoices[::-1])
    if audit["weighted_gate_cost"] != fdist[apex][0] + bdist[apex][0] + problem.readout_gates:
        raise AssertionError("Shortest paths and full allocation ledger disagree")
    return {**audit, "apex_mask": apex, "apex_checkpoint_count": apex.bit_count(),
            "forward": forward, "cleanup": cleanup,
            "optimality_scope": "Exact CCX minimum at this capacity in the declared public path and clean-macro model",
            "tie_break": "CCX, total toggles, apex population and mask; macro ties by scratch/name; deterministic state traversal"}


def optimize(problem, frontier=True):
    """Minimum feasible width and every nondominated width/CCX pair."""
    distances = _minimax(problem)
    last = 1 << (problem.steps - 1)
    best = min(max(prefix + problem.output_bits, problem.readout_peak(mask))
               for mask, prefix in distances.items() if mask & last)
    optimum = solve_at_peak(problem, best)
    if optimum is None or optimum["peak_qubits"] != best:
        raise AssertionError("Minimax and fixed-capacity solutions disagree")
    rows = [optimum]
    evaluated = [best]
    if frontier:
        caps = {problem.edge_peak(mask, j, choice) + retained
                for mask in distances for _, j in problem.neighbors(mask)
                for choice in problem.choices[j] for retained in (0, problem.output_bits)}
        caps.update(problem.readout_peak(mask) for mask in distances if mask & last)
        last_cost = optimum["weighted_gate_cost"]
        for cap in sorted(c for c in caps if c > best):
            evaluated.append(cap)
            row = solve_at_peak(problem, cap)
            if row is not None and row["weighted_gate_cost"] < last_cost:
                if row["peak_qubits"] != cap:
                    raise AssertionError("A frontier change did not occur at its charged event peak")
                rows.append(row)
                last_cost = row["weighted_gate_cost"]
    return {"minimum_peak": optimum, "frontier": rows,
            "configuration_states": len(distances), "evaluated_capacities": evaluated,
            "model": "Equivalent clean point macros chosen per public edge; persistent readout output charged through cleanup"}
