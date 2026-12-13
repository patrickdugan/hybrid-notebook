"""Rational brackets and negative controls, with no asymptotic constant in a finite price."""
from fractions import Fraction as F
from itertools import product
from math import prod

from energy import boson_shells, dual, mode_cumulative


def flat_bracket(shells, n, fidelity):
    r = 1 << n
    if len(shells) < 2 or not F(1, r) < fidelity <= 1:
        raise ValueError("choose a nontrivial target")
    weights = []
    left = r
    for a in shells:
        take = min(a, left)
        weights.append(F(take, r))
        left -= take
        if not left:
            break
    assert not left
    mean = sum(c*w for c, w in enumerate(weights))
    # An exact dual evaluation. Round its result down on a fixed dyadic grid.
    lower = dual(range(len(weights)), weights, fidelity, F(1))
    lower = F((lower*2**50)//1, 2**50)
    upper = mean*(r*fidelity-1)/(r-1)
    assert lower <= upper
    return dict(n=n, target=fidelity, perfect=mean, radius=len(weights)-1,
                lower=lower, upper=upper, dual_t=1)


def dense_modes(n):
    return sum(2*j+1 for k in range(1, n+1) for j in range(n+1)
               if k*k+j*(j+1) <= k*n)


def heat():
    # For x>=1, G(x) <= floor(x)^3. The all-temperature coefficient
    # 6*zeta(4) is proved in THEOREM.md. The asymptotic one fails at beta=3.
    for n in range(1, 513):
        assert mode_cumulative(n) <= n**3
        if n <= 40:
            assert dense_modes(n) == mode_cumulative(n)
    e_upper = F(11, 4)
    zeta_upper = F(1)+F(1, 16)+F(1, 24)
    assert e_upper**(-3) > zeta_upper/27
    return dict(global_multiplier_of_zeta4=6, asymptotic_multiplier=1,
                beta=3, log_Z_strict_lower=e_upper**(-3),
                proposed_upper_strictly_below=zeta_upper/27, integer_checks=512)


def controls():
    # H = sum_{j,k>=1} 2^(-j-k) (I-P_{p_j^k}). All multiples of D
    # pass j,k<=8. Cost is bounded by the complement of that rectangle.
    primes = (2, 3, 5, 7, 11, 13, 17, 19)
    d = prod(primes)**8
    upper = 1-(1-F(1, 256))**2
    assert all((i*d) % p**k == 0 for p, k, i in
               product(primes, range(1, 9), range(64)))
    # Bell halves with energies 0,1. A direct nonlocal CX on |+0>
    # makes the same state as a transmitted half, with no message.
    return dict(arithmetic=dict(step=d, sample_rank=64, max_cost=upper),
                unrestricted=[dict(bits=n, binary_mean=F(n, 2),
                                   oscillator_mean=F(2**n-1, 2)) for n in (4, 16, 64)],
                free_CX=dict(input=["+","0"], rank=2, operator_schmidt=2,
                             transmitted=0, mean=0),
                preshared=dict(initial_rank=2, transmitted=0, mean=0),
                instant=dict(rank=2, mean=F(1, 2), delay=0, integrated=0))


def receipt():
    rows = {}
    for k in (1, 2, 3, 4):
        shells = boson_shells(512, k)
        rows[str(k)] = [flat_bracket(shells, n, F(3, 4)) for n in (16, 64, 128, 256)]
    return dict(heat=heat(), hard_brackets=rows, controls=controls())
