"""Small, exact cut examples. All fidelities are squared."""
from fractions import Fraction as F
from itertools import combinations, product
from math import lcm, prod

import numpy as np


def validate(lam):
    if (not lam or sum(lam) != 1 or min(lam) <= 0
            or list(lam) != sorted(lam, reverse=True)
            or any(not isinstance(x, (int, F)) for x in lam)):
        raise ValueError("Use positive decreasing rational probabilities")


def dimension(lam, eps):
    validate(lam)
    if not 0 <= eps < 1:
        raise ValueError("Expected 0 <= eps < 1")
    return next(k for k in range(1, len(lam)+1) if sum(lam[:k]) >= 1-eps)


def subsets(pi):
    """Fixed-cardinality sample via a uniform shift of the integer lattice."""
    edges = [F(0)]
    for x in pi:
        if not 0 <= x <= 1:
            raise ValueError("Bad inclusion probability")
        edges.append(edges[-1]+x)
    if edges[-1] % 1:
        raise ValueError("Expected integer cardinality")
    cuts = sorted({x % 1 for x in edges} | {F(1)})
    rows = []
    for a, b in zip(cuts, cuts[1:]):
        points = [(a+b)/2 + j for j in range(int(edges[-1]))]
        chosen = [i for i, (l, r) in enumerate(zip(edges, edges[1:]))
                  if any(l <= x < r for x in points)]
        rows.append(dict(weight=b-a, tail_indices=chosen))
    return rows


def threshold(lam, k):
    """Farber-Gour formula. Optimum = (head + slots * sqrt(beta2))**2."""
    validate(lam)
    if k < 1 or not isinstance(k, int):
        raise ValueError("Positive dimension required")
    if k >= len(lam):
        return dict(head=F(1), slots=0, beta2=F(), subsets=[])
    for m in range(k):
        beta2 = sum(F(x)**2 for x in lam[m:]) / (k-m)
        if lam[m]**2 <= beta2:
            pi = [x*x/beta2 for x in lam[m:]]
            return dict(head=sum(lam[:m], F()), slots=k-m, beta2=beta2,
                        subsets=subsets(pi))
    raise ArithmeticError("Threshold not found")


def meets(cert, target):
    """Compare without approximating a radical."""
    a, l, u = cert["head"], cert["slots"], cert["beta2"]
    diff = target - a*a - l*l*u
    return diff <= 0 or diff**2 <= 4*a*a*l*l*u


def frame(tetra):
    """Kraus operators sqrt(w)*P. Exact object matrices, evaluated on Phi_3."""
    lines = ([[1, a, b] for a, b in product((-1, 1), repeat=2)]
             if tetra else np.eye(3, dtype=int).tolist())
    eye = np.diag([F(1)]*3)
    w = F(3, 2*len(lines))
    projectors = []
    for x in lines:
        p = eye - np.outer(x, x).astype(object)*F(1, sum(i*i for i in x))
        if not np.array_equal(p @ p, p) or p.trace() != 2:
            raise ArithmeticError("Invalid projector")
        projectors.append(p)
    if not np.array_equal(w*sum(projectors), eye):
        raise ArithmeticError("Incomplete instrument")
    comm = sum(not np.array_equal(a @ b, b @ a) for a, b in combinations(projectors, 2))
    vector = eye.ravel()
    output = sum(w*np.outer(p.ravel(), p.ravel()) for p in projectors)/F(3)
    return dict(normals=lines, weight=w, noncommuting_pairs=comm, trace=output.trace(),
                pass_probability=(vector @ output @ vector)/3,
                label_law=[w*p.trace()/3 for p in projectors])


def bell_examples():
    """A product POVM, a second complementary basis and a rank-one test."""
    v = np.array([1, 0, 0, 1], dtype=object)
    phi = np.outer(v, v)*F(1, 2)
    z = np.diag([1, -1])
    x = np.array([[0, 1], [1, 0]])
    states = {"plus": phi, "minus": np.outer([1, 0, 0, -1], [1, 0, 0, -1]).astype(object)*F(1, 2),
              "dephased": np.diag(phi.diagonal())}
    return {label: dict(Z_law=list(s.diagonal()), bell=(phi @ s).trace(),
                        complementary_pass=(2 + ((np.kron(z, z)+np.kron(x, x)) @ s).trace())/4)
            for label, s in states.items()}


def osr_values(rho, a, b):
    return np.linalg.svd(np.asarray(rho, dtype=float).reshape(a, b, a, b)
                         .transpose(0, 2, 1, 3).reshape(a*a, b*b), compute_uv=False)


def entropy(law):
    """Exact H in bits as log2(argument)/denominator."""
    if min(law) < 0 or sum(law) != 1:
        raise ValueError("Bad probability law")
    n = lcm(*(x.denominator for x in law))
    return dict(argument=prod(F(x)**(-int(x*n)) for x in law if x), denominator=n)


def mixed(r, labels, k):
    """Classical correlation task. Enumerate all deterministic basis encoders."""
    slots = labels*k
    correct, code = max((len(set(word)), word) for word in product(range(slots), repeat=r))
    decoded = [code.index(i) for i in code]
    label_law = [F(sum(c//k == j for c in code), r) for j in range(labels)]
    return dict(letters=r, labels=labels, dimension=k, messages=code, guesses=decoded,
                label_law=label_law, entropy=entropy(label_law), TV=1-F(correct, r),
                lower_TV=max(F(), 1-F(slots, r)))


def block_protocol(h, b):
    """Measure h-b high bits, hold b, restore high bits. Test all matrix entries."""
    if not 0 <= b <= h:
        raise ValueError("Invalid message width")
    r, k = 2**h, 2**b
    # In the |ii> subspace, entries in different blocks lose their phase.
    gram = [[F(int(i//k == j//k), r) for j in range(r)] for i in range(r)]
    return dict(pass_probability=sum(map(sum, gram))/r, labels=r//k,
                record_bits=h-b, measured_wires=h-b, reset_wires=h-b,
                controlled_restores=h-b, classical_erased_bits=h-b,
                encode_volume=h*int(b < h), reset_volume=h*int(b < h),
                decode_volume=h*int(b < h), classical_cleanup_ticks=int(b < h))
