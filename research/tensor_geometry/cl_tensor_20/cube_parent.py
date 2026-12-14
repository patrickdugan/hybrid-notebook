"""CL-TENSOR-19: primitive dual covectors, Hessian norm lattices, cube ideals.
All finite arithmetic is exact. The parent witness cache is authenticated.
"""
from collections import Counter, defaultdict
from itertools import product, combinations
from math import gcd, isqrt
from pathlib import Path
import gzip, json, sys, unittest
import parent as P
import alignment_parent as L
import dual_parent as A

HERE=Path(__file__).resolve().parent

def value(q,v):
    a,b,c=q;x,y=v
    return a*x*x+b*x*y+c*y*y

def discr(q):
    a,b,c=q;return b*b-4*a*c

def minors(e):
    a,b,c,d=e;return b*b-a*c,b*c-a*d,c*c-b*d

def add(x,y):return tuple(a+b for a,b in zip(x,y))
def mulvec(x,k):return tuple(k*a for a in x)

def recurrence_basis(q):
    a,b,c=q
    B,g=L.reduce_functional(L.eye(4),(c,-b,a,0));assert g==1
    B,g=L.reduce_functional(B[1:],[L.dot(v,(0,c,-b,a)) for v in B[1:]])
    assert g==1
    U,V=map(tuple,B[1:]);assert abs(P.det(U[:2],V[:2]))==a*a
    return U,V

def recurrence_ok(q,e):
    a,b,c=q;u,v,w,z=e
    return c*u-b*v+a*w==c*v-b*w+a*z==0

def norm_m(q,e):
    assert recurrence_ok(q,e)
    m=A.divexact(minors(e)[0],q[0]);assert minors(e)==mulvec(q,m)
    assert m>=0 and (m>0)==bool(any(e))
    return m

def norm_form(q,basis):
    u,v=basis
    a,c=norm_m(q,u),norm_m(q,v)
    b=norm_m(q,add(u,v))-a-c
    assert discr((a,b,c))==discr(q)
    return a,b,c

# Exact rank-two ideal arithmetic in the (1,w) basis of the quadratic order.
def imul(x,y,d):
    s=d%2;c=(s*s-d)//4
    a,b=x;u,v=y
    return a*u-c*b*v,a*v+b*u+s*b*v

def iconj(x,d):
    a,b=x;return a+(d%2)*b,-b

def inorm(x,d):
    a,b=x;return a*a+(d%2)*a*b+((d%2)**2-d)//4*b*b

def hnf(vecs):
    vecs=list(vecs);idx=gcd(*(P.det(u,v) for u,v in combinations(vecs,2)))
    assert idx>0
    y=0;x=0
    for u,v in vecs:
        g,l,m=L.egcd(y,v)
        x=l*x+m*u;y=g
    assert y>0 and idx%y==0
    a=idx//y
    return (a,0),(x%a,y)

def iprod(I,J,d):return hnf(imul(x,y,d) for x in I for y in J)
def principal(x,d):return hnf((x,imul(x,(0,1),d)))
def member(x,I):
    a=I[0][0];b,c=I[1]
    return x[1]%c==0 and (x[0]-(x[1]//c)*b)%a==0

def cube_certificate(q,e):
    """Independent ideal multiplication for the exact cube-class relation."""
    a,b,c=q;d=discr(q);m=norm_m(q,e);s=d%2
    assert d<0 and d%4 in (0,1) and gcd(*q)==1 and m>0
    rho=((b-s)//2,1)
    I=hnf(((a,0),rho));Ib=hnf(iconj(x,d) for x in I)
    assert P.det(*I)==a and iprod(I,Ib,d)==((a,0),(0,a))
    I3=iprod(iprod(I,I,d),I,d);Ib3=iprod(iprod(Ib,Ib,d),Ib,d)
    # w0 = a*e1 - e0*(b-sqrt(d))/2
    w0=(a*e[1]-e[0]*((b+s)//2),e[0])
    assert member(w0,Ib3) and inorm(w0,d)==m*a**3
    # Tr(w0/sqrt(d) * (rho/a)^i) = e_i. For x+y*w, Tr((x+y*w)/sqrt(d))=y.
    cur=w0
    for i in range(4):
        assert cur[1]==a**i*e[i]
        cur=imul(cur,rho,d)
    J=hnf(tuple(A.divexact(z,a**3) for z in imul(w0,x,d)) for x in I3)
    assert P.det(*J)==m and iprod(J,Ib3,d)==principal(w0,d)
    assert iprod(J,hnf(iconj(x,d) for x in J),d)==((m,0),(0,m))
    # Principal-rational divisibility agrees with primitiveness of the covector.
    assert (gcd(*(v for x in J for v in x))==1)==(gcd(*e)==1)
    return d,m,J

def qmatrix(q):
    a,b,c=q;assert b%2==0
    return (a,b//2),(b//2,c)

def applyQ(q,v):
    return tuple(P.dot(row,v) for row in qmatrix(q))

def kernel_mod_A(q,A0):
    """Kernel of the symmetric matrix of Q modulo A0, using integer row ops."""
    B=[(1,0),(0,1)]
    for row in qmatrix(q):
        C,g=L.reduce_functional(B,[P.dot(v,row) for v in B])
        # If functional vanishes on the lattice, no new restriction.
        step=A0//gcd(A0,g)
        B=[tuple(z*step for z in C[0]),tuple(C[1])]
    assert abs(P.det(*B))==A0
    return B

def strip_form(q,A0):
    U,V=kernel_mod_A(q,A0)
    a,c=A.divexact(value(q,U),A0),A.divexact(value(q,V),A0)
    b=A.divexact(value(q,add(U,V))-value(q,U)-value(q,V),A0)
    f=(a,b,c);assert discr(f)==discr(q)
    return (U,V),f

def proots(q,p,n):
    """Enumerate projective roots in two disjoint affine charts."""
    d=p**n
    return [(i,1) for i in range(d) if value(q,(i,1))%d==0]+[(1,i) for i in range(0,d,p) if value(q,(1,i))%d==0]

def projkey(v,p,n):
    d=p**n;a,b=v
    if b%p:return a*pow(b,-1,d)%d,1
    assert a%p
    return 1,b*pow(a,-1,d)%d

def positive_reps(q,m):
    """Independent exhaustive integer norm shell; small test boxes only."""
    a,b,c=q;delta=-discr(q);bound=isqrt(4*a*m//delta)
    out=[]
    for y in range(-bound,bound+1):
        k=4*a*m-delta*y*y
        if k<0:continue
        z=isqrt(k)
        if z*z!=k:continue
        for w in {z,-z}:
            x,rem=divmod(w-b*y,2*a)
            if rem==0 and gcd(x,y)==1:out.append((x,y))
    return sorted(set(out))

def qreduce(q):
    """Gauss reduce an exact positive definite form; returns basis and form."""
    u,v=(1,0),(0,1)
    while True:
        if value(q,v)<value(q,u):u,v=v,u
        a=value(q,u);b=value(q,add(u,v))-a-value(q,v)
        if abs(b)<=a:break
        z=(b+a)//(2*a);v=add(v,mulvec(u,-z))
    f=(value(q,u),value(q,add(u,v))-value(q,u)-value(q,v),value(q,v))
    assert abs(P.det(u,v))==1 and discr(f)==discr(q)
    assert 0<f[0]<=f[2] and abs(f[1])<=f[0]
    return (u,v),f

def divisors(n):
    ds=[1]
    for p,k in A.factor(n):ds=[d*p**e for d in ds for e in range(k+1)]
    return sorted(ds)

def from_basis(B,w):return add(mulvec(B[0],w[0]),mulvec(B[1],w[1]))

def recover_charts(t,K,e):
    """Enumerate canonical charts and primitive tuples from the covector only."""
    D=t**3;g=gcd(D,2*K);eps=gcd(2,D);m=A.divexact(K*D*eps,g*g)
    q=tuple(A.divexact(x,m) for x in minors(e));Q=mulvec(q,eps)
    AB=A.divexact(-discr(Q),4);H=(g*e[0],3*g*e[1],3*g*e[2],g*e[3])
    out=set();attempts=0
    for a in divisors(AB):
        b=AB//a
        if gcd(a,b)>1:continue
        B,f=strip_form(Q,a);U,f0=qreduce(f)
        for w in positive_reps(f0,D):
            V=from_basis(B,from_basis(U,w))
            if gcd(*V)!=1:continue
            qv=applyQ(Q,V)
            if gcd(*qv)!=a:continue
            for sign in (1,-1):
                u=mulvec((-qv[1]//a,qv[0]//a),sign)
                Pb=((u[0],V[0]),(u[1],V[1]));assert abs(P.det(*Pb))==D
                _,l,n=L.egcd(*V);x=(l*u[0]+n*u[1])%D
                if gcd(x,D)!=1 or Pb!=P.reduced_basis(x,D):continue
                attempts+=1
                Cb=P.coefficient_basis(x,D)
                try:r,s,A0,B0=A.recover(D,Pb,Cb,H)
                except AssertionError:continue
                if (A0,B0)!=(a,b) or r>=s or not(P.isprime(r) and P.isprime(s)):continue
                if gcd(r*s*a*b,D)!=1 or a*r*r+b*s*s!=K*D*D:continue
                assert A.dual_numerator(A.dual_form(D,Pb,Cb,r,s,a,b))==mulvec(e,g)
                out.add((r,s,a,b))
    return out,attempts


def rankone_cert(e,m):
    assert gcd(*e)==1 and all(k%m==0 for k in minors(e))
    for p,n in A.factor(m):
        d=p**n;a,b,c,f=e
        if a%p==0:a,b,c,f=f,c,b,a
        assert gcd(a,p)==1
        z=b*pow(a,-1,d)%d
        assert (c-a*z*z)%d==0 and (f-a*z**3)%d==0

def orthogonal_cert(Q,D,Pb,A0,B0):
    (u,v),(w,z)=Pb;U=(u,w);V=(v,z)
    assert gcd(*U)==gcd(*V)==1 and gcd(A0,B0)==1
    assert gcd(*(x for row in qmatrix(Q) for x in row))==1
    assert value(Q,U)==B0*D and value(Q,V)==A0*D and P.dot(U,applyQ(Q,V))==0
    qv=applyQ(Q,V);assert gcd(*qv)==A0
    rot=(-qv[1]//A0,qv[0]//A0)
    assert U in (rot,tuple(-x for x in rot))
    basis,f=strip_form(Q,A0);w0=P.coords(V,basis)
    assert gcd(*w0)==1 and value(f,w0)==D
    return f,w0

def content_check(t,a,b,r,s,k):
    h=gcd(a,b);A0,B0=a//h,b//h;K=A.divexact(k,h);D=t**3
    assert gcd(A0*B0*r*s*h,D)==1 and gcd(A0,B0)==gcd(r,s)==1
    assert A0*r*r+B0*s*s==K*D*D
    x=r*pow(s,-1,D)%D;J=A.divexact(r-x*s,D);L0=A.divexact(B0+A0*x*x,D)
    N=A.divexact(L0*s+2*A0*x*J,D);assert K==N*s+A0*J*J
    Ec=(2*x*N-J*L0,-D*N,A0*D*J,A0*D*s)
    assert Ec[0]*s==2*x*K-D*J*N
    g=gcd(D,2*K);assert gcd(*Ec)==g
    assert A.dual_numerator(A.dual_form(D,((D,0),(x,1)),((1,-x*x),(0,D)),r,s,A0,B0))==Ec
    return h,K,D,g,x,A0,B0

def audit(cut,W):
    count=Counter();groups=Counter();hgroups=Counter();ideals=Counter();Ghist=Counter();full_groups=defaultdict(set)
    for t,a,b,r,s,k in W:
        if r>s:r,s,a,b=s,r,b,a
        h,K,D,g,x,A0,B0=content_check(t,a,b,r,s,k)
        Pb=P.reduced_basis(x,D);Cb=P.coefficient_basis(x,D)
        H,E,Q=A.check_dual(D,Pb,Cb,r,s,A0,B0,K)
        assert gcd(*E)==g
        eps=gcd(2,D);q=tuple(A.divexact(v,eps) for v in Q)
        e=tuple(A.divexact(v,g) for v in E);m=A.divexact(K*D*eps,g*g)
        assert gcd(*e)==gcd(*q)==1 and recurrence_ok(q,e) and norm_m(q,e)==m
        assert discr(q)==-4*A0*B0//(eps*eps)
        rankone_cert(e,m)
        delta,m0,I=cube_certificate(q,e);assert m0==m
        f,w0=orthogonal_cert(Q,D,Pb,A0,B0)
        assert discr(f)==-4*A0*B0 and value(f,w0)==D
        # Independently recover recurrence lattice coordinates, using first-two minors.
        U,V=recurrence_basis(q);xy=P.coords(e[:2],(U[:2],V[:2]))
        assert gcd(*xy)==1 and add(mulvec(U,xy[0]),mulvec(V,xy[1]))==e
        f2=norm_form(q,(U,V));assert value(f2,xy)==m
        # The balanced prime sizes guarantee gcd(K,AB)=1; verify all finite cases.
        assert gcd(K,A0*B0)==1,(t,a,b,r,s,k)
        assert gcd(m,A0*B0)==1
        for p,n in A.factor(m):
            if delta%p: # unramified primitive ideal must lie above a split prime
                assert (p==2 and delta%8==1) or (p!=2 and pow(delta%p,(p-1)//2,p)==1)
                count['unramified_split_certificates']+=1
        full=k==4*t;wr=min(P.norm(Pb[0]),P.norm(Cb[0]))*4>=D
        if full:assert g==t*gcd(t*t,8//h) # h divides 4
        count['lower']+=1;count['full']+=full;count['well_rounded']+=wr;count['well_rounded_full']+=wr and full
        count['content_exact']+=1;count['cube_ideal_certificates']+=1;count['orthogonal_row_certificates']+=1
        count['norm_coprime_discriminant']+=gcd(m,delta)==1
        count['prime_t']+=P.isprime(t);count['g_ge_t']+=g>=t;count['g_ge_sqrt_t']+=g*g>=t
        if full:count['full_g_ge_t']+=g>=t
        if wr:
            unitends=[abs(v) for v in (e[0],e[-1]) if gcd(v,m)==1]
            if unitends:
                count['wr_unit_endpoint']+=1
                if full:count['wr_full_unit_endpoint']+=1
                small=min(unitends)
                adj_small=min(min(abs(e[i]),abs(e[j])) for i,j in ((0,1),(3,2)) if gcd(e[i],m)==1)
                count['wr_unit_pair_component_le_t']+=adj_small<=t
                count['wr_unit_pair_component_le_sqrt_t']+=adj_small*adj_small<=t
                if full:
                    count['wr_full_unit_pair_component_le_t']+=adj_small<=t
                    count['wr_full_unit_pair_component_le_sqrt_t']+=adj_small*adj_small<=t
                count['wr_unit_endpoint_le_t']+=small<=t
                count['wr_unit_endpoint_le_sqrt_t']+=small*small<=t
                if full:
                    count['wr_full_unit_endpoint_le_t']+=small<=t
                    count['wr_full_unit_endpoint_le_sqrt_t']+=small*small<=t
            if g>=t:count['wr_g_ge_t']+=1
            if g>=t and unitends:count['wr_g_ge_t_unit_endpoint_le_t']+=min(unitends)<=t
        if full:full_groups[t,K,e].add((r,s,A0,B0))
        Ghist[str(g)]+=1
        groups[t,K,e]+=1;hgroups[t,K,q,e]+=1
        ideals[t,K,q,m,I]+=1
    X=1<<cut
    for (t,K,e),known in full_groups.items():
        recovered,attempts=recover_charts(t,K,e)
        count['full_covector_reconstructions']+=1;count['canonical_chart_candidates']+=attempts
        h=A.divexact(4*t,K);assert gcd(h,t)==1
        valid=set()
        for r,s,a,b in recovered:
            aa,bb=h*a,h*b
            if gcd(r*s,70*t)!=1 or not X<=aa*bb<2*X:continue
            if not all((5*z)**8>=X**5 and (4*z)**8<=X**5 for z in (r,s)):continue
            if max(aa*r*r,bb*s*s)>=4*t**7:continue
            valid.add((r,s,a,b))
        assert valid==known,(t,K,e,valid,known)
        count['full_recovered_tuples']+=len(valid)
    return dict(X=X,counts=dict(count),lower_sha256=P.digest(W),distinct_primitive_covectors=len(groups),max_covector_multiplicity=max(groups.values(),default=0),distinct_hessian_covector_pairs=len(hgroups),distinct_cube_ideal_certificates=len(ideals),content_histogram=Ghist)

class Tests(unittest.TestCase):
    def test_recurrence_cube_ideals(self):
        cases=0
        for a,c in product(range(1,9),repeat=2):
            for b in range(-8,9):
                q=(a,b,c)
                if discr(q)>=0 or gcd(*q)!=1:continue
                U,V=recurrence_basis(q);f=norm_form(q,(U,V))
                for x,y in ((1,0),(0,1),(1,1),(-1,2),(2,2)):
                    e=add(mulvec(U,x),mulvec(V,y))
                    assert value(f,(x,y))==norm_m(q,e)
                    cube_certificate(q,e);cases+=1
        self.assertGreater(cases,2000)
    def test_projective_roots_and_shells(self):
        cases=0
        for a,c in product(range(1,9),repeat=2):
            for b in range(-3,4):
                q=(a,2*b,c)
                if discr(q)>=0 or gcd(a,b,c)!=1:continue
                for p,n in ((2,1),(2,2),(2,3),(2,4),(2,5),(3,1),(3,3),(5,2)):
                    if (a*c-b*b)%p==0:continue
                    roots=proots(q,p,n)
                    self.assertLessEqual(len(roots),16 if p==2 else 2)
                    # Each primitive integer representation maps to a root.
                    for v in positive_reps(q,p**n):self.assertIn(projkey(v,p,n),roots)
                    cases+=1
        self.assertGreater(cases,1000)
    def test_orthogonal_recovery(self):
        cases=0
        for d in range(2,65):
            for x in range(1,d):
                if gcd(x,d)>1:continue
                Pb=P.reduced_basis(x,d);(u,v),(w,z)=Pb
                for a in range(1,5):
                    if gcd(a,d)>1:continue
                    b=(-a*x*x)%d
                    if b==0 or gcd(a,b)!=1:continue
                    Q=tuple(A.divexact(v0,d) for v0 in (b*z*z+a*w*w,-2*(b*z*v+a*w*u),b*v*v+a*u*u))
                    f,w0=orthogonal_cert(Q,d,Pb,a,b)
                    self.assertIn(w0,positive_reps(f,d));cases+=1
        self.assertGreater(cases,1000)
    def test_content_and_primitive_cube(self):
        cases=0
        for D in (8,27,64,125,216):
            for r,s in ((3,5),(11,13),(17,19),(23,29)):
                if gcd(r*s,D)>1:continue
                for a in range(1,30):
                    if gcd(a,D)>1:continue
                    b=(-a*r*r*pow(s*s,-1,D*D))%(D*D)
                    if b==0 or gcd(a,b)!=1:continue
                    k=(a*r*r+b*s*s)//(D*D);t=round(D**(1/3));assert t**3==D
                    h,K,d,g,x,A0,B0=content_check(t,a,b,r,s,k)
                    Pb=P.reduced_basis(x,D);Cb=P.coefficient_basis(x,D)
                    H,E,Q=A.check_dual(D,Pb,Cb,r,s,a,b,k)
                    self.assertEqual(gcd(*E),g)
                    eps=gcd(2,D);q=tuple(z//eps for z in Q);e=tuple(z//g for z in E)
                    rankone_cert(e,norm_m(q,e));cube_certificate(q,e);cases+=1
        self.assertGreater(cases,30)

def receipt():
    W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()));expected=json.loads((HERE/'parent_expected.json').read_text())
    rows=[]
    for cut in P.CUTS:
        w=W[str(cut)];v=expected[str(cut)]
        assert len(w)==v['N6'] and P.digest(w)==v['lower_sha256']
        full=[z[:5] for z in w if z[-1]==4*z[0]];assert len(full)==v['N7'] and P.digest(full)==v['full_sha256']
        rows.append(audit(cut,w))
    return dict(scope='authenticated restricted arithmetic witnesses; exact cube-ideal reduction; generic count open',windows=rows)

if __name__=='__main__':
    if sys.argv[1:]==['--receipt']:print(json.dumps(receipt(),indent=2,sort_keys=True))
    else:unittest.main()
