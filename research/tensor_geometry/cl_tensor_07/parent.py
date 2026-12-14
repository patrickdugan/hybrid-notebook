"""CL-TENSOR-05: exact CRT conductor controls; Python 3.10+, stdlib only."""
from collections import Counter
from fractions import Fraction as F
from functools import lru_cache
from itertools import product
from math import gcd, isqrt, fsum, prod
import cmath
import json
import sys
import unittest


@lru_cache(None)
def factors(n):
    out = []
    l = 2
    while l*l <= n:
        e = 0
        while n % l == 0:
            n //= l
            e += 1
        if e:
            out.append((l, e))
        l += 1 if l == 2 else 2
    if n > 1:
        out.append((n, 1))
    return tuple(out)


@lru_cache(None)
def divisors(n):
    return tuple(sorted(prod(l**k for (l, _), k in zip(factors(n), es))
                        for es in product(*(range(e+1) for l,e in factors(n)))))


def phi(n):
    return prod((l-1)*l**(e-1) for l,e in factors(n))


def mu(n):
    fs = factors(n)
    return 0 if any(e>1 for l,e in fs) else (-1)**len(fs)


def rad(n):
    return prod(l for l,e in factors(n))


def curve(q, p, g, b):
    """b=2 (odd y) or b=1 (even y); gcd(b*g,q)=1."""
    if q == 1:
        return {(0,0)}
    assert gcd(b*g,q)==1
    h = pow(g,-1,q)
    return {(h*r*r % q, b*pow(h,(p+1)//2,q)*pow(r,p,q) % q)
            for r in range(q) if gcd(r,q)==1}


def eta(q,d):
    return F(phi(q)*d*d,phi(d)*q*q)


@lru_cache(maxsize=100000)
def roots(d,p,g,b,m):
    if d == 1:
        return (0,)
    if gcd(m,d)>1:
        return ()
    z = b*b*pow(g,-1,d)*pow(m,p,d)%d
    rs, mod = [0], 1
    for l,e in factors(d):
        ls = [r for r in range(1,l) if (r*r-z)%l==0]
        modl = l
        for _ in range(1,e):
            if l==2:
                ls = [r+j*modl for r in ls for j in (0,1) if ((r+j*modl)**2-z)%(2*modl)==0]
            else:
                ls = [r+modl*((z-r*r)//modl*pow(2*r,-1,l)%l) for r in ls]
            modl *= l
        if not ls:
            return ()
        inv = pow(mod,-1,modl)
        rs = [r+mod*((s-r)*inv%modl) for r in rs for s in ls]
        mod *= modl
    return tuple(sorted(rs))


def occup(rs,d,lo,hi):
    return sum((hi-r)//d-(lo-1-r)//d for r in rs)


def interval(X,p,g,b,m,u):
    z = b*b*g*m**p
    low,high = z-2*X*u*u,z-X*u*u
    if high<0:
        return 0,-1
    lo = isqrt(low)//g+1 if low>=0 else 0
    return lo,isqrt(high)//g


def local(q,p,g,b,m,lo,hi):
    """All projected discrepancies and exact nonhorizontal conductor strata."""
    length = max(0,hi-lo+1)
    ds = divisors(q)
    delta, raw, horizontal = {},0,F(0)
    for d in ds:
        rs = roots(d,p,g,b,m)
        n = occup(rs,d,lo,hi) if length else 0
        h = F(len(rs)*length,d)
        delta[d] = eta(q,d)*(n-h)
        if d==q:
            raw,horizontal = n,h
    strata = {c:sum((mu(c//d)*delta[d] for d in divisors(c)),F(0)) for c in ds}
    assert sum(strata.values())==raw-horizontal
    assert sum(abs(z) for c,z in strata.items() if c**3<=q*q) <= sum(
        (F(d,q)*len(roots(d,p,g,b,m)) for c in ds if c**3<=q*q
         for d in divisors(c) if mu(c//d)),F(0))
    return raw,horizontal,strata


def scan(X,p=7):
    A = isqrt((2*X-1)//3)
    sums = {k:[] for k in ('horizontal','low_u_signed','low_u_abs','low_4_3_signed','low_4_3_abs','residual')}
    raw=cases=0
    sectors=Counter()
    for g in range(1,A+1):
        if any(e>1 for l,e in factors(g)):
            continue
        for m in range(1,A//g+1):
            for b in (1,2):
                # b=1: y=2u, require g,m odd. b=2: y=u odd.
                if b==1 and (g*m)%2==0:
                    continue
                U = isqrt(b*b*g*m**p//X)
                for u in range(1,U+1):
                    if gcd(u,g)>1 or (b==2 and u%2==0):
                        continue
                    lo,hi=interval(X,p,g,b,m,u)
                    if lo>hi:
                        continue
                    q=u*u
                    n,h,s=local(q,p,g,b,m,lo,hi)
                    small=[v for c,v in s.items() if c<=u]
                    large=[v for c,v in s.items() if c**3<=u**4]
                    a,bb=sum(small,F(0)),sum(large,F(0))
                    raw+=n;cases+=1
                    sectors['even_y' if b==1 else 'odd_y']+=n
                    if gcd(u,2*p*(p-2))>1:
                        sectors['bad_or_even_base']+=n
                    for k,v in [('horizontal',h),('low_u_signed',a),('low_u_abs',sum(map(abs,small))),
                                ('low_4_3_signed',bb),('low_4_3_abs',sum(map(abs,large))),('residual',n-h-bb)]:
                        sums[k].append(float(v))
    return dict(X=X,p=p,cases=cases,raw=raw,sectors=dict(sectors),
                **{k:round(fsum(v),10) for k,v in sums.items()})


class Tests(unittest.TestCase):
    def test_projection(self):
        for q,p,g,b in [(9,7,1,2),(16,7,3,1),(25,7,2,2),(49,7,1,2),(36,7,5,1),(1,7,1,1)]:
            C=curve(q,p,g,b)
            self.assertEqual(len(C),phi(q))
            for d in divisors(q):
                counts=Counter((m%d,w%d) for m,w in C)
                D=curve(d,p,g,b)
                self.assertEqual(set(counts),D)
                self.assertTrue(all(F(n,(q//d)**2)==eta(q,d) for n in counts.values()))
                for m in range(d):
                    self.assertEqual(set(roots(d,p,g,b,m)),{w for a,w in D if a==m})

    def test_fourier(self):
        # Independent DFT, including exact conductor and horizontal subtraction.
        for q,p,g,b in [(9,7,1,2),(16,7,3,1),(25,7,2,2)]:
            C=curve(q,p,g,b)
            for m,lo,hi in [(1,0,q//2),(2,3,q+3),(q-1,1,2)]:
                n,h,s=local(q,p,g,b,m,lo,hi)
                acc=Counter(); mixed=Counter()
                for k,l in product(range(q),repeat=2):
                    if l==0:
                        continue
                    c=q//gcd(gcd(k,l),q)
                    S=sum(cmath.exp(2j*cmath.pi*(k*a+l*w)/q) for a,w in C)
                    W=sum(cmath.exp(-2j*cmath.pi*(k*m+l*w)/q) for w in range(lo,hi+1))
                    acc[c]+=S*W/q**2
                    if k:
                        mixed[c]+=S*W/q**2
                vd={}
                for d in divisors(q):
                    R=Counter(w for a,w in curve(d,p,g,b))
                    vd[d]=eta(q,d)/d*(sum(n*occup((w,),d,lo,hi) for w,n in R.items())-F((hi-lo+1)*phi(d),d))
                for c,v in s.items():
                    self.assertAlmostEqual(acc[c].real,float(v),places=8)
                    self.assertAlmostEqual(acc[c].imag,0,places=8)
                    v_only=sum(mu(c//d)*vd[d] for d in divisors(c))
                    self.assertAlmostEqual(mixed[c].real,float(v-v_only),places=8)
                    self.assertAlmostEqual(mixed[c].imag,0,places=8)

    def test_vertical_period(self):
        for q,p,g,b in [(9,7,1,2),(16,7,3,1),(25,5,2,2),(125,5,1,2),(49,7,1,2),
                        (343,7,1,2),(121,7,1,2),(36,7,5,1),(169,7,1,2),(1,7,1,1)]:
            C=curve(q,p,g,b)
            R=Counter(w for m,w in C)
            T=gcd(q,p*rad(q))
            self.assertTrue(all(R[w]==R[(w+T)%q] for w in range(q)))
            self.assertEqual(sum(R[w] for w in range(T)),F(T*phi(q),q))
            for lo,hi in [(0,q//2),(3,3+2*q),(q-1,q+3)]:
                delta=F(sum(R[w%q] for w in range(lo,hi+1)),q)-F((hi-lo+1)*phi(q),q*q)
                self.assertLessEqual(abs(delta),F(T,q))

    def test_crt(self):
        for q,p,g,b in [(36,7,5,1),(225,7,1,2),(100,7,3,1)]:
            Ds={d:curve(d,p,g,b) for d in divisors(q)}
            for m,w in product(range(q),repeat=2):
                direct=sum((mu(q//d)*eta(q,d) for d,C in Ds.items() if (m%d,w%d) in C),F(0))
                split=prod(F(int((m%r,w%r) in Ds[r]))-F(int((m%(r//l),w%(r//l)) in Ds[r//l]),l)
                           for l,e in factors(q) for r in (l**e,))
                self.assertEqual(direct,split)
        self.assertNotIn((1,17),curve(225,7,1,2))
        self.assertEqual(sum((mu(225//d)*eta(225,d) for d in divisors(225) if (1%d,17%d) in curve(d,7,1,2)),F(0)),F(1,15))

    def test_support(self):
        # Exact cancellation by top-digit orbit, with one unit coefficient.
        for l,p,a in [(3,7,2),(11,7,2),(13,7,2),(3,7,3),(7,5,2)]:
            q=l**a; step=q//l
            for k,h in [(1,l),(l,1),(0,1),(1,0)]:
                for r in range(step):
                    if gcd(r,l)>1:
                        continue
                    f=lambda x:(k*x*x+2*h*x**p)%q
                    self.assertEqual({(f(r+j*step)-f(r))%q for j in range(l)},set(range(0,q,step)))

    def test_divisor_majorant(self):
        for u in range(1,1001):
            v=sum(abs(mu(c//d))*2**len(factors(d)) for c in divisors(u*u) for d in divisors(c))
            from math import comb
            self.assertEqual(v,prod(8*e for l,e in factors(u)))
            self.assertLessEqual(v,prod(comb(e+7,7) for l,e in factors(u)))

    def test_intervals(self):
        for X,p,g,b,m,u in [(32,7,1,2,3,3),(32,7,1,1,3,3),(128,7,2,2,2,3),(32,3,1,1,3,1)]:
            lo,hi=interval(X,p,g,b,m,u)
            z=b*b*g*m**p
            self.assertEqual(list(range(lo,hi+1)),[w for w in range(isqrt(z)//g+1) if X*u*u<=z-g*g*w*w<2*X*u*u])


def receipt():
    return {'scope':'relaxed norm-fiber model; not a class-group census', 'rows':[scan(X) for X in (32,128,512,1024)]}


if __name__=='__main__':
    if sys.argv[1:]==['--receipt']:
        print(json.dumps(receipt(),indent=2,sort_keys=True))
    else:
        unittest.main()
