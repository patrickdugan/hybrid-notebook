"""A hidden-record qutrit regression in Gaussian rationals, including null support."""
from itertools import product
from fractions import Fraction as Q
import cones  # Loads pinned rational algebra from the adjacent AT-06 package.
from exact import mat, mul, tr, adj, eye, sub, scale, total, psd, margin, reference


def diag(entries):
    return mat([[v if i == j else 0 for j, _ in enumerate(entries)] for i, v in enumerate(entries)])


def column(mask, phase):
    # Complete three cyclic masks with four Walsh rows on the logical words.
    return mat([[Q((-1)**((i & phase).bit_count()), 6) if j == (i+mask)%3 else 0]
                for i, j in product(range(3), repeat=2)])


def projector(x):
    return mul(x, adj(x))


def decoder(mask, h, weights):
    # Act as identity on the reference and correct the mask and first phase bit.
    return mat([[weights[j]*(-1)**((j & h).bit_count()) if r == s and k == (j+mask)%3 else 0
                for s, k in product(range(3), repeat=2)] for r, j in product(range(3), repeat=2)])


def split(Y, D, target):
    assert psd(Y) and margin(D, Y)
    v = mul(Y, target)
    t = tr(mul(adj(target), v))
    Z = scale(1/t, projector(v)) if t else eye(9, 0)
    rest = sub(Y, Z)
    assert psd(rest) and mul(rest, target) == mat([[0]]*9)
    assert margin(D, Z) and psd(Z)
    whitened = Q(0)
    for i in range(9):
        d, z = D[i][i][0], Z[i][i][0]
        if d:
            whitened += z/d
        else:
            assert z == 0
    assert whitened <= 1
    # Target is the unnormalized diagonal vector of a unitary.
    assert tr(mul(adj(target), mul(Z, target)))**2 <= tr(D)*tr(Z)
    return tr(Z), tr(rest), whitened


def check():
    words = ("00", "01", "100", "101", "110", "111")
    raw = [column(i, h) for i in range(3) for h in range(4)]
    assert total(map(projector, raw)) == eye(9, Q(1, 9))
    target = mat([[int(i == j)] for i, j in product(range(3), repeat=2)])
    filters = [(Q(3, 5), Q(4, 5), 1), (Q(4, 5), Q(3, 5), 0)]
    assert total(projector(diag(v)) for v in filters) == eye(3)
    rows = []
    for c, word in enumerate(words):
        mask, h = divmod(c, 2)
        indices = (2*c, 2*c+1)
        for k, coeff in enumerate(filters):
            K = decoder(mask, 2*h, coeff)
            D = scale(Q(1, 9), projector(K))
            Y = total(projector(mul(K, raw[i])) for i in indices)
            q, rem, white = split(Y, D, target)
            rows.append(dict(word=word, hidden=k, selected=tr(Y), product=tr(D),
                             column=q, remainder=rem, white=white, state=Y))
    assert reference(total(r["state"] for r in rows), 3) == eye(3, Q(1, 3))
    for r in rows:
        del r["state"]
    assert sum(r["selected"] for r in rows) == 1
    avg = Q(0)
    for t in product("01", repeat=3):
        keep = [r for r in rows if "".join(t).startswith(r["word"])]
        assert len(keep) == 2 and sum(r["product"] for r in keep) == 1
        avg += sum(r["selected"] for r in keep)/8
    assert avg == sum(r["selected"]/2**len(r["word"]) for r in rows) == Q(1, 6)
    # Test the zero-overlap branch separately.
    assert split(eye(9, 0), eye(9, 0), target) == (0, 0, 0)
    return dict(rows=rows, weighted=avg)
