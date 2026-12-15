"""CL-TENSOR-20: coupled cube and orthogonal-row ideal certificate.
Uses the authenticated CL-13 cache through CL-19. No random data.
"""
from collections import Counter, defaultdict
from math import gcd, isqrt
from pathlib import Path
import gzip,json,sys,unittest
import parent as P
import dual_parent as A
import cube_parent as C
HERE=Path(__file__).resolve().parent
O=((1,0),(0,1))

def norm(I): return P.det(*I)
def bar(I,delta): return C.hnf(C.iconj(v,delta) for v in I)
def scale(I,n): return tuple(tuple(A.divexact(v,n) for v in u) for u in I)
def prod(I,J,delta):return C.iprod(I,J,delta)
def square(I,delta):return prod(I,I,delta)
def power(I,n,delta):
    r=O
    while n:
        if n&1:r=prod(r,I,delta)
        n//=2
        if n:I=square(I,delta)
    return r

def primitive(I):return gcd(*(z for v in I for z in v))==1

def check_invertible(I,delta):
    n=norm(I);assert prod(I,bar(I,delta),delta)==((n,0),(0,n))

def quotient(I,J,delta):
    return scale(prod(I,bar(J,delta),delta),norm(J))

def cert(t,a,b,r,s,k,require_coprime=True):
    h=gcd(a,b);a,b,k=a//h,b//h,A.divexact(k,h);D=t**3;eps=gcd(2,D);d=D//eps
    g=gcd(D,2*k);c=g//eps;assert c==gcd(d,k)
    assert gcd(a,b)==gcd(r,s)==1 and gcd(a*b*r*s*h,D)==1
    assert a*r*r+b*s*s==k*D*D
    if require_coprime:assert gcd(k,a*b)==1
    x=r*pow(s,-1,D)%D;J0=A.divexact(r-x*s,D);L0=A.divexact(b+a*x*x,D);N=A.divexact(L0*s+2*a*x*J0,D)
    assert k==N*s+a*J0**2
    q=(a*d, A.divexact(2*a*x,eps), A.divexact(L0,eps));delta=C.discr(q)
    assert delta==-4*a*b//eps**2 and gcd(*q)==1
    E=(2*x*N-J0*L0,-D*N,a*D*J0,a*D*s);assert gcd(*E)==g
    # Proper rotation of the canonical coefficient Hessian and its binomial dual.
    e=tuple(A.divexact(z,g) for z in (-E[3],E[2],-E[1],E[0]));m=d*k//c**2
    assert C.norm_m(q,e)==m
    _,mm,J=C.cube_certificate(q,e);assert mm==m
    sd=delta%2
    rho=((q[1]-sd)//2,1)
    zeta=(A.divexact(A.divexact(2*a*r,eps)-sd*s,2),s)
    assert C.inorm(zeta,delta)==a*k*d*d
    I=C.hnf(((a*d,0),rho));RA=C.hnf(((a,0),rho));L=C.hnf(((d,0),rho))
    assert norm(I)==a*d and norm(RA)==a and norm(L)==d
    assert I==prod(RA,L,delta)
    check_invertible(RA,delta);check_invertible(L,delta)
    assert primitive(RA) and primitive(L) and RA==bar(RA,delta)
    M=quotient(C.principal(zeta,delta),RA,delta)
    assert primitive(M) and norm(M)==k*d*d
    L2=square(L,delta);R=quotient(M,L2,delta)
    assert norm(R)==k and primitive(R) and prod(L2,R,delta)==M
    check_invertible(R,delta)
    # Direct algebraic identity, independently compared to the trace/cube route.
    diff=scale(prod(L,bar(R,delta),delta),c)
    assert diff==J and primitive(J) and norm(J)==m
    w0=(q[0]*e[1]-e[0]*((q[1]+sd)//2),e[0])
    assert w0==tuple(A.divexact(q[0]*v,c) for v in C.iconj(zeta,delta))
    # At the overlap, the actual orientations must agree to their shared depth.
    for p,j in A.factor(c):
        n=p**j;assert C.hnf((*L,(n,0),(0,n)))==C.hnf((*R,(n,0),(0,n)))
    # The ideal cube class is the same equation as the original principal norm.
    I3=power(I,3,delta)
    assert prod(J,bar(I3,delta),delta)==C.principal(w0,delta)
    assert prod(prod(RA,L2,delta),R,delta)==C.principal(zeta,delta)
    if k*h==4*t and t%2:
        Lt=C.hnf(((t,0),rho));assert power(Lt,3,delta)==L
        assert c==t and k%t==0
        R0=quotient(R,Lt,delta);assert norm(R0)==4//h and primitive(R0)
        assert J==prod(square(Lt,delta),bar(R0,delta),delta)
        assert prod(prod(RA,power(Lt,7,delta),delta),R0,delta)==C.principal(zeta,delta)
    return dict(t=t,h=h,K=k,M=a*b,A=a,B=b,D=D,eps=eps,d=d,c=c,delta=delta,L=L,C=R,J=J,RA=RA,principal=M,zeta=zeta,m=m)

def comparison(u,v):
    """Exact comparison of two C ideals in the same t,h,M,L fiber."""
    assert all(u[key]==v[key] for key in ('t','h','M','delta','L'))
    # C/C0 has ambiguous class: use the explicit principal M witnesses.
    # (C*bar(C0))^2=(zeta*bar(zeta0))^2/(L^2 bar(L)^2)^2 / (RA*RA0)^2.
    d=u['d'];delta=u['delta'];den=u['A']*v['A']*d**4
    numerator=C.imul(u['zeta'],C.iconj(v['zeta'],delta),delta)
    numerator=C.imul(numerator,numerator,delta)
    xi=tuple(A.divexact(z,den) for z in numerator)
    P0=prod(u['C'],bar(v['C'],delta),delta)
    assert square(P0,delta)==C.principal(xi,delta)
    kk=u['K']*v['K'];assert C.inorm(xi,delta)==kk**2
    y=xi[1];z=2*xi[0]+(delta%2)*y
    assert (2*kk-z)*(2*kk+z)==-delta*y*y
    common=gcd(u['c'],v['c'])
    assert y%common**2==0
    if not y:
        # With primitive C,C0, equality of the squared ideal to a rational
        # ideal forces equal odd parts by unramified odd prime factorization.
        def odd(n):return n//(n&-n)
        assert odd(u['K'])==odd(v['K'])
        # All witnesses in the same 3t/h<K<5t/h interval.
        assert u['K']==v['K']
    else:
        assert 2*kk-z>0 and 2*kk+z>0
        assert (2*kk-z)+(2*kk+z)==4*kk
    return abs(y)

def audit(cut,W):
    count=Counter();fibers=defaultdict(dict);fixed=defaultdict(dict);odd_full=0;max_y=0
    for t,a,b,r,s,k in W:
        if r>s:r,s,a,b=s,r,b,a
        v=cert(t,a,b,r,s,k);count['lower']+=1;count['full']+=k==4*t
        count['joint_certificates']+=1;count['even_D']+=v['eps']==2;count['overlap_nontrivial']+=v['c']>1
        count['nonfundamental_order']+=not isfund(v['delta'])
        count['odd_full_power7']+=k==4*t and t%2==1
        count['cofactor_norm_one']+=v['K']==1
        count['norm_two_conductor_cases']+=v['K']%2==0 and v['delta']%8==4 and v['M']%4==3
        count['J_norm_lt_L']+=v['m']<v['d']
        count['h_ge_30']+=v['h']>=30
        count['large_common_overlap']+=v['h']*v['c']**2>=30
        count['overlap_ge_6']+=v['c']>=6
        key=tuple(v[z] for z in ('t','h','M','L'))
        fibers[key][(v['K'],v['A'],v['C'])]=v
        fixed[(v['t'],v['K'],v['M'],v['principal'])][v['A']]=v
    for ff in fibers.values():
        vs=list(ff.values());v0=vs[0]
        for v in vs:
            y=comparison(v,v0);count['comparisons']+=1;count['nonzero_comparison_y']+=y!=0;max_y=max(max_y,y)
    for (t,k,m,p),ff in fixed.items():
        assert len(ff)<=2
        if len(ff)==2:
            a,b=ff;assert a*b==m
    return dict(X=1<<cut,counts=dict(count),lower_sha256=P.digest(W),joint_fibers=len(fibers),multi_joint_fibers=sum(len(z)>1 for z in fibers.values()),max_joint_fiber=max(map(len,fibers.values()),default=0),fixed_ideal_fibers=len(fixed),max_fixed_ideal_A_choices=max(map(len,fixed.values()),default=0),max_abs_comparison_y=max_y)

def isfund(delta):
    n=-delta
    def sf(n):return all(e==1 for p,e in A.factor(n))
    if delta%4==1:return sf(n)
    if delta%4==0:return (delta//4)%4 in (2,3) and sf(n//4)
    return False

class Tests(unittest.TestCase):
    def test_exact_joint_ideals(self):
        n=0;seen=set()
        for t in (2,3,4,5,6):
            D=t**3
            for r,s in ((3,5),(7,11),(11,13),(17,19),(23,29)):
                if gcd(r*s,D)>1:continue
                for a in range(1,24):
                    if gcd(a,D)>1:continue
                    b=(-a*r*r*pow(s*s,-1,D*D))%(D*D)
                    if not b or gcd(a,b)>1:continue
                    k=(a*r*r+b*s*s)//(D*D)
                    if gcd(k,a*b)>1:continue
                    v=cert(t,a,b,r,s,k);n+=1;seen.add((v['eps'],v['c']>1))
        self.assertGreater(n,100);self.assertIn((1,False),seen);self.assertIn((2,False),seen)
    def test_ambiguity_ideals(self):
        # All unitary divisors, including squareful M and nonmaximal orders.
        for M in range(5,121):
            delta=-4*M
            for a in C.divisors(M):
                if gcd(a,M//a)>1:continue
                RA=C.hnf(((a,0),(0,1)));RB=C.hnf(((M//a,0),(0,1)))
                assert primitive(RA) and RA==bar(RA,delta)
                check_invertible(RA,delta);assert square(RA,delta)==((a,0),(0,a))
                assert prod(RA,RB,delta)==C.principal((0,1),delta)
    def test_nonzero_comparison_factor(self):
        # A genuine nonzero comparison in a small synthetic norm box;
        # not in the balanced prime window (one slope coordinate is 1).
        u=cert(2,47,1,1,23,9);v=cert(2,47,1,3,5,7)
        self.assertEqual(comparison(u,v),16)
        cases=0
        # Synthetic exact positive norm equation, independently recover K.
        for delta in (-7,-12,-15,-20,-27,-40):
            for k0 in range(1,12):
                for k in range(1,25):
                    for y in range(1,6):
                        z2=4*(k0*k)**2+delta*y*y
                        if z2<0:continue
                        z=isqrt(z2)
                        if z*z!=z2:continue
                        for a in C.divisors(-delta*y*y):
                            b=(-delta*y*y)//a
                            if a==2*k0*k-z and b==2*k0*k+z:
                                self.assertEqual((a+b)//(4*k0),k);cases+=1
        self.assertGreater(cases,10)

def receipt():
    W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()));exp=json.loads((HERE/'parent_expected.json').read_text());rows=[]
    for cut in P.CUTS:
        w=W[str(cut)];v=exp[str(cut)];assert len(w)==v['N6'] and P.digest(w)==v['lower_sha256'];full=[z[:5] for z in w if z[-1]==4*z[0]];assert len(full)==v['N7'] and P.digest(full)==v['full_sha256'];rows.append(audit(cut,w))
    return dict(scope='exact coupled ideal identities on authenticated balanced witnesses; generic count open',windows=rows)
if __name__=='__main__':
    if sys.argv[1:]==['--receipt']:print(json.dumps(receipt(),sort_keys=True,indent=2))
    else:unittest.main()
