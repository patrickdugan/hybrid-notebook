"""Mixed schedules, decomposition checks and a compressed state transition audit."""
from fractions import Fraction as Q
from itertools import product
from directions import teleport, adj, check_channel, close
from matrix_audit import isometry, random_matrix
import numpy as np


def bell_maps(p):
    n = len(p)
    diag = np.diag(np.sqrt(np.array(p, float)))
    kets = []
    for shift, phase in product(range(n), repeat=2):
        U = np.roll(np.eye(n), shift, axis=0)@np.diag(
            np.exp(2j*np.pi*phase*np.arange(n)/n))
        kets.append(U@diag@adj(U)/np.sqrt(n))
    return kets


def flat(gaps, t):
    n = 2**len(gaps)
    cells = sorted((sum(g*i for g, i in zip(gaps, w)), w)
                   for w in product((0, 1), repeat=len(gaps)))
    S = sum(1/(t+e) for e, _ in cells)/n
    Z = sum(1/(t+e)**2 for e, _ in cells)/n
    masses = {w: 1/(n*(t+e)**2*Z) for e, w in cells}
    f, mu = S*S/Z, S/Z-t
    assert sum(masses.values()) == 1 and mu == f/S-t
    counts = []
    for schedule in product("FR", repeat=len(gaps)):
        # Both parties hold the prefix. Make and move the next
        # register with direction chosen by the actual sender.
        prefixes = {(): Q(1)}
        ket = np.ones((1, 1))
        energy, layers = [], []
        for i, side in enumerate(schedule):
            grow = {}
            u = len(prefixes)
            # Each row of a sender isometry copies the new symbol
            # into a retained and a moving register.
            iso = np.zeros((2*u, 2, u))
            cost = Q(0)
            layer = []
            for j, (z, mass) in enumerate(prefixes.items()):
                for v in (0, 1):
                    m = sum(h for w, h in masses.items() if w[:i+1] == z+(v,))
                    grow[z+(v,)] = m
                    iso[2*j+v, v, j] = np.sqrt(float(m/mass))
                    cost += v*gaps[i]*m
                layer.append(grow[z+(1,)]/mass)
            close(iso.reshape(-1, u).T@iso.reshape(-1, u), np.eye(u))
            raw = np.einsum("imj,jk->ikm", iso, ket if side == "F" else ket.T)
            close(gaps[i]*np.linalg.norm(raw[:, :, 1])**2, float(cost))
            ket = raw.reshape(2*u, 2*u)
            if side == "R":
                ket = ket.T
            energy.append(cost)
            layers.append(layer)
            prefixes = grow
        close(ket, np.diag(np.sqrt(np.array(list(prefixes.values()), float))))
        assert sum(energy) == mu
        counts.append("".join(schedule))
    # Only after the seed is ready is the supplied state teleported.
    ops = bell_maps(list(prefixes.values()))
    p, measured = check_channel([1/n]*n, ops, [True]*len(ops))
    close(measured, float(f))
    close(p, np.full(n*n, 1/n**2))
    return dict(gaps=gaps, t=t, S=S, normalizer=Z, fidelity=f, price=mu,
                masses=list(prefixes.values()), excited_conditionals=layers,
                per_use=energy, orders=counts, corrections=n*n)


def mixed_identity():
    # Three distinct binary digits have gaps 4, 2, 1. The flat last
    # digit can be teleported in any chronological position.
    lam = [Q(i, 30) for i in (8, 8, 4, 4, 2, 2, 1, 1)]
    mu = sum(i*x for i, x in enumerate(lam))
    assert lam == [i*j*k for i in (Q(4, 5), Q(1, 5))
                   for j in (Q(2, 3), Q(1, 3)) for k in (Q(1, 2),)*2]
    charges = [Q(4, 5), Q(2, 3), Q(1, 2)]
    assert mu == sum(charges) == Q(59, 30)
    ops = [np.kron(np.eye(4), u) for u in teleport(.5)]
    for k in ops:
        close(k, np.eye(8)/2)
    p, f = check_channel(lam, ops, [True]*4)
    close(f, 1)
    close(p, [.25]*4)
    return dict(lam=lam, minimum=mu, digits=["F4", "F2", "R1"], charges=charges,
                orders=6, fidelity=1)


def reduction():
    # An arbitrary extension of RB is realizable on Alice's purifier.
    # Then do a Bob instrument, reverse transfer, and Alice steering.
    rng = np.random.default_rng(3015)
    for r in range(2, 7):
        psi = random_matrix(rng, r, r)
        psi /= np.linalg.norm(psi)
        ref = psi@adj(psi)
        W = isometry(rng, 2*r, r)
        ket = (psi@W.T).reshape(r, 2, r)
        S = ket.reshape(2*r, r)@adj(ket.reshape(2*r, r))
        close(np.einsum('iaja->ij', S.reshape(r, 2, r, 2)), ref)
        K = isometry(rng, 6, 2).reshape(2, 3, 2)
        J = isometry(rng, 6, 3).reshape(3, 2, 3)
        effects = sum(adj(k)@k for k in K)
        close(effects, np.eye(2))
        terminal = np.zeros_like(ref)
        for k in K:
            V = np.kron(np.eye(r), J.reshape(6, 3)@k)
            post = (V@S@adj(V)).reshape(r*3, 2, r*3, 2)
            expected = np.einsum('iaja->ij', post)
            # Full pure simulation of reverse wire transfer.
            x = np.einsum('abc,cd,ide->iabe', J, k, ket).reshape(3*r, 2*r)
            close(x@adj(x), expected)
            A = isometry(rng, 4*r, 2*r).reshape(2, 2*r, 2*r)
            nodes = [(x@a.T)@adj(x@a.T) for a in A]
            close(sum(nodes), expected)
            terminal += np.einsum('iaja->ij', sum(nodes).reshape(r, 3, r, 3))
        close(terminal, ref)
    return dict(ranks=[2, 3, 4, 5, 6], order="FR", leaves_each=4)


def receipt():
    return dict(flat=[flat(g, Q(2)) for g in ([1, 3], [1, 2, 4])],
                perfect=mixed_identity(), extension=reduction())
