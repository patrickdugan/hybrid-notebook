"""Four permutation masks, a two-bit Walsh readout, and exact reservation ledgers."""
import os
from fractions import Fraction as Q
from itertools import product
from traffic import cc, qt, E, L, dot

for name in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS"):
    os.environ[name] = "1"

I = range(3)
MASKS = range(4)


def label(i, mask):
    # Input i and logical message label j give mask i xor j, except
    # the otherwise missing pair i xor 3. Its partner is a diagonal cell.
    return i if (i ^ mask) == 3 else i ^ mask


def sign(i, phase):
    return (-1)**((i & phase).bit_count())


def correction(mask, phase):
    pi = [label(i, mask) for i in I]
    assert sorted(pi) == list(I)
    fixed = next(i for i in I if i == pi[i])
    pair = [i for i in I if i != fixed]
    U = [[int(pi[i] == j)*sign(i, phase)*sign(fixed, phase) for j in pair] for i in pair]
    return dict(words=pair, matrix=U)


def ledger(route, seed, serial=False, skip=False):
    """Return disjoint time slices. A slice can carry multiple disjoint actions."""
    log = []
    def add(op, dur, live, **cost):
        log.append((op, dur, live, cost))
    add("filter_init", 3, 2)
    if serial:
        add("filter", 3, 3, gates=1)
        add("filter_readout", 2, 3, measurements=1, instrument_rounds=1)
        add("filter_reset", 1, 2)
        add("request", 3, 0 if skip else 2, classical_bits=1, classical_messages=1)
        if skip:
            add("zero_init", 3, 0)
        else:
            add("pair_init", 3, 2)
            add("seed_planes", 6, 6, gates=2)
    else:
        # Bob initializes the low bits at 2..5, the high bits at 5..8,
        # and a spare output at 8..11. Only initialized rails count live.
        # Discard and reset the unused output in parallel on continuation.
        log.clear()
        add("filter_init", 2, 2)
        add("filter_init+pair_init", 1, 2)
        add("filter+pair_init", 2, 3, gates=1)
        add("filter+seed_01+high_init", 1, 5, gates=1)
        add("filter_readout+seed_01+high_init", 2, 5, measurements=1, instrument_rounds=1)
        add("filter_reset+request+seed_02+zero_init", 1, 6, gates=1,
            classical_bits=1, classical_messages=1)
        add("request+seed_02+zero_init", 2, 4 if skip else 6)
        if skip:
            add("pair_discard_reset", 1, 2)
    if skip:
        return log
    dist, delay = route
    energy = dot(E, seed)
    add("R" if serial else "R+spare_reset", delay, 6, entry=energy, distance=2*dist, flight_energy_time=energy*delay, fees=qt.R_FEE)
    add("xor", 6 if serial else 3, 6, gates=2, CX=2)
    add("split_diagonal", 9, 6, gates=3)
    add("walsh", 6 if serial else 3, 6, gates=2)
    add("read_words", 2, 6, measurements=4, instrument_rounds=1)
    if serial:
        add("reset", 1, 2)
    add("announce" if serial else "announce+reset", 3, 2, classical_bits=4, classical_messages=1)
    add("signed_swap", 3, 2, gates=1)
    return log


def exact(plan):
    k = Q(plan["skip"])
    p = list(map(Q, plan["seed"]))
    f = list(map(Q, plan["diagonal"]))
    assert len(p) == len(f) == 3 and 0 < k < L[0] and sum(p) == 1
    assert p[0] >= p[1] >= p[2] > 0 and all(0 < x < 1 for x in f)
    m = [L[0]-k, *L[1:]]
    H = [[0]*3 for _ in I]
    quality = k*L[0]
    recovered = [k, Q(0), Q(0)]
    branches = []
    for u in MASKS:
        pi = [label(i, u) for i in I]
        w = [f[i] if u == 0 else 1-f[i] if pi[i] == i else Q(1) for i in I]
        x = [m[i]*p[pi[i]]*w[i] for i in I]
        for i in I:
            H[i][pi[i]] += w[i]
            recovered[i] += x[i]
        quality += sum(qt.root_floor(l*z) for l, z in zip(L, x))**2
        for h in MASKS:
            branches.append(dict(mask=u, phase=h, masses=[z/4 for z in x],
                                 prob=sum(x)/4, gate=correction(u, h), valid=True))
    assert H == [[1]*3]*3 and tuple(recovered) == L
    assert k+sum(b["prob"] for b in branches) == 1
    assert quality >= qt.TARGET
    instructions = dict(
        filter=dict(rails="A1 A0 flag", words=[0, 1], sin2=k/L[0], skip_on=1),
        seed=[dict(rails="B0 M0", words=[0, 3], sin2=p[1]),
              dict(rails="B1 B0 M1 M0", words=[0, 10], sin2=p[2]/(1-p[1]))],
        send="M1 M0", xor=[[f"A{i}", f"M{i}"] for i in (0, 1)],
        planes=[dict(rails="A1 A0 M1 M0", words=[4*i, 4*i+(3 ^ i)], sin2=1-f[i])
                for i in I],
        hadamard=["A1", "A0"], readout=["A1 A0", "M1 M0"],
        skip_output=0, failure="reject without retry", corrected="B1 B0")
    return dict(skip=k, seed=p, diagonal=f, posterior=m, fidelity_floor=quality,
                reference=recovered, branches=branches, retry=False, invalid_mass=0,
                circuit=instructions)


def schedules(mode, program):
    rates = cc.rates(mode)
    k, seed = program["skip"], program["seed"]
    choices = []
    for route, serial in product(cc.LINKS, [False, True]):
        skip = ledger(route, seed, serial, True)
        cont = ledger(route, seed, serial, False)
        v, w = cc.ledger(skip), cc.ledger(cont)
        avg = [k*x+(1-k)*y for x, y in zip(v, w, strict=True)]
        assert avg[5] == (1-k)*dot(E, seed) and avg[11] == (1-k)*qt.R_FEE
        assert avg[12] == avg[13] == 2-k and avg[7] == avg[8] == 5-4*k
        probe = list(cc.ledger(cc.test_events(avg[3], dot(L, E))))
        probe[3] -= avg[3]
        charge = dot(avg, rates)
        choices.append(dict(route=route, serial=serial, skip_events=skip, send_events=cont,
                            resources=avg, cost=charge, probe_increment=probe,
                            tested=charge+dot(probe, rates)))
    return sorted(choices, key=lambda r: r["cost"])


def run_matrix(program):
    import numpy as np
    def close(a, b):
        np.testing.assert_allclose(a, b, rtol=0, atol=2.e-12)
    def rotate(x):
        s, c = np.sqrt([float(x), float(1-x)])
        return np.array([[c, -s], [s, c]])
    k, p, f = program["skip"], program["seed"], program["diagonal"]
    C = rotate(k/L[0])
    pre = np.diag([C[0, 0], 1, 1])
    M = np.eye(16)[:, 0]
    M[[0, 5]] = rotate(p[1])@M[[0, 5]]
    M[[0, 10]] = rotate(p[2]/(1-p[1]))@M[[0, 10]]
    M = M.reshape(4, 4)
    close(M, np.diag(np.sqrt(np.array([*p, 0], float))))
    W = np.eye(16)[[4*i+(j ^ i) for i in MASKS for j in MASKS]]
    for i in I:
        pair = [4*i, 4*i+(3 ^ i)]
        W[pair] = rotate(1-f[i])@W[pair]
    H = np.array([[1, 1], [1, -1]])/np.sqrt(2.)
    W = np.kron(np.kron(H, H), np.eye(4))@W
    close(W.T@W, np.eye(16))
    maps = [np.diag([C[1, 0], 0, 0])]
    for branch in program["branches"]:
        u, h, g = branch["mask"], branch["phase"], branch["gate"]
        U = np.eye(4)
        U[np.ix_(g["words"], g["words"])] = g["matrix"]
        close(U.T@U, np.eye(4))
        A = U@M@W[4*h+u].reshape(4, 4).T
        K = A[:, :3]@pre
        close(K[3], 0)
        K = K[:3]
        D = np.diag([np.sqrt(float(z/l)) for z, l in zip(branch["masses"], L)])
        close(K, np.sign(K[0, 0])*D)
        maps.append(K)
    close(sum(x.T@x for x in maps), np.eye(3))
    root = np.diag(np.sqrt(np.asarray(L, float)))
    leaves = [root@K.T for K in maps]
    close(sum(x@x.T for x in leaves), root@root)
    close(sum(abs(np.vdot(root, x))**2 for x in leaves), float(program["fidelity_floor"]))
    failure = leaves[1]@leaves[1].T
    accepted = sum(x@x.T for j, x in enumerate(leaves) if j != 1)
    close(accepted+failure, root@root)
    assert 0 < np.trace(failure) < 1
    assert np.linalg.norm(accepted-np.trace(accepted)*(root@root)) > 1.e-6
    return len(leaves)

def margin(mode, program, ledger, eta=Q(1, 10**9)):
    """An alternative for bounded unitary errors, assuming exact flags and wires."""
    assert 0 <= eta <= Q(1, 10**9)
    p = exact(dict(seed=program["seed"], diagonal=program["diagonal"],
                   skip=program["skip"]-Q(1, 10**6)))
    alt = next(s for s in schedules(mode, p)
               if not s["serial"] and s["route"] == ledger["route"])
    floor = p["fidelity_floor"] - 2*11*eta
    assert floor > qt.TARGET
    rates = cc.rates(mode)
    s = rates[5]+rates[6]*alt["route"][1]
    skip, send = (dot(cc.ledger(alt[k]), rates) for k in ("skip_events", "send_events"))
    drift = 2*eta*abs(send-skip) + 4*s*eta
    return dict(operator_error=eta, plan=dict(skip=p["skip"], seed=p["seed"],
                diagonal=p["diagonal"]), floor=floor, ideal_cost=alt["cost"],
                cost_ceiling=alt["cost"]+drift)
