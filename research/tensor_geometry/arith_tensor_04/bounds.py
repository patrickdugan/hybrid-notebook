"""Exact stopping arithmetic and finite constrained examples."""
from fractions import Fraction as Q
import random
import constrained
import stopping


def sharp(A, delta, k):
    A, delta = Q(A), Q(delta)
    assert A >= 0 and delta > 0 and type(k) is int and k >= 0
    return A*(1-delta/A)**(k+1) if A > delta else Q(0)


def cap(A, delta, eps):
    assert eps > 0
    l, u = -1, 1
    while sharp(A, delta, u) > eps:
        l, u = u, 2*u
    while u > l+1:
        m = (l+u)//2
        if sharp(A, delta, m) <= eps:
            u = m
        else:
            l = m
    return u


def constrained_cap(cost, slack, lower, tariff, eps, depth):
    assert 0 <= lower <= cost and len(slack) and min(slack) > 0 and depth >= 0
    extents = [(cost-lower)/s for s in slack]
    k = max(depth, cap(extents[0], tariff, eps))
    return dict(maxima=extents, cutoff=k, residual=sharp(extents[0], tariff, k))


def exact_support(tree, k):
    """Maximal value with abort everywhere, holding only the paid depth fixed."""
    if isinstance(tree, Q):
        return tree
    fee, children = tree
    if fee > 0 and k == 0:
        return Q(0)
    return max(Q(0), sum(p*exact_support(child, k-int(fee > 0)) for p, child in children)-fee)


def stress():
    rng = random.Random(4071)
    total = 0
    for _ in range(120):
        d = Q(rng.randrange(1, 12), 10)
        t = stopping.random_tree(rng, 6, d)
        w = exact_support(t, 6)
        assert w == stopping.stats(stopping.prune(t))[0]
        for k in range(7):
            diff = w-exact_support(t, k)
            g = sharp(1, d, k)
            assert 0 <= diff <= g <= stopping.gap(1, d, k)
            assert (1-g)*diff <= g*(1-w)
            total += 1
    trials = 0
    for d in (Q(1, 10), Q(1, 2), Q(7, 8), Q(1, 3)):
        t = (d, [(Q(1), Q(1))])
        for k in range(15):
            assert exact_support(t, k+1)-exact_support(t, k) == sharp(1, d, k)
            assert exact_support(t, k) == 0
            trials += 1
            t = (d, [(d, Q(1)), (1-d, t)])
    return dict(depth_checks=total, sharp_trees=trials)


def menu():
    # Entries are dimension, fee, resource 1 and resource 2.
    rows = [(1, Q(0), 0, 0), (2, Q(1, 5), 1, 0),
            (3, Q(1, 2), 0, 1), (4, Q(6, 5), 0, 0)]
    pi = [Q(1, 15), Q(1, 5), Q(2, 5), Q(1, 3)]
    alpha, l1, l2 = Q(8, 5), Q(1, 5), Q(3, 10)
    f, b, c = Q(3, 4), Q(1, 5), Q(2, 5)
    assert sum(pi) == 1 and min(pi) > 0
    # Flat-source dimension converse covers every conditional outcome.
    scores = [alpha*Q(d, 4)-fee-l1*u-l2*v for d, fee, u, v in rows]
    assert scores == [Q(2, 5)]*4
    aggregate = [sum(z*row[j] for z, row in zip(pi, rows)) for j in range(4)]
    aggregate[0] /= 4
    price = alpha*f-b*l1-c*l2-max(scores)
    assert aggregate == [f, price, b, c] and price == Q(16, 25)
    margin = [1-f, b, c]
    L = Q(1, 2)
    assert sum(v*s for v, s in zip([alpha, l1, l2], margin)) <= Q(6, 5)-L
    # Simultaneously repair violations with a single coin.
    for n in (10, 100, 1000):
        eps = Q(1, n)
        tau = eps/(eps+min(margin))
        assert all((1-tau)*eps-tau*s <= 0 for s in margin)
    return dict(rows=rows, probabilities=pi, aggregate=aggregate, dual=[alpha, l1, l2],
                scalar_ceiling=max(scores), strict=margin, lower=L,
                bound=constrained_cap(Q(6, 5), margin, L, Q(1, 5), Q(1, 1000), 1))


def endpoint():
    cases = []
    for n in (2, 17, 10000):
        p = Q(1, n)
        assert n*p == 1 and 1-p < 1
        cases.append(dict(mandatory=n, rare=p, best_under_n=1-p, full_cost=1))
    return cases


def zero_ceiling():
    # At q<=0 a complete safe action with C=1 has a strict fidelity
    # margin. Competitors with q=1/n, C=0 approach it only in q.
    for multiplier in (Q(0), Q(1, 5), Q(10**6)):
        for tol in (Q(1, 100), Q(1, 10000)):
            n = 1+int(multiplier/tol)
            assert multiplier/n < tol
    return dict(target=Q(1, 2), safe_price=1, safe_fidelity=1,
                feasible_infimum=Q(1, 2), full_dual=0)


def receipt(L, near):
    cuts = []
    for low in [Q(0), Q(13, 25), Q(4, 5), L]:
        k = constrained_cap(Q(5, 4), [Q(1, 10)], low, Q(1, 2), Q(1, 1000), 1)
        A = k["maxima"][0]
        old = constrained.cutoff(A, Q(1, 2), Q(1, 1000))
        assert sharp(A, Q(1, 2), k["cutoff"]-1) > Q(1, 1000)
        cuts.append(dict(lower=low, A=A, preparation=old, sharp=k["cutoff"]))
    # Round the margins conservatively to keep exponentiation inexpensive.
    slack = (near["fidelity_floor"]-Q(9, 10))
    assert slack > 0
    A = (near["upper"]-L)/slack
    au = Q(-(-A*10**5//1), 10**5)
    assert A <= au
    return dict(cuts=cuts, tighter=dict(slack=slack, A_upper=au, price=near["upper"],
                cutoff=cap(au, Q(1, 2), Q(1, 1000))), menu=menu(), endpoints=endpoint(),
                zero_ceiling=zero_ceiling(), stress=stress())
