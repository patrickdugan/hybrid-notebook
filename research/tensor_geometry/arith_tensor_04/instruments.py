"""Complex matrix checks. Numerical evidence is separate from the rational proofs."""
import os
for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS"):
    os.environ[key] = "1"
from fractions import Fraction as Q
from itertools import product, permutations
import numpy as np
from qutrit import L, E, dot


def adj(x):
    return x.conj().T


def close(x, y):
    np.testing.assert_allclose(x, y, rtol=0, atol=3.e-10)


def iso(rng, m, n):
    return np.linalg.qr(rng.normal(size=(m, n))+1j*rng.normal(size=(m, n)))[0]


def eig(x):
    return np.linalg.eigvalsh(x)[::-1]


def pinching():
    rng = np.random.default_rng(4188)
    count = strict = prefixes = 0
    for r in range(2, 7):
        for j in range(16):
            l = rng.integers(1, 30, size=r).astype(float)
            l[0] += 31
            l = np.sort(l/l.sum())[::-1]
            if j == 0:
                l = np.full(r, 1/r)
            V, U = iso(rng, r, r), iso(rng, r, r)
            rho = (V*l)@adj(V)
            R = (V*np.sqrt(l))@adj(V)
            D = np.linspace(.005, 1, r)**.85
            W = (U*D)@adj(U)
            inv = (U*(1/np.sqrt(D)))@adj(U)
            X = R@np.linalg.inv(W)@R
            close(eig(X), eig(inv@rho@inv))
            block = adj(V)@W@V
            diag = np.diag(block).real
            pin = sum((np.outer(s, s)*block for s in product((-1, 1), repeat=r)))/2**r
            close(pin, np.diag(diag))
            close(np.trace(W@rho), l@diag)
            z = np.sort(l/diag)[::-1]
            assert min(z-l) > -1.e-10
            assert sum(l*l/z) <= l@diag+1.e-10
            # All Ky Fan prefixes imply every nonnegative decreasing weighted sum.
            assert min(np.cumsum(eig(X)-z)) >= -1.e-9
            prefixes += r
            S = np.array([1/(.2+(i//2)) for i in range(r)])
            assert S@z <= S@eig(X)+1.e-9
            if np.linalg.norm(W@rho-rho@W) > 1.e-8:
                strict += 1
                assert S@z < S@eig(X)-1.e-7
            # A fully complex low-rank terminal and its filtered trace dual.
            d = 1+j % r
            Z = iso(rng, r, d)@np.diag(np.sqrt(l[:d]))@adj(iso(rng, r, d))
            B = (U*np.sqrt(D))@adj(U)@Z
            prices = np.arange(d)//2
            mass = np.linalg.svd(B, compute_uv=False)[:d]**2
            overlap = abs(np.vdot(R, Z))**2
            assert overlap <= sum(eig(X)[:d]/(.2+prices))*((prices+.2)@mass)+1.e-10
            count += 1
    return dict(filters=count, noncommuting=strict, ky_fan_prefixes=prefixes)


def reference(x):
    m = x.reshape(len(x), -1)
    return m@adj(m)


def split(x, K, side):
    return (np.einsum("uv,rvb->rub", K, x) if side == "A" else
            np.einsum("uv,rav->rau", K, x))


def transfer(rng, x, side):
    n, i, j = x.shape
    if side == "F":
        temp = split(x, iso(rng, 2*i, i), "A").reshape(n, i, 2, j)
        # Move the energy subscript into Bob's last two factors.
        return temp.transpose(0, 1, 3, 2).reshape(n, i, j*2), np.linalg.norm(temp[:, :, 1, :])**2
    temp = split(x, iso(rng, 3*j, j), "B").reshape(n, i, j, 3)
    charge = np.linalg.norm(temp[:, :, :, 1])**2/2+np.linalg.norm(temp[:, :, :, 2])**2
    return temp.transpose(0, 1, 3, 2).reshape(n, i*3, j), charge


def potential(x, Wsqrt, levels, t):
    m = np.einsum("sr,rab->sab", Wsqrt, x)
    vals = np.linalg.svd(m.reshape(-1, x.shape[-1]), compute_uv=False)**2
    assert sum(vals[len(levels):]) < 1.e-11
    return np.dot(vals[:len(levels)], (np.array(levels)+t)[:len(vals)])


def local_family(rng, n):
    q = iso(rng, 2*n, n).reshape(2, n, n)
    return [q[0], q[1], np.zeros((n, n))]


def trajectories():
    """Subnormalized two-way trajectories with recorded aborts and a per-use residual."""
    rng = np.random.default_rng(4311)
    l = np.array(L, float)
    root = np.diag(np.sqrt(l))
    flagcount = valid = sends = 0
    eta = .01
    for trial in range(24):
        U = iso(rng, 3, 3)
        filters = [np.diag(np.sqrt(2*l)), (U*np.sqrt([.03, .65, .98]))@adj(U)]
        x = root[:, :, None]
        reach = fee = overlap = 0.
        red = np.zeros((3, 3), complex)
        def visit(x, hist, levels, t, end, bad):
            nonlocal reach, fee, red, flagcount, valid, sends, overlap
            p = np.linalg.norm(x)**2
            assert abs(p-np.trace(reference(x))) < 1.e-10
            if end:
                red += reference(x)
                flagcount += int(bad)
                valid += int(not bad)
                # Bob's trace-preserving discard to |0>, then refine all local memory.
                f = 0 if bad else l[0]*np.linalg.norm(x[0])**2
                overlap += f
                assert f <= potential(x, filters[0], levels, t)+1.e-10
                return
            way = ("FR"[trial % 2] if not hist else ("R" if hist[-1] == "F" else "F"))
            e, use = ([0., 1.], .5) if way == "F" else ([0., .5, 1.], .75)
            nxt, energy = transfer(rng, x, way)
            close(reference(x), reference(nxt))
            reach += p
            sends += 1
            fee += energy+(use-eta)*p
            after = sorted(a+b for a in levels for b in e)
            side = "A" if (len(hist)+trial//2) % 2 else "B"
            dim = nxt.shape[1 if side == "A" else 2]
            Ks = local_family(rng, dim)
            ys = [split(nxt, K, side) for K in Ks]
            close(sum(reference(v) for v in ys), reference(nxt))
            for W in filters:
                old = potential(x, W, levels, t)
                new = potential(nxt, W, after, t+use)
                assert new <= old+energy+(use-eta)*p+eta*p+1.e-10
                assert sum(potential(v, W, after, t+use) for v in ys) <= new+1.e-10
            for j, child in enumerate(ys[:2]):
                visit(child, hist+way, after, t+use, bool(hist) or j == 1, j == 1)
        visit(x, "", [0.], .5, False, False)
        close(red, np.diag(l))
        assert overlap-fee <= .38+eta*reach+1.e-10
    return dict(trees=24, nonzero_transfers=sends, aborts=flagcount, valid=valid)


def flagged_policy(circuit):
    """Map every supplied unknown input through the emitted filter and Fourier POVM."""
    p = np.array(circuit["seed"], float)
    L0 = np.array(L, float)
    D = np.diag(np.sqrt(L0))
    pre = np.diag(np.sqrt(np.array(circuit["filter_squares"], float)))
    skip = np.diag(np.sqrt([float(circuit["skip"])/L0[0], 0, 0]))
    close(adj(pre)@pre+adj(skip)@skip, np.eye(3))
    effects = np.zeros((9, 9), complex)
    maps = [skip]
    expected = [float(circuit["skip"])]
    for branch in circuit["branches"]:
        for j in range(3):
            row = np.zeros((3, 3), complex)
            fix = np.zeros_like(row)
            for i, k in enumerate(branch["permutation"]):
                phase = np.exp(2j*np.pi*j*i/3)
                row[i, k] = phase*np.sqrt(float(branch["fraction"][i])/3)
                fix[i, k] = phase.conjugate()
            close(fix@adj(fix), np.eye(3))
            effects += np.outer(row.ravel().conj(), row.ravel())
            K = fix@np.diag(np.sqrt(p))@row.T@pre
            close(np.diag(K), np.sqrt(np.array(branch["allocated"], float)/L0/3))
            maps.append(K)
            expected.append(float(branch["probability_each"]))
    close(effects, np.eye(9))
    close(sum(adj(K)@K for K in maps), np.eye(3))
    X = [D@K.T for K in maps]
    close(sum(v@adj(v) for v in X), D@D)
    close([np.linalg.norm(v)**2 for v in X], expected)
    overlaps = [abs(np.vdot(D, v))**2 for v in X]
    close(sum(overlaps), float(circuit["fidelity_floor"]))
    close(np.array(E, float)@p*(1-expected[0]), float(circuit["excited"]))
    # A separate forced-failure run rejects the first Fourier outcome.
    good = sum(v@adj(v) for i, v in enumerate(X) if i != 1)
    close(good+X[1]@adj(X[1]), D@D)
    assert np.linalg.norm(good-(1-expected[1])*D@D) > 1.e-6
    return dict(kraus=len(maps), joint=round(float(sum(overlaps)), 12),
                forced_invalid=round(expected[1], 12),
                forced_joint=round(float(sum(overlaps)-overlaps[1]), 12))


def flags():
    """Transport an old nested chain through Bob's instrument by ordered QR."""
    rng = np.random.default_rng(4544)
    checks = 0
    for n in range(2, 7):
        for j in range(12):
            U, V = iso(rng, n, n), iso(rng, n, n)
            d = np.linspace(0, 1, n)
            Ks = [(U*np.sqrt(d))@adj(V), (V*np.sqrt(1-d))@adj(V)]
            if j % 2:
                Ks = local_family(rng, n)
            old = iso(rng, n, n)
            new = [np.linalg.qr(K@old)[0] for K in Ks]
            close(sum(adj(K)@K for K in Ks), np.eye(n))
            for _ in range(n):
                price = np.sort(rng.uniform(.1, 3, size=n))
                diff = (old*price)@adj(old)-sum(adj(K)@(Qm*price)@adj(Qm)@K
                                                  for Qm, K in zip(new, Ks))
                assert min(np.linalg.eigvalsh(diff)) >= -1.e-10
                checks += 1
    return checks


def decompose_program(circuit, matrix=lambda M: M):
    """Circuit slots in chronological order. Label 3 is unused on each qudit."""
    from compile_at04 import emit_unitary
    U, gates, fixes = emit_unitary(circuit)
    def rotation(p, q):
        c, s = np.sqrt([float(p), float(q)])
        return np.array([[c, -s], [s, c]], complex)
    t = float(circuit["skip"]/L[0])
    filter_gate = rotation(1-t, t)
    p = circuit["seed"]
    seed = [(0, 1, rotation(p[0], 1-p[0])),
            (1, 2, rotation(p[1]/(1-p[0]), p[2]/(1-p[0])))]
    vec = np.eye(4, dtype=complex)[:, 0]
    for i, j, g in seed:
        vec[[i, j]] = g@vec[[i, j]]
    close(vec, np.sqrt(np.asarray([*p, 0], float)))
    # Two disjoint-bit CXs on a zero register copy the label coherently.
    pair = np.zeros((4, 4), complex)
    for i in range(4):
        pair[i, i ^ 0] = vec[i]
    close(pair, np.diag(vec))
    def encode(seq):
        return [[i, j, matrix(g)] for i, j, g in seq]
    corrections = []
    maps = [np.diag([filter_gate[1, 0], 0, 0])]
    for n, fix in enumerate(fixes):
        perm = np.argmax(abs(fix), axis=1).tolist()
        ops = []
        for i in range(3):
            if perm[i] != i:
                j = perm.index(i)
                perm[i], perm[j] = perm[j], perm[i]
                ops.append((i, j, np.eye(2)[::-1]))
        assert len(ops) <= 2
        ops.reverse()
        while len(ops) < 2:
            ops.append((0, 1, np.eye(2)))
        for i in (1, 2):
            ops.append((0, i, np.diag([1, fix[i, np.argmax(abs(fix[i]))]])))
        M = np.eye(4, dtype=complex)
        for i, j, g in ops:
            M[[i, j]] = g@M[[i, j]]
        close(M, fix)
        corrections.append(encode(ops))
        kraus = M@pair@U[n].reshape(4, 4).T
        kraus = kraus[:, :3]@np.diag([filter_gate[0, 0], 1, 1])
        x = circuit["branches"][n//3]["allocated"]
        close(kraus[:3], np.diag(np.sqrt(np.asarray(x, float)/np.asarray(L, float)/3)))
        close(kraus[3], np.zeros(3))
        maps.append(kraus[:3])
    close(sum(adj(K)@K for K in maps), np.eye(3))
    return dict(ancilla_if_zero=matrix(filter_gate) if t else None,
                seed=encode(seed), copy_CX=[[0, 2], [1, 3]],
                measurement=encode(gates), corrections=corrections)


def menu_circuit(data):
    # A cyclic rank-d projection sent by the corresponding forward slot.
    moments = []
    for d, _, _, _ in data["rows"]:
        maps = []
        for k in range(4):
            embed = np.roll(np.eye(4), k, axis=0)[:, :d]
            send = adj(embed)/np.sqrt(d)
            K = embed@send
            maps.append(K)
        close(sum(adj(K)@K for K in maps), np.eye(4))
        close(sum(K@adj(K)/4 for K in maps), np.eye(4)/4)
        f = sum(abs(np.trace(K)/4)**2 for K in maps)
        close(f, d/4)
        moments.append(f)
    close(np.array(data["probabilities"], float)@moments, .75)
    return len(moments)*4


def flat_circuit(data):
    # One forward digit and a reverse digit prepared conditionally on the
    # shared prefix. A d-dimensional teleportation finishes the channel.
    r = data["rank"]
    p = np.array(data["masses"], float)
    l, m = map(len, data["ports"])
    table = np.zeros((l, m))
    for prob, (_, i, j) in zip(p, data["cells"]):
        table[i, j] = prob
    prefix = table.sum(1)
    ket = np.diag(np.sqrt(prefix))
    send = np.zeros((l, m, l, m))
    for i in range(l):
        for j in range(m):
            if prefix[i]:
                send[i, j, i, j] = ket[i, i]*np.sqrt(table[i, j]/prefix[i])
    close(send.reshape(l*m, l*m), np.diag(np.sqrt(table.ravel())))
    close(np.asarray(data["ports"][0], float)@prefix+
          np.asarray(data["ports"][1], float)@table.sum(0), float(data["energy"]))
    maps = []
    for k, j in product(range(r), repeat=2):
        V = np.roll(np.eye(r), k, axis=0)@np.diag(np.exp(2j*np.pi*j*np.arange(r)/r))
        maps.append(V@np.diag(np.sqrt(p))@adj(V)/np.sqrt(r))
    close(sum(adj(K)@K for K in maps), np.eye(r))
    close(sum(abs(np.trace(K)/r)**2 for K in maps), float(data["fidelity"]))
    return len(maps)
