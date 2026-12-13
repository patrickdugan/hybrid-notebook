"""Exact flagged reference protocol and cut relaxations in the TGB-15 model."""
from fractions import Fraction as F
from itertools import combinations
from math import prod

from filters import counter
from preflight import rank_number_cut


def L(weights, k):
    if k < 0 or sum(weights) != 1 or min(weights) < 0:
        raise ValueError("bad target or rank")
    return sum(sorted(weights, reverse=True)[:k], F(0))


def rank_budget(initial, dimensions, schmidt):
    factors = [initial, *dimensions, *schmidt]
    if any(x < 1 for x in factors):
        raise ValueError("positive rank factors required")
    return prod(factors), sum((x - 1).bit_length() for x in factors)


def tradeoff(points, need):
    """(integer uses, fidelity cap) finite LP with an exact dual check."""
    points = sorted(points)
    eligible = [j for j, f in points if f >= need]
    if not eligible:
        raise ValueError("infeasible hard alphabet")
    plans = [(F(j), [(j, F(1))]) for j, f in points if f >= need]
    slopes = {F(0)}
    for (j, x), (k, y) in combinations(points, 2):
        if x < need < y:
            p = (need-x)/(y-x)
            plans.append((j*(1-p)+k*p, [(j, 1-p), (k, p)]))
        if y > x:
            slopes.add(F(k-j)/(y-x))
    value, plan = min(plans)
    dual, slope, intercept = max(
        (a+b*need, b, a) for b in slopes
        for a in [min(j-b*f for j, f in points)])
    assert value == dual
    return dict(hard=min(eligible), mean=str(value),
                dual=[str(intercept), str(slope)],
                plan=[[j, str(p)] for j, p in plan])


def protocol(weights, dephase=False):
    """Schmidt-correlated input, label i encoded as n_i in the word register."""
    if len(weights) != 4 or min(weights) <= 0 or sum(weights) != 1:
        raise ValueError("expected four positive masses")
    labels = [0, 6, 1, 2]
    flags = {}
    for i, n in enumerate(labels):
        outcome = []
        for m in (2, 3):
            r = counter(n, 3, m).index(1)
            outcome.append(r)
            if r:
                break
        flags.setdefault(tuple(outcome), []).append(i)
    assert set(flags) == {(0, 0), (1,), (0, 2)}
    marginal = [F(0)]*4
    valid, f, sent, probes, controlled, depth = [F(0)]*6
    rows = []
    for flag, indices in flags.items():
        ok = flag == (0, 0)
        p = sum(weights[i] for i in indices)
        # Tracing out distinct retained/sent data words gives a diagonal R.
        r = [weights[i] if i in indices else F(0) for i in range(4)]
        marginal = [x+y for x, y in zip(marginal, r)]
        # Squared overlap on unnormalized branches, including the dephasing control.
        overlap = sum(x*x for x in r) if dephase else p*p
        if ok:
            valid += p
            f += overlap
            sent += p * int(not dephase)
        read = 1 if len(flag) == 1 else 3
        gates = 1 if len(flag) == 1 else 4
        probes += p*read
        controlled += p*(gates + int(ok and not dephase))
        d = gates + 2*len(flag) + int(ok)
        depth += p*d
        rows.append(dict(residues=list(flag), valid=ok, mass=str(p),
                         R_subnormalized=list(map(str, r)), filter_read_reset_each=read,
                         local_depth=d, filter_controls=gates,
                         decode_cx=int(ok and not dephase),
                         extra_data_read=int(ok and dephase),
                         classical_sent=1 + int(ok and dephase),
                         quantum_sent=int(ok and not dephase)))
    assert marginal == list(weights)
    # Z equality is certain on valid outputs. W compresses to the target.
    reject = 1 - (valid + f)/2
    k = 1 if dephase else rank_number_cut(3, 6)
    return dict(weights=list(map(str, weights)), paths=rows,
                success=str(valid), all_f=str(f), conditional_f=str(f/valid),
                rank_cap=k, L=str(L(weights, k)), valid_weighted_cap=str(valid*L(weights, k)),
                all_reject_TV=str(reject), conditional_reject_TV=str((1-f/valid)/2),
                R_recombined=list(map(str, marginal)), mean_qubits=str(sent),
                mean_data_read=str(valid if dephase else 0),
                mean_classical_sent=str(1 + (valid if dephase else 0)),
                mean_counter_read_reset_each=str(probes), mean_controls=str(controlled),
                mean_local_depth=str(depth))


def receipt():
    flat = [F(1, 4)]*4
    skew = [F(1, 2), F(1, 4), F(1, 8), F(1, 8)]
    eps = F(1, 40)
    need = 1-2*eps
    ports = {}
    for d in (3, 4):
        prices = tradeoff([(j, L(flat, d**j)) for j in range(3)], need)
        mean = F(prices["mean"])
        ports[str(d)] = dict(**prices, mean_physical_bits=str(2*mean),
                             mean_flight_ticks_delay3=str(6*mean))
    gamma = F(85, 256)
    deficit = F(1, 289)
    assert (rank_number_cut(3, 90), rank_number_cut(3, 96)) == (16, 17)
    return dict(flat=protocol(flat), skew=protocol(skew),
                flat_classical=protocol(flat, True), skew_classical=protocol(skew, True),
                binary_pair_port=dict(target_f_min=str(need), epsilon=str(eps), ports=ports),
                tgb15_order17=dict(gamma=str(gamma), fixed_M90_reject_min=str(gamma*deficit),
                                   first_M_allowing_rank17=96,
                                   minimum_large_port_mass=str(1-F(1, 1000)/(gamma*deficit))))
