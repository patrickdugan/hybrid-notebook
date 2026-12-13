"""Reconstruct the TGB-04 order-17 graph and audit three separate objectives."""
from dataclasses import dataclass
from hashlib import sha256
import heapq
import json
from pathlib import Path
import sys
from unittest.mock import patch

from geometry import PHASE, Q, certify, require

HERE = Path(__file__).resolve().parent
BASELINE = HERE.parent / "tg04_qpeak"
sys.path.insert(0, str(BASELINE))
import pipeline
from circuit import Circuit, readout
from projective_phase import CURVES, build_readout_dag, point_phase
from rcb_reversible import rcb_step

BASE = "c9c5b74c13cdf2fbd4c6f063651e9f809fc4ac90"
RECEIPT_SHA = "8cc772ec061ae67bc124965fbde9be4225170bd06beba2f6ddd850129ca78672"
KIND = "legendre_product"
POLICIES = ("history", "eager", "checkpoint")
M = 1 << 10
END = M >> 1
WIDTH = (12,) * 9 + (8,)


def fixture():
    raw = (BASELINE / "results" / "native.json").read_bytes()
    require(sha256(raw).hexdigest() == RECEIPT_SHA, "baseline receipt changed")
    case, = (x for x in json.loads(raw)["examples"] if x["curve"]["q"] == Q)
    curve, = (c for c in CURVES if c.q == Q)
    public = tuple(case["public_key"])
    require((curve.p, curve.a, curve.b, curve.generator, public) == (11, 2, 4, (0, 2), (8, 9)),
            "wrong curve or points")
    require(public == curve.multiply(3, curve.generator) and len(set(curve.subgroup())) == Q,
            "bad group fixture")
    require(tuple(point_phase(curve, p) for p in curve.subgroup()) == PHASE, "wrong phase")
    return pipeline.prepare(curve, public, "cfs"), case["optimized_readouts"][KIND]


@dataclass(frozen=True)
class Price:
    peak: int = 0
    ccx: int = 0
    ticks: int = 0
    volume: int = 0

    def then(self, other):
        return Price(max(self.peak, other.peak), self.ccx + other.ccx,
                     self.ticks + other.ticks, self.volume + other.volume)

    def holding(self, extra):
        require(extra >= 0, "negative extra occupancy")
        return Price(self.peak + extra, self.ccx, self.ticks, self.volume + extra * self.ticks)


class Ledger(Circuit):
    """Gate counters change in batches. Flush them just before occupancy changes."""

    def __init__(self, examples=0):
        super().__init__(examples)
        self.clock = 0
        self.volume = 0
        self.occupied_peak = 0

    def flush(self):
        now = sum(self.gates.values())
        if now != self.clock:
            self.volume += (now - self.clock) * len(self.live)
            self.occupied_peak = max(self.occupied_peak, len(self.live))
            self.clock = now

    def allocate(self, n, label):
        self.flush()
        return super().allocate(n, label)

    def free(self, wires):
        self.flush()
        return super().free(wires)

    def price(self):
        self.flush()
        require(set(self.gates) <= {"X", "CX", "CCX", "Z"}, "unexpected clock event")
        require(self.peak == self.occupied_peak, "peak with no priced gate")
        return Price(self.peak, self.gates["CCX"], self.clock, self.volume)


def point(c, count):
    return tuple(c.allocate(4, "coordinate") for _ in range(count))


def profile(prepared):
    """All ten scalars, local checkpoints and actual scratch lifetimes."""
    curve = prepared["curve"]
    result = {}
    for j, const in enumerate(prepared["constants"], 1):
        for direction in (1, -1):
            c = Ledger()
            control = c.allocate(10, "scalars")[j - 1:j]
            out = point(c, WIDTH[j - 1] // 4)
            if j == 1:
                pipeline.initial_point(c, control, out, const)
            else:
                coords = ("Y", "Z") if j == 10 else ("X", "Y", "Z")
                rcb_step(c, curve, const, point(c, 3), control, out,
                         inverse=direction < 0, coordinates=coords)
            result[j * direction] = c.price()
    for policy in POLICIES:
        c = Ledger()
        c.allocate(10, "scalars")
        readout(c, build_readout_dag(curve, KIND), ((), *point(c, 2)), KIND, policy)
        result[policy] = c.price()
    return result


def graph(local):
    """States are (readout_done * M + mask). Readout is one-way."""
    widths = [sum(w for j, w in enumerate(WIDTH) if mask & (1 << j)) for mask in range(M)]
    edges = [[] for _ in range(2 * M)]
    for mask in range(M):
        for j in range(10):
            bit = 1 << j
            if j and not mask & (bit >> 1):
                continue
            action = -(j + 1) if mask & bit else j + 1
            extra = widths[mask & ~(bit | (bit >> 1))]
            price = local[action].holding(extra)
            for layer in (0, M):
                edges[layer + mask].append((layer + (mask ^ bit), action, price))
        if mask & END:
            for policy in POLICIES:
                price = local[policy].holding(widths[mask ^ END])
                edges[mask].append((M + mask, policy, price))
    return edges


def walk(edges, actions):
    cur = 0
    cost = Price()
    for action in actions:
        (cur, _, price), = (e for e in edges[cur] if e[1] == action)
        cost = cost.then(price)
    require(cur == M, "walk did not clean up or omitted readout")
    return cost


def solve(edges, cap, objective):
    """Dijkstra with a post-check of the entire reachable set and all potentials."""
    dist, parent, queue = {0: 0}, {}, [(0, 0)]
    while queue:
        d, u = heapq.heappop(queue)
        if d != dist[u]:
            continue
        for v, action, cost in edges[u]:
            if cost.peak > cap:
                continue
            new = d + getattr(cost, objective)
            if v not in dist or new < dist[v]:
                dist[v] = new
                parent[v] = (u, action)
                heapq.heappush(queue, (new, v))
    require(dist[0] == 0, "bad start potential")
    for u, d in dist.items():
        for v, _, cost in edges[u]:
            if cost.peak <= cap:
                require(v in dist and dist[v] <= d + getattr(cost, objective),
                        "invalid distance certificate")
    if M not in dist:
        return None
    backward = []
    u = M
    while u:
        u, action = parent[u]
        backward.append(action)
    actions = backward[::-1]
    price = walk(edges, actions)
    require(price.peak <= cap and getattr(price, objective) == dist[M], "bad witness")
    return price, actions


def optimize(edges):
    """A new optimum can first appear only at an edge's exact peak."""
    events = sorted({p.peak for adj in edges for _, _, p in adj})
    optima = []
    previous = None
    for cap in events:
        ccx = solve(edges, cap, "ccx")
        if ccx is None:
            continue
        time = solve(edges, cap, "ticks")
        volume = solve(edges, cap, "volume")
        values = (ccx[0].ccx, time[0].ticks, volume[0].volume)
        if previous != values:
            optima.append((cap, ccx, time, volume))
            previous = values
    require(solve(edges, optima[0][0] - 1, "volume") is None, "smaller peak possible")
    return events, optima


def native_row(prepared, actions):
    idx, = (i for i, a in enumerate(actions) if isinstance(a, str))
    policy = actions[idx]
    problem, rd, rp = pipeline.problem_for(prepared, KIND, policy)
    apex = 0
    for j in actions[:idx]:
        apex ^= 1 << (abs(j) - 1)
    fwd, rev = actions[:idx], actions[idx + 1:]
    audit = pipeline.audit_schedule(problem, fwd, rev, apex)
    return pipeline.compiled_resources(prepared, KIND, dict(audit, forward=fwd, cleanup=rev),
                                       rd, rp, policy)


def replay(prepared, actions, price, digest):
    """Run the original packed gate executor, including all 1024 padded inputs."""
    row = native_row(prepared, actions)
    recorded = []

    def measured(n):
        c = Ledger(n)
        recorded.append(c)
        return c

    with patch.object(pipeline, "Circuit", measured):
        result = pipeline.execute(prepared, row)
    c, = recorded
    require(price == c.price(), "full allocator disagrees with local profiles")
    require(result["phase_bits_sha256"] == digest, "wrong padded phase table")
    require(result["binary_scalar_pairs"] == 1024 and result["clean_ancillas_verified"]
            and result["inputs_preserved"], "bad replay")
    for (a, b), sign in zip(result["examples"], result["labels"], strict=True):
        require(sign == PHASE[(a + 3 * b) % Q], "wrong affine phase")


def analyze(full=False):
    theory, exact, approx = certify()
    prepared, saved = fixture()
    local = profile(prepared)
    edges = graph(local)
    events, opts = optimize(edges)
    rows, paths = [], {}
    published = {}
    for rec in saved["frontier"]:
        actions = rec["forward"] + [rec["readout_policy"]] + rec["cleanup"]
        price = walk(edges, actions)
        require((price.peak, price.ccx, price.ticks) ==
                (rec["peak_qubits"], rec["weighted_gate_cost"], rec["native_gate_count"]),
                "published cost mismatch")
        published[price.peak] = price, actions
        paths[tuple(actions)] = price
    observed = {}
    prev_ccx = None
    for cap, ccx, time, vol in opts:
        if ccx[0].ccx != prev_ccx:
            observed[cap] = prev_ccx = ccx[0].ccx
        ref, _ = published[max(b for b in published if b <= cap)]
        require(ref.ccx == prev_ccx, "baseline objective differs")
        ticks = time[0].ticks
        best, actions = vol
        paths[tuple(actions)] = best
        paths[tuple(time[1])] = time[0]
        rows.append({
            "cap": cap, "min_ccx": prev_ccx, "min_ticks": ticks,
            "published_ticks": ref.ticks, "published_volume": ref.volume,
            "min_volume": best.volume, "volume_route_ticks": best.ticks,
            "volume_route_ccx": best.ccx, "volume_route": actions, "time_route": time[1],
            "fixed_width_floor": theory["min_fixed_qubits_at_0.001"] * ticks,
            "adaptive_floor": (approx * ticks) // 1,
            "exact_law_adaptive_floor": (exact * ticks) // 1,
        })
    require(observed == {b: p.ccx for b, (p, _) in published.items()}, "frontier mismatch")
    digest = saved["native_replay"]["phase_bits_sha256"]
    if full:
        for path, price in paths.items():
            replay(prepared, list(path), price, digest)
    return {
        "baseline_commit": BASE, "native_json_sha256": RECEIPT_SHA,
        "phase_bits_sha256": digest, "clock": "one serial tick per arithmetic X/CX/CCX/Z",
        "qpu_seconds": 0, "geometry": theory, "frontier": rows,
        "vertices": len(edges), "directed_edges": sum(map(len, edges)),
        "capacity_events": events, "distinct_replay_paths": len(paths),
        "native_gates_for_full_replay": sum(p.ticks for p in paths.values()),
        "local_profiles": {str(key): vars(p) for key, p in local.items()},
    }


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full", action="store_true", help="also run packed native gate replay")
    parser.add_argument("--write", action="store_true", help="regenerate the receipt")
    args = parser.parse_args()
    receipt = analyze(args.full)
    dest = HERE / "receipt.json"
    if args.write:
        dest.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8", newline="\n")
    else:
        require(receipt == json.loads(dest.read_text(encoding="utf-8")), "receipt mismatch")
    print(" cap  min CCX  min ticks    7*ticks   mean floor   min volume   published")
    for r in receipt["frontier"]:
        print(*(f"{r[key]:10d}" for key in ("cap", "min_ccx", "min_ticks", "fixed_width_floor",
                                              "adaptive_floor", "min_volume", "published_volume")))
    print("Verified all certificates." if args.full else "Verified certificates without packed replay.")
