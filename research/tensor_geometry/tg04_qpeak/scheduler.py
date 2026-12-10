"""Exact peak/Toffoli path scheduling with clean arithmetic toggles.

Node zero denotes a permanently available source. A movable node j can be
computed or erased iff j-1 is present. All transition scratch is charged.
The output is allocated at readout and stays live during cleanup.
"""
from __future__ import annotations

import heapq
from dataclasses import dataclass


@dataclass(frozen=True)
class PathProblem:
    steps: int
    point_bits: int
    fixed_bits: int
    scratch: tuple[int, ...]
    gate_cost: tuple[int, ...]
    readout_extra: int
    output_bits: int
    readout_gates: int = 0
    node_bits: tuple[int, ...] | None = None

    def __post_init__(self):
        if self.steps < 1 or len(self.scratch) != self.steps or len(self.gate_cost) != self.steps:
            raise ValueError("One scratch and cost entry is required per step")
        if self.point_bits <= 0 or min(self.fixed_bits,self.output_bits,self.readout_gates,*self.scratch)<0:
            raise ValueError("Physical register widths and costs must be nonnegative")
        if self.readout_extra < self.output_bits:
            raise ValueError("Readout must include its persistent output")
        if self.node_bits is not None and (len(self.node_bits)!=self.steps or min(self.node_bits)<=0):
            raise ValueError("Each checkpoint needs a positive width")
        if any(c < 0 for c in self.gate_cost):
            raise ValueError("Arithmetic toggle costs must be nonnegative")

    def edge_peak(self, mask, j):
        return self.fixed_bits + self.width(mask | (1 << j)) + self.scratch[j]

    def readout_peak(self, mask):
        return self.fixed_bits + self.width(mask) + self.readout_extra

    def width(self,mask):
        if self.node_bits is None:return mask.bit_count()*self.point_bits
        return sum(w for j,w in enumerate(self.node_bits) if mask & (1<<j))

    def neighbors(self, mask):
        for j in range(self.steps):
            if j == 0 or mask & (1 << (j-1)):
                yield mask ^ (1 << j), j


def _minimax(problem):
    distances = {0: problem.fixed_bits}
    heap = [(problem.fixed_bits, 0)]
    while heap:
        cost, mask = heapq.heappop(heap)
        if distances[mask] != cost:
            continue
        for nxt, j in problem.neighbors(mask):
            proposal = max(cost, problem.edge_peak(mask,j))
            if proposal < distances.get(nxt, 10**30):
                distances[nxt] = proposal
                heapq.heappush(heap, (proposal,nxt))
    return distances


def _shortest(problem, cap):
    distances = {0: 0}
    parents = {}
    heap = [(0,0)]
    while heap:
        cost,mask = heapq.heappop(heap)
        if distances[mask] != cost:
            continue
        for nxt,j in problem.neighbors(mask):
            if problem.edge_peak(mask,j) > cap:
                continue
            proposal = cost + problem.gate_cost[j]
            if proposal < distances.get(nxt,10**30):
                distances[nxt] = proposal
                parents[nxt] = (mask,j)
                heapq.heappush(heap,(proposal,nxt))
    return distances,parents


def _path(parents, target):
    result = []
    while target:
        previous,j = parents[target]
        result.append(j+1 if target & (1<<j) else -(j+1))
        target = previous
    return result[::-1]


def audit_schedule(problem, forward, cleanup, apex, peak_claim=None):
    mask=0; peak=problem.fixed_bits; gates=0
    for signed in forward:
        j=abs(signed)-1
        if (j and not mask & (1<<(j-1))) or bool(mask & (1<<j)) != (signed<0):
            raise AssertionError("Illegal forward pebble toggle")
        peak=max(peak,problem.edge_peak(mask,j));gates+=problem.gate_cost[j]
        mask ^= 1<<j
    if mask != apex or not mask & (1<<(problem.steps-1)):
        raise AssertionError("Readout does not contain final point")
    peak=max(peak,problem.readout_peak(mask));gates+=problem.readout_gates
    for signed in cleanup:
        j=abs(signed)-1
        if (j and not mask & (1<<(j-1))) or bool(mask & (1<<j)) != (signed<0):
            raise AssertionError("Illegal cleanup pebble toggle")
        peak=max(peak,problem.edge_peak(mask,j)+problem.output_bits)
        gates+=problem.gate_cost[j];mask ^= 1<<j
    if mask:
        raise AssertionError("Cleanup left point checkpoints")
    if peak_claim is not None and peak != peak_claim:
        raise AssertionError((peak,peak_claim))
    return {"peak_qubits":peak,"weighted_gate_cost":gates,
            "forward_toggles":len(forward),"cleanup_toggles":len(cleanup)}


def solve_at_peak(problem, cap):
    # Full-output forward and cleanup budgets differ. Independent shortest
    # paths find the minimum cost among ALL allowed apex/cleanup paths.
    fdist,fparents=_shortest(problem,cap)
    bdist,bparents=_shortest(problem,cap-problem.output_bits)
    last=1<<(problem.steps-1)
    eligible=[m for m in fdist if m&last and m in bdist and problem.readout_peak(m)<=cap]
    if not eligible:
        return None
    apex=min(eligible,key=lambda m:(fdist[m]+bdist[m],m.bit_count(),m))
    forward=_path(fparents,apex)
    cleanup=[-j for j in reversed(_path(bparents,apex))]
    audit=audit_schedule(problem,forward,cleanup,apex)
    return {**audit,"capacity":cap,"apex_mask":apex,
            "apex_checkpoint_count":apex.bit_count(),
            "forward":forward,"cleanup":cleanup,
            "optimality_scope":"Exact native-Toffoli minimum within the declared clean-toggle path model at this capacity"}


def optimize(problem, frontier=True):
    distances=_minimax(problem)
    last=1<<(problem.steps-1)
    best=min(max(d+problem.output_bits,problem.readout_peak(m))
             for m,d in distances.items() if m&last)
    optimum=solve_at_peak(problem,best)
    if optimum is None or optimum["peak_qubits"]!=best:
        raise AssertionError("Minimax and capacity searches disagree")
    rows=[optimum]
    if frontier:
        # All objective changes occur at transition or apex event peaks.
        caps={problem.edge_peak(m,j)+o for m in distances
              for _,j in problem.neighbors(m) for o in (0,problem.output_bits)}
        caps.update(problem.readout_peak(m) for m in distances if m&last)
        last_cost=optimum["weighted_gate_cost"]
        for cap in sorted(c for c in caps if c>best):
            row=solve_at_peak(problem,cap)
            if row is not None and row["weighted_gate_cost"] < last_cost:
                rows.append(row);last_cost=row["weighted_gate_cost"]
    return {"minimum_peak":optimum,"frontier":rows,
            "configuration_states":len(distances),
            "model":"Permanent node zero, clean reversible arithmetic toggles, exact charged scratch; output retained only from readout onward"}


def bennett_path(steps, start=0):
    """Polynomial public schedule leaving only the endpoint checkpoint.

    The midpoint recursion uses O(log steps) point registers and
    O(steps**log2(3)) toggles. It contains no 2**steps state search.
    """
    if steps<1:raise ValueError("A path needs at least one step")
    if steps==1:return [start+1]
    left=steps//2
    first=bennett_path(left,start)
    second=bennett_path(steps-left,start+left)
    return first+second+[-x for x in reversed(first)]


def polynomial_schedule(problem):
    forward=bennett_path(problem.steps)
    cleanup=[-x for x in reversed(forward)]
    apex=1<<(problem.steps-1)
    audit=audit_schedule(problem,forward,cleanup,apex)
    return {**audit,"forward":forward,"cleanup":cleanup,"apex_mask":apex,
            "apex_checkpoint_count":1,
            "optimality_scope":"Constructive polynomial Bennett schedule; no optimality claim",
            "classical_schedule_search":"none; deterministic midpoint recursion"}
