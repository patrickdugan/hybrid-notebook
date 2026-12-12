"""Bounded CPU verification only. No fixture enumeration in circuit emission."""
from collections import defaultdict
from functools import lru_cache
import hashlib
from math import comb
import numpy as np

from gates import lower
from sampler import quadrant, axis, refine, nearest


def check(ok, message):
    if not ok:
        raise AssertionError(message)


def sparse(gates, state):
    """Small pure-state simulation to immediately before a terminal measurement."""
    for name, *ws in gates:
        if name == "M":
            return state
        mask = 1 << ws[-1]
        result = defaultdict(complex)
        if name in ("X", "CX", "CCX"):
            required = sum(1 << w for w in ws[:-1])
            for x, a in state.items():
                result[x ^ mask if x & required == required else x] += a
        elif name == "H":
            for x, a in state.items():
                result[x & ~mask] += a * 2**-0.5
                result[x | mask] += a * (-1 if x & mask else 1) * 2**-0.5
        else:
            factor = {"T": (1+1j)*2**-0.5, "Tdg": (1-1j)*2**-0.5, "Sdg": -1j, "Z": -1}[name]
            for x, a in state.items():
                result[x] = a*factor if x & mask else a
        state = {x: a for x, a in result.items() if abs(a) > 1e-13}
    return state


def verify_attempt(plan, side, finite=False):
    gates = plan.attempt(side).gates
    m = plan.m
    # Keep a live nonzero spectator to expose overlap.
    other = (plan.q-1) << ((1-side)*m)
    actual = sparse(lower(gates) if finite else gates, {other: 1})
    expected = {(x << (side*m)) | other | (int(x < plan.q) << (3*m+1)): 2**(-m/2)
                for x in range(1 << m)}
    check(actual.keys() == expected.keys() and
          max(abs(a-expected[x]) for x, a in actual.items()) < 1e-10, "preparation or padding")


def instrument(plan, side, j, k, finite=False):
    """Reconstruct both Kraus operators from the actual emitted circuit."""
    q, m = plan.q, plan.m
    matrices = np.zeros((2, q, q), complex)
    other = (q-1) << ((1-side)*m)
    gates = plan.probe(side, j, k).gates
    for x in range(q):
        states = sparse(lower(gates) if finite else gates, {other | (x << (side*m)): 1})
        for word, value in states.items():
            z = (word >> (side*m)) & ((1 << m)-1)
            outcome = (word >> (2*m)) & 1
            check(z < q and word == (other | (z << (side*m)) | (outcome << (2*m))),
                  ("padding, spectator or cleanup", q, j, k, x))
            matrices[outcome, z, x] = value
    return matrices


def probe_probabilities(plan, side, j, k, finite=False):
    q = plan.q
    matrices = instrument(plan, side, j, k, finite)
    labels = np.arange(q)
    basis = np.exp(2j*np.pi*np.outer(labels, labels)/q)/np.sqrt(q)
    values = basis.conj().T @ matrices @ basis
    for a in values:
        check(np.max(abs(a-np.diag(a.diagonal()))) < 1e-10, "off-diagonal instrument")
    probs = abs(np.diagonal(values, axis1=1, axis2=2))**2
    one = probs[int(k < 3)]  # account for the classical outcome complement
    expected = (1-np.cos(2*np.pi*((1 << j)*labels/q-k/8)))/2
    check(np.max(abs(probs.sum(axis=0)-1)) < 1e-10 and np.max(abs(one-expected)) < 1e-10,
          "probe probabilities")
    return np.clip(one, 0, 1)


def confusion(plan, side):
    """Enumerate majority decisions, summing the binomial tails, never shot sampling."""
    @lru_cache(None)
    def block(level, k):
        r = plan.reps[level]
        p = probe_probabilities(plan, side, plan.powers[level], k)
        return sum(comb(r, i)*p**i*(1-p)**(r-i) for i in range(r//2+1, r+1))

    px, py = block(0, 0), block(1, 2)
    states = {quadrant(x, y): a*b for x, a in enumerate((1-px, px))
              for y, b in enumerate((1-py, py))}
    for level in range(2, len(plan.reps)):
        updated = {}
        for estimate, weight in states.items():
            p = block(level, axis(estimate))
            for bit, probability in enumerate((1-p, p)):
                updated[refine(estimate, bit)] = weight*probability
        states = updated
    channel = np.zeros((plan.q, plan.q))
    for estimate, weight in states.items():
        channel[nearest(plan.q*estimate) % plan.q] += weight
    check(np.max(abs(channel.sum(axis=0)-1)) < 1e-10 and channel.min() >= -1e-12, "channel")
    return channel


def replay_phase(tape, reference):
    """Execute the collected pre-lowering tape on every padded pair in parallel."""
    m = tape.q.bit_length()
    count = 1 << (2*m)
    columns = [sum(((i >> j) & 1) << i for i in range(count)) for j in range(2*m)]
    values = columns + [0]*(tape.peak-2*m)
    phase = 0
    full = (1 << count)-1
    for index, (block, wires) in enumerate(tape.calls, 1):
        for gate in block.gates:
            target = wires[gate[-1]]
            if gate[0] == "CCX":
                values[target] ^= values[wires[gate[1]]] & values[wires[gate[2]]]
            elif gate[0] == "CX":
                values[target] ^= values[wires[gate[1]]]
            elif gate[0] == "X":
                values[target] ^= full
            elif gate[0] == "Z":
                phase ^= values[target]
            else:
                raise ValueError(gate)
        if any(values[w] for w in tape.releases.get(index, ())):
            raise AssertionError(("dirty phase release", index))
    check(values == columns + [0]*(tape.peak-2*m), "phase input or scratch mismatch")
    data = bytes((phase >> i) & 1 for i in range(count))
    check(hashlib.sha256(data).hexdigest() == reference["phase_sha256"], "phase hash")
    check(reference["schedule"]["gates"] == dict(tape.gates)
          and reference["allocator_peak"] == tape.peak, "frozen profile")
    return (1-2*np.frombuffer(data, dtype=np.uint8).astype(float)).reshape(1 << m, -1).T


def ideal(curve, public):
    """Independent affine law and explicit negative DFT, bounded verifier only."""
    q, p = curve.q, curve.p
    a = curve.subgroup()
    b = [curve.multiply(j, public) for j in range(q)]
    def sign(point):
        return -1 if point and pow(point[1], (p-1)//2, p) == p-1 else 1
    state = np.array([[sign(curve.add(x, y)) for y in b] for x in a])/q
    dft = np.exp(-2j*np.pi*np.outer(np.arange(q), np.arange(q))/q)/np.sqrt(q)
    return abs(dft @ state @ dft.T)**2


def joint(plan, state, channels):
    """Joint spectral weights of the emitted phase followed by local probe channels."""
    a, b = channels
    weights = abs(np.fft.fft2(state, norm="ortho"))**2
    return a @ weights @ b.T


def evaluate(plan, curve, public, padded, channels):
    q = curve.q
    state = padded[:q, :q]/q
    reference = ideal(curve, public)
    observed = joint(plan, state, channels)
    abort = float(plan.abort)
    check(abs(observed.sum()-1) < 1e-10 and abs(reference.sum()-1) < 1e-10, "normalization")
    conditional_tv = abs(observed-reference).sum()/2
    observed *= 1-abort
    tv = (abs(observed-reference).sum()+abort)/2
    valid = [(s, t) for s in range(1, q) for t in range(q)
             if curve.multiply(t*pow(s, -1, q) % q, curve.generator) == public]
    recovery = sum(observed[s, t] for s, t in valid)
    check(abs(sum(reference[s, t] for s, t in valid)-(1-1/q**2)) < 1e-11, "ideal recovery")
    check(tv <= float(plan.epsilon)+1e-11 and recovery >= 1-1/q**2-float(plan.epsilon)-1e-11,
          ("joint error", q, public, recovery, tv))
    return {"joint_tv": round(float(tv), 11), "conditional_tv": round(float(conditional_tv), 11),
            "verified_recovery": round(float(recovery), 11)}
