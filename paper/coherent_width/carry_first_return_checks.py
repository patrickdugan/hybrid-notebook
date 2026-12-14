"""Small exact checks for CARRY_FIRST_RETURN.md. Standard library only."""
import argparse
import json
import sys
from collections import Counter
from fractions import Fraction as F
from itertools import product
from math import comb
from pathlib import Path


def check(test, label):
    if not test:
        raise AssertionError(label)


def eye(n):
    return [[int(i == j) for j in range(n)] for i in range(n)]


def trans(a):
    return list(zip(*a))


def dot(x, y):
    return sum(u * v for u, v in zip(x, y))


def mul(a, b):
    cols = trans(b)
    return [[dot(x, y) for y in cols] for x in a]


def tr(a):
    return sum(row[i] for i, row in enumerate(a))


def same(a, b):
    return len(a) == len(b) and all(list(u) == list(v) for u, v in zip(a, b))


def diff(a, b):
    return [[x - y for x, y in zip(u, v)] for u, v in zip(a, b)]


def times(t, a):
    return [[t * x for x in row] for row in a]


def hs2(a):
    return F(sum(dot(x, x) for x in a), len(a))


def extend(a, length):
    # Chronological bit zero is least significant.
    n = len(a)
    return [[a[i % n][j % n] if i // n == j // n else 0
             for j in range(1 << length)] for i in range(1 << length)]


def marginal(a):
    # Normalized partial trace over the last bit of a normalized-trace matrix.
    n = len(a) // 2
    return [[(a[i][j] + a[i+n][j+n]) * F(1, 2) for j in range(n)]
            for i in range(n)]


def staggered(xs, ys):
    count = 0
    for a, x in enumerate(xs):
        for b, y in enumerate(ys):
            if a == b == 0:
                continue
            n = max(a, b)
            left, right = extend(x, n), extend(y, n)
            z = mul(left, right)
            if a > b:
                old = mul(extend(xs[a-1], n), right)
            else:
                old = mul(left, extend(ys[b-1], n))
            check(hs2(z) == hs2(old) + hs2(diff(z, old)), "staggered split")
            count += 1
    return count


def coefficient(w, gh):
    flip = sum((p // 2) << j for j, p in enumerate(w))
    sign = sum((p % 2) << j for j, p in enumerate(w))
    return sum((-1)**((i & sign).bit_count()) * row[i ^ flip]
               for i, row in enumerate(gh))


letters = range(4)


def all_words(n):
    return product(letters, repeat=n)


def formula_checks():
    # Prior three-time laws, not a transfer iteration.
    x, y = eye(8), eye(8)
    for i in range(8):
        z = 1 if (i & 1) == (i >> 2) else -1
        x[i][i] -= F(z, 6)
        x[i][i ^ 2] = -F(z, 10)
        for pair in (3, 6, 5):
            equal = (i & pair) in (0, pair)
            if pair == 5:
                y[i][i ^ pair] = F(-119 if equal else 153, 945)
            else:
                y[i][i ^ pair] = F(1, 3) if equal else -F(1, 5)
    xs, ys = [x], [y]
    for _ in range(3):
        xs.insert(0, marginal(xs[0]))
        ys.insert(0, marginal(ys[0]))
    check(xs[2] == eye(4) and ys[1] == eye(2), "short marginals")
    masses, a, b = [], {(): F(1)}, {}
    for n in (1, 2, 3):
        gh = times(F(1, 1 << n), mul(xs[n], ys[n]))
        for w in all_words(n):
            a[w] = coefficient(w, gh)
            b[w] = a[w] - sum(b[w[:i]] * a[w[i:]] for i in range(1, n))
            if n > 1 and (not w[0] or not w[-1]):
                check(b[w] == 0, "end letters")
        j = sum(a[w]**2 for w in all_words(n))
        check(j == 4**n * hs2(gh), "stationary Parseval")
        p = tr(mul(gh, gh))
        check(p == F(1, 2**n) * sum((-1)**w.count(3) * a[w]**2 for w in all_words(n)),
              "stationary signs")
        masses.append(sum(b[w]**2 for w in all_words(n)))
    check((j, p) == (F(244764326, 200930625), F(12152089, 80372250)),
          "third moments")
    check(j > 8*p and any(a[w] and w.count(3) % 2 for w in a),
          "sign-sensitive stationary fixture")
    check(masses == [1, F(17, 225), F(13470851, 200930625)], "returns")
    cx = diff(x, eye(8))
    cy2 = diff(ys[2], eye(4))
    cy3 = diff(diff(y, extend(ys[2], 3)),
               [[cy2[i//2][j//2] if i % 2 == j % 2 else 0 for j in range(8)]
                for i in range(8)])
    # The first norm follows from the common two-term symmetric block.
    check(all(sum(abs(t) for t in row) == F(4, 15) for row in cx), "lower upper bound")
    v = [1, 0, 1, 0, 0, 0, 0, 0]
    check([dot(row, v) for row in cx] == [-F(4, 15)*a for a in v], "lower witness")
    for c, target in ((cy2, F(1, 3)), (cy3, F(17, 105))):
        check(same(c, trans(c)) and all(sum(t != 0 for t in row) == 1 for row in c),
              "weighted permutation")
        check(max(abs(t) for row in c for t in row) == target, "upper norm")
    return {"J3": j, "P3": p, "E0": masses[1], "E1": masses[2],
            "staggered_splits": staggered(xs, ys)}


def walsh(i, j):
    return (-1)**((i & j).bit_count())


def pulse(p):
    # Global two-pair step scaled by 4. Encode x+4y, each register two bits.
    out = [[0]*16 for _ in range(16)]
    for i in range(16):
        x, y = i % 4, i // 4
        d, lo = divmod((x & 1) + (y & 1), 2)
        hi = ((x >> 1) + (y >> 1) + (d ^ (p >> 1))) & 1
        out[x+4*lo+8*hi] = [(-1)**(d*(p & 1))*walsh(i, j) for j in range(16)]
    check(mul(out, trans(out)) == times(16, eye(16)), "unitary pulse")
    return out


def arm(letter, lower):
    # Independent one-site history step scaled by 2.
    out = [[0]*4 for _ in range(4)]
    for i in range(4):
        x, y = i & 1, i >> 1
        carry, bit = divmod(x + y + (0 if lower else letter), 2)
        if not lower or carry == letter:
            out[x+2*bit] = [walsh(i, j) for j in range(4)]
    return out


def gram(n, lower):
    vectors = []
    for word in range(1 << n):
        u = eye(4)
        for i in range(n):
            u = mul(arm((word >> i) & 1, lower), u)
        vectors.append(sum(u, []))
    return times(F(1, 4**(n+1)), mul(vectors, trans(vectors)))


def small_physical_check():
    # This example detects the finite-width sign bias and tests centering
    # without using the stationary input formulas.
    operators = [pulse(p) for p in letters]
    adjoint = trans(operators[0])
    a, b = {(): F(1)}, {}
    for n in (1, 2, 3):
        gh = mul(gram(n, True), gram(n, False))
        for w in all_words(n):
            raw = eye(16)
            centered = eye(16)
            for i, p in enumerate(w):
                raw = mul(mul(operators[p], raw), adjoint)
                centered = mul(mul(operators[p], centered), adjoint)
                if i+1 < n:
                    centered = diff(times(16, centered), times(tr(centered), eye(16)))
            a[w] = F(tr(raw), 16**(n+1))
            b[w] = F(tr(centered), 16**(2*n))
            check(a[w] == coefficient(w, gh), "physical echo")
            check(a[w] == sum(b[w[:i]]*a[w[i:]] for i in range(1, n+1)), "renewal")
        j = sum(a[w]**2 for w in all_words(n))
        p = F(1, 2**n) * sum((-1)**w.count(3) * a[w]**2 for w in all_words(n))
        check(p == tr(mul(gh, gh)) and j == 4**n * hs2(gh), "two contractions")
    check(a[1,] == F(1, 2) and b[1, 1] != a[1, 1], "nonzero sign mean")
    check(j == 8*p, "one-site shores do not exhibit the stationary sign gap")
    injections = [diff(times(F(1, 16), mul(u, adjoint)), times(a[k,], eye(16)))
                  for k, u in enumerate(operators) if k]
    w = [sum(x, []) for x in injections]
    check(times(F(1, 16), mul(w, trans(w))) ==
          [[F(3, 4), 0, 0], [0, 1, F(1, 2)], [0, F(1, 2), 1]], "injection Gram")
    return {"physical_echoes": len(a)-1, "finite_sign_mean": a[1,],
            "finite_P3": p, "finite_J3": j}


def fresh_block_check():
    # One unused block with enough sites for a nonempty middle. Compare
    # full arithmetic with the split map on each incoming matrix unit.
    k = 5
    radix = 1 << k
    counts = Counter()
    bias = coherent = wraps = 0
    for x, y in product(range(radix), repeat=2):
        v = (x+y) % radix
        # k+1 when the corresponding stop is absent.
        i = ((v+1) & -(v+1)).bit_length()
        j = k+1 - (v ^ x).bit_length()
        actual = [divmod(x+y+d, radix) for d in (0, 1)]
        bias += (-1)**actual[0][0]
        wraps += actual[0][0] != actual[1][0]
        for d in (0, 1):
            check(actual[d][0] == (v < x)+d*(v == radix-1), "outgoing carry")
        if i+j > k:
            continue
        counts[i, j] += 1
        high = (v >> (k-j)) < (x >> (k-j))
        low = 1 << i
        split = [(int(high), (v//low)*low + (v+d) % low) for d in (0, 1)]
        for d, f in product((0, 1), repeat=2):
            check((actual[d], actual[f]) == (split[d], split[f]), "fresh off-diagonal")
            coherent += d != f
    check(bias == wraps == radix, "sharp carry mode and wrap exception")
    expected = {(i, j): 1 << (2*k-i-j) for i in range(1, k) for j in range(1, k-i+1)}
    check(counts == expected, "disjoint fresh components")
    bad = 1-F(sum(counts.values()), radix**2)
    check(bad == F(1+k, radix), "two-stop tail")
    # Independently sum good two-step weights with both ends active.
    good = sum(F(1, 2**sum(a)) for a in product(range(1, k+1), repeat=4) if sum(a) <= k)
    check(good == 1-F(sum(comb(k, h) for h in range(4)), radix), "four-stop tail")
    return {"sites": k, "one_step_bad": bad, "two_step_good": good,
            "off_diagonal_terms": coherent, "first_bias": F(bias, radix**2)}


def check_constants(terms):
    z = F(3, 2)
    check(z/(2-z)/z**4 == F(16, 27) and 2*F(16, 27)**2 < 1, "relative width")
    z = F(9, 5)
    check(z/(2-z)/z**10 <= F(1, 36) and 2*F(2, 3)**2 < 1, "return width")
    check(F(54, 53)/6**8 < F(1, 1000)**2, "tail error")
    check(F(49, 60)**2 > F(2, 3) and F(1, 9)/(1-F(2, 3)*F(5, 4)) == F(2, 3),
          "geometric envelope")
    total = terms["E0"]+F(2, 3)*terms["E1"]+F(4, 9)*(F(49, 60)+F(1, 1000))**2
    lam = F(39, 20)
    check(total < (lam-1)*(lam-F(3, 2)) == F(171, 400), "joint conditional budget")
    check((F(1, 5)+F(1, 3))**2 < F(1, 3), "lower conditional budget")
    check(F(6, 7)**2 > F(5, 7) and
          (F(6, 7)/3+F(5, 7)*F(17, 105)+F(1, 5))**2 < F(2, 5), "upper budget")
    check(F(4, 3)*F(7, 5)/2 == F(14, 15) and lam/2 == F(39, 40), "purity bases")
    return {"conditional_A_upper": total, "conditional_threshold": F(171, 400),
            "conditional_purity_bases": {"A": lam/2, "D": F(14, 15)},
            "infinite_tail_checked": False}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    terms = formula_checks()
    receipt = {"initial_terms": terms, "physical": small_physical_check(),
               "spatial": fresh_block_check(),
               "constants": check_constants(terms)}
    data = (json.dumps(receipt, indent=2, default=str, sort_keys=True)+"\n").encode()
    if args.verify:
        check(data == Path(__file__).with_name("carry_first_return_receipt.json").read_bytes(),
              "receipt bytes")
        print("First-return identities and constants passed. Infinite tails untested.")
    else:
        sys.stdout.buffer.write(data)


if __name__ == "__main__":
    main()
