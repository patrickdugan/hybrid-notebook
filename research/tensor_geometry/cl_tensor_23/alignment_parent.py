"""CL-TENSOR-17: discriminant-weighted roots and exact alignment lattices.
Standard library only. Finite parent tuples are authenticated, not regenerated.
"""
from collections import Counter
from fractions import Fraction as F
from itertools import product
from functools import lru_cache
from math import gcd, isqrt, prod
from pathlib import Path
import hashlib, json, sys, unittest
import jet_parent as J
import parent as P

HERE=Path(__file__).resolve().parent

def valuation(n,p):
    assert n
    n=abs(n);e=0
    while n%p==0:n//=p;e+=1
    return e

def local_bound(g,p,n):
    """Separable homogeneous cubic, content included. Bound # projective roots."""
    c=min(valuation(x,p) for x in g if x)
    delta=valuation(J.disc(g),p)-4*c
    assert delta>=0
    if n<=c:return p**n+p**(n-1)
    m=n-c
    return 3*p**(c+min(m-(m+2)//3,delta//2))

def local_weight(g,p):
    """Exact finite expression for 1+sum_e bound(p^(3e))/p^e."""
    c=min(valuation(x,p) for x in g if x)
    delta=valuation(J.disc(g),p)-4*c
    # beyond this e the exponent min is delta//2, with c<3e.
    E=max(1,c+delta+1)
    return 1+sum((F(local_bound(g,p,3*e),p**e) for e in range(1,E+1)),F(0))+F(3*p**(c+delta//2),p**E*(p-1))

def egcd(a,b):
    x,y,u,v=1,0,0,1
    while b:
        q,a,b=a//b,b,a%b
        x,u=u,x-q*u;y,v=v,y-q*v
    if a<0:return -a,-x,-y
    return a,x,y

def dot(a,b):return sum(x*y for x,y in zip(a,b))
def lin(a,b,u,v):return [u*x+v*y for x,y in zip(a,b)]
def eye(n):return [[int(i==j) for j in range(n)] for i in range(n)]
def scale(a,k):return [k*x for x in a]

def det(a):
    a=[list(map(F,r)) for r in a];v=F(1);n=len(a)
    for i in range(n):
        j=next((j for j in range(i,n) if a[j][i]),None)
        if j is None:return 0
        if j!=i:a[i],a[j]=a[j],a[i];v=-v
        d=a[i][i];v*=d
        for j in range(i+1,n):
            h=a[j][i]/d
            for k in range(i+1,n):a[j][k]-=h*a[i][k]
            a[j][i]=0
    assert v.denominator==1
    return int(v)

def reduce_functional(B,l):
    """Unimodular row operations; return basis with functional (gcd,0,...)."""
    B=[list(a) for a in B];l=list(l)
    for i in range(1,len(l)):
        a,b=l[0],l[i]
        if not b:continue
        d,u,v=egcd(a,b)
        r,s=B[0],B[i]
        B[0],B[i]=lin(r,s,u,v),lin(r,s,-b//d,a//d)
        l[0],l[i]=d,0
    if l[0]<0:B[0]=scale(B[0],-1);l[0]*=-1
    return B,l[0]

def gs(B):
    orth=[];norm=[];mu=[]
    for i,r in enumerate(B):
        v=list(map(F,r));m=[F(0)]*len(B)
        for j,u in enumerate(orth):
            m[j]=dot(r,u)/norm[j];v=lin(v,u,1,-m[j])
        orth.append(v);norm.append(dot(v,v));mu.append(m)
        assert norm[-1]>0
    return mu,norm

def lll(B):
    """Exact rational LLL, dimensions 3 and 4 only."""
    B=[list(r) for r in B];k=1
    mu,norm=gs(B)
    while k<len(B):
        for j in range(k-1,-1,-1):
            q=(2*mu[k][j].numerator+mu[k][j].denominator)//(2*mu[k][j].denominator)
            if q:
                B[k]=lin(B[k],B[j],1,-q)
                mu,norm=gs(B)
        if norm[k]>=(F(3,4)-mu[k][k-1]**2)*norm[k-1]:k+=1
        else:
            B[k],B[k-1]=B[k-1],B[k];mu,norm=gs(B);k=max(1,k-1)
    return B

def enumerate_box(B,H):
    """All nonzero vectors of sup norm <=H, up to sign, exact ellipsoid enumeration."""
    mu,norm=gs(B);n=len(B);dim=len(B[0]);z=[0]*n
    def rec(i,rem):
        if i<0:
            v=tuple(sum(z[j]*B[j][k] for j in range(n)) for k in range(dim))
            if any(v) and max(map(abs,v))<=H and next(x for x in v if x)>0:yield v
            return
        shift=sum((mu[j][i]*z[j] for j in range(i+1,n)),F(0))
        rad=rem/norm[i];m=isqrt(rad.numerator//rad.denominator)+1
        mid=(-shift).__floor__()
        for k in range(mid-m-1,mid+m+2):
            w=norm[i]*(k+shift)**2
            if w<=rem:
                z[i]=k;yield from rec(i-1,rem-w)
    yield from rec(n-1,F(dim*H*H))

def root_lattice(B,D):
    (_,v),(_,z)=B;ev=(z**3,-z*z*v,z*v*v,-v**3)
    U,d=reduce_functional(eye(4),ev);assert d==1
    U[0]=scale(U[0],D)
    L=lll(U)
    assert abs(det(L))==D and all(dot(g,ev)%D==0 for g in L)
    return L

def apply(R,p): # columns
    return tuple(R[0][i]*p[0]+R[1][i]*p[1] for i in range(2))

def fR(g,x,D,B,C):
    f=J.to_jet(tuple(g),x,D,B);assert f is not None
    R,lam=J.check_map(f,x,D,B,C)
    return f,R,lam

def alignment_basis(L,x,D,B,C,p,c):
    vals=[]
    for g in L:
        f,R,lam=fR(g,x,D,B,C)
        n=P.det(c,apply(R,p));assert n%D==0
        vals.append(n//D)
    U,d=reduce_functional(L,vals);assert d==1
    K=lll(U[1:]);assert abs(det([U[0]]+K))==D
    # Cofactors give an exact functional in ambient cubic coordinates, and
    # Gram determinant gives its Euclidean covolume identity.
    cof=[(-1)**j*det([r[:j]+r[j+1:] for r in K]) for j in range(4)]
    n=dot(U[0],cof);assert abs(n)==D
    ell=[F(a,n) for a in cof]
    assert [dot(g,ell) for g in L]==vals
    assert det([[dot(g,g2) for g2 in K] for g in K])==D*D*dot(ell,ell)
    assert gcd(D,*(fR(g,x,D,B,C)[2] for g in K))==1
    return K,ell

def height(g):return max(map(abs,g))
def powcut(t):
    h=isqrt(isqrt(t**3))
    return h+int(h**4<t**3)

def cert_aligned(g,x,D,B,C,p,c):
    f,R,lam=fR(g,x,D,B,C);rp=apply(R,p)
    assert P.det(c,rp)==0
    if gcd(lam,D)!=1:return False,False
    e=gcd(*(v for col in R for v in col));assert gcd(e,D)==1
    R=tuple(tuple(v//e for v in col) for col in R);delta=abs(P.det(*R));assert delta
    rp=apply(R,p);j=gcd(*rp);assert j and delta%j==0
    assert tuple(v//j for v in rp) in (c,tuple(-z for z in c))
    assert gcd(j,D)==1 # the unit digit s remains a unit after a unit scalar lift
    return True,bool(J.disc(g))

def audit(cut,W):
    out=Counter();charts={};maxh=0
    for t,a,b,r,s,k in W:
        out['lower']+=1;out['full']+=k==4*t
        if r>s:r,s,a,b=s,r,b,a
        D=t**3;x=r*pow(s,-1,D)%D;key=(t,x)
        if key not in charts:
            B=P.reduced_basis(x,D);C=P.coefficient_basis(x,D)
            wr=min(P.norm(B[0]),P.norm(C[0]))*4>=D
            if wr:
                L=root_lattice(B,D);H=powcut(t);G=[]
                for g in enumerate_box(L,H):
                    f,R,lam=fR(g,x,D,B,C)
                    if gcd(lam,D)==1:G.append((g,R))
                charts[key]=(B,C,L,H,G)
            else:charts[key]=None
        if charts[key] is None:continue
        B,C,L,H,G=charts[key];full=k==4*t
        p=P.coords((r,s),B);c=P.coords((a,b),C);h=gcd(*c);c=tuple(v//h for v in c)
        assert gcd(*p)==gcd(*c)==1 and gcd(h,D)==1
        maxh=max(maxh,h);K,ell=alignment_basis(L,x,D,B,C,p,c)
        # Generic-scale census is exhaustive in sup norm; direct filter against
        # independent rank-three enumeration at this scale.
        A={g for g,R in G if P.det(c,apply(R,p))==0}
        Ksmall=set();Kunit=set();Ksep=set()
        for g in enumerate_box(K,t):
            unit,sep=cert_aligned(g,x,D,B,C,p,c)
            if unit:
                Kunit.add(g)
                if sep:Ksep.add(g)
                if height(g)<=H:Ksmall.add(g)
        assert A==Ksmall
        flags={'well_rounded':True,'primitive_cofactor':h==1,'prime_t':P.isprime(t),
               'generic_unit':bool(G),'generic_separable':any(J.disc(g) for g,R in G),
               'aligned_generic':bool(A),'aligned_generic_separable':any(J.disc(g) for g in A),
               'aligned_t':bool(Kunit),'aligned_t_separable':bool(Ksep)}
        for name,v in flags.items():out[name]+=int(v);out['full_'+name]+=int(v and full)
    return {'X':1<<cut,'counts':dict(out),'charts':len(charts),'max_cofactor_content':maxh,'lower_sha256':P.digest(W)}

def root_experiment():
    counts=Counter();maxratio=F(0);maxbad=F(0)
    for g in J.forms(2):
        if not J.disc(g):continue
        counts['separable_forms']+=1
        for p in (2,3,5,7,11):
            delta=valuation(J.disc(g),p)
            if delta:
                counts['bad_prime_form_pairs']+=1
                # weight bound: a uniform constant times p^(delta/4)
                w=local_weight(g,p);assert w**4<=24**4*p**delta
                maxbad=max(maxbad,w)
            for n in range(1,4 if p>=7 else 6):
                q=p**n;actual=J.proj_roots(g,[(p,q)]);b=local_bound(g,p,n)
                assert actual<=b;maxratio=max(maxratio,F(actual,b))
                counts['prime_power_checks']+=1
                counts['projective_points_scanned']+=q+q//p
                counts['nonprimitive_checks']+=int(all(x%p==0 for x in g))
    return dict(counts=dict(counts),max_actual_to_bound=str(maxratio),max_bad_weight=str(maxbad))

class Tests(unittest.TestCase):
    def test_roots(self):
        for g in ((1,0,0,-1),(0,1,1,0),(1,2,3,4),(8,0,0,-8),(4,4,0,4),(1,0,-3,1)):
            for p in (2,3,5,7):
                for n in (1,2,3,4):
                    self.assertLessEqual(J.proj_roots(g,[(p,p**n)]),local_bound(g,p,n))
    def test_enumeration(self):
        for B in ([[3,0],[1,2]],[[1,2,1],[3,0,1]],[[1,0,1,2],[0,1,-2,1],[0,0,3,1]],eye(4)):
            B=lll(B)
            for H in (1,2,3):
                actual=set(enumerate_box(B,H));expected=set()
                for z in product(range(-12,13),repeat=len(B)):
                    g=tuple(sum(k*b[i] for k,b in zip(z,B)) for i in range(len(B[0])))
                    if any(g) and height(g)<=H and next(v for v in g if v)>0:expected.add(g)
                self.assertEqual(actual,expected)
    def test_alignment_lattice(self):
        cases=0
        for D in range(2,31):
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                B=P.reduced_basis(x,D);C=P.coefficient_basis(x,D);L=root_lattice(B,D)
                for p in ((1,0),(1,1),(2,1)):
                    r,s=apply(B,p)
                    if gcd(s,D)!=1:continue
                    c=apply(J.coord_matrix((0,1,-2*x,x*x),B,C),p);h=gcd(*c);c=tuple(y//h for y in c)
                    if gcd(h,D)>1:continue
                    K,ell=alignment_basis(L,x,D,B,C,p,c)
                    F1={g for g in enumerate_box(L,3) if not dot(g,ell)}
                    self.assertEqual(F1,set(enumerate_box(K,3)));cases+=1
        self.assertGreater(cases,300)
    def test_exact_alignment_divisor(self):
        cases=0
        for a,b,c,d in product(range(-3,4),repeat=4):
            D=abs(a*d-b*c)
            if not D or gcd(a,b,c,d)!=1:continue
            for m,n in product(range(-4,5),repeat=2):
                if gcd(m,n)!=1:continue
                z=(a*m+b*n,c*m+d*n);j=gcd(*z)
                self.assertEqual(D%j,0);cases+=1
        self.assertGreater(cases,50000)

def merge_shards(cut,W,shards):
    # Each shard is a disjoint interval of t, so chart counts add exactly.
    counts=Counter();charts=0;maxh=0;covered=[]
    for item in shards:
        a,b=item['t_range'];part=[w for w in W if a<=w[0]<=b]
        r=item['window'];assert r['lower_sha256']==P.digest(part) and r['X']==1<<cut
        covered.extend(part);counts.update(r['counts']);charts+=r['charts'];maxh=max(maxh,r['max_cofactor_content'])
    assert sorted(covered)==W
    return dict(X=1<<cut,counts=dict(counts),charts=charts,max_cofactor_content=maxh,lower_sha256=P.digest(W))

if __name__=='__main__':
    if sys.argv[1:2]==['--shard']:
        k,a,b=map(int,sys.argv[2:]);W=J.load_parent()[str(k)];part=[w for w in W if a<=w[0]<=b]
        print(json.dumps(dict(t_range=[a,b],window=audit(k,part)),sort_keys=True,indent=2))
    elif sys.argv[1:2]==['--merge']:
        k=int(sys.argv[2]);W=J.load_parent()[str(k)]
        print(json.dumps(merge_shards(k,W,[json.loads(Path(f).read_text()) for f in sys.argv[3:]]),sort_keys=True,indent=2))
    elif sys.argv[1:2]==['--receipt']:
        W=J.load_parent();cuts=tuple(map(int,sys.argv[2:])) if len(sys.argv)>2 else J.CUTS
        print(json.dumps({'scope':'restricted balanced arithmetic, generic count open','root_experiment':root_experiment(),
                          'windows':[audit(k,W[str(k)]) for k in cuts]},sort_keys=True,indent=2))
    else:unittest.main()
