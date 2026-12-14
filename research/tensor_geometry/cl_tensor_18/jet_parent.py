"""CL-TENSOR-16: integral cubic jets and bounded-complexity projective charts.
All arithmetic and counts are exact. The parent witness cache is hash authenticated.
"""
from collections import Counter, defaultdict
from itertools import product
from math import gcd, isqrt, prod
from pathlib import Path
import gzip, hashlib, json, sys, unittest
import parent as P

HERE = Path(__file__).resolve().parent
CUTS = (16, 20, 24, 26, 28, 30, 32)
CHART_T = (11, 17, 23, 31, 42, 60)
HEIGHT = 2


def ev(f, x, y):
    a,b,c,d = f
    return ((a*x+b*y)*x+c*y*y)*x+d*y*y*y


def disc(f):
    a,b,c,d = f
    return b*b*c*c-4*a*c**3-4*b**3*d-27*a*a*d*d+18*a*b*c*d


def kind(f):
    assert any(f)
    if disc(f): return 'separable'
    a,b,c,d = f
    if b*b==3*a*c and b*c==9*a*d and c*c==3*b*d:
        return 'triple'
    return 'double'


def separable_type(f):
    """Rational factor test for a separable binary cubic, including infinity."""
    assert disc(f)
    a,b,c,d=f
    if not a: h=(b,c,d)
    elif not d: h=(a,b,c)
    else:
        root=next(((x,y) for y in range(1,abs(a)+1) if a%y==0
                   for x in range(-abs(d),abs(d)+1) if x and d%x==0 and gcd(x,y)==1
                   and ev(f,x,y)==0),None)
        if root is None:return 'irreducible'
        x,y=root; A=a//y; B=(b+x*A)//y; C=(c+x*B)//y
        assert (y*A,y*B-x*A,y*C-x*B,-x*C)==f
        h=(A,B,C)
    delta=h[1]**2-4*h[0]*h[2]
    return 'split' if delta>=0 and isqrt(delta)**2==delta else 'linear_quadratic'


def sub(f, B):
    """Binary cubic substitution by the two columns of B."""
    a,b,c,d = f; (u,v),(w,z) = B
    return (ev(f,u,v),
            3*a*u*u*w+b*(u*u*z+2*u*w*v)+c*(w*v*v+2*u*v*z)+3*d*v*v*z,
            3*a*u*w*w+b*(w*w*v+2*u*w*z)+c*(u*z*z+2*w*v*z)+3*d*v*z*z,
            ev(f,w,z))


def is_jet(f,x,D):
    a,b,c,_=f
    return ev(f,x,1)%(D*D)==0 and (3*a*x*x+2*b*x+c)%D==0


def from_jet(f,x,D,B):
    assert is_jet(f,x,D)
    h=sub(f,B)
    assert all(z%(D*D)==0 for z in h)
    return tuple(z//(D*D) for z in h)


def to_jet(g,x,D,B):
    (u,v),(w,z)=B; ep=P.det(*B)//D
    assert gcd(v,z)==1 and abs(ep)==1
    h=sub(g,((z,-v),(-w,u)))
    assert all(z%D==0 for z in h)==(ev(g,z,-v)%D==0)
    if h[0]%D: return None
    f=tuple(ep*z//D for z in h)
    assert is_jet(f,x,D) and from_jet(f,x,D,B)==g
    assert disc(f)==D*D*disc(g)
    return f


def coord_matrix(f,B,C):
    a,b,c,d=f
    return tuple(P.coords((a*u+b*v,c*u+d*v),C) for u,v in B)


def scalar(f,x,D):
    return (f[0]*x+f[1])%D


def check_map(f,x,D,B,C):
    assert is_jet(f,x,D)
    R=coord_matrix(f,B,C); R0=coord_matrix((0,1,-2*x,x*x),B,C)
    lam=scalar(f,x,D)
    assert all((R[i][j]-lam*R0[i][j])%D==0 for i in range(2) for j in range(2))
    assert (f[0]*f[3]-f[1]*f[2]-2*x*lam*lam)%D==0
    if gcd(lam,D)==1:
        assert f[0]*f[3]!=f[1]*f[2] or D==2
        if D%2==0 and D%8==0: assert (f[0]*f[3]-f[1]*f[2])%4==2
        if D%2==0: assert kind(f)!='triple'
    return R,lam


def forms(B):
    """All nonzero cubics in the coefficient box, up to overall sign."""
    return [f for f in product(range(-B,B+1),repeat=4)
            if any(f) and next(z for z in f if z)>0]


FORMS = [(g,max(map(abs,g)),kind(g)) for g in forms(HEIGHT)]


def prime_powers(n):
    p=2; out=[]
    while p*p<=n:
        d=1
        while n%p==0:n//=p;d*=p
        if d>1:out.append((p,d))
        p+=1
    if n>1:out.append((n,n))
    return out


def key(x,y,pp):
    """CRT projective point over a composite modulus; one chart per local ring."""
    k=[]
    for p,q in pp:
        if y%p:
            k.append((0,x*pow(y,-1,q)%q))
        else:
            assert x%p
            k.append((1,y*pow(x,-1,q)%q))
    return tuple(k)


def proj_roots(g,pp):
    """Independent projective root count by exhaustive local affine charts."""
    n=1
    for p,q in pp:
        n*=sum(ev(g,x,1)%q==0 for x in range(q))+sum(ev(g,1,y)%q==0 for y in range(0,q,p))
    return n


def short_prime(x,D,L):
    """Exact sup-norm short-vector predicate, no primitivity requirement."""
    if L>=D:return True
    return any(min((x*v)%D,(-x*v)%D)<=L for v in range(1,L+1))


def small_lifts(x,D,B,C):
    (u,v),(w,z)=B
    coeff=(z**3%D,-z*z*v%D,z*v*v%D,-v**3%D)
    p,q,r,s=coeff
    for g,h,ty in FORMS:
        a,b,c,d=g
        if (a*p+b*q+c*r+d*s)%D:continue
        f=to_jet(g,x,D,B)
        assert f is not None and kind(f)==ty
        R,lam=check_map(f,x,D,B,C)
        yield g,h,ty,f,R,lam


def census(t):
    D=t**3; pp=prime_powers(D); counts=Counter(); groups=defaultdict(Counter)
    max_f=max_r=0
    for x in range(1,D):
        if gcd(x,D)!=1:continue
        counts['unit_charts']+=1
        B=P.reduced_basis(x,D);C=P.coefficient_basis(x,D)
        if min(P.norm(B[0]),P.norm(C[0]))*4<D:continue
        counts['well_rounded']+=1
        (_,v),(_,z)=B; pk=key(z,-v,pp)
        any_types=set();unit_types=set();mh=0
        for g,h,ty,f,R,lam in small_lifts(x,D,B,C):
            counts['all_lifts']+=1;groups[g][pk]+=1
            any_types.add(ty)
            if gcd(lam,D)==1:
                counts['unit_lifts']+=1;unit_types.add(ty)
                mh=h if not mh else min(mh,h)
                if ty=='separable':unit_types.add(separable_type(g))
                max_f=max(max_f,max(map(abs,f)))
                max_r=max(max_r,max(abs(y) for a in R for y in a))
        counts['any_charts']+=bool(any_types);counts['unit_charts_h2']+=bool(unit_types)
        counts['unit_charts_h1']+=mh==1
        for ty in ('separable','double','triple'):
            counts['any_'+ty]+=ty in any_types;counts['unit_'+ty]+=ty in unit_types
        for ty in ('split','linear_quadratic','irreducible'):counts['unit_'+ty]+=ty in unit_types
    roots_checked=max_mult=0
    for g,bag in groups.items():
        root_n=proj_roots(g,pp);assert len(bag)<=root_n
        for pk in bag:
            assert all((ev(g,y,1) if tag==0 else ev(g,1,y))%q==0 for (tag,y),(_,q) in zip(pk,pp))
        roots_checked+=root_n;max_mult=max(max_mult,max(bag.values()))
    return dict(t=t,counts=dict(counts),forms_with_lifts=len(groups),independent_projective_roots=roots_checked,
                max_charts_per_form_root=max_mult,max_physical_height=max_f,max_coordinate_height=max_r)


def audit(cut,W):
    counts=Counter(); chart_cache={};X=1<<cut
    for t,a,b,r,s,k in W:
        D=t**3;full=k==4*t
        assert a*r*r+b*s*s==k*D*D and X<=a*b<2*X and gcd(a*b*r*s,t)==1
        if r>s:r,s,a,b=s,r,b,a
        x=r*pow(s,-1,D)%D
        if (t,x) not in chart_cache:
            B=P.reduced_basis(x,D);C=P.coefficient_basis(x,D)
            wr=min(P.norm(B[0]),P.norm(C[0]))*4>=D
            lifts=list(small_lifts(x,D,B,C)) if wr else []
            chart_cache[t,x]=(B,C,wr,lifts,short_prime(x,D,t))
        B,C,wr,lifts,sp=chart_cache[t,x]
        p=P.coords((r,s),B);q=P.coords((a,b),C)
        f0=(0,1,-2*x,x*x);g0=from_jet(f0,x,D,B)
        assert to_jet(g0,x,D,B)==f0
        R0,lam=check_map(f0,x,D,B,C);assert lam==1
        assert ev(g0,*p)*D*D==ev(f0,r,s)
        eP,eC=gcd(*B[0]),gcd(*C[0]);assert D%eP==D%eC==0
        old=(eP==1 and max(map(abs,B[0]))<=t) or max(map(abs,C[0]))<=t or t//gcd(eP,t)<=4 or t//gcd(eC,t)<=4
        kinds=set();mh=0
        for g,h,ty,f,R,lam in lifts:
            assert ev(g,*p)*D*D==ev(f,r,s)
            z=tuple(R[0][i]*p[0]+R[1][i]*p[1] for i in range(2))
            assert P.det(q,z)%D==0
            if gcd(lam,D)==1:
                kinds.add(ty);mh=h if not mh else min(mh,h)
        flags={'lower':True,'well_rounded':wr,'short_prime_any':sp,'short_prime_new':sp and not old,
               'old_selected':old,'bounded_any':bool(lifts),'bounded_unit_h2':bool(kinds),
               'bounded_unit_h1':mh==1,'unit_separable':'separable' in kinds,
               'unit_double':'double' in kinds,'unit_triple':'triple' in kinds,
               'new_union':sp or bool(kinds),'new_only':(sp or bool(kinds)) and not old,
               'combined':old or sp or bool(kinds)}
        for z,flag in flags.items():counts[z]+=int(flag);counts['full_'+z]+=int(full and flag)
    return dict(X=X,counts=dict(counts),charts=len(chart_cache),lower_sha256=P.digest(W))


def load_parent():
    E=json.loads((HERE/'parent_expected.json').read_text())
    W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
    for k in CUTS:
        a=W[str(k)];b=E[str(k)];full=[w[:5] for w in a if w[-1]==4*w[0]]
        assert len(a)==b['N6'] and P.digest(a)==b['lower_sha256']
        assert len(full)==b['N7'] and P.digest(full)==b['full_sha256']
    return W


class Tests(unittest.TestCase):
    def test_jet_equivalence(self):
        cases=0
        for D in range(2,51):
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                B=P.reduced_basis(x,D);C=P.coefficient_basis(x,D)
                for A,Bp,c,e in ((1,0,0,0),(0,1,0,0),(0,0,1,0),(0,0,0,1),(2,-3,4,1)):
                    f=sub((A,Bp,D*c,D*D*e),((1,0),(-x,1)))
                    self.assertTrue(is_jet(f,x,D))
                    g=from_jet(f,x,D,B);self.assertEqual(to_jet(g,x,D,B),f)
                    check_map(f,x,D,B,C)
                    for bad in ((f[0],f[1],f[2],f[3]+1),(f[0],f[1],f[2]+1,f[3]-x)):
                        self.assertFalse(is_jet(bad,x,D))
                        self.assertTrue(any(z%(D*D) for z in sub(bad,B)))
                    cases+=1
        self.assertGreater(cases,3800)
    def test_inverse_and_root(self):
        cases=0
        for D in range(2,36):
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                B=P.reduced_basis(x,D);C=P.coefficient_basis(x,D);(_,v),(_,z)=B
                for g in forms(1):
                    f=to_jet(g,x,D,B)
                    self.assertEqual(f is not None,ev(g,z,-v)%D==0)
                    if f is not None:check_map(f,x,D,B,C)
                    cases+=1
        self.assertGreater(cases,14000)
    def test_projective_roots(self):
        gs=((1,0,0,-1),(0,1,-1,0),(1,-3,3,-1),(2,0,0,0),(1,0,-3,2),(0,0,2,2),(1,2,3,4))
        self.assertEqual([separable_type(g) for g in ((0,1,-1,0),(1,0,0,-1),(1,0,1,1))],['split','linear_quadratic','irreducible'])
        self.assertEqual([kind(g) for g in gs],['separable','separable','triple','triple','double','double','separable'])
        for D in range(2,61):
            pp=prime_powers(D);phi=prod(q-q//p for p,q in pp)
            for g in gs:
                n=sum(ev(g,u,v)%D==0 for u in range(D) for v in range(D) if gcd(gcd(u,v),D)==1)
                self.assertEqual(n,phi*proj_roots(g,pp))
                if disc(g):self.assertLessEqual(proj_roots(g,pp),3**len(pp)*disc(g)**2)
    def test_prime_short(self):
        cases=0
        for D in range(2,81):
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                for L in (1,2,3,5,8):
                    n=any((u-x*v)%D==0 for u in range(-L,L+1) for v in range(-L,L+1) if u or v)
                    self.assertEqual(n,short_prime(x,D,L));cases+=1
        self.assertGreater(cases,9000)


def receipt():
    W=load_parent()
    return {'scope':'restricted balanced arithmetic; generic count open','normalized_height':HEIGHT,
            'parent_cache_sha256':hashlib.sha256((HERE/'lower_witnesses.json.gz').read_bytes()).hexdigest(),
            'chart_census':[census(t) for t in CHART_T], 'windows':[audit(k,W[str(k)]) for k in CUTS]}


if __name__=='__main__':
    if sys.argv[1:]==['--receipt']:print(json.dumps(receipt(),sort_keys=True,indent=2))
    else:unittest.main()
