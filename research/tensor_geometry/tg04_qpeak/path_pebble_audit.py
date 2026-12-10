"""Independent exact control for peak memory in reversible path pebbling.

Node zero is a permanent free source. A node can be placed or removed only
while its predecessor is present. Movable node weights count live register
bits; scratch is charged on both forward and inverse transitions. This is a
model-specific lower-bound control, not a lower bound for arbitrary circuits.
"""

from __future__ import annotations

import argparse
import heapq
import json


def _weights(length: int, weights: list[int] | None, scratch: list[int] | None):
    if not 1 <= length <= 18:
        raise ValueError("exact audit supports path lengths 1..18")
    weights = [1] * length if weights is None else list(weights)
    scratch = [0] * length if scratch is None else list(scratch)
    if len(weights) != length or len(scratch) != length:
        raise ValueError("one register weight and scratch charge per node required")
    if any(w <= 0 for w in weights) or any(s < 0 for s in scratch):
        raise ValueError("weights must be positive and scratch nonnegative")
    return weights, scratch


def replay(length: int, moves: list[int], weights: list[int] | None = None,
           scratch: list[int] | None = None, base_qubits: int = 0) -> dict:
    """Replay one-based node toggles and include transient allocation in peak."""
    weights, scratch = _weights(length, weights, scratch)
    if base_qubits < 0:
        raise ValueError("negative base allocation")
    state = 0
    peak = base_qubits
    trace = []
    for node in moves:
        if not 1 <= node <= length:
            raise ValueError("node outside path")
        bit = 1 << (node - 1)
        if node > 1 and not state & (bit >> 1):
            raise ValueError("predecessor absent during reversible toggle")
        allocated = state | bit
        transient = base_qubits + sum(
            w for i, w in enumerate(weights) if allocated & (1 << i)
        ) + scratch[node - 1]
        peak = max(peak, transient)
        state ^= bit
        trace.append({"node": node, "state": state, "transition_qubits": transient})
    return {"final_state": state, "peak_qubits": peak, "trace": trace}


def exact_path(length: int, weights: list[int] | None = None,
               scratch: list[int] | None = None, base_qubits: int = 0) -> dict:
    """Minimize the maximum transition allocation over all path configurations.

    Dijkstra uses the minimax semiring. Returned witnesses attain minimum
    peak; their move counts are records, without a shortest-schedule claim.
    """
    weights, scratch = _weights(length, weights, scratch)
    if base_qubits < 0:
        raise ValueError("negative base allocation")
    size = 1 << length
    occupied = [0] * size
    for state in range(1, size):
        low = state & -state
        occupied[state] = occupied[state ^ low] + weights[low.bit_length() - 1]
    best = {0: base_qubits}
    predecessor = {}
    queue = [(base_qubits, 0)]
    while queue:
        cost, state = heapq.heappop(queue)
        if best[state] != cost:
            continue
        for i in range(length):
            bit = 1 << i
            if i and not state & (bit >> 1):
                continue
            other = state ^ bit
            transition = base_qubits + occupied[state | bit] + scratch[i]
            candidate = max(cost, transition)
            if candidate < best.get(other, 10**100):
                best[other] = candidate
                predecessor[other] = (state, i + 1)
                heapq.heappush(queue, (candidate, other))

    def witness(state):
        target = state
        moves = []
        while state:
            state, node = predecessor[state]
            moves.append(node)
        moves.reverse()
        check = replay(length, moves, weights, scratch, base_qubits)
        assert check["final_state"] == target
        assert check["peak_qubits"] == best[target]
        return {"state": target, "peak_qubits": best[target], "moves": moves}

    sink = 1 << (length - 1)
    apex = min((s for s in best if s & sink), key=lambda s: (best[s], s))
    return {
        "length": length,
        "weights": weights,
        "scratch": scratch,
        "base_qubits": base_qubits,
        "configurations": len(best),
        "apex": witness(apex),
        "clean_endpoint": witness(sink),
        "scope": "exact optimum in the declared reversible path register model",
        "minimum_move_count_claimed": False,
    }


def audit(max_length: int = 13) -> dict:
    cases = []
    for length in range(1, max_length + 1):
        result = exact_path(length)
        expected_apex = length.bit_length()
        expected_clean = 1 + (length - 1).bit_length()
        assert result["apex"]["peak_qubits"] == expected_apex
        assert result["clean_endpoint"]["peak_qubits"] == expected_clean
        moves = result["apex"]["moves"]
        back = replay(length, moves + list(reversed(moves)))
        assert back["final_state"] == 0
        assert back["peak_qubits"] == expected_apex
        cases.append(result)
    return {
        "cases": cases,
        "checked_lengths": max_length,
        "apex_formula": "ceil(log2(L+1)) movable registers",
        "clean_formula": "1+ceil(log2(L)) movable registers",
        "phase_roundtrips_verified": max_length,
    }


def optimal_oracle_path(length: int, weights: list[int] | None = None,
                        scratch: list[int] | None = None, base_qubits: int = 0,
                        output_qubits: int = 0, readout_extra: int = 0,
                        gate_costs: list[int] | None = None,
                        readout_gates: int = 0) -> dict:
    """Exact peak, then exact gate sum, for one readout on a path.

    Output bits are allocated at readout and stay live throughout cleanup.
    ``readout_extra`` includes those output bits and excludes the point
    registers already present in the apex state. The search allows a different
    prefix and cleanup path. Native interpretation requires concrete supplied
    per-transition gate and scratch costs.
    """
    weights, scratch = _weights(length, weights, scratch)
    if base_qubits < 0 or output_qubits < 0 or readout_extra < output_qubits:
        raise ValueError("invalid persistent or readout allocation")
    gate_costs = [1] * length if gate_costs is None else list(gate_costs)
    if len(gate_costs) != length or any(g < 0 for g in gate_costs) or readout_gates < 0:
        raise ValueError("one nonnegative gate cost per node required")
    size = 1 << length
    occupied = [sum(w for i, w in enumerate(weights) if s & (1 << i)) for s in range(size)]
    adjacency = [[] for _ in range(size)]
    candidates = set()
    for state in range(size):
        for i in range(length):
            bit = 1 << i
            if i and not state & (bit >> 1):
                continue
            other = state ^ bit
            peak = base_qubits + occupied[state | bit] + scratch[i]
            adjacency[state].append((other, peak, gate_costs[i], i + 1))
            candidates.add(peak + output_qubits)
    sink = 1 << (length - 1)
    goals = [s for s in range(size) if s & sink]
    readout = {s: base_qubits + occupied[s] + readout_extra for s in goals}
    candidates.update(readout.values())

    def reachable(budget):
        seen = {0}
        queue = [0]
        for state in queue:
            for other, peak, _, _ in adjacency[state]:
                if peak <= budget and other not in seen:
                    seen.add(other)
                    queue.append(other)
        return seen

    def feasible(qpeak):
        possible = reachable(qpeak - output_qubits)
        return any(s in possible and readout[s] <= qpeak for s in goals)

    thresholds = sorted(candidates)
    lo, hi = 0, len(thresholds) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(thresholds[mid]):
            hi = mid
        else:
            lo = mid + 1
    peak = thresholds[lo]
    assert feasible(peak)
    if lo:
        assert not feasible(thresholds[lo - 1])

    def shortest(budget):
        distances = {0: 0}
        previous = {}
        queue = [(0, 0)]
        while queue:
            cost, state = heapq.heappop(queue)
            if distances[state] != cost:
                continue
            for other, transition_peak, gates, node in adjacency[state]:
                if transition_peak > budget:
                    continue
                candidate = cost + gates
                if candidate < distances.get(other, 10**100):
                    distances[other] = candidate
                    previous[other] = (state, node)
                    heapq.heappush(queue, (candidate, other))
        return distances, previous

    forward, f_previous = shortest(peak)
    backward, b_previous = shortest(peak - output_qubits)
    legal = [s for s in goals if s in backward and readout[s] <= peak]
    apex = min(legal, key=lambda s: (forward[s] + backward[s], s))

    def moves_to(state, previous):
        moves = []
        while state:
            state, node = previous[state]
            moves.append(node)
        return list(reversed(moves))

    f_moves = moves_to(apex, f_previous)
    b_moves = list(reversed(moves_to(apex, b_previous)))
    f_check = replay(length, f_moves, weights, scratch, base_qubits)
    # Replay the reverse of cleanup from the empty state to check its base
    # allocation; reversibility gives the same transition maximum on return.
    b_check = replay(length, list(reversed(b_moves)), weights, scratch, base_qubits)
    assert f_check["final_state"] == b_check["final_state"] == apex
    assert max(f_check["peak_qubits"], b_check["peak_qubits"] + output_qubits, readout[apex]) == peak
    symmetric_gates = min(2 * backward[s] for s in legal) + readout_gates
    return {
        "length": length,
        "peak_qubits": peak,
        "gate_sum": forward[apex] + backward[apex] + readout_gates,
        "best_symmetric_gate_sum": symmetric_gates,
        "apex_state": apex,
        "forward_moves": f_moves,
        "return_moves": b_moves,
        "forward_peak": f_check["peak_qubits"],
        "return_peak": b_check["peak_qubits"] + output_qubits,
        "readout_peak": readout[apex],
        "scope": "exact peak and gate sum under the supplied reversible-path macro contract",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-length", type=int, default=13)
    args = parser.parse_args()
    print(json.dumps(audit(args.max_length), indent=2))
