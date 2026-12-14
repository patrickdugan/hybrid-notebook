"""CL-TENSOR-18: exact dual defect cubic and multi-defect controls.
All arithmetic is exact; no random samples. Reuses authenticated parent tuples.
"""
from collections import Counter
from fractions import Fraction as F
from itertools import combinations, product
from math import gcd, isqrt
from pathlib import Path
import json, sys, unittest
import parent as P
import jet_parent as J
import alignment_parent as L


def divexact(n,d):
    q,r=divmod(n,d); assert r==0,(n,d); return q


def hessian(f):
    a,b,c,d=f
    return b*b-3*a*c,b*c-9*a*d,c*c-3*b*d


def dual_form(D,Pb,Cb,r,s,A,B):
    """H = binomial-weighted integer covector D*ell."""
    (u,v),(w,z)=Pb
    ep=divexact(P.det(*Pb),D); ec=divexact(P.det(*Cb),D)
    H0=(-B*r,-3*B*s,3*A*r,A*s)
    H=tuple(divexact(ep*ec*a,D*D) for a in J.sub(H0,((z,-w),(-v,u))))
    return H


def dual_numerator(H):
    return H[0],divexact(H[1],3),divexact(H[2],3),H[3]


def recover(D,Pb,Cb,H):
    """Invert dual cubic and recover positive physical primitive factors."""
    (u,v),(w,z)=Pb; ec=divexact(P.det(*Cb),D)
    h=tuple(divexact(ec*a,D) for a in J.sub(H,((u,w),(v,z))))
    x,y,m,n=dual_numerator(h)
    r,s=gcd(x,m),gcd(y,n)
    assert r>0 and s>0
    A,B=divexact(m,r),divexact(-x,r)
    assert A>0 and B>0 and gcd(A,B)==gcd(r,s)==1
    assert (x,y,m,n)==(-B*r,-B*s,A*r,A*s)
    return r,s,A,B


def check_dual(D,Pb,Cb,r,s,A,B,carry):
    H=dual_form(D,Pb,Cb,r,s,A,B); ell=dual_numerator(H)
    assert recover(D,Pb,Cb,H)==(r,s,A,B)
    (u,v),(w,z)=Pb
    Q=tuple(divexact(q,D) for q in (B*z*z+A*w*w,-2*(B*z*v+A*w*u),B*v*v+A*u*u))
    assert Q[0]>0 and Q[2]>0 and Q[1]**2-4*Q[0]*Q[2]==-4*A*B
    assert gcd(*Q)==gcd(2,D), (D,Pb,r,s,A,B,Q)
    assert hessian(H)==tuple(9*carry*D*q for q in Q)
    assert gcd(*hessian(H))==9*carry*D*gcd(2,D)
    assert J.disc(H)==108*A*B*carry*carry*D*D
    assert gcd(D,*ell)>0
    return H,ell,Q


def factor(n):
    p=2
    while p*p<=n:
        e=0
        while n%p==0:n//=p;e+=1
        if e:yield p,e
        p+=1
    if n>1:yield n,1


def triple_root_cert(H,p,e):
    """Primitive H with zero Hessian mod p^e (p>=5) is a scalar cube."""
    q=p**e
    assert p>=5 and gcd(p,*H)==1 and all(v%q==0 for v in hessian(H))
    a,b,c,d=H
    if a%p==0:
        a,b,c,d=d,c,b,a
    assert a%p
    l=b*pow(3*a,-1,q)%q
    assert (c-3*a*l*l)%q==0 and (d-a*l**3)%q==0
    return l


def det3(A):
    (a,b,c),(d,e,f),(g,h,i)=A
    return a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g)


def minor_vector(A):
    assert len(A)==3 and all(len(r)==4 for r in A)
    n=tuple((-1)**j*det3([row[:j]+row[j+1:] for row in A]) for j in range(4))
    assert any(n) and all(L.dot(n,row)==0 for row in A)
    g=gcd(*n)
    return tuple(x//g for x in n)


def flatten(R): return tuple(x for col in R for x in col)

def rank_det(w): return w[0]*w[3]-w[1]*w[2]

def rank_covector(p,c):return (-p[0]*c[1],p[0]*c[0],-p[1]*c[1],p[1]*c[0])


def primitive_factors(W):
    """W=(p_i*(-c2,c1)) rows; recover factors up to simultaneous signs."""
    if not any(W) or rank_det(W)!=0 or gcd(*W)!=1:return None
    row=W[:2] if any(W[:2]) else W[2:]
    g=gcd(*row); w=tuple(v//g for v in row)
    idx=0 if w[0] else 1
    p=(divexact(W[idx],w[idx]),divexact(W[idx+2],w[idx]))
    c=(w[1],-w[0])
    assert gcd(*p)==gcd(*c)==1 and rank_covector(p,c)==tuple(W)
    return p,c


def triple_alternate(W,n):
    """Intersection of affine line W+q*n with rank-one cone over Q."""
    a=rank_det(n); b=W[0]*n[3]+W[3]*n[0]-W[1]*n[2]-W[2]*n[1]
    if a==0:return ('line' if b==0 else 'unique'),None
    if b==0:return 'unique',None
    V=tuple(F(w)-F(b,a)*v for w,v in zip(W,n))
    assert rank_det(V)==0 and V!=W
    return 'second',V


def aligned_cert(R,D,p,c):
    assert P.det(c,L.apply(R,p))==0
    e=gcd(*flatten(R));assert e and gcd(e,D)==1
    S=tuple(tuple(v//e for v in col) for col in R)
    d=abs(P.det(*S)); assert d
    sp=L.apply(S,p);j=gcd(*sp)
    assert j and d%j==0 and gcd(j,D)==1
    assert tuple(v//j for v in sp) in (tuple(c),tuple(-v for v in c))


def prepare_chart(D,x,Pb,Cb):
    basis=L.root_lattice(Pb,D)
    maps=[];lams=[]
    for g in basis:
        _,R,lam=L.fR(g,x,D,Pb,Cb)
        maps.append(R);lams.append(lam)
    # Basis is deterministic and independent of the witness.
    return basis,maps,lams


def audit(cut,W):
    counts=Counter();charts={};height_hist=Counter();ratio_hist=Counter();
    for t,a,b,r,s,k in W:
        counts['lower']+=1;full=k==4*t;counts['full']+=full
        if r>s:r,s,a,b=s,r,b,a
        h=gcd(a,b);A,B=a//h,b//h;carry=divexact(k,h);D=t**3
        assert gcd(h,D)==1 and A*r*r+B*s*s==carry*D*D
        x=r*pow(s,-1,D)%D;key=(t,x)
        if key not in charts:
            Pb=P.reduced_basis(x,D);Cb=P.coefficient_basis(x,D)
            wr=min(P.norm(Pb[0]),P.norm(Cb[0]))*4>=D
            charts[key]=(Pb,Cb,prepare_chart(D,x,Pb,Cb) if wr else None)
        Pb,Cb,data=charts[key]
        H,ell,Q=check_dual(D,Pb,Cb,r,s,A,B,carry)
        counts['dual_certificates']+=1
        for l,e in factor(carry):
            if l>=5 and D%l:
                triple_root_cert(H,l,e)
                # Exact Hessian content also excludes an extra prime power.
                assert gcd(*hessian(H))%(l**(e+1))!=0
                counts['good_carry_prime_power_certificates']+=1
        if data is None:continue
        counts['well_rounded']+=1;counts['well_rounded_full']+=full
        basis,maps,lams=data
        p=P.coords((r,s),Pb);c=P.coords((A,B),Cb)
        W0=rank_covector(p,c);assert gcd(*W0)==1
        assert gcd(*p)==gcd(*c)==1 and primitive_factors(W0) in ((p,c),(tuple(-v for v in p),tuple(-v for v in c)))
        defects=[]
        for g,R in zip(basis,maps):
            val=divexact(L.dot(g,ell),D)
            assert P.det(c,L.apply(R,p))==D*val==L.dot(W0,flatten(R))
            defects.append(val)
        assert gcd(*defects)==1
        assert abs(L.det(basis))==D
        # Basis dual reconstruction via Cramer's rule, exact and independent.
        for j in range(4):
            M=[row[:j]+[D*val]+row[j+1:] for row,val in zip(basis,defects)]
            assert L.det(M)==ell[j]*L.det(basis)
        counts['basis_defect_certificates']+=4
        minors=[defects[i]*lams[j]-defects[j]*lams[i] for i,j in combinations(range(4),2)]
        assert gcd(D,*minors)==1
        counts['surjective_joint_maps']+=1
        unit_ratios=[];align_heights=[];unit_nonzero=0
        for i,j in combinations(range(4),2):
            li,lj=defects[i],defects[j];g=gcd(li,lj)
            if not g:
                for a0 in (i,j):
                    if gcd(lams[a0],D)==1:
                        aligned_cert(maps[a0],D,p,c);unit_ratios.append(1);align_heights.append(max(map(abs,basis[a0])))
                continue
            u,v=lj//g,-li//g
            lam=(u*lams[i]+v*lams[j])%D
            gg=tuple(u*a0+v*b0 for a0,b0 in zip(basis[i],basis[j]))
            R=tuple(tuple(u*a0+v*b0 for a0,b0 in zip(ci,cj)) for ci,cj in zip(maps[i],maps[j]))
            assert any(gg) and gcd(u,v)==1 and L.dot(gg,ell)==0
            if gcd(lam,D)!=1:continue
            aligned_cert(R,D,p,c)
            counts['unit_cancellation_certificates']+=1
            unit_nonzero+=int(li!=0 and lj!=0)
            unit_ratios.append(max(abs(u),abs(v)));align_heights.append(max(map(abs,gg)))
        if P.isprime(t):assert unit_ratios
        counts['prime_t']+=P.isprime(t)
        counts['any_unit_pair']+=bool(unit_ratios)
        counts['any_unit_pair_full']+=bool(unit_ratios) and full
        counts['any_nonzero_unit_pair']+=unit_nonzero>0
        counts['any_nonzero_unit_pair_full']+=unit_nonzero>0 and full
        if unit_ratios:
            z=min(unit_ratios);ratio_hist[z]+=1
            for cap in (1,2,4,8):
                counts[f'ratio_le_{cap}']+=z<=cap;counts[f'full_ratio_le_{cap}']+=z<=cap and full
            counts['cancel_height_le_t']+=min(align_heights)<=t
            counts['cancel_height_le_generic']+=min(align_heights)<=L.powcut(t)
        # All four possible triples, fixed independently of the witness.
        maxes=[]
        for idx in combinations(range(4),3):
            rows=[list(flatten(maps[i])) for i in idx];n=minor_vector(rows)
            typ,V=triple_alternate(W0,n);counts['triple_'+typ]+=1
            if typ=='line':
                # A rank-one line has a common row or column direction.
                # Check using W0,n in the corresponding 2x2 matrices.
                assert rank_det(n)==0
                counts['degenerate_triples']+=1
            if V is not None:
                assert all(L.dot(row,V)==L.dot(row,W0) for row in rows)
                if all(v.denominator==1 for v in V):
                    counts['integral_second_candidates']+=1
                    factors=primitive_factors(tuple(int(v) for v in V))
                    if factors:
                        counts['primitive_second_candidates']+=1
                        pp,cc=factors
                        for sign in (1,-1):
                            rr,ss=L.apply(Pb,tuple(sign*x for x in pp));AA,BB=L.apply(Cb,tuple(sign*x for x in cc))
                            if min(rr,ss,AA,BB)>0 and rr!=ss and P.isprime(rr) and P.isprime(ss) and gcd(rr*ss*AA*BB,D)==1 and (AA*rr*rr+BB*ss*ss)%(D*D)==0:
                                counts['positive_modular_prime_second_candidates']+=1
                                break
            maxes.append(max(abs(defects[i]) for i in idx))
        minmax=min(maxes)
        for cap in (1,2,4,8):
            counts[f'triple_defect_le_{cap}']+=minmax<=cap;counts[f'full_triple_defect_le_{cap}']+=minmax<=cap and full
        height_hist[max(max(map(abs,g)) for g in basis)]+=1
    return {'X':1<<cut,'counts':dict(counts),'charts':len(charts),'lower_sha256':P.digest(W),
            'basis_height_hist':dict(sorted(height_hist.items())), 'unit_pair_ratio_hist':dict(sorted(ratio_hist.items()))}


class Tests(unittest.TestCase):
    def test_dual_hessian(self):
        # Direct small chart enumeration; keep only positive genuine congruences.
        cases=0;even=0
        for D in range(2,19):
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                Pb=P.reduced_basis(x,D);Cb=P.coefficient_basis(x,D)
                for r,s in product(range(1,15),repeat=2):
                    if gcd(r,s)!=1 or gcd(s,D)!=1 or (r-x*s)%D:continue
                    for A in range(1,10):
                        if gcd(A,D)!=1:continue
                        B=(-A*r*r*pow(s*s,-1,D*D))%(D*D)
                        if B==0 or gcd(A,B)!=1:continue
                        carry=divexact(A*r*r+B*s*s,D*D)
                        H,ell,Q=check_dual(D,Pb,Cb,r,s,A,B,carry)
                        # Independent evaluation against explicit physical maps.
                        for g in L.root_lattice(Pb,D):
                            _,R,_=L.fR(g,x,D,Pb,Cb)
                            self.assertEqual(L.dot(g,ell),P.det(P.coords((A,B),Cb),L.apply(R,P.coords((r,s),Pb))))
                        cases+=1;even+=D%2==0
        self.assertGreater(cases,500);self.assertGreater(even,100)
    def test_triple_congruence(self):
        for p in (5,7,11):
            for e in (1,2):
                q=p**e
                for l in range(q):
                    for a in (1,2):
                        H=(a,3*a*l,3*a*l*l,a*l**3)
                        self.assertEqual(triple_root_cert(H,p,e),l)
                        self.assertEqual(triple_root_cert(H[::-1],p,e),pow(l,-1,q) if l%p else l)
    def test_rank_one_triples(self):
        # Affine lines in matrix space, exhaustive rank-one candidates in a small box.
        pairs=[(p,c) for p,c in product(product(range(-2,3),repeat=2),repeat=2) if gcd(*p)==gcd(*c)==1]
        vectors=set(rank_covector(*pc) for pc in pairs)
        for rows in ([[1,0,0,0],[0,1,0,0],[0,0,1,0]],[[1,1,0,0],[0,0,1,1],[1,0,1,0]],[[1,0,0,1],[0,1,1,0],[1,1,0,0]]):
            n=minor_vector(rows);groups={}
            for w in vectors:
                groups.setdefault(tuple(L.dot(row,w) for row in rows),set()).add(w)
                f=primitive_factors(w);self.assertEqual(rank_covector(*f),w)
            for group in groups.values():
                w=next(iter(group));typ,V=triple_alternate(w,n)
                if typ!='line':
                    self.assertLessEqual(len(group),2)
                    self.assertTrue(group.issubset({w,V} if V else {w}))
    def test_unit_minors(self):
        # Composite CRT obstruction to selecting one universally unit minor.
        ell=(3,0,4,0);lam=(0,3,0,4)
        minors=[ell[i]*lam[j]-ell[j]*lam[i] for i,j in combinations(range(4),2)]
        self.assertEqual(gcd(6,*minors),1)
        self.assertFalse(any(gcd(6,v)==1 for v in minors))
        # Prime case: exhaustive two-column matrices over small fields.
        for p in (2,3,5):
            for a,b,c,d in product(range(p),repeat=4):
                m=a*d-b*c
                if m%p:
                    g=gcd(a,b);self.assertTrue(g)
                    self.assertNotEqual((b*c-a*d)//g%p,0)

if __name__=='__main__':
    if sys.argv[1:2]==['--receipt']:
        W=J.load_parent();cuts=tuple(map(int,sys.argv[2:])) if len(sys.argv)>2 else J.CUTS
        print(json.dumps({'scope':'restricted balanced arithmetic; generic count open','windows':[audit(k,W[str(k)]) for k in cuts]},sort_keys=True,indent=2))
    else: unittest.main()
