"""Tick replay from instructions, without using the aggregate occupancy formulas."""
import heapq
from math import isqrt
from fractions import Fraction as F
from itertools import product
import audit07 as a
import fixed_port as f

A, B, M, FLAG = ("A1", "A0"), ("B1", "B0"), ("M1", "M0"), ("flag",)


class Timeline:
    def __init__(self):
        self.busy = set()
        self.live = {}
        self.uses = []
        self.labels = set()
        self.bill = dict.fromkeys(f.NAMES, F(0))

    def event(self, label, start, ticks, wires=(), **charges):
        assert label not in self.labels and start >= 0 and ticks > 0
        self.labels.add(label)
        assert len(wires) == len(set(wires))
        for w in wires:
            assert w in A+B+M+FLAG, "inaccessible wire"
            for i in range(start, start+ticks):
                assert (i, w) not in self.busy, (label, w, i)
                self.busy.add((i, w))
        self.uses.append((start, start+ticks, label, list(wires)))
        for k, v in charges.items():
            self.bill[k] += v

    def life(self, wires, left, right, site):
        assert 0 <= left <= right
        for w in wires:
            for i in range(left, right):
                assert (i, w) not in self.live
                self.live[i, w] = site

    def end(self, release):
        assert max(e for _, e, _, _ in self.uses) == release
        for t, u, name, wires in self.uses:
            if name.startswith(("reset", "init")):
                assert all((i, w) not in self.live for w in wires for i in range(t, u))
            elif wires:
                sites = {self.live[i, w] for w in wires for i in range(t, u)}
                assert len(sites) == 1
                assert ("link" in sites) == (name == "reverse")
        self.bill.update(live=len(self.live), latency=release)
        by_site = {k: sum(v == k for v in self.live.values()) for k in ("Alice", "Bob", "link")}
        assert sum(by_site.values()) == len(self.live)
        return list(self.bill.values()), dict(release=release, port=B, occupancy=by_site,
                                             intervals=sorted(self.uses))


def run(fresh, route, energy, response=None, *, prompt=False):
    """None is skip, otherwise the bit string actually sent in the reserved slot."""
    d, delay = route
    assert route in a.LINKS
    z = Timeline()
    ready = 3 if fresh else 0
    announce = ready+5
    launch = announce+3
    if fresh:
        z.event("init flag", 0, 3, FLAG)
        z.event("init low", 2, 3, ("B0", "M0"))
        z.event("low", 5, 3, ("B0", "M0"), gates=1)
    z.event("filter", ready, 3, A+FLAG, gates=1)
    z.event("read flag", ready+3, 2, FLAG, instrument_rounds=1, measurements=1)
    z.life(FLAG, ready, announce, "Alice")
    z.event("reset flag", announce, 1, FLAG)
    z.event("request", announce, 3, classical_messages=1, classical_bits=1)
    z.event("init high", announce-3, 3, ("B1", "M1"))
    z.event("high", announce, 3, B+M, gates=1)
    z.life(("B0", "M0"), 5 if fresh else 0, launch, "Bob")
    z.life(("B1", "M1"), announce, launch, "Bob")
    if response is None:
        drop = announce if prompt else announce+1
        z.life(A, 0, drop, "Alice")
        z.event("reset input", drop, 1, A)
        z.event("reset seed", launch, 1, B+M)
        z.event("init fixed output", launch+1, 3, B)
        return z.end(launch+4)
    assert set(response) <= set("01") and response
    arrival = launch+delay
    read = arrival+15
    release = read+8
    z.life(M, launch, arrival, "link")
    z.life(A, 0, read+2, "Alice")
    z.life(M, arrival, read+2, "Alice")
    z.life(B, launch, release, "Bob")
    z.event("reverse", launch, delay, M, fees=F(3, 4), distance=2*d, entry=energy,
            flight_energy_time=delay*energy)
    for i in range(2):
        z.event("xor"+str(i), arrival, 3, (A[i], M[i]), gates=1, CX=1)
        z.event("Walsh"+str(i), arrival+12, 3, (A[i],), gates=1)
    for i in range(3):
        z.event("plane"+str(i), arrival+3+3*i, 3, A+M, gates=1)
    z.event("observe", read, 2, A+M, measurements=4, instrument_rounds=1)
    z.event("reset readout", read+2, 1, A+M)
    z.event("reply", read+2, 3, classical_messages=1, classical_bits=len(response))
    z.event("signed", read+5, 3, B, gates=1)
    return z.end(release)


def probe(elapsed, return_energy):
    # Trusted operations, separate from delivery. Includes reset before report.
    counts = dict.fromkeys(f.NAMES, F(0))
    steps = [(3, 0, {}), (6, 4, dict(gates=2)), (6, 4, dict(gates=2, CX=2)),
             (3, 4, dict(distance=6, fees=F(3, 4), entry=return_energy,
                         flight_energy_time=3*return_energy)),
             (12, 4, dict(gates=4, CX=2)), (2, 4, dict(measurements=4, instrument_rounds=1)),
             (1, 0, {}), (3, 0, dict(classical_bits=1, classical_messages=1))]
    counts["live"] = elapsed*2
    for length, live, extra in steps:
        counts["latency"] += length
        counts["live"] += length*live
        for k, value in extra.items():
            counts[k] += value
    return list(counts.values())


def rootscore(row):
    scale = 10**32
    return F(sum(isqrt((x*v*scale**2).__floor__()) for x, v in zip(row, a.LAM))**2, scale**2)


def audit(result):
    original = a.load("RESULTS")["delivery"]
    out = {}
    for mode, machine in product(a.MODES, a.TIMES):
        z = result[mode]["repaired"][machine]
        data = original[mode][machine]["circuit"]
        legs = [z["skip"], *z["response"]]
        masses = [[F(data["skip"]), 0, 0]]+[list(map(F, b["masses"])) for b in data["branches"]]
        probs = [sum(col) for col in masses]
        assert probs == [leg["probability"] for leg in legs]
        scores = [rootscore(row) for row in masses]
        assert sum(scores) >= F(9, 10)
        rejected = []
        for j, fail in enumerate(masses):
            good = [sum(c) for c in zip(*(row for i, row in enumerate(masses) if i != j))]
            assert tuple(x+y for x, y in zip(good, fail)) == a.LAM
            rejected.append(dict(failed=fail, accepted=good, score_floor=sum(scores)-scores[j]))
        # Validate a streaming decoder. Nothing about the length has to be supplied.
        words = [leg["code"] for leg in legs[1:]]
        f.validate_code(words)
        for i, w in enumerate(words):
            for bits in product("01", repeat=6-len(w)):
                t = w+"".join(bits)
                found = next(words.index(t[:k]) for k in range(1, 7) if t[:k] in words)
                assert found == i and t[:len(words[found])] == w
        # Weighted path length of a minimum binary prefix code.
        queue = probs[1:]
        heapq.heapify(queue)
        bits = F(0)
        while len(queue) > 1:
            pair = heapq.heappop(queue)+heapq.heappop(queue)
            bits += pair
            heapq.heappush(queue, pair)
        assert bits == a.dot(probs[1:], list(map(len, words)))
        prices, stored, prompt_prices = [], {}, []
        for route in a.LINKS:
            totals, increments = [], []
            for j, leg in enumerate(legs):
                entry = a.dot(list(map(F, data["seed"])), a.ENERGY)
                bill, record = run(machine == "fresh", route, entry, leg.get("code"))
                check = probe(bill[3], a.dot(masses[j], a.ENERGY)/probs[j])
                if route == tuple(z["route"]):
                    assert bill == list(leg["ledger"])
                    stored[str(leg.get("code") and len(leg["code"]) or 0)] = record
                totals.append(bill)
                increments.append(check)
            mean = [a.dot(probs, c) for c in zip(*totals)]
            extra = [a.dot(probs, c) for c in zip(*increments)]
            price = a.dot(z["rates"], mean)
            if route == tuple(z["route"]):
                assert mean == z["resources"] and price == z["corrected_cost"]
                assert extra == z["probe_increment"]
                assert price+a.dot(z["rates"], extra) == z["tested_cost"]
            prices.append(price)
            skip, immediate = run(machine == "fresh", route, 0, prompt=True)
            save = [x-y for x, y in zip(totals[0], skip)]
            assert save == [0, 0, 2]+[0]*11
            revised = [a.dot(probs, c) for c in zip(skip, *totals[1:])]
            new_price = a.dot(z["rates"], revised)
            assert price-new_price == 2*probs[0]*a.U
            prompt_prices.append(new_price)
            if route == tuple(z["route"]):
                release = dict(resources=revised, cost=new_price, skip=skip, schedule=immediate,
                               tested=new_price+a.dot(z["rates"], extra), bits=bits, route=route)
        assert min(prices) == z["corrected_cost"]
        assert min(prompt_prices) == release["cost"]
        out[mode+"_"+machine] = dict(prices=prices, schedules=stored, forced_flags=rejected,
                                      prompt_prices=prompt_prices, prompt=release)
    return out
