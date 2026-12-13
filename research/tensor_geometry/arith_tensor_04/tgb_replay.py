"""Re-run AT-03 and evaluate the adaptive label with the pinned TGB code."""
from fractions import Fraction as Q
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import zipfile

import compile_at04 as c
import instruments

ROOT = Path(__file__).resolve().parent


def canonical(d):
    return (json.dumps(d, sort_keys=True, indent=2, default=str)+"\n").encode()


def unpack(dest):
    pins = json.loads((ROOT/"PINS.json").read_bytes())
    path = ROOT/"INPUTS.zip"
    assert hashlib.sha256(path.read_bytes()).hexdigest() == pins["inputs_sha256"]
    with zipfile.ZipFile(path) as z:
        assert len(z.namelist()) == len(set(z.namelist())) == 7
        for name in z.namelist():
            assert Path(name).name == name
            data = z.read(name)
            assert hashlib.sha256(data).hexdigest() == pins["prior"][name]
            (dest/name).write_bytes(data)
    sys.path.insert(0, str(dest))


def hard(frontier):
    out = []
    for lam in [c.L, tuple(map(Q, ("1/2", "1/4", "1/8", "1/8")))]:
        for d in range(1, len(lam)+1):
            proof = frontier.certificate(lam, d)
            frontier.verify(lam, d, proof)
            j, t2 = proof["ell"], proof["theta2"]
            # W = min(1, lambda/theta). Both factors of the product
            # are head + (d-j)*theta. Compare symbolically in Q[sqrt(t2)].
            assert all(x*x >= t2 for x in lam[:j])
            assert all(x*x <= t2 for x in lam[j:])
            assert sum(x*x/t2 for x in lam[j:]) == d-j
            assert sum(lam[:j]) == proof["a"] and (d-j)**2*t2 == proof["b"]
            out.append(dict(source=lam, dimension=d, proof=proof))
    return out


def compare():
    import prices
    import rf
    import directions
    import frontier
    forward = prices.fixed([Q(3, 4), Q(1, 4)], [0, 1], Q(17, 20))["checked"]
    assert Q(193, 6000) < forward["lower"] < forward["upper"] < Q(73, 1000)
    d = directions.receipt()["feedback"]
    r = rf.receipt()
    rp = r["primal"]
    assert d["input"] == [1-rf.b, rf.b]
    assert (d["reverse_gap"], d["forward_gap"], d["fee"]) == (rf.r, rf.g, rf.fee)
    assert d["request_rate"] == Q(1, 2) and d["cost"] == Q(21, 500)
    assert d["fidelity_floor"] > d["target"] > d["pre_fidelity_ceiling"]
    assert d["with_fee_cost"] == Q(19, 125) and d["target"] > d["with_fee_pre_fidelity_ceiling"]
    assert rp["price_gap"] < Q(2, 10**15) and rp["threshold"] > d["fidelity_floor"]
    assert rp["cost"] < d["with_fee_cost"] and rp["price_floor"] > Q(1, 10)
    return dict(forward=forward, feedback=d, hard=hard(frontier), ordered=rp)


def optimize(pareto, example):
    """Retain both link choices per positive-probability branch, then compose."""
    front = {c.ZERO: ()}
    raw = [(c.ZERO, ())]
    price = example["rates"]
    for step in example["schedule"]:
        mode, w = step["mode"], step["prob"]
        seed = (Q(1, 3),)*3 if mode == "bell" else c.ZERO[:3]
        if mode == "continue":
            seed = example["program"]["seed"]
        opts = []
        for link in pareto.LINKS:
            v = c.profile(mode, link, seed)
            assert v == c.ledger(c.events(mode, link, seed))
            opts.append((v, link if v[4] else None))
        def extend(pairs):
            for base, path in pairs:
                for v, route in opts:
                    yield tuple(x+w*y for x, y in zip(base, v, strict=True)), path+(route,)
        dest = {}
        for vector, path in extend(front.items()):
            pareto.insert(dest, vector, path)
        raw = list(extend(raw))
        front = dest
        # Independent per-tick occupation count.
        slots = [rails for _, time, rails, _ in step["events"] for _ in range(time)]
        assert (sum(slots), len(slots)) == step["resources"][2:4]
    assert all(any(pareto.le(v, u) for v in front) for u, _ in raw)
    assert all(not any(u != v and pareto.le(u, v) for u, _ in raw) for v in front)
    best = min(pareto.dot(price, u) for u, _ in raw)
    chosen = tuple(example["mean"])
    assert chosen in front and best == example["cost"] == pareto.dot(price, chosen)
    e = c.dot(c.L, c.E)
    test = (8, 4, 48+2*chosen[3]+4*(3+12+2), 36, 6, e, 3*e, 1, 4, 0, 0, c.qt.R_FEE, 1, 1)
    assert tuple(example["separate_probe_increment"]) == test
    assert best+pareto.dot(price, test) == example["test_inclusive_cost"]
    return dict(frontier=len(front), path=front[chosen], result=example)


def replay(dest):
    unpack(dest)
    import channel
    pareto, words = channel.load_tgb(dest)
    parent = channel.compose(pareto, words)
    assert canonical(parent) == (dest/"CHANNEL.json").read_bytes()
    assert c.NAMES[:11] == channel.NAMES and c.LINKS == pareto.LINKS
    examples = c.controls()
    examples["high"] = c.compile_policy("19/20", "calendar")
    examples["low"] = c.compile_policy("3/4", "calendar")
    for program in (examples["benchmark"]["program"], examples["high"]["bell_program"]):
        instruments.decompose_program(program)
    return dict(identity_schedules=parent["schedules"], identity_frontier=parent["pareto"],
                comparisons=compare(),
                delivery={k: optimize(pareto, v) for k, v in examples.items()})


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("assertions required")
    with tempfile.TemporaryDirectory() as tmp:
        data = replay(Path(tmp))
    raw = canonical(data)
    path = ROOT/"TGB.json"
    if sys.argv[1:] == ["--write"]:
        path.write_bytes(raw)
    assert raw == path.read_bytes()
    print("PASS TGB replay, hard dimension, qubit frontiers and", len(data["delivery"]), "controllers")
