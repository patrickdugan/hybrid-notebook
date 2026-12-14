"""CL-TENSOR-08: exact square-leading-coefficient integer factorization controls.
Python 3.10+, standard library. All census counts and cutoffs are integers.
"""
from array import array
from collections import Counter
from functools import lru_cache
from itertools import product
from math import gcd, isqrt
import argparse
import json
import unittest
import parent as base


class Sieve:
    def __init__(self, n):
        self.spf = array('I', range(n+1))
        for p in range(2, isqrt(n)+1):
            if self.spf[p] == p:
                for k in range(p*p, n+1, p):
                    if self.spf[k] == k:
                        self.spf[k] = p

    def factors(self, n):
        out = []
        while n > 1:
            p = self.spf[n]
            e = 0
            while n % p == 0:
                n //= p
                e += 1
            out.append((p,e))
        return out

    @lru_cache(maxsize=65536)
    def roots_one(self, u):
        """All roots of 1 modulo u^2; use multiplicative CRT, including 2-adic lifts."""
        roots,mod = [0],1
        for p,e in self.factors(u):
            q = p**(2*e)
            local = (1,q-1) if p != 2 or e == 1 else (1,q-1,1+q//2,q//2-1)
            inv = pow(mod,-1,q)
            roots = [r+mod*((v-r)*inv % q) for r in roots for v in local]
            mod *= q
        assert mod == u*u
        return tuple(roots)


def configurations(X,p=7):
    A = isqrt((2*X-1)//3)
    for g in range(1,isqrt(A)+1):
        if not base.mu(g):
            continue
        for t in range(1,isqrt(A)//g+1):
            for b in (1,2):
                if b == 1 and (g*t)%2 == 0:
                    continue
                m = g*t*t
                N = b*g**((p-1)//2)*t**p
                Umax = isqrt(g*g*N*N//X)
                yield g,t,b,m,N,Umax


def split(g,t,b,u,w,p=7):
    """Map a raw unit-root witness to its unique ordered integer factorization."""
    N = b*g**((p-1)//2)*t**p
    assert 0 <= w < N and gcd(g*t,u)==1 and (N*N-w*w)%(u*u)==0
    assert b in (1,2) and (b != 2 or u%2==1) and (b != 1 or (g*t)%2==1)
    kappa = 1 if u%2 else 2
    assert (N-w)%kappa == 0 and (N+w)%kappa == 0
    F,G = (N-w)//kappa,(N+w)//kappa
    r,s = 1,1
    for l,e in base.factors(u//kappa):
        a = l**e
        if F%(a*a)==0:
            assert G%l!=0
            r *= a
        else:
            assert G%(a*a)==0 and F%l!=0
            s *= a
    assert r*s == u//kappa and gcd(r,s)==1
    alpha,beta = F//(r*r),G//(s*s)
    assert alpha*beta*u*u == N*N-w*w
    return kappa,alpha,beta,r,s


def join(g,t,b,kappa,alpha,beta,r,s,p=7):
    """Inverse factorization, including exact orientation and 2-adic convention."""
    if min(alpha,beta,r,s)<=0 or gcd(r,s)!=1:
        return None
    if b not in (1,2) or kappa not in (1,2):
        return None
    if b==1 and (g*t)%2==0:
        return None
    u = kappa*r*s
    if (kappa==1)!=(u%2==1) or (b==2 and u%2==0) or gcd(u,g*t)!=1:
        return None
    N = b*g**((p-1)//2)*t**p
    F,G = alpha*r*r,beta*s*s
    if kappa*(F+G)!=2*N or F>G or kappa*(G-F)%2:
        return None
    w = kappa*(G-F)//2
    assert 0<=w<N and gcd(w,u)==1
    assert N*N-w*w==alpha*beta*u*u
    return u,w


def power_floor(X,a,b):
    """floor(X^(a/b)), using integer arithmetic only."""
    lo,hi=0,1
    target=X**a
    while hi**b<=target: hi*=2
    while hi-lo>1:
        mid=(lo+hi)//2
        if mid**b<=target: lo=mid
        else: hi=mid
    return lo


def direct(X,p=7,collect=False):
    configs=list(configurations(X,p))
    sieve=Sieve(max((u for *_,u in configs),default=1))
    out=Counter()
    vals=set()
    for g,t,b,m,N,Umax in configs:
        out['configurations']+=1
        for u in range(1,Umax+1,2 if b==2 else 1):
            if gcd(u,g*t)!=1: continue
            lo,hi=base.interval(X,p,g,b,m,u)
            if lo>hi: continue
            out['nonempty_unit_intervals']+=1
            q=u*u
            factors=sieve.factors(u)
            for root in sieve.roots_one(u):
                res=N*root%q
                first=lo+(res-lo)%q
                for w in range(first,hi+1,q):
                    k,a,c,r,s=split(g,t,b,u,w,p)
                    assert join(g,t,b,k,a,c,r,s,p)==(u,w)
                    assert X<=g*g*a*c<2*X
                    out['raw']+=1
                    if collect:
                        key=(g,t,b,u,w)
                        assert key not in vals
                        vals.add(key)
                    if g==1: out['g1']+=1
                    if g<=2: out['g_le_2']+=1
                    if k==2: out['even_u_normalized']+=1
                    if min(r,s)==1: out['same_side']+=1
                    if min(r,s)**32<=X**5: out['small_factor']+=1
                    if min(a,c)**4<=X: out['small_cofactor']+=1
                    if min(a,c)==1: out['cofactor_one']+=1
                    if min(r,s)**32>X**5 and min(a,c)**4>X:
                        out['both_large_residual']+=1
                    U=u//k
                    if U==1 or len(sieve.factors(U))==1:
                        out['prime_power_normalized']+=1
                        assert min(r,s)==1
                    if (g==1 and b==2 and len(factors)==2 and all(e==1 for l,e in factors)
                        and factors[1][0]<=2*factors[0][0]):
                        out['g1_balanced_semiprime']+=1
                        if min(r,s)>1: out['g1_balanced_opposite']+=1
                        if 4*m*m>=X and 25*m*m<=9*X and all((5*l)**8>=X**5 and (4*l)**8<=X**5 for l,e in factors):
                            out['parent_obstruction_window']+=1
                            if min(r,s)>1: out['parent_window_opposite']+=1
    for key in ('raw','g1','g_le_2','even_u_normalized','same_side','small_factor','small_cofactor','cofactor_one','both_large_residual',
                'prime_power_normalized','g1_balanced_semiprime','g1_balanced_opposite','parent_obstruction_window','parent_window_opposite'):
        out.setdefault(key,0)
    out['union_small']=out['raw']-out['both_large_residual']
    return dict(X=X,p=p,small_factor_cut=power_floor(X,5,32),small_cofactor_cut=isqrt(isqrt(X)),**out),vals


def by_cofactors(X,p=7):
    """Independent enumeration: fix alpha,beta and solve positive binary forms.
    No modular square-root or norm-interval routines are used.
    """
    vals=set()
    representation_counts=Counter()
    for g,t,b,m,N,Umax in configurations(X,p):
        zlo=(X+g*g-1)//(g*g)
        zhi=(2*X-1)//(g*g)
        for k in (1,2):
            if k==2 and b!=1: continue
            C=2*N//k
            for a in range(1,min(zhi,C-1)+1):
                blo=max(1,(zlo+a-1)//a)
                bhi=min(zhi//a,C-a)
                for c in range(blo,bhi+1):
                    # Iterate the variable with the larger coefficient, then test a square.
                    A,B=(a,c) if a>=c else (c,a)
                    for v in range(1,isqrt((C-B)//A)+1):
                        rem=C-A*v*v
                        if rem%B:continue
                        z=isqrt(rem//B)
                        if z*z*B!=rem:continue
                        r,s=(v,z) if a>=c else (z,v)
                        ans=join(g,t,b,k,a,c,r,s,p)
                        if ans is None:continue
                        u,w=ans
                        assert 1<=u<=Umax
                        key=(g,t,b,u,w)
                        assert key not in vals
                        vals.add(key)
                        representation_counts[g,t,b,k,a,c]+=1
                        # Check injection into modular slopes and the uniform root bound separately in tests.
    return vals,representation_counts



def parent_window(X):
    """CL-07 exact balanced-prime obstruction window, tested by two methods.

    The two inverse-square congruences are solved for the cofactors, not the
    norm residue. The independent CRT root enumeration verifies each pair.
    """
    ts=[t for t in range(1,isqrt(isqrt(X))+2) if 4*t**4>=X and 25*t**4<=9*X]
    hi=power_floor(X,5,8)//4
    lo=max(2,hi*4//5-2)
    sieve=Sieve(max(2,hi))
    ps=[l for l in range(lo,hi+1) if (5*l)**8>=X**5 and (4*l)**8<=X**5
        and sieve.spf[l]==l and gcd(l,70)==1]
    pairs=0; instances=0; nonempty=0; raw=0; same=0; opposite=0; hsum=0.0
    for i,r in enumerate(ps):
        for s in ps[i+1:]:
            u=r*s; q=u*u; r2=r*r; s2=s*s
            ri=pow(r2,-1,s2); si=pow(s2,-1,r2)
            root=1+r2*(-2*ri%s2)
            pairs+=1
            for t in ts:
                if gcd(t,u)>1:continue
                instances+=1
                N=2*t**7; C=2*N
                lo,hi=base.interval(X,7,1,2,t*t,u)
                if lo>hi:continue
                nonempty+=1
                hsum+=4*(hi-lo+1)/q
                # At these scales, every coprime sign split has opposite prime factors.
                assert q>C
                expected=set()
                for z in (1,q-1,root,q-root):
                    res=N*z%q
                    for w in range(lo+(res-lo)%q,hi+1,q):
                        assert w not in expected
                        expected.add(w)
                        _,a,b,v1,v2=split(1,t,2,u,w)
                        if min(v1,v2)==1:same+=1
                        else:opposite+=1
                actual=set()
                for v1,v2,inv in ((r,s,ri),(s,r,si)):
                    a=C*inv%(v2*v2)
                    # q>C makes the positive cofactor (if it exists) unique.
                    if not a:continue
                    rem=C-a*v1*v1
                    if rem<=0:continue
                    assert rem%(v2*v2)==0
                    b=rem//(v2*v2)
                    if not X<=a*b<2*X:continue
                    ans=join(1,t,2,1,a,b,v1,v2)
                    if ans is None:continue
                    assert ans[0]==u and ans[1] not in actual
                    actual.add(ans[1])
                assert actual==expected
                raw+=len(actual)
    return dict(X=X,t_count=len(ts),prime_count=len(ps),prime_pairs=pairs,
                unit_instances=instances,nonempty_intervals=nonempty,raw=raw,
                same_side=same,opposite=opposite,horizontal=round(hsum,9))

def local_count(C,Z):
    """Number of positive (a,v) with Z<=a(C-a*v^2)<2Z, independent brute force."""
    return sum(Z<=a*(C-a*v*v)<2*Z for a in range(1,C) for v in range(1,isqrt((C-1)//a)+1))


class Tests(unittest.TestCase):
    def test_square_roots(self):
        sieve=Sieve(220)
        for u in range(1,221):
            q=u*u
            roots=set(sieve.roots_one(u))
            self.assertEqual(roots,{v for v in range(q) if (v*v-1)%q==0})
            self.assertEqual(len(roots),len(sieve.roots_one(u)))
            for N in (1,2,3,11):
                if gcd(N,u)==1 and u<40:
                    self.assertEqual({N*v%q for v in roots},{v for v in range(q) if (v*v-N*N)%q==0})

    def test_bijection(self):
        count=0
        for p,g,t,b in product((3,5,7),(1,2,3,5),(1,2,3),(1,2)):
            if b==1 and g*t%2==0:continue
            N=b*g**((p-1)//2)*t**p
            for u in range(1,min(35,N+1)):
                if gcd(g*t,u)>1 or (b==2 and u%2==0):continue
                # Independent parent roots, including all Hensel branches at 2.
                q=u*u
                for res in base.roots(q,p,g,b,g*t*t):
                    # Test a representative of each residue when the interval is nonempty.
                    for w in set((res,res+q,(N-1)//q*q+res)):
                        if w>=N:continue
                        k,a,c,r,s=split(g,t,b,u,w,p)
                        self.assertEqual(join(g,t,b,k,a,c,r,s,p),(u,w))
                        count+=1
        self.assertGreater(count,1000)

    def test_slope_injection(self):
        cases=0
        for a,b,C in product(range(1,11),range(1,11),range(2,201)):
            h=gcd(a,b)
            if C%h:continue
            Q=C//h
            slopes=set()
            for r in range(1,isqrt((C-1)//a)+1):
                rem=C-a*r*r
                if rem<=0 or rem%b:continue
                s=isqrt(rem//b)
                if b*s*s!=rem or gcd(r*s,C)!=1:continue
                self.assertEqual(gcd(a//h*b//h,Q),1)
                lam=r*pow(s,-1,Q)%Q
                self.assertEqual(((a//h)*lam*lam+(b//h))%Q,0)
                self.assertNotIn(lam,slopes)
                slopes.add(lam);cases+=1
            self.assertLessEqual(len(slopes),4*2**len(base.factors(Q)))
        self.assertGreater(cases,1000)

    def test_character_envelope(self):
        def leg(a,p):
            a%=p
            return 0 if a==0 else (1 if pow(a,(p-1)//2,p)==1 else -1)
        for Q in range(1,101):
            fs=[l for l,e in base.factors(Q) if l%2]
            P=1
            for l in fs:P*=l
            for a in range(1,11):
                vals=[]
                for b in range(P):
                    v=1
                    for l in fs:v*=1+leg(-a*b,l)
                    vals.append(v)
                self.assertEqual(sum(vals),P)
                self.assertGreaterEqual(min(vals),0)
                for b in range(1,min(Q+1,11)):
                    if gcd(a*b,Q)>1:continue
                    roots=sum((a*r*r+b)%Q==0 for r in range(Q))
                    self.assertLessEqual(roots,4*vals[b%P])

    def test_local_count(self):
        for C,Z in product(range(2,101),range(1,51)):
            n=local_count(C,Z)
            # Explicit slack bounds from the two elementary interval counts.
            self.assertLessEqual(n,10*(C/isqrt(Z)+isqrt(Z)+1))
            if C>=4*Z:
                self.assertLessEqual(n,10*(C**(1/3)+Z/(C**0.5)+1))

    def test_independent_census(self):
        for X,p in ((32,3),(32,7),(128,7),(512,7)):
            r,vals=direct(X,p,collect=True)
            other,reps=by_cofactors(X,p)
            self.assertEqual(vals,other)
            self.assertEqual(r['raw'],sum(reps.values()))
            self.assertEqual(r['raw'],r['union_small']+r['both_large_residual'])

    def test_parent_window(self):
        row=parent_window(2**16)
        self.assertGreater(row['unit_instances'],0)
        self.assertEqual(row['same_side'],0)
        self.assertEqual(row['raw'],row['opposite'])

    def test_integer_cutoffs(self):
        for X in range(1,1001):
            for a,b in ((5,32),(1,4),(5,8)):
                r=power_floor(X,a,b)
                self.assertTrue(r**b<=X**a<(r+1)**b)


def receipt(cuts,independent_cuts,parent_cuts):
    rows=[]
    for X in cuts:
        row,vals=direct(X,7,collect=X in independent_cuts)
        if X in independent_cuts:
            other,reps=by_cofactors(X,7)
            assert vals==other
            row['independent_cofactor_replay']=len(other)
            row['max_fixed_cofactor_multiplicity']=max(reps.values(),default=0)
        rows.append(row)
    return dict(scope='relaxed square-leading integer norm fibers; no full class-group asymptotic',windows=rows,parent_windows=[parent_window(X) for X in parent_cuts])


if __name__=='__main__':
    import sys
    if sys.argv[1:2]==['--receipt']:
        parser=argparse.ArgumentParser()
        parser.add_argument('--cuts',nargs='+',type=int,default=[128,512,2048,8192,32768])
        parser.add_argument('--independent-cuts',nargs='*',type=int,default=[128,512,2048])
        parser.add_argument('--parent-cuts',nargs='*',type=int,default=[2**16,2**20,2**24,2**26])
        args=parser.parse_args(sys.argv[2:])
        print(json.dumps(receipt(args.cuts,args.independent_cuts,args.parent_cuts),sort_keys=True,indent=2))
    else:
        unittest.main()
