"""Exact costs, attaining prefix isometries, and expected-use certificates."""
from fractions import Fraction as F
from itertools import accumulate, product


from energy import boson_shells, dual, profile


def levels(ports, cutoff=None):
    """Sort on (energy, word), preserving every degeneracy label."""
    if any(not h or min(h) != 0 for h in ports):
        raise ValueError("each port needs a zero minimum")
    cells = []
    for word in product(*(range(len(h)) for h in ports)):
        cost = sum(F(h[i]) for h, i in zip(ports, word))
        if cutoff is None or cost <= cutoff:
            cells.append((cost, word))
    if not cells:
        raise ValueError("empty support")
    return sorted(cells)


def certify(ports, lam, t, cutoff=None):
    """t=0 selects the ground plateau, None the upper endpoint."""
    lam = list(map(F, lam))
    if sum(lam) != 1 or min(lam) <= 0 or sorted(lam, reverse=True) != lam:
        raise ValueError("expected decreasing squared Schmidt weights")
    cells = levels(ports, cutoff)[:len(lam)]
    if t == 0:
        cells = [pair for pair in cells if not pair[0]]
    e = [x for x, _ in cells]
    l = lam[:len(cells)]
    if t in (None, 0):
        f = sum(l)
        p = [x/f for x in l]
        mu = sum(x*y for x, y in zip(e, p))
        lower = sum(x*y for x, y in zip(e, l))/f
    else:
        if t <= 0:
            raise ValueError("dual variable must be positive")
        f, mu, p = profile(e, l, F(t))
        lower = dual(e, l, f, F(t))
    assert sum(p) == 1 and sorted(p, reverse=True) == p and mu == lower
    return dict(weights=lam, ports=ports, cap=cutoff, t=t, fidelity=f,
                primal=mu, lower=lower, words=[z for _, z in cells], masses=p)


def prefix_circuit(cert, directions):
    """Both shores keep the same prefix. Conditional amplitudes are positive roots."""
    ports = cert["ports"]
    if len(ports) != len(directions) or any(x not in "AB" for x in directions):
        raise ValueError("one sender per transmission")
    words, p = cert["words"], cert["masses"]
    branches = {(): F(1)}
    prices, gates = [], []
    for depth, (h, sender) in enumerate(zip(ports, directions)):
        out = {}
        cost = F(0)
        for past, weight in sorted(branches.items()):
            children = [sum((x for x, word in zip(p, words)
                             if word[:depth+1] == past+(i,)), F(0)) for i in range(len(h))]
            probs = [x/weight for x in children]
            assert sum(probs) == 1
            gates.append(dict(prefix=past, sender=sender, squared_amplitudes=probs))
            for i, z in enumerate(probs):
                if z:
                    out[past+(i,)] = weight*z
                    cost += weight*z*h[i]
        prices.append(cost)
        branches = out
    assert branches == dict(zip(words, p))
    assert sum(prices) == cert["primal"]
    return dict(gates=gates, message_means=prices,
                physical_rails=[(len(h)-1).bit_length() for h in ports],
                decode_word_order=words)


def passive(e, p):
    """Nonnegative gap form of the ordered dot product."""
    if len(e) != len(p) or sorted(e) != list(e) or sorted(p, reverse=True) != list(p):
        raise ValueError("spectral order")
    total = sum(p)
    return e[0]*total + sum((y-x)*(total-z)
                            for x, y, z in zip(e, e[1:], accumulate(p)))


def support_root(e, lam, slope, steps=80):
    """Bracket t satisfying slope*S(t)=1. The upper endpoint is dual feasible."""
    a, b = F(0), F(slope)
    for _ in range(steps):
        m = (a+b)/2
        if slope*sum(w/(x+m) for w, x in zip(lam, e)) > 1:
            a = m
        else:
            b = m
    assert a and slope*sum(w/(x+b) for w, x in zip(lam, e)) <= 1
    assert slope*sum(w/(x+a) for w, x in zip(lam, e)) >= 1
    return a, b


def expected_certificate():
    """Flat rank four, binary sends. Optimize over *all* integer counts."""
    lam = [F(1, 4)]*4
    alpha = F(6)
    roots = []
    for k in range(4):
        e = [x for x, _ in levels([[0, 1]]*k)[:4]]
        roots.append(support_root(e, lam, alpha))
    # k>=3 all have the same four cheapest levels (0,1,1,1).
    delta = roots[3][1]-roots[2][1]
    tau = roots[2][1]-2*delta
    assert delta >= 0 and all(tau+delta*k >= z[1] for k, z in enumerate(roots))
    T = F(5, 2)
    plans = [certify([[0, 1]]*k, lam, roots[k][1]) for k in (2, 3)]
    f = sum(z["fidelity"] for z in plans)/2
    c = sum(z["primal"] for z in plans)/2
    lower = alpha*f-tau-delta*T
    assert 0 <= c-lower < F(1, 10**20)
    return dict(T=T, fidelity=f, upper=c, lower=lower, gap=c-lower,
                slope=alpha, intercept=tau, count_price=delta,
                t_intervals=roots, fair_mixture=plans)


def toy_prefix(length):
    shells = boson_shells(12)
    pool = [i for i, count in enumerate(shells) for _ in range(count)]
    if not 1 <= length <= len(pool):
        raise ValueError("outside computed toy alphabet")
    return pool[:length]


def hard_vs_expected():
    """Same mean of two toy sends. Skip or send four on a fair coin."""
    rank = 256

    def cheap(k):
        shells = boson_shells(12, k)
        counts, left = [], rank
        for x in shells:
            use = min(x, left)
            counts.append(use)
            left -= use
            if not left:
                break
        assert not left and sum(counts) == rank
        return counts

    hard, long = cheap(2), cheap(4)
    f = F(rank+1, 2*rank)
    t = F(1, 10)
    bound = dual(range(len(hard)), [F(x, rank) for x in hard], f, t)
    cost = F(sum(i*x for i, x in enumerate(long)), 2*rank)
    assert cost < bound
    return dict(target=f, hard_lower=bound, hard_t=t, mean_strategy=cost,
                hard_shells=hard, four_shells=long, mean_count=2,
                excess_at_least=bound-cost)


def receipt():
    rows = {}
    for name, ports, lam, t, cap, directions in [
        ("binary2", [[0, 1]]*2, [F(1, 4)]*4, F(1), None, "AB"),
        ("binary3", [[0, 1]]*3, [F(1, 8)]*8, F(2), None, "ABA"),
        ("heterogeneous", [[0, 2, 2], [0, 0, 3], [0, 1]],
         [F(x, 16) for x in (5, 4, 3, 2, 1, 1)], F(3, 2), None, "BAA"),
        ("joint_cap", [toy_prefix(4)]*2, [F(1, 8)]*8, None, 2, "AB"),
        ("single", [[0, 0, 2, 5]], [F(x, 12) for x in (5, 3, 2, 1, 1)],
         F(2), None, "A")]:
        cert = certify(ports, lam, t, cap)
        rows[name] = dict(cert=cert, circuit=prefix_circuit(cert, directions))
    return dict(fixed=rows, expected=expected_certificate(), comparison=hard_vs_expected())
