"""Global and conditional delivery certificates. All numerical checks here are rational."""
from fractions import Fraction as Q
import json
from itertools import permutations
from traffic import ROOT, qt, cc, charges, L, E, dot, continuation, verify
import xor_policy as circuit

UNIT = Q(1, 100000)
# Extra first-reverse fee in units of the original prices.
# Each pair is fixed cost and cost per tick of the reverse flight.
TIERS = {"flight": (0, 4), "wire": (26, 8), "declared": (140, 8),
         "adaptive": (84+99-45, 8), "release": (84+97-58, 8), "readout": (198, 8)}


def common(tier):
    return UNIT*{"adaptive": 45, "release": 58}.get(tier, 0)


SCOPE = {
    "flight": "Two live flight wires and elapsed flight time. Arbitrary local instruments.",
    "wire": "Elementary gates and bit readout. Local caches and private histories allowed.",
    "declared": "Fresh local resources and a paid, declared causal response.",
    "adaptive": "Public instrument stages and a final reserved correction.",
    "release": "Public instrument stages, full bit reports, fixed output, optional decoder.",
    "readout": "Committed four-wire readout, full report and reserved correction.",
}


def routes(mode, tier):
    b, c = TIERS[tier]
    return [(s, f, r+UNIT*(b+t*c)) for (s, f, r), (_, t) in zip(charges(mode), cc.LINKS)]


def unconditioned(mode, a, y):
    # Fixed auxiliary table when Alice has supplied no information to Bob.
    v = {"calendar": [41949, 22394, 13223, 16460, 5971],
         "distance": [42867, 23208, 13872, 14552, 5498]}[mode]
    assert sum(v) <= 100000
    A, B = v[:3], [*v[3:], 0]
    w = [[a*l*100000/(x+b) for b in B] for l, x in zip(L, A)]
    delta = min(f for _, f, _ in charges(mode))
    assert sum(a*l/(row[0]+delta) for row, l in zip(w, L)) <= 1
    margins = [dot(y, L)+r+s*E[j]-sum(l*row[j] for l, row in zip(L, w))
               for s, _, r in charges(mode) for j in range(3)]
    assert min(margins) > 0
    return min(margins)


def audit(mode, tier, data):
    """Keep the premium on the first R only. Check every exception explicitly."""
    rates = charges(mode)
    raised = routes(mode, tier)
    core = verify(mode, data, tariffs=raised)
    a, y = core["alpha"], list(map(Q, data["root"]))
    e, f, r = map(min, zip(*rates))
    extra = max(new[2]-old[2] for old, new in zip(rates, raised))
    shared = common(tier)
    # Before any input-dependent readout we may switch price vectors at a
    # product cut with the original reference reduction in aggregate.
    cheap = [y[0], y[1]-2*shared, y[2]-2*shared]
    assert dot(L, cheap) == dot(L, y)-shared
    assert all(x >= a*l for x, l in zip(cheap, L))
    for fee, levels in ((f, [0, e]), (2*f, [0, e, e]), (f+r, [0]*3)):
        for pi in permutations(range(3), len(levels)):
            assert sum(a*L[i]/(cheap[i]+fee+u) for i, u in zip(pi, levels)) <= 1
    assert min(cheap)+3*f >= a
    # FR following first F must pass at the original fee.
    assert min(y)+3*f >= a and f <= r
    fr = sum(a*l/(x+f+r) for x, l in zip(y, L))
    assert fr <= 1
    # Refund the entire premium on the very next send after a first R.
    refund = extra+2*shared
    slope, offset = continuation(a, f-refund)
    h = data["cover"]
    D = h["scale"]
    table = {tuple(map(Q, p)): row for p, row in h["vertices"]}
    second = max(offset+dot(slope, [Q(x+v[3], D) for x in v[:3]]) for v in table.values())
    assert second <= 1
    # Compress rank-deficient pure outputs before the rectangular assignment.
    low = min(Q(min(v[:3]), D) for v in table.values())
    wmin = min(a*l*D/(x+v[3]) for v in table.values() for x, l in zip(v[:3], L))
    defect = wmin*low
    assert defect > refund
    margins = []
    uncorrected = max(1/(1+min(l*(Q(D, x+v[3])-1) for l,x in zip(L,v[:3]))/max(L))
                      for v in table.values())
    if tier in ("readout", "adaptive", "release"):
        # The first coherent layer can cover only p0 of the mass. Reserve
        # the full rebate on another send, or use the rank defect on early stops.
        if tier == "release":
            # Drop compulsory decoding. Either pay 13 units or invoke the
            # unchanged-output no-signalling test on the entire cohort.
            assert uncorrected <= Q(3, 5)
            assert a*max(L) >= 13*UNIT
            credit = 13*Q(2, 5)
            target, early, other = 97, 73, 125
            assert 84 + target - 58 == TIERS[tier][0]
            assert 92+credit >= target and 68+36 >= target
            assert 73+52 == other
            assert refund >= extra+UNIT*(133-target)
        elif tier == "adaptive":
            target, early, other = 99, 81, 133
            assert 84 + target - 45 == TIERS[tier][0]
            assert refund >= extra+UNIT*(other-target)
        else:
            target, early, other = 120, 96, 336
            assert defect >= extra+UNIT*(other-target)
        rebate = UNIT*(target-early)
        limit = Q(other-target, other-early)
        def pay(tri, rows, scale, depth):
            high = max(p[0] for p in tri)
            if high <= limit:
                return
            delta = (UNIT*(other-early)*(high-limit) if tier == "release" else rebate)
            tests = []
            for s, _, fee in raised:
                root = [(v+fee-delta)/s-qt.R_FEE for v in y]
                tests.extend(qt.residuals(tri, rows, scale, a/s, root))
            if min(tests) > 0:
                margins.extend(tests)
                return
            assert depth < 8, (tri, delta, min(tests))
            # Subdivide the original affine proposal, retaining integer data.
            def mid(x,y):
                return [u+v for u,v in zip(x,y)]
            a0,b0,c0 = rows
            x,y0,z = mid(a0,b0),mid(b0,c0),mid(c0,a0)
            parts = [(mid(a0,a0),x,z), (x,mid(b0,b0),y0), (z,y0,mid(c0,c0)), (x,y0,z)]
            for child, values in zip(qt.split(tri), parts, strict=True):
                pay(child, values, scale*2, depth+1)

        for code in h["leaves"]:
            tri = qt.TRI
            for j in code:
                tri = qt.split(tri)[int(j)]
            pay(tri, [table[p] for p in tri], D, 0)
        assert min(margins) > 0
    # No-communication and first-forward competitors fit the adjusted price.
    assert dot(L, cheap) >= a*L[0]**2
    return dict(scope=SCOPE[tier], unchanged_limit=uncorrected,
                lower=core["traffic_lower"]+shared, slope=a, ceiling=core["score_ceiling"]-shared,
                common=shared, fallback=cheap, refund=refund,
                high_seed_checks=len(margins), first_R=raised, rank_defect=defect, premium=extra, second_send=second,
                FR=fr, cover=core["reverse"], high_seed_margin=min(margins, default=None),
                no_pre_message=unconditioned(mode, a, cheap))


def compile_mode(mode, matrices=False):
    policies = json.loads((ROOT/"POLICIES.json").read_bytes())[mode]
    assert len(policies) == 4
    candidates = []
    for row in policies:
        p = circuit.exact(row["plan"])
        scans = circuit.schedules(mode, p)
        chosen = next(c for c in scans if list(c["route"]) == row["route"] and c["serial"] == row["serial"])
        assert chosen["cost"] == Q(row["price"])
        if matrices:
            assert circuit.run_matrix(p) == 17
        candidates.extend((c["cost"], i, p, c) for i, c in enumerate(scans))
    cost, _, program, ledger = min(candidates, key=lambda r: r[0])
    assert not ledger["serial"]
    branch = min((r for r in candidates if r[3]["serial"]), key=lambda r: r[0])
    out = {}
    for tier in TIERS:
        data = json.loads((ROOT/(mode+"_"+tier+".json")).read_bytes())
        bounds = audit(mode, tier, data)
        bounds["cost_improvement"] = cost-bounds["lower"]
        bounds["score_improvement"] = cost+bounds["ceiling"]-bounds["slope"]*program["fidelity_floor"]
        assert 0 <= bounds["score_improvement"] <= bounds["cost_improvement"]
        out[tier] = bounds
    return dict(target=qt.TARGET, tariff=mode, default_comparison="flight",
                timing="concurrent disjoint operations", scope_details="DELIVERY.md",
                guarded=circuit.margin(mode, program, ledger), program=program, ledger=ledger,
                cost=cost, names=cc.NAMES, rates=cc.rates(mode),
                serial_cost=branch[0], serial_program=branch[2], serial_ledger=branch[3],
                candidates=len(candidates), bounds=out)


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("enable assertions")
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["calendar", "distance"])
    parser.add_argument("--matrices", action="store_true")
    args = parser.parse_args()
    print(json.dumps(compile_mode(args.mode, args.matrices), sort_keys=True, default=str, indent=2))
