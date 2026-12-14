"""Validate the AT-06 XOR instrument and compile its fixed-port AT-07 schedule."""
from audit07 import F, dot, down, I, LAM, ENERGY, U, LINKS, TIMES, MODES, load, converse

NAMES = "gates CX live latency distance entry flight_energy_time classical_bits measurements bell_services hub_orders fees instrument_rounds classical_messages".split()


def codebook():
    # Canonical prefix code. The full two-bit mask and Walsh phase are decoded.
    codes = {}
    value, prev = 0, 0
    for length, ids in [(3, (5, 6, 7)), (4, (4, *range(8, 16))), (6, range(4))]:
        value <<= length-prev
        for i in ids:
            codes[i] = format(value, f"0{length}b")
            value += 1
        prev = length
    return [codes[i] for i in range(16)]


def validate_code(words):
    assert len(words) == 16 and len(set(words)) == 16
    for i, w in enumerate(words):
        assert w and set(w) <= set("01")
        assert all(not v.startswith(w) for j, v in enumerate(words) if i != j)
    assert sum(F(1, 2**len(w)) for w in words) == 1


def validate_instrument(prog, fresh):
    circuit = prog["circuit"]
    k = F(prog["skip"])
    p = list(map(F, prog["seed"]))
    f = list(map(F, prog["diagonal"]))
    assert len(p) == len(f) == 3 and 0 < k < LAM[0] and sum(p) == 1
    assert all(0 < x < 1 for x in p+f)
    posterior = [LAM[0]-k, *LAM[1:]]
    assert list(map(F, prog["posterior"])) == posterior
    assert not prog["retry"] and prog["invalid_mass"] == 0
    assert circuit["corrected"] == "B1 B0" and circuit["skip_output"] == 0
    assert circuit["failure"] == "reject without retry"
    assert circuit["filter"] == dict(rails="A1 A0 flag", words=[0, 1], skip_on=1, sin2=str(2*k))
    assert circuit["readout"] == ["A1 A0", "M1 M0"] and circuit["send"] == "M1 M0"
    assert circuit["xor"] == [["A0", "M0"], ["A1", "M1"]]
    assert circuit["hadamard"] == ["A1", "A0"]
    assert circuit["seed"][-1] == dict(rails="B1 B0 M1 M0", words=[0, 10], sin2=str(p[2]/(1-p[1])))
    assert len(circuit["seed"]) == 1+fresh
    if fresh:
        assert "cache" not in circuit
        assert circuit["seed"][0] == dict(rails="B0 M0", words=[0, 3], sin2=str(p[1]))
    else:
        assert circuit["cache"] == dict(Alice=dict(flag="0"),
            Bob=dict(rails="B0 M0", words=[0, 3], sign="++", squared_amplitudes=list(map(str, [1-p[1], p[1]]))))
    assert circuit["planes"] == [dict(rails="A1 A0 M1 M0", words=[4*i, 4*i+3-i],
                                       sin2=str(1-f[i])) for i in I]
    # Propagate each of the nine input cells into the twelve occupied mask slots.
    slots = {}
    for i in I:
        for j in I:
            z = posterior[i]*p[j]
            if i != j:
                slots[i, i ^ j] = (j, z)
            else:
                slots[i, 0] = (j, z*f[i])
                slots[i, 3-i] = (j, z*(1-f[i]))
    assert len(slots) == 12 and len(prog["branches"]) == 16
    probs, marginal = [], [k, F(0), F(0)]
    score = k*LAM[0]
    for n, branch in enumerate(prog["branches"]):
        u, phase = divmod(n, 4)
        assert branch["valid"] and (branch["mask"], branch["phase"]) == (u, phase)
        g = branch["gate"]
        pair = g["words"]
        assert len(set(pair)) == 2 and set(pair) <= set(I)
        assert len(g["matrix"]) == 2 and all(len(r) == 2 for r in g["matrix"])
        def gate(i, j):
            if i in pair and j in pair:
                return g["matrix"][pair.index(i)][pair.index(j)]
            return int(i == j)
        signs, mass = [], []
        for i in I:
            j, z = slots[i, u]
            assert all(gate(l, j) == 0 for l in I if l != i)
            signs.append(gate(i, j)*(-1)**((i & phase).bit_count()))
            marginal[i] += z/4
            mass.append(z/4)
        assert abs(signs[0]) == 1 and len(set(signs)) == 1
        assert list(map(F, branch["masses"])) == mass and F(branch["prob"]) == sum(mass)
        probs.append(sum(mass))
        score += sum(down(w*v) for w, v in zip(LAM, mass))**2
    assert tuple(marginal) == LAM == tuple(map(F, prog["reference"]))
    assert k+sum(probs) == 1 and score >= F(prog["fidelity_floor"]) >= F(9, 10)
    return k, dot(p, ENERGY), probs, score


def sweep(fresh, skip, route, e, bits, old=False):
    # Each interval describes a pair except for the flag. Ends are exclusive.
    d, t = route
    request = 8 if fresh else 5
    launch = request+3
    end = launch+(1 if old else 4) if skip else launch+t+23
    release = launch if skip else launch+t+17
    live = {"A": (0, request+1 if skip else release, 2), "flag": (3 if fresh else 0, request, 1),
            "B0": (5 if fresh else 0, launch if skip else end, 1),
            "B1": (request, launch if skip else end, 1),
            "M0": (5 if fresh else 0, release, 1), "M1": (request, release, 1)}
    if skip and old:
        live["spare"] = (launch, end, 2)
    occupancy = [sum(n for a, b, n in live.values() if a <= tick < b) for tick in range(end)]
    if skip and not old:
        assert occupancy[-4:] == [0]*4
    g = 2+int(fresh)
    return [g+(0 if skip else 8), 0 if skip else 2, sum(occupancy), end, 0 if skip else 2*d,
            0 if skip else e, 0 if skip else e*t, 1 if skip else 1+bits,
            1 if skip else 5, 0, 0, 0 if skip else F(3, 4), 1 if skip else 2, 1 if skip else 2]


def check_events(log, fields):
    totals = dict.fromkeys(NAMES, 0)
    for label, length, live, extra in log:
        assert label and length > 0 and live >= 0
        totals["latency"] += length
        totals["live"] += length*live
        for name, value in extra.items():
            totals[name] += F(value)
    assert list(totals.values()) == fields


def compile_one(mode, machine, data, proof):
    fresh = machine == "fresh"
    assert machine in TIMES and mode in MODES
    k, entry, probs, floor = validate_instrument(data["circuit"], fresh)
    ledger = data["ledger"]
    route = tuple(ledger["route"])
    assert route in LINKS and data["names"] == NAMES
    rates = [x*U for x in [1, 2, 1, 2, 7 if mode == "calendar" else 3000,
                           100000, 1000, 3, 2, 3, 80, 100000, 5, 4]]
    assert rates == list(map(F, data["rates"]))
    before = [sweep(fresh, skip, route, entry, 4, True) for skip in [True, False]]
    for fields, branch in zip(before, ("skip", "send")):
        assert fields == list(map(F, ledger[branch]))
        check_events(ledger[branch+"_events"], fields)
    original = [k*a+(1-k)*b for a, b in zip(*before)]
    assert original == list(map(F, ledger["resources"]))
    old_cost = dot(original, rates)
    lower = proof["lower"][machine]
    assert old_cost == F(data["cost"]) == F(ledger["cost"])
    assert lower == F(data["lower"]) and old_cost-lower == F(data["gap"])
    assert ledger["skip_events"][-1] == ["pair_discard_reset", 1, 2, {}]
    assert any("zero_init" in v[0] for v in ledger["skip_events"])
    for name, row in proof["cases"].items():
        record = data["certificate"]["cases"][name]
        assert row["alpha"] == F(record["alpha"]) and row["ceilings"][machine] == F(record["ceiling"])
        assert row["second_peak"] == F(record["second_with_reserve"])
        # In the supplied covers the worst coefficient is on the low-cost route.
        s = F(102 if mode == "calendar" else 103, 100)
        assert row["min_coefficient"] == s*F(record["cover"]["minimum"])
        assert row["coefficients"] == record["cover"]["coefficients"]
        assert [row["strong"], row["waived"], row["split"]] == [
            record["regions"][key] for key in ("geometry", "waived", "max_split")]
    code = codebook()
    validate_code(code)
    skip = sweep(fresh, True, route, entry, 0)
    sends = [sweep(fresh, False, route, entry, len(w)) for w in code]
    mean = [k*x+dot(probs, col) for x, col in zip(skip, zip(*sends))]
    cost = dot(mean, rates)
    assert cost-old_cost == U*(4*k+3*sum(p*(len(w)-4) for w, p in zip(code, probs)))
    assert 0 <= cost-lower < F(1, 1000)
    # Update the external destructive test's reference-holding time as well.
    test = [8, 4, 116+2*mean[3], 36, 6, F(7, 20), F(21, 20), 1, 4, 0, 0, F(3, 4), 1, 1]
    assert [*test[:2], 116+2*original[3], *test[3:]] == list(map(F, ledger["probe_increment"]))
    report = "B1 B0"
    return dict(legacy_gap=old_cost-lower, legacy_cost=old_cost, corrected_cost=cost,
        lower=lower, conditional_gap=cost-lower, fixed_length_gap=old_cost+4*U*k-lower,
        floor=floor, output=report, route=route, names=NAMES, rates=rates, resources=mean,
        tested_cost=cost+dot(test, rates), probe_increment=test,
        skip=dict(probability=k, ledger=skip, actions=[["discard and reset B and M", 1],
            ["initialize B to zero", 3]], release=report),
        response=[dict(mask=i//4, phase=i%4, code=w, probability=probs[i], ledger=sends[i],
                       release=report) for i, w in enumerate(code)])


def audit():
    original = load("RESULTS")["delivery"]
    output = {}
    for mode in MODES:
        proof = converse(mode, load(mode))
        results = {m: compile_one(mode, m, original[mode][m], proof) for m in TIMES}
        output[mode] = dict(proof=proof, repaired=results)
    return output


if __name__ == "__main__":
    for name, row in audit().items():
        for m, z in row["repaired"].items():
            print(name, m, *(float(z[k]) for k in ["lower", "corrected_cost", "conditional_gap"]))
