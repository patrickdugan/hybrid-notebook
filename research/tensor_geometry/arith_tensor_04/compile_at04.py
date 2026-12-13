"""Compile a qutrit policy and certify allowable improvements, in exact arithmetic."""
import argparse
from fractions import Fraction as Q
import json
from pathlib import Path
import qutrit as qt

L, E, dot = qt.L, qt.E, qt.dot
ROOT = Path(__file__).resolve().parent
# First eleven coordinates match the AT-03 TGB interface.
NAMES = ("gates", "CX", "live", "latency", "distance", "entry", "flight_energy_time",
         "classical_bits", "measurements", "bell_services", "hub_orders", "fees",
         "instrument_rounds", "classical_messages")
LINKS = ((3, 3), (4, 2))
ZERO = (Q(0),)*len(NAMES)


def rates(mode, extra=Q(0)):
    assert extra >= 0
    if mode == "benchmark":
        p = list(ZERO)
        p[5] = p[11] = 1
    else:
        assert mode in ("calendar", "distance")
        p = [Q(v, 100000) for v in (1, 2, 1, 2, 7, 100000, 1000, 3, 2, 3, 80, 100000, 5, 4)]
        if mode == "distance":
            p[4] = Q(3, 100)
    p[12] += extra
    return tuple(p)


def charge_scale(p):
    # At least delay 2, distance 3 per rail. Fees and entry are separate.
    return min(p[5]+2*p[6], p[11]+3*p[4]/qt.F_FEE, p[11]+6*p[4]/qt.R_FEE)


def events(name, route, seed=()):
    """Each event records the reserved elapsed interval and coherent rails in it."""
    out = []
    def add(op, duration, rails, **charges):
        out.append((op, duration, rails, charges))
    if name == "classical":
        add("label_measurement", 2, 2, measurements=2, instrument_rounds=1)
        add("reset", 1, 0)
        add("announce_label", 3, 0, classical_bits=2, classical_messages=1)
        add("output_init", 3, 0)
        add("label_correction", 3, 2, gates=1)
        return out
    if name != "bell":
        add("filter_ancilla_init", 3, 2)
        add("label0_controlled_rotation", 3, 3, gates=1)
        add("filter_measurement", 2, 3, measurements=1, instrument_rounds=1)
        add("reset", 1, 2)
        if name == "skip":
            add("announce_skip", 3, 0, classical_bits=1, classical_messages=1)
            add("prepare_zero", 3, 0)
            return out
        add("announce_continue", 3, 2, classical_bits=1, classical_messages=1)
    assert name in ("bell", "continue")
    distance, delay = route
    add("seed_init", 3, 2, bell_services=int(name == "bell"))
    add("prepare_seed", 6, 6, gates=2)
    add("copy_binary_labels", 6, 6, gates=2, CX=2)
    energy = dot(seed, E)
    add("reverse_qutrit", delay, 6, entry=energy, distance=2*distance,
        flight_energy_time=delay*energy, fees=qt.R_FEE)
    # Isometry on the nine occupied columns of a 16-dimensional register.
    # Reserve all elimination slots even for structural zeros.
    add("fourier_instrument", 3*99, 6, gates=99)
    add("joint_measurement", 2, 6, measurements=4, instrument_rounds=1)
    add("reset", 1, 2)
    add("announce_correction", 3, 2, classical_bits=4, classical_messages=1)
    add("undo_permutation_and_phases", 12, 2, gates=4)
    return out


def test_events(elapsed, return_energy):
    # Destructive external validation only. References remain inaccessible.
    return [("init_pairs", 3, 0, {}), ("source_rotation", 6, 4, dict(gates=2)),
            ("source_copy", 6, 4, dict(gates=2, CX=2)), ("hold_reference", elapsed, 2, {}),
            ("return_output", 3, 4, dict(distance=6, fees=qt.R_FEE, entry=return_energy,
                                        flight_energy_time=3*return_energy)),
            ("invert_source", 12, 4, dict(gates=4, CX=2)),
            ("trusted_measurement", 2, 4, dict(measurements=4, instrument_rounds=1)),
            ("reset", 1, 0, {}), ("report", 3, 0, dict(classical_bits=1, classical_messages=1))]


def ledger(ev):
    v = dict.fromkeys(NAMES, Q(0))
    for _, t, rails, charges in ev:
        v["live"] += rails*t
        v["latency"] += t
        for k, x in charges.items():
            v[k] += x
    return tuple(v.values())


def profile(name, route, seed):
    # Independent closed-form comparison against the event ledger.
    if name == "classical":
        return (1, 0, 10, 12, 0, 0, 0, 2, 2, 0, 0, 0, 1, 1)
    if name == "skip":
        return (1, 0, 23, 15, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1)
    d, t = route
    u = int(name == "continue")
    e = dot(seed, E)
    return (107+u, 2, 6+6*(12+t+297+2)+2*16+29*u, 330+t+12*u,
            2*d, e, e*t, 4+u, 4+u, 1-u, 0, qt.R_FEE, 1+u, 1+u)


def select_route(name, seed, price, return_energy):
    candidates = []
    for route in LINKS:
        log = events(name, route, seed)
        v = ledger(log)
        assert v == profile(name, route, seed)
        probe = list(ledger(test_events(v[3], return_energy)))
        probe[3] -= v[3]  # holding the reference overlaps the delivery
        probe = tuple(probe)
        candidates.append((dot(v, price), route, v, log, probe))
    _, route, v, log, probe = min(candidates)
    return dict(mode=name, route=route if v[4] else None, resources=v, events=log,
                separate_probe_increment=probe)


def lower_support(f, verified):
    import stopping
    ports = [([0, 1], qt.F_FEE), (list(E), qt.R_FEE)]
    assert stopping.menu_witness(L, [2*x for x in L], Q(1), Q(1, 2), ports) == (Q(19, 50), 3)
    assert stopping.menu_witness(L, [Q(1)]*3, Q(2), Q(1), ports) == (Q(1), 3)
    options = [(Q(0), Q(0)), (Q(1), Q(19, 50)), (Q(2), Q(1)),
               (verified["alpha"], verified["score_upper"])]
    return max((a*f-u, a, u) for a, u in options)


def mixture(target, policy):
    # Choose a coin before handoff. No retry. Every component is complete.
    base = dot(L, L)
    g = policy["fidelity_floor"]
    if target <= base:
        return Q(1), Q(0), Q(0)
    if target <= g:
        k = (target-base)/(g-base)
        return 1-k, k, Q(0)
    h = (target-g)/(1-g)
    return Q(0), 1-h, h


def bell_program():
    return dict(seed=(Q(1, 3),)*3, skip=0, phases=3, filter_squares=[1]*3,
                branches=[dict(permutation=tuple((i+j) % 3 for i in range(3)),
                               fraction=[1]*3, probability_each=Q(1, 9),
                               allocated=[l/3 for l in L]) for j in range(3)])


def decoder(program):
    # The padded readout can contain unused words. Retain the flag and
    # reserve the entire correction and announcement windows on those too.
    if program is None:
        return []
    n = len(program["branches"])*3
    assert n <= 16
    return [dict(word=i, valid=i < n, permutation_index=i//3 if i < n else None,
                 phase=i % 3 if i < n else None,
                 correction=i if i < n else "identity", retry=False)
            for i in range(16)]


def compile_policy(target=qt.TARGET, mode="benchmark", extra=Q(0)):
    if not __debug__:
        raise SystemExit("enable Python assertions")
    target, extra = Q(target), Q(extra)
    assert 0 <= target <= 1 and extra >= 0
    data = json.loads((ROOT/"COVER.json").read_bytes())
    verified = qt.verify(data)
    plan = verified["circuit"]
    # The published target uses the original nonrandomized controller.
    c, k, b = mixture(target, plan) if target != qt.TARGET else (Q(0), Q(1), Q(0))
    weights = (c, k*plan["skip"], k*(1-plan["skip"]), b)
    f = c*dot(L, L)+k*plan["fidelity_floor"]+b
    price = rates(mode, extra)
    chosen = []
    for name, prob in zip(("classical", "skip", "continue", "bell"), weights):
        if not prob:
            continue
        seed = [Q(1, 3)]*3 if name == "bell" else plan["seed"]
        return_energy = {"skip": 0, "continue": dot(L, E)/(1-plan["skip"])}.get(name, dot(L, E))
        chosen.append(dict(prob=prob, valid=True, **select_route(name, seed, price, return_energy)))
    assert sum(row["prob"] for row in chosen) == 1 and f >= target
    def average(key):
        return [sum(row["prob"]*row[key][i] for row in chosen) for i in range(len(price))]
    v, probe = average("resources"), average("separate_probe_increment")
    assert probe[5] == dot(L, E)
    charged = dot(v, price)
    assert v[5]+v[11] == k*verified["upper"]+b*Q(5, 4)
    ratio = charge_scale(price)
    lower, slope, sup = lower_support(target, verified)
    lower *= ratio
    slope, sup = slope*ratio, sup*ratio
    assert charged >= lower and slope*f-charged <= sup
    bell = bell_program() if b else None
    return dict(target=target, mode=mode, extra_per_round=extra, rates=price, names=NAMES,
                initial_coin=dict(classical=c, adaptive=k, bell=b),
                program=plan if k else None, bell_program=bell,
                decode_adaptive=decoder(plan) if k else [], decode_bell=decoder(bell),
                decode_classical=["zero", "one", "two", "invalid"] if c else [],
                invalid_mass=0, schedule=chosen, mean=v, separate_probe_increment=probe,
                test_inclusive_cost=charged+dot(price, probe), fidelity_floor=f,
                mandatory_multiplier=ratio, score_slope=slope,
                score_floor=slope*f-charged, score_ceiling=sup,
                score_improvement=sup-slope*f+charged, lower=lower, cost=charged,
                cost_improvement=charged-lower)


def emit_unitary(circuit):
    """Column isometry, Givens program and feed-forward inverse on the logical alphabet."""
    import numpy as np
    rows, corrections = [], []
    for branch in circuit["branches"]:
        for j in range(3):
            ket = np.zeros(16, complex)
            fix = np.eye(4, dtype=complex)
            fix[:3, :3] = 0
            for i, k in enumerate(branch["permutation"]):
                phase = np.exp(2j*np.pi*i*j/3)
                ket[4*i+k] = phase*np.sqrt(float(branch["fraction"][i])/3)
                fix[i, k] = phase.conjugate()
            rows.append(ket)
            corrections.append(fix)
    assert len(rows) <= 16
    ids = [4*i+k for i in range(3) for k in range(3)]
    order = ids+[i for i in range(16) if i not in ids]
    R = np.zeros((16, 9), complex)
    R[:len(rows)] = np.array(rows)[:, ids]
    col = R.copy()
    program = []
    for i, pivot in enumerate(ids):
        for k in order[i+1:]:
            x, y = col[pivot, i], col[k, i]
            n = np.hypot(abs(x), abs(y))
            G = np.array([[x.conjugate(), y.conjugate()], [-y, x]])/n if n else np.eye(2)
            col[[pivot, k]] = G@col[[pivot, k]]
            program.append((pivot, k, G.conj().T))
    program.reverse()
    U = np.eye(16, dtype=complex)
    for i, j, gate in program:
        U[[i, j]] = gate@U[[i, j]]
    assert len(program) == 99
    np.testing.assert_allclose(U[:, ids], R, rtol=0, atol=2.e-12)
    np.testing.assert_allclose(U.conj().T@U, np.eye(16), rtol=0, atol=2.e-12)
    return U, program, corrections


def controls():
    plan = compile_policy()
    assert plan["cost_improvement"] < Q(4, 10**12)
    for mode in ("calendar", "distance"):
        c = compile_policy(mode=mode)
        assert c["cost_improvement"] > 0
    return dict(benchmark=plan, calendar=compile_policy(mode="calendar"),
                distance=compile_policy(mode="distance"),
                charge_round=compile_policy(extra=Q(1, 1000)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", default="9/10")
    parser.add_argument("--tariff", choices=["benchmark", "calendar", "distance"], default="benchmark")
    parser.add_argument("--round-charge", default="0")
    parser.add_argument("--matrices", action="store_true", help="also emit the complex two-level gates")
    args = parser.parse_args()
    result = compile_policy(args.target, args.tariff, args.round_charge)
    if args.matrices:
        from instruments import decompose_program
        def matrix(M):
            return [[[float(x.real), float(x.imag)] for x in row] for row in M]
        for name in ("program", "bell_program"):
            if result[name]:
                result[name]["matrices"] = decompose_program(result[name], matrix)
    print(json.dumps(result, sort_keys=True, indent=2, default=str))
