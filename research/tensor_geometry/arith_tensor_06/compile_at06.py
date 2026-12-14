"""AT-06 TGB compiler with both cached and fresh converse certificates."""
from calendar06 import PARENT, Q, cc, charges, dot, E, L, qt, read, verify, t, json, U
import xor_policy as xor


def events(route, p, skip, fresh):
    log = xor.ledger(route, p, False, skip)
    if fresh:
        return log
    # Initial local stock is explicit. No Alice/Bob entanglement.
    start = [
        ("filter+cached_low", 2, 5, {"gates": 1}),
        ("filter+high_init", 1, 5, {}),
        ("filter_readout+high_init", 2, 5, {"measurements": 1, "instrument_rounds": 1}),
        ("filter_reset+request+seed_02+zero_init", 1, 6,
         {"gates": 1, "classical_bits": 1, "classical_messages": 1}),
        ("request+seed_02+zero_init", 2, 4 if skip else 6, {})]
    assert log[7][0] == ("pair_discard_reset" if skip else "R+spare_reset")
    return start+log[7:]


def profile(route, seed, skip, fresh):
    d, delay = route
    fee = 0 if skip else qt.R_FEE
    e = 0 if skip else dot(E, seed)
    return (int(fresh)+(2 if skip else 10), 0 if skip else 2,
            (41 if skip else 157+6*delay)+2*int(fresh),
            (9 if skip else 31+delay)+3*int(fresh), 0 if skip else 2*d,
            e, e*delay, 1 if skip else 5, 1 if skip else 5, 0, 0, fee,
            1 if skip else 2, 1 if skip else 2)


def ledger(mode, program, route, fresh):
    k, p = program["skip"], program["seed"]
    rows = [events(route, p, skip, fresh) for skip in (True, False)]
    s, c = map(cc.ledger, rows)
    assert s == profile(route, p, True, fresh)
    assert c == profile(route, p, False, fresh)
    avg = [k*x+(1-k)*y for x, y in zip(s, c, strict=True)]
    r = cc.rates(mode)
    cost = dot(avg, r)
    probe = list(cc.ledger(cc.test_events(avg[3], dot(L, E))))
    probe[3] -= avg[3]
    return dict(skip_events=rows[0], send_events=rows[1], skip=s, send=c, route=route,
                resources=avg, cost=cost, probe_increment=probe, tested=cost+dot(probe, r))


def candidate(mode, fresh, matrices=False):
    rows = json.loads((PARENT/"POLICIES.json").read_bytes())[mode]
    choices = []
    for row in rows:
        p = xor.exact(row["plan"])
        if matrices:
            assert xor.run_matrix(p) == 17
        for route in cc.LINKS:
            plan = ledger(mode, p, route, fresh)
            if not row["serial"] and list(route) == row["route"]:
                assert Q(row["price"]) == plan["cost"]+(0 if fresh else 9*U)
            choices.append((plan["cost"], plan, p))
    _, chosen, program = min(choices, key=lambda row: row[0])
    if not fresh:
        low, high = program["circuit"]["seed"]
        program["circuit"]["cache"] = {"Alice": {"flag": "0"},
            "Bob": {"rails": low["rails"], "words": low["words"],
                    "squared_amplitudes": [1-low["sin2"], low["sin2"]], "sign": "++"}}
        program["circuit"]["seed"] = [high]
    return program, chosen, len(choices)


def compile_mode(mode, fresh=False, matrices=False):
    program, chosen, count = candidate(mode, fresh, matrices)
    certificate = verify(mode, read(mode), fresh)
    f = program["fidelity_floor"]
    price, a = chosen["cost"], certificate["alpha"]
    gap = price-certificate["lower"]
    score = price+certificate["ceiling"]-a*f
    assert 0 <= score <= gap < Q(1, 1000)
    return dict(mode=mode, target=qt.TARGET, fresh=fresh, assumptions="DELIVERY.md",
                circuit=program, candidates=count, names=cc.NAMES, rates=cc.rates(mode),
                ledger=chosen, cost=price, lower=certificate["lower"], gap=gap,
                score_improvement=score, certificate=certificate)


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("tariff", choices=t.MODES)
    parser.add_argument("--fresh", action="store_true")
    parser.add_argument("--matrices", action="store_true")
    args = parser.parse_args()
    result = compile_mode(args.tariff, args.fresh, args.matrices)
    print(json.dumps(result, indent=2, sort_keys=True, default=str))
