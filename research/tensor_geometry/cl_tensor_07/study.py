"""CL-TENSOR-07: exact CRT lift covariances and conditional shift controls."""
from collections import Counter
from fractions import Fraction as F
from itertools import product
from math import gcd, isqrt, prod, fsum
import json
import sys
import unittest
import parent as base


def affine(u,p,g,b,m,w0):
    """Lift w0 mod u to w0+u*t when m is replaced by m+u*s mod u^2."""
    assert u>1 and gcd(2*p*g*b*m*w0,u)==1
    n=b*b*m**p-g*w0*w0
    assert n%u==0
    inv=pow(2*g*w0,-1,u)
    return (n//u*inv%u, b*b*p*m**(p-1)*inv%u)


def digit_interval(u,w0,lo,hi):
    return (lo-w0+u-1)//u,(hi-w0)//u


def conditional(u,p,g,b,m,lo,hi):
    """Raw count at s=0, exact mean and variance over one shared uniform s."""
    if u==1:
        return hi-lo+1,F(hi-lo+1),F(0),0
    roots=base.roots(u,p,g,b,m)
    counts=Counter()
    constant=0
    for w0 in roots:
        beta,alpha=affine(u,p,g,b,m,w0)
        lo_t,hi_t=digit_interval(u,w0,lo,hi)
        n=max(0,hi_t-lo_t+1)
        q,r=divmod(n,u)
        constant+=q
        inv=pow(alpha,-1,u)
        for t in range(lo_t,lo_t+r):
            counts[(t-beta)*inv%u]+=1
    z=F(sum(counts.values()),u)
    return constant+counts[0],constant+z,F(sum(x*x for x in counts.values()),u)-z*z,len(roots)


def conditional_all(u,p,g,b,m,lo,hi):
    """Shift m by 4*u*s, preserving 2-adic root multiplicities. All u."""
    if u==1:
        return hi-lo+1,F(hi-lo+1),F(0),1
    if gcd(m,u)>1:
        return 0,F(0),F(0),0
    h=gcd(4*p,u); v=u//h; d=u*h; q=u*u
    roots=base.roots(d,p,g,b,m)
    if not roots:
        return 0,F(0),F(0),0
    coefficient=4*b*b*p*m**(p-1)
    assert gcd(coefficient,u)==h
    inv=pow(coefficient//h,-1,v) if v>1 else 0
    blocks,r=divmod(hi-lo+1,q)
    constant=blocks*len(roots)
    counts=Counter()
    for w0 in roots:
        first=lo+(w0-lo)%d
        for w in range(first,lo+r,d):
            num=g*w*w-b*b*m**p
            assert num%d==0
            counts[(num//d)*inv%v]+=1
    z=F(sum(counts.values()),v)
    return constant+counts[0],constant+z,F(sum(x*x for x in counts.values()),v)-z*z,len(roots)


def same_pairs(T,d):
    """Number of ordered pairs of positions in a length-T interval equal mod d."""
    q,r=divmod(T,d)
    return d*q*q+2*q*r+r


def full_cov(u,T,x,start=0):
    """Fully centered lift kernel on squarefree u, fixed lower root."""
    assert base.mu(u)!=0 and u>1
    return sum((prod(F(int(t%l==x%l))-F(1,l) for l,e in base.factors(u))
                for t in range(start,start+T)),F(0))


def full_variance(u,T):
    assert base.mu(u)!=0 and u>1
    return F(sum(base.mu(u//d)*(T%d)*(d-T%d) for d in base.divisors(u)),u*u)


def short_cov_singular_squared(a,b,T):
    """Nonzero squared singular values of P_a M P_b for 0<T<min(a,b)."""
    assert 0<T<min(a,b) and gcd(a,b)==1
    return [F(1)]*(T-1)+[F((a-T)*(b-T),a*b)]


def max_coupling(a,b,T,start=0):
    """Sharp uniform-marginal coupling for a short interval; exact rationals."""
    assert 0<T<=min(a,b) and gcd(a,b)==1
    A=[F(1,a)]*a; B=[F(1,b)]*b
    out={}
    for t in range(start,start+T):
        i,j=t%a,t%b
        z=min(A[i],B[j]); A[i]-=z; B[j]-=z
        out[i,j]=z
    rem=sum(A)
    assert rem==sum(B)
    if rem:
        for i,x in enumerate(A):
            for j,y in enumerate(B):
                if x and y:
                    out[i,j]=out.get((i,j),F(0))+x*y/rem
    return out


def scan(X,p=7):
    A=isqrt((2*X-1)//3)
    sectors={}
    for g in range(1,A+1):
        if base.mu(g)==0: continue
        for m in range(1,A//g+1):
            for b in (1,2):
                if b==1 and g*m%2==0: continue
                for u in range(1,isqrt(b*b*g*m**p//X)+1):
                    if gcd(g,u)>1 or (b==2 and u%2==0): continue
                    lo,hi=base.interval(X,p,g,b,m,u)
                    if lo>hi: continue
                    n,mean,var,R=conditional_all(u,p,g,b,m,lo,hi)
                    # Independent direct lift / original congruence.
                    exact=base.occup(base.roots(u*u,p,g,b,m),u*u,lo,hi)
                    assert n==exact
                    H=F(R*(hi-lo+1),u*u)
                    h=gcd(4*p,u); d=u*h
                    assert mean==F(h*base.occup(base.roots(d,p,g,b,m),d,lo,hi),u)
                    assert abs(mean-H)<=F(h*R,u)
                    assert R==len(base.roots(u*u,p,g,b,m))
                    good=u>1 and gcd(g*m*2*p,u)==1
                    if good: assert (n,mean,var,R)==conditional(u,p,g,b,m,lo,hi)
                    assert var<=R*mean
                    fac=base.factors(u)
                    labels=['all_u']
                    if good: labels.append('all_good_odd_u')
                    if u%2==0: labels.append('even_u')
                    if u%p==0: labels.append('p_divides_u')
                    if g*u>isqrt(X): labels.append('long_gu')
                    if len(fac)==1 and fac[0][1]==1: labels.append('prime_u')
                    if good and len(fac)==2 and all(e==1 for l,e in fac):
                        labels.append('semiprime_u')
                        if fac[1][0]<=2*fac[0][0]: labels.append('balanced_semiprime_u')
                    for key in labels:
                        s=sectors.setdefault(key,dict(instances=0,raw=0,lower_roots=0,mean=[],variance=[],horizontal=[]))
                        s['instances']+=1;s['raw']+=n;s['lower_roots']+=R
                        s['mean'].append(float(mean));s['variance'].append(float(var));s['horizontal'].append(float(H))
    return dict(X=X,p=p,sectors={key:{k:round(fsum(v),10) if isinstance(v,list) else v for k,v in s.items()} for key,s in sorted(sectors.items())})


class Tests(unittest.TestCase):
    def test_affine(self):
        cases=0
        for u,p,g,b in [(3,7,1,2),(9,7,2,1),(15,7,1,2),(25,7,2,1),(35,11,3,2),(45,7,2,1)]:
            for m in range(1,u):
                if gcd(m,u)>1:continue
                rs=base.roots(u,p,g,b,m)
                for s in range(u):
                    lifts=[]
                    for w0 in rs:
                        beta,alpha=affine(u,p,g,b,m,w0)
                        self.assertEqual(gcd(alpha,u),1)
                        lifts.append(w0+u*((beta+alpha*s)%u))
                    self.assertEqual(sorted(lifts),list(base.roots(u*u,p,g,b,m+u*s)))
                    cases+=1
        self.assertGreater(cases,2000)

    def test_conditional(self):
        for u,p,g,b in [(3,7,1,2),(9,7,2,1),(15,7,1,2),(25,7,2,1),(33,7,2,2)]:
            for m in range(1,min(u,12)):
                if gcd(m,u)>1:continue
                for lo,hi in [(0,2*u),(u-2,3*u+5),(3,2*u*u+4),(0,0)]:
                    vals=[base.occup(base.roots(u*u,p,g,b,m+u*s),u*u,lo,hi) for s in range(u)]
                    n,z,v,R=conditional(u,p,g,b,m,lo,hi)
                    self.assertEqual(n,vals[0]);self.assertEqual(z,F(sum(vals),u))
                    self.assertEqual(v,F(sum(t*t for t in vals),u)-z*z)
                    self.assertLessEqual(v,R*z)

    def test_conditional_all(self):
        for u,p,g,b in [(1,7,1,1),(2,7,1,1),(4,7,3,1),(8,7,1,1),(12,7,1,1),
                         (14,7,3,1),(16,7,1,1),(21,7,2,2),(28,7,3,1),(35,7,1,2),(49,7,1,2)]:
            for m in range(1,min(15,u+1)):
                for lo,hi in [(0,0),(3,3+u),(0,u*u-1),(3,3+2*u*u+7)]:
                    v=u//gcd(4*p,u)
                    vals=[base.occup(base.roots(u*u,p,g,b,m+4*u*s),u*u,lo,hi) for s in range(v)]
                    n,z,var,R=conditional_all(u,p,g,b,m,lo,hi)
                    self.assertEqual(n,vals[0]);self.assertEqual(z,F(sum(vals),v))
                    self.assertEqual(var,F(sum(x*x for x in vals),v)-z*z)
                    self.assertEqual(R,len(base.roots(u*u,p,g,b,m)))
                    self.assertLessEqual(var,R*z)

    def test_kernel_variance(self):
        for u in (3,5,6,15,21,30,35):
            for T in (0,1,2,3,u//2,u-1,u,u+2,2*u+3):
                v=[full_cov(u,T,x,3) for x in range(u)]
                self.assertEqual(sum(v),0)
                self.assertEqual(sum(x*x for x in v)/u,full_variance(u,T))
                self.assertLessEqual(full_variance(u,T),F(T%u,u))
                if T<=min(l for l,e in base.factors(u)):
                    self.assertEqual(full_variance(u,T),F(T*base.phi(u)+T*(T-1)*base.mu(u),u*u))

    def test_singular(self):
        # Check trace moments and the predicted nonzero spectrum by exact matrix arithmetic.
        for a,b in ((3,5),(5,7),(7,11),(5,12)):
            for T in range(1,min(a,b)):
                C=[[sum((F(int(t%a==i))-F(1,a))*(F(int(t%b==j))-F(1,b)) for t in range(T)) for j in range(b)] for i in range(a)]
                G=[[sum(C[i][k]*C[j][k] for k in range(b)) for j in range(a)] for i in range(a)]
                ev=short_cov_singular_squared(a,b,T)
                self.assertEqual(sum(G[i][i] for i in range(a)),sum(ev))
                self.assertEqual(sum(x*x for row in G for x in row),sum(e*e for e in ev))
                # G(G-I)(G-lambda I)=0, proving the asserted spectrum with traces.
                lam=ev[-1]
                def mul(A,B):
                    return [[sum(A[i][k]*B[k][j] for k in range(a)) for j in range(a)] for i in range(a)]
                shifted=lambda z:[[G[i][j]-z*int(i==j) for j in range(a)] for i in range(a)]
                self.assertFalse(any(x for row in mul(mul(G,shifted(1)),shifted(lam)) for x in row))
                self.assertEqual(sum(x*x for row in C for x in row)/ (a*b),full_variance(a*b,T) if base.mu(a*b)!=0 and len(base.factors(a*b))==2 else sum(ev)/(a*b))

    def test_coupling(self):
        for a,b in ((3,5),(5,7),(7,11),(5,12)):
            for T in range(1,min(a,b)+1):
                for start in (0,2,a*b-2):
                    P=max_coupling(a,b,T,start)
                    self.assertTrue(all(v>=0 for v in P.values()))
                    self.assertEqual([sum((P.get((i,j),0) for j in range(b))) for i in range(a)],[F(1,a)]*a)
                    self.assertEqual([sum((P.get((i,j),0) for i in range(a))) for j in range(b)],[F(1,b)]*b)
                    self.assertEqual(sum(P[t%a,t%b] for t in range(start,start+T)),F(T,max(a,b)))

    def test_scan(self):
        r=scan(32)
        self.assertIn('all_u',r['sectors'])
        self.assertEqual((r['sectors']['all_u']['instances'],r['sectors']['all_u']['raw']),(39,2))
        self.assertGreater(r['sectors']['all_good_odd_u']['instances'],0)


def receipt(cuts=(32,128,512,1024,2048)):
    return {'scope':'all-u conditional top-digit shift model; actual arithmetic phase is s=0',
            'short_couplings':[dict(a=a,b=b,T=T,independent=str(F(T,a*b)),max_coupled=str(F(T,max(a,b))),
                                   variance=str(full_variance(a*b,T)),singular_squared=list(map(str,short_cov_singular_squared(a,b,T))))
                               for a,b,T in [(3,5,2),(11,13,5),(101,103,50)]],
            'windows':[scan(X) for X in cuts]}

if __name__=='__main__':
    if sys.argv[1:2]==['--receipt']:
        print(json.dumps(receipt(tuple(map(int,sys.argv[2:])) if len(sys.argv)>2 else (32,128,512,1024,2048)),indent=2,sort_keys=True))
    else:
        unittest.main()
