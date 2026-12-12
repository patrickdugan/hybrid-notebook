"""Serial clean reversible pebbling. Integer edge costs, explicit certificates."""
from dataclasses import dataclass
import heapq


@dataclass(frozen=True)
class Vertex:
    parents: tuple
    width: int
    ticks: int
    scratch: int


PATH = (Vertex((), 1, 3, 2), Vertex((0,), 4, 1, 0), Vertex((1,), 2, 2, 2),
        Vertex((2,), 1, 4, 2), Vertex((3,), 4, 5, 1), Vertex((4,), 1, 3, 2))
FORK = (Vertex((), 4, 2, 0), Vertex((0,), 2, 3, 1), Vertex((0,), 1, 5, 0),
        Vertex((1, 2), 3, 1, 1), Vertex((3,), 2, 4, 0))


def weight(graph, mask):
    return sum(v.width for i, v in enumerate(graph) if mask >> i & 1)


def moves(graph, state):
    """State bit n marks a completed visit. Return successor, base wires, ticks."""
    flag = 1 << len(graph)
    for i, v in enumerate(graph):
        if all(state >> j & 1 for j in v.parents):
            yield state ^ (1 << i), weight(graph, state | (1 << i)) + v.scratch, v.ticks
    if state & (flag >> 1) and not state & flag:
        yield state | flag, weight(graph, state), 1


def trace(graph, walk, hold=0):
    state = 0
    volume = peak = ticks = live = 0
    for nxt in walk:
        change = state ^ nxt
        j = change.bit_length() - 1
        if change <= 0 or change & (change-1) or j > len(graph):
            raise ValueError("Expected a single toggle")
        if j == len(graph):
            if state & change or not state & (change >> 1):
                raise ValueError("Illegal visit")
            base, dt = live, 1
        else:
            v = graph[j]
            if any(not (state >> p & 1) for p in v.parents):
                raise ValueError("Missing parent")
            adding = bool(nxt & change)
            base, dt = live + adding * v.width + v.scratch, v.ticks
            live += v.width if adding else -v.width
        volume += (base + hold) * dt
        ticks += dt
        peak = max(peak, base + hold)
        state = nxt
    if state != 1 << len(graph):
        raise ValueError("Incomplete cleanup or missing visit")
    return dict(volume=volume, peak=peak, ticks=ticks, actions=len(walk))


def solve(graph, cap, hold):
    """Labels on the reachable set are also shortest-path dual potentials."""
    queue = [(0, 0)]
    dist = {0: 0}
    prev = {}
    while queue:
        cost, u = heapq.heappop(queue)
        if cost != dist[u]:
            continue
        for v, wires, dt in moves(graph, u):
            if wires + hold > cap:
                continue
            trial = cost + dt * (wires + hold)
            if v not in dist or trial < dist[v]:
                dist[v], prev[v] = trial, u
                heapq.heappush(queue, (trial, v))
    data = dict(cap=cap, hold=hold, labels=[dist.get(u) for u in range(2 << len(graph))])
    u = 1 << len(graph)
    if u in dist:
        path = []
        while u:
            path.append(u)
            u = prev[u]
        data["walk"] = path[::-1]
        data.update(trace(graph, data["walk"], hold))
    return data


def check(graph, data):
    """Independent transition construction. Check closure and the dual inequalities."""
    n = len(graph)
    end = 1 << n
    labels, hold, cap = data["labels"], data["hold"], data["cap"]
    if len(labels) != 2 * end or labels[0] != 0 or hold < 0:
        raise ValueError("Bad initial condition")
    arcs = {}
    for state, value in enumerate(labels):
        if value is None:
            continue
        occupied = {i for i in range(n) if (state & (1 << i))}
        for j in range(n + 1):
            dt = 1
            need = occupied
            work = 0
            if j == n:
                if state >= end or n - 1 not in occupied:
                    continue
            else:
                v = graph[j]
                if not set(v.parents).issubset(occupied):
                    continue
                need, work, dt = occupied | {j}, v.scratch, v.ticks
            q = sum(graph[i].width for i in need) + work + hold
            if q <= cap:
                dest = state ^ (1 << j)
                arcs[state, dest] = q, dt
                if labels[dest] is None or labels[dest] > value + q * dt:
                    raise ValueError("Reachability or distance inequality failed")
    if labels[end] is None:
        if "walk" in data or "volume" in data:
            raise ValueError("Unreachable goal")
        return
    walk = data["walk"]
    edges = [arcs[pair] for pair in zip([0] + walk, walk)]
    if (walk[-1] != end or labels[end] != data["volume"]
            or labels[end] != sum(q * t for q, t in edges)
            or data["peak"] != max(q for q, _ in edges)
            or data["ticks"] != sum(t for _, t in edges) or len(edges) != data["actions"]):
        raise ValueError("Primal witness failed")


def lower(graph, hold=0):
    """Every vertex here is an ancestor of the sink or the sink itself."""
    q = [v.width + sum(graph[j].width for j in v.parents) + v.scratch + hold for v in graph]
    return dict(peak=max(q), volume=2 * sum(w * v.ticks for w, v in zip(q, graph))
                + graph[-1].width + hold)


def construct(graph, recursive=False):
    """Store-all on a DAG or recursive bridge on a path, then invert."""
    n = len(graph)

    def bridge(lo, hi):
        if hi - lo == 1:
            return [lo]
        mid = (lo + hi) // 2
        left = bridge(lo, mid)
        return left + bridge(mid, hi) + left[::-1]

    if recursive and any(v.parents != ((i-1,) if i else ()) for i, v in enumerate(graph)):
        raise ValueError("Bridge needs a path")
    sequence = bridge(0, n) if recursive else list(range(n))
    state = 0
    walk = []
    for j in sequence + [n] + sequence[::-1]:
        state ^= 1 << j
        walk.append(state)
    return walk


def path_family(n):
    return tuple(Vertex((i-1,) if i else (), 1 + i % 4, 1 + (3*i) % 5, i % 2)
                 for i in range(n))
