"""Exact primal and dual certificates for the order-17 terminal Fourier law.

No optimizer, FFT, approximate rank decisions or floating-point operations
are needed to check the bounds. See THEOREM.md for the analytic reduction.
"""
from fractions import Fraction as F
from itertools import combinations
import json
from math import lcm
from pathlib import Path

HERE = Path(__file__).resolve().parent
Q = 17
N = Q**2
PHASE = (1, -1, -1, 1, 1, 1, 1, 1, -1, 1, -1, -1, -1, -1, -1, 1, 1)
EPS = F(1, 1000)
CAPS = (1, 2, 4, 8, 16, 32, 64, 65, 66, 67, 68)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def reflect(row):
    require(len(row) == 9, "expected nine distinct lags")
    return tuple(row) + tuple(row[:0:-1])


def correlation(v):
    return tuple(sum(x * v[(j + d) % Q] for j, x in enumerate(v)) for d in range(Q))


TARGET = tuple(F(x, Q) for x in correlation(PHASE))


def bits(k):
    return (k - 1).bit_length()


def directed(x, up=False, places=9):
    """Outward rounding, including ties."""
    scale = 10**places
    n = -((-x * scale) // 1) if up else (x * scale) // 1
    return f"{'-' if n < 0 else ''}{abs(n) // scale}.{abs(n) % scale:0{places}d}"


def bracket(lo, hi):
    require(0 <= lo <= hi and hi - lo < F(1, 10**7), "primal/dual interval failed")
    return [directed(lo), directed(hi, up=True)]


def positive(matrix):
    """Sylvester's criterion via the upper triangle of symmetric Bareiss."""
    prev = 1
    for i, row in enumerate(matrix):
        pivot = row[i]
        require(pivot > 0, f"nonpositive leading minor at size {i + 1}")
        for j in range(i + 1, len(row)):
            target = matrix[j]
            for k in range(j, len(row)):
                target[k] = (pivot * target[k] - row[j] * row[k]) // prev
        prev = pivot


def positive_circulant(row):
    require(len(row) == Q and tuple(row) == reflect(row[:9]), "non-symmetric circulant")
    scale = lcm(*(x.denominator for x in row))
    data = [int(x * scale) for x in row]
    positive([[data[(j - i) % Q] for j in range(Q)] for i in range(Q)])


def score_test(cert, scale, ceiling):
    """Verify 0 < H < ceiling I and return the ideal expectation in scaled units."""
    row = reflect(cert["score"])
    require(all(type(a) is int for a in (*row, scale, ceiling, cert["bound"])),
            "integer witnesses required")
    positive_circulant(row)
    positive_circulant([ceiling * int(i == 0) - x for i, x in enumerate(row)])
    return row, sum(x * c for x, c in zip(row, TARGET, strict=True))


def patterns(k):
    """Extreme occupancy profiles modulo translation, with the partial group first."""
    require(1 <= k <= N, "invalid support budget")
    full, partial = divmod(k, Q)
    for rest in combinations(range(1, Q), full if partial else full - 1):
        yield (0, *rest), partial or Q


def sparse_bound(row, limit, k):
    # Congruence removes the square roots in sqrt(D) H sqrt(D).
    count = 0
    for ids, r in patterns(k):
        matrix = [[-r * row[(j - i) % Q] for j in ids] for i in ids]
        for i, line in enumerate(matrix):
            line[i] += limit * (Q if i == 0 else r)
        positive(matrix)
        count += 1
    return count


def atom(k, ids, amplitudes):
    """First row whose DFT divided by Q is the law on the target line."""
    require(1 <= k <= N and len(ids) == len(amplitudes) == (k + Q - 1) // Q,
            "bad atom shape")
    require(len(set(ids)) == len(ids) and all(type(i) is int and 0 <= i < Q for i in ids),
            "bad cosets")
    require(all(type(a) is int and a != 0 for a in amplitudes), "bad amplitudes")
    sums = [0] * Q
    norm2 = 0
    for j, (i, a) in enumerate(zip(ids, amplitudes, strict=True)):
        n = (k % Q or Q) if j == 0 else Q
        sums[i] = n * a
        norm2 += n * a * a
    return tuple(F(v, Q * norm2) for v in correlation(sums))


def exact_weights(rows):
    """Solve the nine independent lag equations over Q."""
    require(len(rows) == 9, "need nine exact atoms")
    matrix = [[row[i] for row in rows] + [TARGET[i]] for i in range(9)]
    for i in range(9):
        j = next(j for j in range(i, 9) if matrix[j][i])
        matrix[i], matrix[j] = matrix[j], matrix[i]
        pivot = matrix[i][i]
        basis = matrix[i] = [v / pivot for v in matrix[i]]
        for j, row in enumerate(matrix):
            if i != j:
                matrix[j] = [a - row[i] * b for a, b in zip(row, basis, strict=True)]
    return [row[-1] for row in matrix]


def primal(cert, scale, exact, cap=N):
    """Check an explicit instrument. Returns a TV upper bound and mean binary width."""
    items = cert["atoms"]
    require(all(type(a[0]) is int and a[0] <= cap for a in items), "cap exceeded")
    rows = [atom(*a[:3]) for a in items]
    if exact:
        weights = exact_weights(rows)
    else:
        total = sum(a[3] for a in items)
        require(all(type(a[3]) is int and a[3] > 0 for a in items), "invalid atom weight")
        weights = [F(a[3], total) for a in items]
    require(sum(weights) == 1 and min(weights) > 0, "nonconvex mixture")
    avg = [sum(w * x for w, x in zip(weights, col, strict=True)) for col in zip(*rows)]
    residual = [c - x for c, x in zip(TARGET, avg, strict=True)]
    if exact:
        require(not any(residual), "wrong exact law")
        tv = F(0)
    else:
        # E >= 0 and E >= residual. In the Fourier basis tr(E)/Q
        # dominates the sum of all positive target deficits.
        env = [F(x, scale) for x in reflect(cert["envelope"])]
        positive_circulant(env)
        positive_circulant([e - r for e, r in zip(env, residual, strict=True)])
        tv = env[0]
    return tv, sum(w * bits(a[0]) for w, a in zip(weights, items, strict=True))


def mean_dual(cert, scale, exact):
    """E[b] >= intercept - slope * TV. The exact-law version uses TV=0 only."""
    offset = cert["offset"]
    require(type(offset) is int, "invalid offset")
    row, score = score_test(cert, scale, cert["bound"])
    checks = 0
    for b in range(bits(Q) if exact else 0, bits(N) + 1):
        k = min(N, 1 << b)
        if exact:
            k -= k % Q
        checks += sparse_bound(row, b * scale + offset, k)
    return (score - offset) / scale, F(cert["bound"], scale), checks


def audit_rate(intercept, slope):
    """Outward rational bounds for the hidden fair choice of two input tests."""
    eta = F(1, 10**9)
    delta = 2 * eta
    off, tail = F(76, 10**5), F(45, 10**6)
    require(off**2 >= (N - 1) * delta and tail**2 >= delta, "bad root bounds")
    eps = 2 * eta + off + tail
    require(eps <= EPS, "outside the certified dimension interval")
    mean = intercept - slope * eps - F(bits(N), 2) * (off + delta / 2)
    return {"joint_tv": str(eta), "effective_tv_upper": str(eps),
            "min_dimension": 68, "mean_qubits_lower": directed(mean)}


def certify(data=None):
    if data is None:
        data = json.loads((HERE / "certificates.json").read_text(encoding="utf-8"))
    scale = data["scale"]
    require(type(scale) is int and scale > 0, "invalid scale")
    ranges = {}
    count = 0
    for k in CAPS:
        cert = data["thresholds"][str(k)]
        hi, _ = primal(cert, scale, exact=k == 68, cap=k)
        lo = F(0)
        if k != 68:
            row, value = score_test(cert, scale, scale)
            count += sparse_bound(row, cert["bound"], k)
            lo = (value - cert["bound"]) / scale
            require(lo > EPS, "insufficient separation from the requested error")
        ranges[str(k)] = bracket(lo, hi)

    ref, _, checks = mean_dual(data["mean_exact"], scale, True)
    _, exact_hi = primal(data["mean_exact"], scale, True, cap=128)
    intercept, slope, approx_checks = mean_dual(data["mean_0.001"], scale, False)
    tv, hi = primal(data["mean_0.001"], scale, False, cap=128)
    # Remove the small rational envelope slack by mixing in an exact instrument.
    fraction = min(F(1), EPS / tv)
    approx_hi = fraction * hi + (1 - fraction) * exact_hi
    approx_lo = intercept - EPS * slope
    result = {
        "target_lags_times_17": list(correlation(PHASE)[:9]),
        "min_tv_by_dimension": ranges,
        "min_dimension_at_0.001": 68,
        "min_fixed_qubits_at_0.001": bits(68),
        "min_mean_qubits_exact": bracket(ref, exact_hi),
        "min_mean_qubits_at_0.001": bracket(approx_lo, approx_hi),
        "mean_lower_for_general_tv": {"intercept": str(intercept), "subtract_per_tv": str(slope)},
        "hidden_audit": audit_rate(intercept, slope),
        "approximate_instrument_fraction": str(fraction),
        "sparse_matrix_checks": {"dimension": count, "exact_mean": checks,
                                 "approximate_mean": approx_checks},
    }
    return result, ref, approx_lo


if __name__ == "__main__":
    print(json.dumps(certify()[0], indent=2))
