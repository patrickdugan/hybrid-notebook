"""CL-TENSOR-10: coefficient-prime modulus projections and half-ideal descent.
Python 3.10+ stdlib; GCC C++17 + Boost headers for projection census.
"""
from collections import Counter
from fractions import Fraction as F
from itertools import product
from math import gcd, isqrt, prod
from pathlib import Path
import argparse
import cmath
import json
import hashlib
import subprocess
import sys
import tempfile
import unittest
import parent as base
import arithmetic_parent as ar

HERE = Path(__file__).resolve().parent


def squarefree_kernel(n):
    return prod(l for l, e in base.factors(n) if e % 2)


def ramified_ideal(D, h):
    """HNF of the product of ramified primes over squarefree h | rad(|D|)."""
    assert h >= 1 and base.mu(h) and (-D) % h == 0
    s = D % 2
    q = (s*s-D)//4
    r, m = 0, 1
    for l, _ in base.factors(h):
        v = q % 2 if l == 2 else s * pow(2, -1, l) % l
        assert (v*v-s*v+q) % l == 0
        r += m*((v-r)*pow(m, -1, l) % l)
        m *= l
    assert m == h
    return h, -r % h, 1


def ramified_form(D, h):
    a,b,c = ramified_ideal(D,h)
    assert c == 1
    return ar.reduce_form(a,-2*b-D%2,D)


def principal_ideal(x,y,D):
    s = D%2
    q = (s*s-D)//4
    return ar.hnf([(x,y),(-q*y,x+s*y)])


def square(a,D):
    x,y=a;s=D%2;q=(s*s-D)//4
    return x*x-q*y*y, 2*x*y+s*y*y


def norm(a,D):
    x,y=a;s=D%2;q=(s*s-D)//4
    return x*x+s*x*y+q*y*y


def square_class_in_rad(n,d):
    """Recover the squarefree class of n, assuming supported on ramified primes."""
    assert n>0
    h=1
    for l,_ in base.factors(d):
        e=0
        while n%l==0:
            n//=l;e+=1
        if e%2:h*=l
    assert isqrt(n)**2==n
    return h


def half_root(f,D):
    a,b,_=f;t=isqrt(a)
    assert t>=2 and t*t==a and gcd(a,D)==1
    J=ar.reduce_form(t,b,D)
    assert J[0]==t
    assert ar.imul(ar.ideal(J,D),ar.ideal(J,D),D)==ar.ideal(f,D)
    return J


def descent(f,D,p=7):
    """Recover both ambiguity representatives and certify gamma from the smaller norm."""
    d=-D;J=half_root(f,D);t=J[0];T=t**p
    ident=ar.identity(D)
    assert f!=ident and ar.power(f,p,D)==ident and ar.power(J,2*p,D)==ident
    ambiguity=ar.power(J,p,D)
    hs=[h for h in base.divisors(base.rad(d)) if ramified_form(D,h)==ambiguity]
    assert len(hs)==2 and hs[0]**2<=d
    assert squarefree_kernel(hs[0]*hs[1])==squarefree_kernel(d)
    h=hs[0]
    K=ar.imul(ar.ideal_power(J,p,D),ramified_ideal(D,h),D)
    assert K[0]*K[2]==h*T and K[2]==1
    delta=ar.norm_witness(K,D)
    assert delta is not None and norm(delta,D)==h*T and gcd(delta[1],h*t)==1
    assert principal_ideal(*delta,D)==K
    gx,gy=square(delta,D)
    assert gx%h==gy%h==0
    gamma=gx//h,gy//h
    if gamma[1]<0:gamma=tuple(-v for v in gamma)
    assert gamma[1]>0 and norm(gamma,D)==T*T and gcd(gamma[1],t)==1
    assert principal_ideal(*gamma,D)==ar.ideal_power(f,p,D)
    z=2*gamma[0]+(D%2)*gamma[1]
    assert z*z+d*gamma[1]**2==4*T*T
    trace_h=[]
    for sign in (1,-1):
        n=2*T+sign*z
        v=square_class_in_rad(n,d);k=isqrt(n//v)
        assert v*k*k==n
        assert (gamma[0]+sign*T)%k==gamma[1]%k==0
        w=(gamma[0]+sign*T)//k,gamma[1]//k
        assert norm(w,D)==v*T
        assert square(w,D)==tuple(sign*v*a for a in gamma)
        assert principal_ideal(*w,D)==ar.imul(ar.ideal_power(J,p,D),ramified_ideal(D,v),D)
        trace_h.append(v)
    assert sorted(trace_h)==hs
    assert (h==1)==(ambiguity==ident)
    return dict(D=D,form=list(f),root=list(J),root_order=p if h==1 else 2*p,
                ramified_norms=hs,ambiguity=list(ambiguity),half_generator=list(delta),
                generator=list(gamma),trace_squareclasses=trace_h)


def square_forms(limit):
    """Yield nonnegative-b canonical square-leading forms, plus conjugacy multiplicity."""
    flags=ar.fundamental_flags(limit)
    for t in range(2,isqrt(isqrt(limit//3))+1):
        a=t*t
        for b in range(a+1):
            if gcd(b,t)!=1:continue  # gcd(a,D)=gcd(a,b^2) for primitive a=t^2
            for c in range(a,(limit+b*b)//(4*a)+1):
                d=4*a*c-b*b
                if flags[d]:
                    yield -d,(a,b,c),2 if 0<b<a<c else 1


def field_scan(limit=65535, full_fields=False):
    flags=ar.fundamental_flags(limit)
    rows={}
    for d in range(5,limit+1):
        if flags[d]:
            X=1<<(d.bit_length()-1)
            row=rows.setdefault(X,Counter())
            row['fields']+=1
    witnesses=[]
    for D,f,mult in square_forms(limit):
        X=1<<((-D).bit_length()-1);row=rows[X]
        row['eligible_forms']+=mult
        J=half_root(f,D)
        hit=ar.power(f,7,D)==ar.identity(D)
        # Direct independent half-class powering on a deterministic prefix of the census.
        if -D<=16383:
            assert (ar.power(J,14,D)==ar.identity(D))==hit
            row['independent_root_comparisons']+=mult
        if not hit:continue
        forms=[f]
        if mult==2:forms.append((f[0],-f[1],f[2]))
        for form in forms:
            cert=descent(form,D)
            witnesses.append(cert);row['torsion_forms']+=1
            row['order_'+str(cert['root_order'])]+=1
            h=cert['ramified_norms'][0]
            if h**4<=X:row['small_ambiguity']+=1
            if h>1 and h**4>X:row['large_ambiguity']+=1
            if any(l**4>=X**3 for l,_ in base.factors(-D)):
                row['large_discriminant_prime']+=1
                # |D| < 2X and h <= rad(D)/largest prime.
                assert h<=(-D)//max(l for l,_ in base.factors(-D))
    keys=('fields','eligible_forms','independent_root_comparisons','torsion_forms','order_7','order_14','small_ambiguity','large_ambiguity','large_discriminant_prime')
    certs=sorted(witnesses,key=lambda c:(-c['D'],c['form']))
    digest=hashlib.sha256(json.dumps(certs,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    out=dict(limit=limit,windows=[dict(X=X,**{k:row[k] for k in keys}) for X,row in sorted(rows.items()) if X>=1024],
             all_windows_totals={k:sum(row[k] for row in rows.values()) for k in keys},
             certificate_sha256=digest,certificate_count=len(certs),
             sample_certificates=[next(c for c in certs if c['root_order']==o) for o in (7,14) if any(c['root_order']==o for c in certs)])
    if full_fields:out['certificates']=certs
    return out


def least_seventh_multiple(n):
    return prod(l**((e+6)//7) for l,e in base.factors(n))


def power_digits(n):
    ds=[1]*7
    for l,e in base.factors(n):
        q,r=divmod(e,7);ds[6]*=l**q
        if r:ds[r-1]*=l
    return ds


def convergents(n,d):
    p0,p1,q0,q1=0,1,1,0
    while d:
        a,n,d=n//d,d,n%d
        p0,p1=p1,a*p1+p0;q0,q1=q1,a*q1+q0
        yield p1,q1


def reconstruct(x,d,R,lo=1):
    """All primitive positive slopes r/s in [lo,R]^2 with r=x*s mod d.
    Requires d>2R^2; Legendre's continued-fraction criterion then applies.
    """
    assert d>2*R*R and 0<=x<d
    ans=set()
    for k,s in convergents(x,d):
        if s>R:break
        r=x*s-k*d
        if lo<=r<=R and lo<=s<=R and gcd(r,s)==1:
            ans.add((r,s))
    assert len(ans)<=1
    return ans


def count_mod(ds,tuples):
    return {d:sum((a*r*r+b*s*s)%d==0 for a,b,r,s in tuples) for d in ds}


def conductor_strata(Q,tuples):
    ds=base.divisors(Q);ns=count_mod(ds,tuples)
    P={d:F(base.phi(d)*ns[d],base.phi(Q)) for d in ds}
    D={c:sum((base.mu(c//d)*P[d] for d in base.divisors(c)),F(0)) for c in ds}
    assert sum(D.values())==ns[Q]
    return P,D


def toy_tuples(t,A,R):
    return [(a,b,r,s) for a,b,r,s in product(range(1,A+1),range(1,A+1),range(1,R+1),range(1,R+1))
            if gcd(a*b*r*s,t)==1 and gcd(r,s)==1 and a*r*r<=b*s*s]


def parent_receipt():
    return json.loads((HERE/'balanced_parent_receipt.json').read_text())


def balanced_audit(row,parent):
    X=row['X'];assert row['instances']==parent['instances']
    expected=[w for w in parent['witnesses'] if gcd(w[0],w[1]*w[2])==1]
    assert sorted(row['full_witnesses'])==sorted(expected)
    mean=F(0);prime_mean=F(0);full=prime_full=lower=0
    for r in row['rows']:
        t=r['t'];isprime=base.factors(t)==((t,1),)
        hist=dict(r['nonzero_carries'])
        assert all(3*t<k<5*t and v>0 for k,v in hist.items())
        assert r['lower']==sum(hist.values()) and r['full']==hist.get(4*t,0)
        m=F(r['lower'],t);mean+=m;full+=r['full'];lower+=r['lower']
        if isprime:prime_mean+=m;prime_full+=r['full']
    assert full==len(expected)
    records=row.pop('lower_witnesses')
    assert len(records)==lower and len(set(map(tuple,records)))==lower
    R=isqrt(isqrt(isqrt(X**5)))//4
    histograms=Counter();shift_zero=odd_lift_checks=0
    for t,a,b,r,s,k in records:
        d=t**6;Q=t*d
        assert 4*t**4>=X and 25*t**4<=9*X
        assert all((5*l)**8>=X**5 and (4*l)**8<=X**5 and base.factors(l)==((l,1),) for l in (r,s))
        assert r!=s and gcd(a*b*r*s,t)==1 and X<=a*b<2*X
        assert 0<a*r*r<=b*s*s<4*Q and a*r*r<4*Q
        assert a*r*r+b*s*s==k*d and 3*t<k<5*t
        assert d>2*R*R
        roots=base.roots(d,1,a,1,(-b)%d)
        recon=set().union(*(reconstruct(x,d,R) for x in roots))
        assert (r,s) in recon and 2*len(recon)<=len(roots)
        if base.factors(t)==((t,1),):assert len(recon)==1
        x=r*pow(s,-1,d)%d
        shift=(-k*pow(r*r,-1,t))%t
        assert ((a+d*shift)*r*r+b*s*s)%Q==0
        assert (shift==0)==(k==4*t)
        shift_zero+=shift==0
        if t%2:
            j=(-((a*x*x+b)//d)*pow(2*a*x,-1,t))%t
            j0=(((r-x*s)//d)*pow(s,-1,t))%t
            assert (a*(x+d*j)**2+b)%Q==0
            assert (j==j0)==(k==4*t)
            odd_lift_checks+=1
        histograms[t,k]+=1
    assert shift_zero==full
    assert histograms==Counter({(r['t'],k):v for r in row['rows'] for k,v in r['nonzero_carries']})
    assert [w[:5] for w in records if w[5]==4*w[0]]==row['full_witnesses']
    row.update(lower_witness_sha256=hashlib.sha256(json.dumps(records,separators=(',',':')).encode()).hexdigest(),
               reconstruction_checks=len(records),odd_hensel_digit_checks=odd_lift_checks,
               sample_lower_witnesses=records[:3])
    certs=[descent(tuple(f[1:]),f[0]) for f in parent['actual_signed_forms']]
    # In this finite prime-band census every genuine witness has a nonprincipal half-root.
    assert all(c['root_order']==14 for c in certs)
    row.update(lower_total=lower,full_total=full,projection=str(mean),signed_residual=str(full-mean),
               prime_t_projection=str(prime_mean),prime_t_full=prime_full,prime_t_residual=str(prime_full-prime_mean),
               genuine_forms=len(certs),genuine_half_order_counts=dict(Counter(str(c['root_order']) for c in certs)),
               genuine_min_ramified_norm=min((c['ramified_norms'][0] for c in certs),default=None),
               genuine_certificates=certs)
    return row


class Tests(unittest.TestCase):
    def test_ramified_kernel(self):
        flags=ar.fundamental_flags(1024)
        for d in range(5,1025):
            if not flags[d]:continue
            hs=base.divisors(base.rad(d));forms={h:ramified_form(-d,h) for h in hs}
            assert all(ar.power(f,2,-d)==ar.identity(-d) for f in forms.values())
            for h in hs:
                self.assertEqual([k for k in hs if forms[k]==forms[h]],sorted([h,squarefree_kernel(h*squarefree_kernel(d))]))
    def test_half_descent(self):
        orders=Counter()
        for D,f,_ in square_forms(4095):
            J=half_root(f,D)
            if ar.power(f,7,D)==ar.identity(D):
                c=descent(f,D);orders[c['root_order']]+=1
            else:self.assertNotEqual(ar.power(J,14,D),ar.identity(D))
        self.assertGreater(orders[7],0)
        self.assertGreater(orders[14],0)
    def test_reconstruction(self):
        n=0
        for d,R in ((53,5),(101,7),(225,10),(625,17),(1225,24)):
            expected={}
            for r,s in product(range(1,R+1),repeat=2):
                if gcd(r,s)==1 and gcd(s,d)==1:expected.setdefault(r*pow(s,-1,d)%d,set()).add((r,s))
            for x in range(d):
                self.assertEqual(reconstruct(x,d,R),expected.get(x,set()));n+=1
        self.assertEqual(n,2229)
    def test_spacing(self):
        for d,R in product(range(1,32),range(1,13)):
            slopes={}
            for r,s in product(range(1,R+1),repeat=2):
                if gcd(r,s)==gcd(s,d)==1:
                    slopes.setdefault(r*pow(s,-1,d)%d,[]).append((r,s))
            for pairs in slopes.values():
                pairs.sort(key=lambda z:F(*z))
                self.assertLessEqual(len(pairs),1+R**3//d) # interval [1/R,R], not the balanced annulus
                for (r,s),(x,y) in zip(pairs,pairs[1:]):
                    self.assertGreaterEqual(abs(r*y-x*s),d)
                balanced=[(r,s) for r,s in pairs if 2*r>=R and 2*s>=R]
                self.assertLessEqual(len(balanced),1+2*R*R//d)
    def test_projection_characters(self):
        # Direct character sum in a cyclic unit group, independent of Möbius inversion.
        for Q,gen in ((9,2),(27,2),(25,2),(49,3)):
            phi=base.phi(Q);logs={pow(gen,i,Q):i for i in range(phi)}
            self.assertEqual(len(logs),phi)
            t=base.factors(Q)[0][0];W=toy_tuples(t,5,5);P,D=conductor_strata(Q,W)
            hist=Counter(logs[-a*r*r*pow(b*s*s,-1,Q)%Q] for a,b,r,s in W)
            direct={c:0j for c in D}
            for j in range(phi):
                c=next(d for d in base.divisors(Q) if all(j*e%phi==0 for x,e in logs.items() if x%d==1%d))
                direct[c]+=sum(v*cmath.exp(2j*cmath.pi*j*e/phi) for e,v in hist.items())/phi
            for c in D:self.assertAlmostEqual(direct[c].real,float(D[c]),places=8);self.assertAlmostEqual(direct[c].imag,0,places=8)
            for d in P:self.assertEqual(P[d],sum(D[c] for c in base.divisors(d)))
    def test_shift_and_carry(self):
        for t in (2,3,4,5,6):
            Q=t**3;d=t**2;W=toy_tuples(t,5,6)
            count=0;lower=0
            for a,b,r,s in W:
                successes=sum(((a+d*j)*r*r+b*s*s)%Q==0 for j in range(t))
                self.assertEqual(successes,int((a*r*r+b*s*s)%d==0))
                count+=successes;lower+=int((a*r*r+b*s*s)%d==0)
            self.assertEqual(count,lower)
            self.assertEqual(conductor_strata(Q,W)[0][d],F(lower,t))
    def test_denominator_switch(self):
        for n in range(1,3001):
            ds=power_digits(n);J=least_seventh_multiple(n)
            self.assertEqual(prod(d**i for i,d in enumerate(ds,1)),n)
            self.assertEqual(prod(ds),J)
            self.assertTrue(all(base.mu(d) for d in ds[:-1]))
            self.assertLessEqual(F(J,base.phi(J)),prod(F(d,base.phi(d)) for d in ds))
            for t in (1,2,3,5,7,12,21,31,J,2*J):self.assertEqual(t**7%n==0,t%J==0)
    def test_projection_envelope(self):
        for t in (2,3,4,5,6):
            W=toy_tuples(t,5,7);Q=t**3
            P,D=conductor_strata(Q,W)
            for d in base.divisors(Q):
                # Independent root / Farey envelope; each slope in the ratio interval [1/7,7].
                root_sum=sum(len(base.roots(d,1,a,1,(-b)%d)) for a,b in product(range(1,6),repeat=2) if gcd(a*b,d)==1)
                N=P[d]*base.phi(Q)/base.phi(d)
                self.assertLessEqual(N,root_sum*(1+7**3//d))
            self.assertLessEqual(sum(map(abs,D.values())),sum(P[d] for c in base.divisors(Q) for d in base.divisors(c) if base.mu(c//d)))


def receipt(limit=65535,cuts=(16,20,24,26,28,30),full_fields=False):
    parent={r['X']:r for r in parent_receipt()['windows']}
    with tempfile.TemporaryDirectory() as tmp:
        exe=Path(tmp)/'projection'
        subprocess.run(['g++','-std=c++17','-O3','-Wall','-Wextra','-Werror',str(HERE/'projection.cpp'),'-o',str(exe)],check=True)
        floor_cases=int(subprocess.check_output([str(exe),'--test'],text=True))
        rows=[balanced_audit(json.loads(subprocess.check_output([str(exe),str(k)],text=True)),parent[1<<k]) for k in cuts]
    return dict(scope='unit cofactor balanced-prime model; actual arithmetic half-root audit separately recorded',floor_sum_cases=floor_cases,balanced=rows,fields=field_scan(limit,full_fields))

if __name__=='__main__':
    if sys.argv[1:2]==['--receipt']:
        parser=argparse.ArgumentParser();parser.add_argument('--limit',type=int,default=65535);parser.add_argument('--cuts',type=int,nargs='+',default=[16,20,24,26,28,30]);parser.add_argument('--full-fields',action='store_true');a=parser.parse_args(sys.argv[2:]);print(json.dumps(receipt(a.limit,tuple(a.cuts),a.full_fields),sort_keys=True,indent=2))
    else:unittest.main()
