"""Adversarial microcases and independent fallback comparisons."""
from itertools import combinations, product
import json
from fractions import Fraction as Q
import audit07 as a


def support():
    trials = {}
    for width in range(1, 5):
        n = 1 << width
        count = 0
        # XOR with the initial word renames both local bases.
        for bit, pair in product(range(width), combinations(range(n), 2)):
            raw = {0, 1 << bit}
            after = raw | set(pair) if raw.intersection(pair) else raw
            for mask in range(n):
                # A nonsingular minor needs entries on distinct rows AND columns.
                for minor in combinations(after, 3):
                    assert len({w & mask for w in minor}) < 3 or len({w & ~mask for w in minor}) < 3
                count += 1
        trials[width] = count
    assert {divmod(w, 4) for w in (0, 5, 10)} == {(0, 0), (1, 1), (2, 2)}
    return dict(one_bit_supports=trials, two_stock_witness=[0, 5, 10])


def dispatch():
    rows = []
    for fresh, l, (_, t) in product((False, True), range(8, 14), a.LINKS):
        if fresh and l < 11:
            continue
        anchor = 11 if fresh else 8
        threshold = 11 if fresh else 14
        if l == 8:
            total = min(8*r+6*c+3*(4-r)+int(r < 4) for r in range(5)
                        for c in range(3) if r+c >= 2)
            before = total
        else:
            total = 20 if fresh else min(18+2, l+9+1, 2*l+6)
            before = total if l == anchor else 6+8 if l == 9 else 0
        for ready in (False, True):
            if not ready and before >= threshold:
                continue
            kind = "fresh" if fresh else "cached"
            C, P = a.TIMES[kind]["ready" if ready else "later"]
            common = (58 if fresh else 46)+(threshold if ready else 0)
            cost = 4*l+20+total
            assert common >= C and cost >= P and l >= anchor
            assert set(range(l)).isdisjoint(range(l, l+t))
            assert set(range(l, l+t)).isdisjoint(range(l+t, l+t+3))
            rows.append([kind, l, t, ready, common-C, cost-P, 8*t])
    assert all(row[3] for row in rows if row[1] < (12 if row[0] == "fresh" else 10))
    return rows


def threshold():
    """First vs last receipt. The infinite tails are checked by Clock.lean."""
    margins = {}
    for r, b, start in product(range(1, 10), range(1, 10), range(3, 10)):
        last = start+2+3
        for first in range(8, last+1):
            if first < last and (r == 1 or b == 1):
                continue
            for J in (0, 1):
                multi = int(first < last)
                overlap = bool(J and multi and start >= 6)
                early = start < 6
                wait = 8 if early else last
                bill = (24+2+4*(wait-3)+9*(1+multi)+4*r+3*b+(3 if overlap else 13*J))
                goal = 94-Q(32, 2**r)-Q(24, 2**b)+13*J
                typ = "early" if early else "overlap" if overlap else "paid"
                slack = bill-goal
                assert slack >= (-11 if early else 0)
                margins[typ] = min(margins.get(typ, slack), slack)
    assert margins == {"early": -11, "paid": 1, "overlap": 0}
    return margins


def crossing():
    trials = dict(together=0, successive=0, trace=0, commute=0)
    for n, start in product(range(1, 4), range(3)):
        for u0, u1 in combinations(range(2**n), 2):
            changed = [2*u0, 2*u1+1]
            diff = [j for j in range(n+1) if ((changed[0]^changed[1]) >> j) & 1]
            # Six denotes an unread bit traced at the end.
            for times in product(range(start+3, 7), repeat=len(diff)):
                if min(times) == 6:
                    trials["commute"] += 1
                    continue
                def view(w, t):
                    return tuple((w >> j) & 1 for j, s in zip(diff, times) if s <= t)
                first = min(times)
                observe_u = any(t == first for t in times[1:])
                hits = []
                for good in changed:
                    bad = good ^ (1 if observe_u else (changed[0]^changed[1]) & ~1)
                    assert bad not in changed
                    assert (bad & 1) != int((bad >> 1) == u1)
                    stop = next(t for t in range(first, 7) if view(good, t) != view(bad, t))
                    assert all(view(good, t) == view(bad, t) for t in range(stop))
                    assert view(bad, stop) not in [view(w, stop) for w in changed]
                    hits.append((stop, bad))
                    label = "trace" if stop == 6 else "together" if stop == first else "successive"
                    trials[label] += 1
                t = min(hits[0][0], hits[1][0])
                assert view(hits[0][1], t) != view(hits[1][1], t)
    assert min(trials.values()) > 0
    return trials


def records():
    words = ("0", "0", "10", "11")
    q = [Q(1, 8), Q(1, 8), Q(1, 4), Q(1, 2)]
    def mass(tape):
        return sum(z for z, w in zip(q, words) if tape.startswith(w))
    avg = sum(mass("".join(t)) for t in product("01", repeat=2))/4
    assert avg == sum(z/2**len(w) for z, w in zip(q, words)) == Q(5, 16)
    assert avg != sum(q)/4
    for j, bit in product(range(2), repeat=2):
        assert sum((v >> j) & 1 == bit for v in (0, 1, 2)) <= 2
    # Unread output environment cannot be coherently combined after a measurement.
    # Each projected branch is rank one; the sum of vectors has rank three.
    rows = [[Q(int(i == j), 3) for j in range(3)] for i in range(3)]
    assert all(min(r) == 0 for r in rows)
    total = [sum(c) for c in zip(*rows)]
    assert min(total) == Q(1, 3)
    return dict(average=avg, wrong_fixed_length=Q(1, 4), dispatch_tail=min(total),
                steered_tail=max(map(min, rows)))


def postselection():
    """Two simultaneous Bell-plane rows. All entries below are squared amplitudes."""
    # Alice's earlier filter attenuates label zero by 1/10 in amplitude.
    source = [a.LAM[0]/100, a.LAM[1], a.LAM[2]]
    beta = [Q(1, 3)]*3
    # High and low gates each use a normalized changed row (00+11)/sqrt(2).
    good = [x*y/4 for x, y in zip(source, beta)]
    # High 10 (message first) and low changed. Only message 10 contributes.
    crossed = source[0]*beta[2]/2
    assert crossed >= min(beta)*min(good)
    # A two-outcome Bob filter. Outcome one attenuates the high word.
    keep = [1, 1, Q(1, 100)]
    good_one = [x*y for x, y in zip(good, keep)]
    bad_one = crossed*keep[2]
    bad_two = crossed*(1-keep[2])
    assert bad_one+bad_two == crossed
    stale = min(beta)*min(good_one)
    assert bad_one == Q(1, 120000) < stale == Q(1, 18000)
    steered = [x*y for x, y in zip(beta, keep)]
    new_tail = min(steered)/sum(steered)
    assert new_tail == Q(1, 201) and bad_one >= new_tail*min(good_one)
    # The complementary outcome has rank one and cannot contribute to this tail.
    assert sum(x < 1 for x in keep) == 1
    return dict(good=good, crossed=crossed, selected_good=good_one,
                selected_cross=bad_one, second_cross=bad_two, invalid_minimum=stale,
                steered_minimum=new_tail, repaired_minimum=new_tail*min(good_one))


def fallback(mode, tier):
    # Independently re-evaluate AT-05 without the private-history reductions.
    data = json.loads((a.PARENT.parent/"arith_tensor_05"/(mode+"_"+tier+".json")).read_bytes())
    alpha, y = Q(data["alpha"]), list(map(Q, data["root"]))
    d = [alpha*x for x in a.LAM]
    fees = a.tariffs(mode)
    e, f, rev = map(min, zip(*fees))
    assert alpha > 0 and all(r >= w for r, w in zip(y, d)) and f <= rev and min(y)+3*f >= alpha
    for b, E in [(f, (0, e)), (2*f, (0, e, e)), (f+rev, (0, 0, 0))]:
        for perm in a.PERMS:
            assert sum(d[i]/(y[i]+b+x) for i, x in zip(perm, E)) <= 1
    tab, tris = a.partition(data["cover"])
    fixed, slope = {"flight": (0, 4), "wire": (26, 8)}[tier]
    rates = [(s, h, b+(fixed+slope*t)*a.U) for (s, h, b), (_, t) in zip(fees, a.LINKS)]
    residual = min(a.quartic(t, [tab[p] for p in t], d, y, rates) for t in tris)
    refund = (fixed+3*slope)*a.U
    assert residual >= 0 and f > refund
    weak = min(min(row[:3]) for row in tab.values())*min(
        d[i]/(row[i]+row[3]) for row in tab.values() for i in a.I)
    assert weak >= refund
    c = f-refund
    z = list(map(Q, ("0.55", "0.41", "0.31")))
    peak = max(sum((d[i]**2*(row[i]+row[3])+d[i]*c*z[i]**2)/(d[i]+c*z[i])**2 for i in a.I)
               for row in tab.values())
    assert peak <= 1
    return dict(minimum=residual, coefficients=90*len(tris), rank=weak, tangent=peak,
                lower=Q(9, 10)*alpha-a.dot(a.LAM, y))


def check():
    return dict(support=support(), dispatch=dispatch(), receipts=threshold(), crossing=crossing(),
                records=records(), postselection=postselection(),
                fallback={t: {k: fallback(t, k) for k in ("flight", "wire")}
                                              for t in a.MODES})
