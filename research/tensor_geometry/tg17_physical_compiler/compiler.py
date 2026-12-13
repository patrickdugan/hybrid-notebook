"""Two entangling modules at A with a shared port, then distributed readout.

Only permitted local frames vary. Physical adapter words are part of the input.
The two module boundaries are synchronization barriers.
"""

from dataclasses import dataclass
from functools import cache, cached_property
from itertools import product

from clifford import (
    DURATION,
    LAYERS,
    LOCAL,
    E,
    adjoint,
    apply,
    group,
    inverse,
    mm,
    run,
    synth,
)

SETUP, INIT, FLIGHT, MEASURE, RESET = 1, 2, 3, 2, 1
PORTS = tuple(
    (run(w), w)
    for g, h in product(("",) + LOCAL[0], ("",) + LOCAL[1])
    for w in [tuple(filter(None, (g, h)))]
)


@dataclass(frozen=True)
class Network:
    first: bytes
    second: bytes
    middle: tuple
    inputs: tuple = PORTS
    outputs: tuple = PORTS
    basis: tuple = (E, E, E)

    def __post_init__(self):
        if self.first not in group()[0] or self.second not in group()[0]:
            raise ValueError("expected exact Clifford matrices")
        if not self.middle or any(
            g not in local_words() for g in self.middle + self.basis
        ):
            raise ValueError("expected local tensor product frames")
        k0, _, k2 = self.basis
        for ports, k in [(self.inputs, k0), (self.outputs, k2)]:
            if not ports or any((mm(f, k), w) not in PORTS for f, w in ports):
                raise ValueError("physical adapter and frame disagree")

    @cached_property
    def rows(self):
        return tuple(transfers(self))

    @property
    def physical(self):
        k0, k1, k2 = self.basis
        return mm(adjoint(k1), mm(self.first, k0)), mm(adjoint(k2), mm(self.second, k1))

    def rebase(self, k0, k1, k2):
        """Transport allowed domains and their physical adapter references as well."""

        def change(ports, k):
            return tuple((mm(g, adjoint(k)), w) for g, w in ports)

        return Network(
            mm(k1, mm(self.first, adjoint(k0))),
            mm(k2, mm(self.second, adjoint(k1))),
            tuple(mm(g, adjoint(k1)) for g in self.middle),
            change(self.inputs, k0),
            change(self.outputs, k2),
            tuple(mm(k, h) for k, h in zip((k0, k1, k2), self.basis)),
        )


def split(word):
    return tuple(sum(g[-1] == wire for g in word) for wire in "01")


def tail(word):
    a, b = split(word)
    return max(a, FLIGHT + b)


@dataclass(frozen=True)
class Price:
    storage: int
    latency: int

    def __post_init__(self):
        if any(type(v) is not int or v < 0 for v in (self.storage, self.latency)):
            raise ValueError("expected nonnegative integral prices")

    @property
    def rate(self):
        return 2 * self.storage + self.latency

    def charge(self, work, volume, time):
        return work + self.storage * volume + self.latency * time


WORK, SPACE = Price(0, 0), Price(1, 1)


def schedule(pre, left, right, post, price):
    """Attaining schedule. Emit half-open intervals in common clock ticks."""
    times = dict(zip(LAYERS, DURATION))
    entry = split(pre)
    start = SETUP + INIT + max(entry)
    initialized = [start - d for d in entry]
    events = [["layout", 0, SETUP]]
    for i, t in enumerate(initialized):
        events.append(["init" + str(i), t - INIT, t])
        for g in pre:
            if g[-1] == str(i):
                events.append(["encode " + g, t, t + 1])
                t += 1
    t = start
    for name, layers in [("A", left), ("B", right)]:
        for layer in layers:
            end = t + times[layer]
            events.append([name + " " + " ".join(layer), t, end])
            t = end
    release = t
    events.append(["send1", t, t + FLIGHT])
    ready = [t, t + FLIGHT]
    for g in post:
        i = int(g[-1])
        events.append(["decode " + g, ready[i], ready[i] + 1])
        ready[i] += 1
    witness = max(ready)
    end = witness + MEASURE
    events.extend([["measure01", witness, end], ["reset01", end, end + RESET]])
    duration = end + RESET
    volume = sum(end - t0 for t0 in initialized)
    body = [g for layer in left + right for g in layer]
    cx = sum(g.startswith("CX") for g in body)
    work = len(pre) + len(body) + len(post)
    return {
        "work": work,
        "local_body": len(body) - cx,
        "cx": cx,
        "encode": len(pre),
        "decode": len(post),
        "live_qubit_ticks": volume,
        "latency": duration,
        "score": price.charge(work, volume, duration),
        "send_at": release,
        "witness_at": witness,
        "transit_qubit_ticks": FLIGHT,
        "resident_qubit_ticks": volume - FLIGHT,
        "qubit_distance": FLIGHT,
        "layout_ticks": SETUP,
        "init_qubit_ticks": 2 * INIT,
        "measure_qubit_ticks": 2 * MEASURE,
        "reset_qubit_ticks": 2 * RESET,
        "events": events,
    }


def transfers(net):
    """Rows factor conditioned on the common frame. Only linear in the port counts."""
    before = [mm(net.first, adjoint(f)) for f, _ in net.inputs]
    after = [mm(f, net.second) for f, _ in net.outputs]
    for m in net.middle:
        mi = adjoint(m)
        yield tuple(mm(m, u) for u in before), tuple(mm(v, mi) for v in after)


def compile_network(net, price):
    """Optimize all frame triples and all layer words, including their timing."""
    book = synth(price.rate)
    front = [price.charge(len(w), len(w), max(split(w))) for _, w in net.inputs]
    back = [price.charge(len(w), 2 * tail(w), tail(w)) for _, w in net.outputs]
    fixed = price.charge(0, 2 * MEASURE, SETUP + INIT + MEASURE + RESET)

    # Among minimum-work plans choose the smallest live volume + latency.
    # For a positive price break score ties by total physical work.
    def best(us, fees, ports, entry):
        options = []
        for i, u in enumerate(us):
            score, work, ticks = book.metric(u)
            w = ports[i][1]
            if price == WORK:
                tie = 3 * ticks + (len(w) + max(split(w)) if entry else 3 * tail(w))
            else:
                tie = work + len(w)
            options.append((score + fees[i], tie, i))
        return min(options)

    answer = None
    for j, (left, right) in enumerate(net.rows):
        a, da, i = best(left, front, net.inputs, True)
        b, db, k = best(right, back, net.outputs, False)
        key = (a + b + fixed, da + db, j, i, k)
        if answer is None or key < answer:
            answer = key
    score, _, j, i, k = answer
    fi, pre = net.inputs[i]
    fo, out = net.outputs[k]
    mid = net.middle[j]
    left = book.layers(mm(mid, mm(net.first, adjoint(fi))))
    right = book.layers(mm(fo, mm(net.second, adjoint(mid))))
    result = schedule(pre, left, right, inverse(out), price)
    assert result["score"] == score
    result.update(
        frame_indices=[i, j, k],
        frames=[g.hex() for g in (fi, mid, fo)],
        pre=pre,
        left=left,
        right=right,
        post=inverse(out),
    )
    return result


def emitted(plan):
    return (
        tuple(plan["pre"])
        + tuple(g for key in ("left", "right") for layer in plan[key] for g in layer)
        + tuple(plan["post"])
    )


def coherent_pair(zero, one):
    """One feasible three-wire schedule for the matched interfaces of the demo.

    R controls every body operation, so even disjoint targets serialize.
    Positive and negative controls have equal declared prices.
    """
    if any(p["pre"] != ("H0",) or p["post"] != ("D0",) for p in (zero, one)):
        raise ValueError("this schedule needs matched H0 and D0 adapters")
    t = SETUP + INIT
    events = [
        ["layout", 0, SETUP],
        ["init0", SETUP, t],
        ["initR", SETUP, t],
        ["init1", SETUP + 1, t + 1],
        ["H0", t, t + 1],
        ["HR", t, t + 1],
    ]
    t += 1
    work = 4  # two adapters and the pair of Hadamards on R
    for slot in ("left", "right"):
        for bit, plan in enumerate((zero, one)):
            for layer in plan[slot]:
                for g in layer:
                    end = t + (5 if g.startswith("CX") else 2)
                    events.append([f"{slot} R{bit} {g}", t, end])
                    t = end
                    work += 1
    witness = t + FLIGHT
    end = witness + MEASURE
    events.extend(
        [
            ["D0", t, t + 1],
            ["HR", t, t + 1],
            ["send1", t, witness],
            ["measure01R", witness, end],
            ["reset01R", end, end + RESET],
        ]
    )
    live = 3 * (end - SETUP - INIT) - 1
    return {
        "work": work,
        "live_qubit_ticks": live,
        "latency": end + RESET,
        "score": SPACE.charge(work, live, end + RESET),
        "events": events,
        "layout_ticks": SETUP,
        "init_qubit_ticks": 3 * INIT,
        "reset_qubit_ticks": 3 * RESET,
        "measure_qubit_ticks": 3 * MEASURE,
        "qubit_distance": FLIGHT,
        "transit_qubit_ticks": FLIGHT,
        "resident_qubit_ticks": live - FLIGHT,
    }


@cache
def local_words():
    """Minimum serialized physical adapter work, including the central scalar."""
    todo, words = [E], {E: ()}
    for u in todo:
        for gate in LOCAL[0] + LOCAL[1]:
            v = apply(u, gate)
            if v not in words:
                todo.append(v)
                words[v] = words[u] + (gate,)
    return words


def conventional(net):
    return Network(*net.physical, (E,), PORTS[:1], PORTS[:1])


def fully_charged(net):
    """Return to the original physical basis at both sides of the internal port."""
    book = synth(0)
    local = local_words()

    def side(us, ports):
        return min(book.metric(u)[1] + len(w) for u, (_, w) in zip(us, ports))

    return min(
        side(l, net.inputs) + side(r, net.outputs) + 2 * len(local[mm(m, net.basis[1])])
        for m, (l, r) in zip(net.middle, net.rows, strict=True)
    )


def floors(net, price):
    """Relax the barrier for work. Keep its two mandatory CX layers for time."""
    local = local_words()
    if net.first in local or net.second in local:
        raise ValueError("two nonlocal modules required")
    a, b = net.physical
    work = max(2, synth(0).metric(mm(b, a))[1])
    body = 2 * 3
    live = 2 * (body + FLIGHT + MEASURE)
    latency = SETUP + INIT + body + FLIGHT + MEASURE + RESET
    return {
        "work": work,
        "live_qubit_ticks": live,
        "latency": latency,
        "score": price.charge(work, live, latency),
        "qubit_distance": FLIGHT,
    }
