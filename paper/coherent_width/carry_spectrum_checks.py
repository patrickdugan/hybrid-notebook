#!/usr/bin/env python3
"""Exact dyadic Gram certificates. Python 3.10+, NumPy. No floating arithmetic in checks."""
import argparse
import json
from fractions import Fraction as F
import numpy as np

Q = 1 << 48
LIMB = 1 << 24
BITS = 28
STEPS = 40
PAD = F(1, 64)
MIN_SITES = (8, 16, 40)


def maps(k, signs):
    D = 1 << k
    w = np.arange(4 * D, dtype=np.int64)
    x, y, c = w & 1, (w >> 1) & 1, w >> 2
    out = []
    for j, s in enumerate(signs):
        z = y + s * (x + ((c >> j) & 1))
        carry = (z >> 1) & 1
        # For subtraction the signed z is in [-2,1]; its high bit is the borrow.
        q = 4 * ((c & ~(1 << j)) | (carry << j)) + x + 2 * (z & 1)
        p = np.zeros((2, 4 * D), dtype=np.int64)
        v = np.zeros_like(p)
        count = np.zeros(4 * D, dtype=np.int64)
        for i, a in enumerate(q):
            assert count[a] < 2
            p[count[a], a] = i
            v[count[a], a] = 1
            count[a] += 1
        out.append((q, p, v))
    return out


def safe(a, factor):
    assert int(np.max(np.abs(a))) * factor < (1 << 62)


def had(a, D, axis):
    # Unnormalized 4x4 Walsh transform. Integer intermediate bounds are checked.
    safe(a, 4)
    a = np.moveaxis(a.reshape(D, 4, D, 4), axis, -1)
    x, y, z, w = (a[..., i] for i in range(4))
    b = np.stack((x+y+z+w, x-y+z-w, x+y-z-w, x-y-z+w), axis=-1)
    return np.moveaxis(b, -1, axis).reshape(4*D, 4*D)


def numerator(g, gates, reverse):
    D = len(g)
    a = (g[:, None, :, None] * np.eye(4, dtype=np.int64)[None, :, None, :]).reshape(4*D, 4*D)
    for j in range(len(gates)):
        q, p, v = gates[-1-j if reverse else j]
        if reverse:
            a = a[np.ix_(q, q)]
        else:
            safe(a, 4)
            a = a[p[0], :] * v[0, :, None] + a[p[1], :] * v[1, :, None]
            a = a[:, p[0]] * v[0, None, :] + a[:, p[1]] * v[1, None, :]
        if j + 1 < len(gates):
            a = had(had(a, D, 1), D, 3)
    safe(a, 4)
    a = a.reshape(D, 4, D, 4)
    return sum(a[:, i, :, i] for i in range(4))


def rounded(g, gates, reverse):
    # Map E or its adjoint F; both have denominator 4^K.
    # Split fixed-point integers so every matrix operation stays in int64.
    den = 1 << (2 * len(gates))
    hi, lo = np.divmod(g, LIMB)
    A, B = numerator(hi, gates, reverse), numerator(lo, gates, reverse)
    ah, ar = np.divmod(A, den)
    bh, br = np.divmod(B, den)
    assert int(np.max(np.abs(ah))) * LIMB + int(np.max(np.abs(bh))) + LIMB + 1 < (1 << 62)
    assert den * (LIMB + 2) < (1 << 62)
    z = ah * LIMB + bh + (ar * LIMB + br + den//2)//den
    assert np.array_equal(z, z.T)
    return z


def gram(k, signs, reverse, ref):
    D = 1 << k
    gates = maps(k, signs)
    g = np.full((D, D), Q, dtype=np.int64) if reverse else np.zeros((D,D), dtype=np.int64)
    if not reverse:
        g[0,0] = Q
    n = min(STEPS, ref)
    hist = {}
    for i in range(1,n+1):
        g = rounded(g, gates, reverse)
        if i >= min(MIN_SITES):
            hist[i] = g
    z = rounded(g, gates, reverse)
    residual = rownorm(z-g)
    # Each rounding error <= D/(2Q) in op norm. Every power of either
    # exact CP map has op norm <= D on Hermitian matrices. Telescoping
    # directly to ref (do not multiply the early errors by D twice).
    late = D * (n * (D//2) + (ref-n) * (residual + D//2))
    bars = {}
    for t0 in MIN_SITES:
        early = max(rownorm(hist[t]-g) + D*t*(D//2) for t in range(t0,n+1))
        err = max(early,late)
        bar = g.astype(object)
        for j in range(D):
            bar[j,j] += err
        bars[t0] = (bar,err)
    return bars, residual


def rownorm(a):
    return max(sum(int(x) for x in row) for row in np.abs(a))


def ceil_frac(x):
    return -(-x.numerator // x.denominator)


def crossing(r):
    return max(0, (ceil_frac(r)-1).bit_length())


def certify(k, signs):
    D = 1 << k
    ref = (2*k+1)*BITS
    # 4K sqrt((4K+2)/2^BITS) <= PAD, checked rationally.
    assert F(16*k*k*(4*k+2), 1 << BITS) <= PAD**2
    gs, rg = gram(k, signs, False, ref)
    hs, rh = gram(k, signs, True, ref)
    bounds=[]
    for t0 in MIN_SITES:
        g,eg = gs[t0]
        h,eh = hs[t0]
        # Monotone in PSD order separately in G and H. Integer exact product.
        gh = g @ h
        p = F(sum(int(gh[i,j])*int(gh[j,i]) for i in range(D) for j in range(D)), Q**4)
        assert p > 0
        # Report a rational rounded-up bound in millionths, also used for ranks.
        upper = ceil_frac(p * 10**6)
        pu = F(upper, 10**6)
        r = (1-(F(1,10)+PAD)**2)**2 / pu
        # For half diamond error 0.1, some normalized pure Choi branch has
        # fidelity >=0.9. Its projection gives unnormalized rank approximation
        # at distance sqrt(0.1)<317/1000. Transfer this to the reference.
        c = (1-(F(317,1000)+PAD)**2)**2 / pu
        bounds.append(dict(min_sites_each_side=t0, purity_upper_millionths=upper,
                    rank_at_hs_0p1=max(1,ceil_frac(r)),
                    crossings_at_half_diamond_0p1=crossing(c),
                    left_error_units=eg, right_error_units=eh))
    return dict(adders=k, signs=signs, reference_cap=ref, bounds=bounds,
                left_residual_units=rg, right_residual_units=rh)


def small_oracle():
    # Independent dense MPO construction for short sign strings.
    for k in (1,2,3):
        D = 1 << k
        for signs in ([1]*k, [-1]*k, [1 if j%2==0 else -1 for j in range(k)]):
            gates = maps(k, signs)
            H = np.array([[1 if (a&b).bit_count()%2==0 else -1 for b in range(4)] for a in range(4)], dtype=np.int64)
            M = np.eye(4*D, dtype=np.int64)
            for j, (q, _, _) in enumerate(gates):
                B = np.zeros_like(M)
                B[q, np.arange(4*D)] = 1
                M = B @ M
                if j+1<k:
                    M = np.kron(np.eye(D,dtype=np.int64), H) @ M
            T = M.reshape(D,4,D,4).transpose(1,3,2,0).reshape(16,D,D)
            v = np.arange(D, dtype=np.int64) - D//2
            g = np.outer(v,v)
            assert np.array_equal(numerator(g,gates,False),sum(a.T@g@a for a in T))
            assert np.array_equal(numerator(g,gates,True),sum(a@g@a.T for a in T))
            # Power-bound identity: diagonal F^n(I) is 1 (unnormalized 4^(Kn)).
            h = np.eye(D,dtype=np.int64)
            for n in (1,2,3):
                h = numerator(h,gates,True)
                assert np.all(h.diagonal() == 4**(k*n))


def segmentation_oracle():
    # Exhaust small block partitions, both signs and both edge colors.
    # Verify the exact good-input condition and the union-bound mismatch count.
    cases=0
    for m in range(2,7):
        R=1<<m
        xs=np.tile(np.arange(R,dtype=np.int64),R)
        ys=np.repeat(np.arange(R,dtype=np.int64),R)
        for cutmask in range(1<<(m-1)):
            cuts=[0]+[j for j in range(1,m) if (cutmask>>(j-1))&1]+[m]
            sizes=[1<<(b-a) for a,b in zip(cuts,cuts[1:])]
            xx=[(xs>>a)&(n-1) for a,n in zip(cuts,sizes)]
            for sign in (-1,1):
                yy=[((ys>>a)+sign*x)&(n-1) for a,n,x in zip(cuts,sizes,xx)]
                bad=np.zeros(len(xs),dtype=bool)
                for i in range(1,len(sizes)-1):
                    n,x,y=sizes[i],xx[i],yy[i]
                    if sign==1:
                        bad |= (y==n-1)|(y==x-1)
                    else:
                        bad |= (y==0)|(y==n-x)
                target=(ys+sign*xs)&(R-1)
                for color in (0,1):
                    zz=[y.copy() for y in yy]
                    for c in (color,1-color):
                        for i in range(c,len(sizes)-1,2):
                            bit=(zz[i]<xx[i]) if sign==1 else (zz[i]+xx[i]>=sizes[i])
                            zz[i+1]=(zz[i+1]+sign*bit)&(sizes[i+1]-1)
                    actual=sum(z<<a for z,a in zip(zz,cuts))
                    mismatch=actual!=target
                    assert not np.any(mismatch&~bad)
                    assert F(int(mismatch.sum()),len(xs))<=sum(F(2,n) for n in sizes[1:-1])
                    cases+=len(xs)
    return cases


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--max-depth',type=int,default=8)
    a = p.parse_args()
    assert 1 <= a.max_depth <= 8
    small_oracle()
    seg=segmentation_oracle()
    rows = [certify(k,[1]*k) for k in range(1,a.max_depth+1)]
    print(json.dumps(dict(status='PASS_EXACT_DYADIC_GRAM_CERTIFICATES',
                          scale=Q, window_block_bits=BITS, rounded_steps=STEPS,
                          padding_error_upper='1/64', segmentation_basis_cases=seg, rows=rows),indent=2,sort_keys=True))

if __name__ == '__main__':
    main()
