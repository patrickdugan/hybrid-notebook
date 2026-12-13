"""Finite counterexamples and approximate-rank diagnostics."""
from fractions import Fraction as F
from math import sqrt


def angle_cap(L, p, error2):
    """Upper bound on conditional squared fidelity, using squared norm residual."""
    if not 0 <= L <= 1 or p <= 0 or error2 < 0:
        raise ValueError("invalid angle parameters")
    t = min(1, error2/p)
    return 1.0 if t >= 1-L else (sqrt(L*(1-t))+sqrt((1-L)*t))**2


def exact_rank(matrix):
    rows = [list(map(F, r)) for r in matrix]
    pivot = 0
    for c in range(len(rows[0])):
        i = next((i for i in range(pivot, len(rows)) if rows[i][c]), None)
        if i is None:
            continue
        rows[pivot], rows[i] = rows[i], rows[pivot]
        for j in range(pivot+1, len(rows)):
            a = rows[j][c]/rows[pivot][c]
            rows[j] = [x-a*y for x, y in zip(rows[j], rows[pivot])]
        pivot += 1
    return pivot


def hybrid():
    """Two truncations separated by a binary instrument. Rational amplitudes."""
    v, w = (F(12, 13), F(5, 13)), (F(12, 13), F(0))
    a, b = F(3, 5), F(4, 5)

    def norm(x):
        return sum(t*t for t in x)

    def outside(x, u):
        z = sum(i*j for i, j in zip(x, u))
        return tuple(i-z*j for i, j in zip(x, u))

    branches = []
    first = v[1]**2
    second = error = F(0)
    for diag, u in [((a, b), (b, a)), ((b, a), (a, b))]:
        x = tuple(t*d for t, d in zip(v, diag))
        y = tuple(t*d for t, d in zip(w, diag))
        qx, qy = outside(x, u), outside(y, u)
        residual = tuple(r-s+t for r, s, t in zip(x, y, qy))
        second += norm(qx)
        error += norm(residual)
        branches.append(dict(p=str(norm(x)), tail=str(norm(qx)),
                             comparison_mass=str(norm(y)-norm(qy)), error2=str(norm(residual))))
    assert error <= first+second
    return dict(first_tail=str(first), second_tail=str(second),
                comparison_error2=str(error), branches=branches)


def receipt():
    d = 8
    # Classical labels written to both shores. Each ket is a product.
    histories = [[[int(i == j == h) for j in range(d)] for i in range(d)]
                 for h in range(d)]
    aggregate = [[sum(row)/F(d) for row in zip(*block)] for block in zip(*histories)]
    # Realignment of the nonlocal parity-test Kraus operator, diagonal block.
    parity = [[int((i+j) % 2 == 0) for j in range(2)] for i in range(2)]
    # Mean-occupation counterexample, at arbitrarily small fixed mean.
    examples = []
    for n in (2, 8, 64, 1024):
        law = [F(1, 100*n*n)]*n
        law[0] += 1-sum(law)
        examples.append(dict(rank=sum(x > 0 for x in law),
                             mean=str(sum(i*x for i, x in enumerate(law))),
                             tail_at_zero=str(1-law[0])))
    # Only the rare flag contains the whole Bell pair. A replacement with
    # the vacuum on that flag is not close after conditioning.
    rare = F(1, 10000)
    return dict(hybrid=hybrid(), histories=dict(per_ket=[exact_rank(m) for m in histories],
                               classical_joint_rank=exact_rank(aggregate)),
                parity_accept_operator_schmidt=exact_rank(parity),
                mean_control=examples,
                rare_bell=dict(p=str(rare), unnormalized_tail=str(rare/2),
                               conditional_tail="1/2", all_run_mean_qubits=str(rare),
                               conditional_rank=2, conditional_f=1,
                               angle_cap=angle_cap(F(1, 2), rare, rare/2)))
