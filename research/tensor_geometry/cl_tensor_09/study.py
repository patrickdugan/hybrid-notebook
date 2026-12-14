"""CL-TENSOR-09: exact divisor switches, common-content tails and balanced census.
Python 3.10+ stdlib; C++17 compiler with Boost.Multiprecision headers for census.
"""
from collections import Counter
from fractions import Fraction
from itertools import product
from math import gcd, isqrt, prod
from pathlib import Path
import json
import subprocess
import sys
import tempfile
import unittest
import parent as base
import parent_square as sq
import arithmetic_parent as ar


def least_power_multiple(h, p=7):
    return prod(l**((e+p-1)//p) for l,e in base.factors(h))


def power_digits(h,p=7):
    """h=prod d_i^i, j_p(h)=prod d_i, first p-1 d_i squarefree."""
    d=[1]*p
    for l,e in base.factors(h):
        a,r=divmod(e,p)
        d[p-1]*=l**a
        if r: d[r-1]*=l
    return d


def slope_recover(t,alpha,v,j,primes):
    """Recover all (t,alpha,beta,r,s,v,n,j) with 0<n<s and unit denominator.
    The loop over candidate prime divisors is for finite testing, not the analytic bound.
    """
    C=4*t**7
    N=v*v*C-alpha*j*j
    if not N: return set()
    out=set()
    for s in primes:
        if gcd(2*alpha*v*j,s)!=1 or N%s: continue
        n=(N//s)*pow(2*alpha*j,-1,s)%s
        if not n or (n*s+j)%v: continue
        r=(n*s+j)//v
        if r not in primes or r==s or gcd(r*s,t)!=1: continue
        rem=C-alpha*r*r
        if rem<=0 or rem%(s*s): continue
        beta=rem//(s*s)
        out.add((t,alpha,beta,r,s,v,n,j))
    return out


def cofactor_recover(t,s,v,j,alphas,primes,ratio_bound):
    """Recover all tuples with v*beta-n*alpha=j and 1<=n<=ratio_bound*v."""
    N=4*v*t**7-j*s*s
    out=set()
    if N<=0:return out
    for alpha in alphas:
        if N%alpha:continue
        d=gcd(alpha,v)
        if j%d:continue
        mod=v//d
        n0=((-j//d)*pow(alpha//d,-1,mod))%mod if mod>1 else 0
        for n in range(n0 or mod,ratio_bound*v+1,mod):
            beta=(n*alpha+j)//v
            if beta<=0:continue
            num=N//alpha-n*s*s
            if num<=0 or num%v:continue
            r=isqrt(num//v)
            if v*r*r!=num or r not in primes or r==s or gcd(r*s,t)!=1:continue
            assert alpha*r*r+beta*s*s==4*t**7
            out.add((t,alpha,beta,r,s,v,n,j))
    return out


def brute(ts,alphas,primes):
    for t,a,r,s in product(ts,alphas,primes,primes):
        if r==s or gcd(r*s,t)!=1:continue
        n=4*t**7-a*r*r
        if n>0 and n%(s*s)==0:
            yield t,a,n//(s*s),r,s


def min_defect(x,y,B):
    """Minimum v*|v*x-n*y| over positive n and 1<=v<=B; exact."""
    return min(v*abs(v*x-max(1,(2*v*x+y)//(2*y))*y) for v in range(1,B+1))


def squarefree(n):
    return all(e==1 for _,e in base.factors(n))


def fundamental_neg(d):
    return (d%4==3 and squarefree(d)) or (d%4==0 and d//4%4 in (1,2) and squarefree(d//4))


def actual_forms(t,alpha,beta,r,s):
    """CL-02 exact sign, fundamental, gcd and reduced form filters, g=1,b=2.
    Returns canonical signed reduced forms; a raw tuple can yield two classes.
    """
    d=alpha*beta;a=t*t;y=r*s;w=2*t**7-alpha*r*r
    if not fundamental_neg(d) or gcd(a,d)!=1 or gcd(a,y)!=1 or a<=1:return set()
    out=set(); parity=(-d)%2
    for z in {w,-w}:
        if (z-parity*y)%2:continue
        x=(z-parity*y)//2
        root=(-x*pow(y,-1,a))%a
        b=2*root-parity
        if b>a:b-=2*a
        if b*b+d<=0 or (b*b+d)%(4*a):continue
        c=(b*b+d)//(4*a)
        if a>c or (a==c and b<0):continue
        assert -a<b<=a and gcd(gcd(a,b),c)==1
        out.add((-d,a,b,c))
    return out


def audit(row):
    X=row['X'];T=sq.power_floor(X,1,4);H=sq.power_floor(X,1,8)
    out=Counter(); forms=set()
    for t,a,b,r,s in row['witnesses']:
        assert 4*t**4>=X and 25*t**4<=9*X
        assert all((5*l)**8>=X**5 and (4*l)**8<=X**5 and tuple(base.factors(l))==((l,1),) for l in (r,s))
        assert a*r*r+b*s*s==4*t**7 and X<=a*b<2*X
        assert sq.join(1,t,2,1,a,b,r,s)==(r*s,2*t**7-a*r*r)
        assert sq.split(1,t,2,r*s,2*t**7-a*r*r)==(1,a,b,r,s)
        assert gcd(r*s,t)==1
        h=gcd(a,b)
        assert 4*t**7%h==0
        if h**8>=X:out['gcd_tail_unnormalized']+=1
        if min_defect(r,s,T)<=T:out['slope_tube_unnormalized']+=1
        if min(min_defect(b,a,H),min_defect(a,b,H))<=H:out['cofactor_tube_unnormalized']+=1
        for c,l in ((a,s),(b,r)):
            if isqrt(c*t)**2==c*t:
                out['square_product']+=1
                assert l*l<4*t**4
        if fundamental_neg(a*b):out['fundamental_product']+=1
        f=actual_forms(t,a,b,r,s)
        if f:out['raw_surviving_actual_filters']+=1
        assert not (forms&f)
        for D,aa,bb,cc in f:
            form=(aa,bb,cc)
            assert ar.power(form,7,D)==ar.identity(D)
        forms.update(f)
    for k in ('gcd_tail_unnormalized','slope_tube_unnormalized','cofactor_tube_unnormalized','square_product','fundamental_product','raw_surviving_actual_filters'):
        out.setdefault(k,0)
    row['diagnostics']=dict(sorted(out.items()))
    row['actual_signed_forms']=[list(f) for f in sorted(forms)]
    return row


class Tests(unittest.TestCase):
    def test_least_power_multiple(self):
        for p in (3,5,7):
            for h in range(1,2001):
                d=power_digits(h,p)
                self.assertEqual(prod(x**(i+1) for i,x in enumerate(d)),h)
                self.assertEqual(prod(d),least_power_multiple(h,p))
                self.assertTrue(all(squarefree(x) for x in d[:-1]))
                for t in range(1,41):
                    self.assertEqual(t**p%h==0,t%prod(d)==0)

    def test_slope_switch(self):
        ts=range(2,7);alphas=range(1,61);ps={11,13,17,19,23,29,31,37,41,43,47};B=4;J=16
        expected=set()
        for t,a,b,r,s in brute(ts,alphas,ps):
            for v in range(1,B+1):
                for n in range(1,s):
                    j=v*r-n*s
                    if 0<abs(j)<=J and gcd(2*a*v*j,s)==1:
                        expected.add((t,a,b,r,s,v,n,j))
        got=set()
        for t,a,v,j in product(ts,alphas,range(1,B+1),range(-J,J+1)):
            if j:got.update(slope_recover(t,a,v,j,ps))
        self.assertGreater(len(expected),100)
        self.assertEqual(got,expected)

    def test_cofactor_switch(self):
        ts=range(2,7);alphas=range(1,61);ps={11,13,17,19,23,29,31,37,41,43,47};B=4;J=12;K=8
        expected=set()
        for t,a,b,r,s in brute(ts,alphas,ps):
            for v in range(1,B+1):
                for n in range(1,K*v+1):
                    j=v*b-n*a
                    if abs(j)<=J:expected.add((t,a,b,r,s,v,n,j))
        got=set()
        for t,s,v,j in product(ts,ps,range(1,B+1),range(-J,J+1)):
            got.update(cofactor_recover(t,s,v,j,alphas,ps,K))
        self.assertGreater(len(expected),100)
        self.assertEqual(got,expected)

    def test_square_product_obstruction(self):
        ts=range(2,8);ps={11,13,17,19,23,29,31,37,41,43,47};n=0
        for t,a,b,r,s in brute(ts,range(1,81),ps):
            for c,l in ((a,s),(b,r)):
                if isqrt(c*t)**2==c*t:
                    n+=1;self.assertLess(l*l,4*t**4)
        self.assertGreater(n,0)

    def test_defect(self):
        for x,y,B in product(range(2,22),range(2,22),range(1,8)):
            expected=min(v*abs(v*x-n*y) for v in range(1,B+1) for n in range(1,B*x+2))
            self.assertEqual(min_defect(x,y,B),expected)

    def test_fundamental(self):
        self.assertEqual([d for d in range(1,40) if fundamental_neg(d)],[3,4,7,8,11,15,19,20,23,24,31,35,39])

    def test_gcd_sum(self):
        for H in range(1,100):
            a=sum(gcd(v,j) for v in range(1,H+1) for j in range(1,H//v+1))
            b=sum(base.phi(d)*sum((H//(d*d))//v for v in range(1,H//(d*d)+1)) for d in range(1,isqrt(H)+1))
            self.assertEqual(a,b)


def receipt(cuts=(16,20,24,26,28,30)):
    with tempfile.TemporaryDirectory() as tmp:
        exe=Path(tmp)/'balanced'
        subprocess.run(['g++','-std=c++17','-O3','-Wall','-Wextra','-Werror',str(Path(__file__).with_name('balanced.cpp')),'-o',str(exe)],check=True)
        rows=[audit(json.loads(subprocess.check_output([str(exe),str(k)],text=True))) for k in cuts]
    return dict(scope='CL-07 balanced-prime relaxed subfamily; exact CL-02 filters separately recorded',windows=rows)

if __name__=='__main__':
    if sys.argv[1:2]==['--receipt']:
        print(json.dumps(receipt(tuple(map(int,sys.argv[2:])) or (16,20,24,26,28,30)),indent=2,sort_keys=True))
    else:unittest.main()
