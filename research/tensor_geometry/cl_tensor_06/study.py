"""CL-TENSOR-06 exact denominator-envelope and sparse-conductor controls."""
from collections import Counter
from fractions import Fraction as F
from functools import lru_cache
from math import gcd, isqrt, log, fsum, prod
from pathlib import Path
import json
import sys
import unittest

# The bundle includes the exact parent source. In the repository use its sibling.
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE if (HERE/'parent.py').exists() else HERE.parent/'cl_tensor_05'))
if (HERE/'parent.py').exists():
    import parent as base
else:
    # Avoid importing this study.py a second time when launched as __main__.
    import importlib.util
    spec = importlib.util.spec_from_file_location('cl05', HERE.parent/'cl_tensor_05'/'study.py')
    base = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(base)


@lru_cache(None)
def ab(c):
    """Unique c=a*b^2, a squarefree; least u with c|u^2 is a*b."""
    a = prod(l for l,e in base.factors(c) if e%2)
    b = isqrt(c//a)
    return a,b


def hroot(c):
    a,b = ab(c)
    return a*b


def coeff_direct(H):
    """Coefficient of each odd squarefree character in the relaxed envelope."""
    out = Counter()
    for c in range(1,H+1):
        for d in base.divisors(c):
            if not base.mu(c//d):
                continue
            for h in base.divisors(base.rad(d)):
                if h%2:
                    out[h] += F(d,hroot(c))
    return dict(out)


def coeff_factored(H):
    out = Counter()
    for a in range(1,H+1):
        if not base.mu(a):
            continue
        for b in range(1,isqrt(H//a)+1):
            d=a*b*b
            for t1 in base.divisors(a):
                for t2 in range(1,H//(d*t1)+1):
                    if not base.mu(t2) or gcd(t2,a)!=1:
                        continue
                    for h in base.divisors(base.rad(a*b)):
                        if h%2:
                            out[h] += F(b,t2)
    return dict(out)


def bare(U,H):
    return sum((F(c,u*u) for u in range(U,2*U) for c in base.divisors(u*u) if c<=H),F(0))


def cube_part(u,k=3):
    return prod(l**e for l,e in base.factors(u) if e>=k)


def full_represent(u,k):
    """Canonical k-full representation a0^k * a1^(k+1) * ... ."""
    a=[1]*k
    for l,e in base.factors(u):
        if e<k:
            raise ValueError('not k-full')
        q,r=divmod(e,k)
        if r:
            a[r]*=l
            q-=1
        a[0]*=l**q
    return a


def power_cut(u):
    h=int(u**1.4)
    while (h+1)**5<=u**7:
        h+=1
    while h**5>u**7:
        h-=1
    return h


def cut(u):
    # Floating cutoff used for finite diagnostics only. Test exact conductors
    # against the unnormalized power separately using integer inequalities.
    return max(u,int(u**1.4/log(2*u)))


def scan(X):
    A=isqrt((2*X-1)//3)
    acc={k:[] for k in ('horizontal','old_signed','old_abs','new_signed','new_abs','unnorm_abs','new_residual','cubetail_abs')}
    raw=cases=extra_cases=cube_cases=cube_raw=0
    for g in range(1,A+1):
        if not base.mu(g):
            continue
        for m in range(1,A//g+1):
            for b in (1,2):
                if b==1 and g*m%2==0:
                    continue
                for u in range(1,isqrt(b*b*g*m**7//X)+1):
                    if gcd(g,u)>1 or (b==2 and u%2==0):
                        continue
                    lo,hi=base.interval(X,7,g,b,m,u)
                    if lo>hi:
                        continue
                    n,z,s=base.local(u*u,7,g,b,m,lo,hi)
                    old=[v for c,v in s.items() if c<=u]
                    new=[v for c,v in s.items() if c<=cut(u)]
                    unnorm=[v for c,v in s.items() if c**5<=u**7]
                    a0,a1=sum(old,F(0)),sum(new,F(0))
                    assert sum(s.values())==n-z
                    assert len(old)<=len(new)
                    raw+=n;cases+=1;extra_cases+=len(new)-len(old)
                    vals={'horizontal':z,'old_signed':a0,'old_abs':sum(map(abs,old)),
                          'new_signed':a1,'new_abs':sum(map(abs,new)),
                          'unnorm_abs':sum(map(abs,unnorm)),'new_residual':n-z-a1}
                    if cube_part(u)**20>=u**19:
                        cube_cases+=1;cube_raw+=n
                        vals['cubetail_abs']=sum(map(abs,s.values()))
                    for k,v in vals.items():
                        acc[k].append(float(v))
    return dict(X=X,cases=cases,raw=raw,extra_strata=extra_cases,cube_tail_cases=cube_cases,cube_tail_raw=cube_raw,
                **{k:round(fsum(v),10) for k,v in acc.items()})


class Tests(unittest.TestCase):
    def test_least_square_multiple(self):
        for c in range(1,2001):
            a,b=ab(c)
            self.assertEqual(c,a*b*b)
            self.assertNotEqual(base.mu(a),0)
            h=hroot(c)
            self.assertEqual(h*h%c,0)
            for u in range(1,min(101,h+2)):
                self.assertEqual(u*u%c==0,u%h==0)

    def test_coefficients(self):
        for H in (1,2,7,20,50,100,300,1000):
            self.assertEqual(coeff_direct(H),coeff_factored(H))

    def test_dyadic_envelope(self):
        for U,H in ((1,1),(4,7),(8,16),(32,40),(60,150)):
            actual=Counter()
            for u in range(U,2*U):
                for c in base.divisors(u*u):
                    if c>H:
                        continue
                    for d in base.divisors(c):
                        if base.mu(c//d):
                            for h in base.divisors(base.rad(d)):
                                if h%2:
                                    actual[h]+=F(d,u*u)
            coeff=coeff_direct(H)
            self.assertTrue(all(v<=F(2,U)*coeff[h] for h,v in actual.items()))

    def test_root_majorant(self):
        def leg(m,l):
            if m%l==0:
                return 0
            return 1 if pow(m%l,(l-1)//2,l)==1 else -1
        for g,b in ((1,2),(3,1),(5,2)):
            for d in range(1,101):
                if gcd(b*g,d)>1:
                    continue
                for m in range(1,26):
                    B=prod(1+leg(g*m,l) for l,e in base.factors(d) if l%2)
                    self.assertLessEqual(len(base.roots(d,7,g,b,m)),4*B)

    def test_full_parts(self):
        for u in range(1,3001):
            for k in (2,3,4,5):
                v=cube_part(u,k)
                self.assertEqual(u%v,0)
                self.assertEqual(gcd(v,u//v),1)
                self.assertTrue(all(e>=k for l,e in base.factors(v)))
                a=full_represent(v,k)
                self.assertEqual(prod(x**(k+i) for i,x in enumerate(a)),v)
                self.assertTrue(all(base.mu(x) for x in a[1:]))

    def test_power_cut(self):
        for u in range(1,10001):
            h=power_cut(u)
            self.assertTrue(h**5<=u**7<(h+1)**5)

    def test_small_scan(self):
        r=scan(32)
        self.assertEqual((r['cases'],r['raw']),(39,2))
        self.assertGreaterEqual(r['new_abs'],r['old_abs'])


def receipt():
    rows=[]
    for U in (64,256,1024,4096):
        H=power_cut(U)
        v=bare(U,H)
        rows.append(dict(U=U,H=H,bare=float(v),normalized=round(float(v)*U/H,10)))
    return {'scope':'finite relaxed model; no asymptotic class-group result',
            'envelope':rows,'windows':[scan(X) for X in (32,128,512,1024)]}


if __name__=='__main__':
    if sys.argv[1:]==['--receipt']:
        print(json.dumps(receipt(),indent=2,sort_keys=True))
    else:
        unittest.main()
