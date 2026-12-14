"""CL-TENSOR-14: exact half-modulus charts, joint determinant certificates.
All arithmetic is integer arithmetic except diagnostic logarithmic cutoffs.
"""
from collections import Counter, defaultdict
from math import gcd, isqrt, log
from pathlib import Path
import argparse, gzip, hashlib, json, subprocess, tempfile, unittest

HERE = Path(__file__).resolve().parent
CUTS = (16, 20, 24, 26, 28, 30, 32)
REFCUTS = (16, 20, 24)

def digest(x):
    return hashlib.sha256(json.dumps(x, sort_keys=True, separators=(',', ':')).encode()).hexdigest()

def dot(a,b): return a[0]*b[0]+a[1]*b[1]
def det(a,b): return a[0]*b[1]-a[1]*b[0]
def norm(a): return dot(a,a)
def neg(a): return (-a[0],-a[1])
def coords(v,B):
    a,b=B; d=det(a,b); n,m=det(v,b),det(a,v)
    assert n%d==m%d==0
    return n//d,m//d

def reduced_basis(x,d):
    """Gauss reduction of u=x*v (mod d), deterministic exact rounding."""
    a,b=(d,0),(x,1)
    while True:
        if norm(b)<norm(a): a,b=b,a
        n,p=norm(a),dot(a,b)
        if 2*abs(p)<=n: break
        h=(2*p+n)//(2*n)
        b=(b[0]-h*a[0],b[1]-h*a[1])
    assert abs(det(a,b))==d and norm(a)<=norm(b) and 2*abs(dot(a,b))<=norm(a)
    assert all((u-x*v)%d==0 for u,v in (a,b))
    assert 3*norm(a)**2<=4*d*d
    return a,b

def coefficient_basis(x,d):
    return tuple((v,u) for u,v in reduced_basis(-x*x%d,d))

def chart_bilinear(x,d,r,s,a,b):
    """Return the two integral digit pairs and test the half-modulus identity."""
    j,L=divmod(r-x*s,d),divmod(b+x*x*a,d)
    assert j[1]==L[1]==0 and gcd(a*s,d)==1
    j,L=j[0],L[0]
    z=j*pow(s,-1,d)%d; w=L*pow(a,-1,d)%d
    assert ((w+2*x*z)%d==0)==((a*r*r+b*s*s)%(d*d)==0)
    return z,w

def primitive_chart(t,a,b,r,s,k):
    D=t**3;x=r*pow(s,-1,D)%D;B=reduced_basis(x,D)
    U,V=B[0];e=gcd(U,V);assert D%e==0
    u,v=U//e,V//e;d=D//e
    if abs(u)>abs(v): u,v=v,u;a,b=b,a;r,s=s,r
    if v<0:u,v=-u,-v
    assert 0<abs(u)<=v and gcd(u,v)==gcd(u*v,d)==1
    J,jrem=divmod(v*r-u*s,d);L,lrem=divmod(a*u*u+b*v*v,d)
    N,nrem=divmod(L*s+2*a*u*J,d);M,mrem=divmod(a*u*r+b*v*s,d)
    assert jrem==lrem==nrem==mrem==0 and L>0 and J!=0
    assert gcd(v,J)==gcd(u,J)==1
    assert v*v*e*e*k==N*s+a*J*J
    assert M*M+a*b*J*J==(D*D//d)*L*k
    assert (N*u-L*J)%v==0 and (a*u*u-L*d)%(v*v)==0
    assert (N*d-2*a*u*J)%L==0 and (N*d-2*a*u*J)//L==s
    assert (u*s+d*J)%v==0 and (u*s+d*J)//v==r
    assert (L*d-a*u*u)//(v*v)==b
    return dict(e=e,d=d,u=u,v=v,J=J,L=L,N=N,M=M,a=a,b=b,r=r,s=s)

def brute_short(x,d,H):
    out=[]
    for v in range(1,H+1):
        u=(x*v+d//2)%d-d//2
        if 0<abs(u)<=H and gcd(u,v)==1:out.append((u,v))
    return out

def isprime(n):
    return n>=2 and all(n%j for j in range(2,isqrt(n)+1))

def least_power_multiple(n,k):
    z=1;p=2
    while p*p<=n:
        e=0
        while n%p==0:n//=p;e+=1
        z*=p**((e+k-1)//k);p+=1
    return z*n

def audit(cut,W):
    X=1<<cut;counts=Counter();hist=Counter();groups=Counter();full_groups=Counter();max_e=0
    assert W==sorted(W) and len({tuple(w) for w in W})==len(W)
    for t,a,b,r,s,k in W:
        D=t**3;x=r*pow(s,-1,D)%D
        assert a*r*r+b*s*s==k*D*D and 3*t<k<5*t
        assert X<=a*b<2*X and a*r*r<=b*s*s and max(a*r*r,b*s*s)<4*t**7
        assert gcd(a*b*r*s,70*t)==gcd(a*b,70) and gcd(a*b*r*s,t)==1 # prime band separately below
        assert r!=s and isprime(r) and isprime(s) and gcd(r*s,70*t)==1
        assert 4*t**4>=X and 25*t**4<=9*X
        assert all((5*z)**8>=X**5 and (4*z)**8<=X**5 for z in (r,s))
        B=reduced_basis(x,D);C=coefficient_basis(x,D)
        R=coords((r,s),B);A=coords((a,b),C)
        assert gcd(*R)==1 and gcd(*A)==gcd(a,b)
        # Integral coordinate maps have determinants +/-1 after dividing by D.
        P=tuple(((u-x*v)//D,v) for u,v in B)
        Q=tuple((u,(v+x*x*u)//D) for u,v in C)
        assert abs(det(*P))==abs(det(*Q))==1
        z,w=chart_bilinear(x,D,r,s,a,b);assert (w+2*x*z)%D==0
        # The bilinear pencil's determinant is +/-2x.
        M=tuple(tuple(2*x*p[0]*q[0]+p[1]*q[1] for p in P) for q in Q)
        assert abs(det(*M))==2*x
        assert sum(A[i]*M[i][j]*R[j] for i in range(2) for j in range(2))%D==0
        g=primitive_chart(t,a,b,r,s,k);e,v,J,N=(g[z] for z in ('e','v','J','N'))
        assert N!=0 # finite check, nonzero theorem uses asymptotic prime size
        short=e==1 and v<=t
        appr=brute_short(x,D,t)
        assert len(appr)<=1 and bool(appr)==short
        if appr:assert max(map(abs,appr[0]))==v
        prime_t=isprime(t)
        if prime_t and e>1:assert e==t
        denom=t//gcd(t,e);max_e=max(max_e,e);hist[e]+=1
        # Group canonical orientation r<s; slope inverse belongs to the same unordered prime pair chart.
        if r>s:x=pow(x,-1,D)
        groups[t,x]+=1
        if k==4*t:full_groups[t,x]+=1
        counts['lower']+=1;counts['full']+=k==4*t
        counts['primitive_short']+=short
        counts['primitive_short_t7_8']+=e==1 and v**8<=t**7
        counts['primitive_hyperbolic_unnormalized_above_t']+=e==1 and v>t and v**3*abs(J*N)<=t**4
        counts['primitive_hyperbolic_normalized_above_t']+=e==1 and v>t and v**3*abs(J*N)*log(2*t)**2<=t**4
        counts['nonprimitive']+=e>1;counts['prime_t']+=prime_t;counts['prime_t_nonprimitive']+=prime_t and e>1
        counts['content_ge_t']+=e>=t;counts['content_multiple_t']+=e%t==0
        counts['content_ratio_den_le4']+=denom<=4;counts['content_ratio_den_le8']+=denom<=8
        counts['full_short']+=k==4*t and short
        counts['full_nonprimitive']+=k==4*t and e>1
        counts['full_content_ratio_den_le4']+=k==4*t and denom<=4
        counts['full_linear_union']+=k==4*t and (short or denom<=4)
        counts['linear_union']+=short or denom<=4
        counts['even_t']+=t%2==0
        counts['well_rounded_both']+=norm(B[0])*4>=D and norm(C[0])*4>=D
        counts['full_well_rounded_both']+=k==4*t and norm(B[0])*4>=D and norm(C[0])*4>=D
    return dict(X=X,lower_sha256=digest(W),counts=dict(counts),content_histogram=dict(sorted(hist.items())),max_content=max_e,
                charts=len(groups),charts_with_multiple=sum(n>1 for n in groups.values()),max_chart=max(groups.values(),default=0),
                full_charts=len(full_groups),full_max_chart=max(full_groups.values(),default=0))

class Tests(unittest.TestCase):
    def test_gauss(self):
        cases=0
        for d in range(2,151):
            for x in range(1,d):
                if gcd(x,d)!=1:continue
                a,b=reduced_basis(x,d);R=isqrt(norm(a));best=d*d
                for v in range(-R,R+1):
                    u=(x*v+d//2)%d-d//2
                    if u or v:best=min(best,u*u+v*v)
                    elif v==0:best=min(best,d*d)
                self.assertEqual(norm(a),best);self.assertEqual(d%gcd(*a),0);cases+=1
        self.assertGreater(cases,6000)
    def test_half_modulus(self):
        cases=0
        for d in range(2,26):
            for x in range(1,d):
                if gcd(x,d)!=1:continue
                for a in range(1,d):
                    if gcd(a,d)!=1:continue
                    s=1+(a+2*x)%d
                    if gcd(s,d)!=1:s=1
                    for j in (-1,0,1,3):
                        r=x*s+d*j
                        for L in (-1,0,2,4):
                            b=d*L-a*x*x
                            z,w=chart_bilinear(x,d,r,s,a,b)
                            self.assertEqual((w+2*x*z)%d==0,(a*r*r+b*s*s)%(d*d)==0);cases+=1
        self.assertGreater(cases,30000)
    def test_parameter_recovery(self):
        # Exhaust independent small positive prime boxes and all eligible cofactor a.
        cases=0;nonprimitive=0
        for t in (2,3,4,5,6):
            D=t**3;q=D*D;ps=[p for p in range(11,50) if isprime(p) and gcd(p,t)==1]
            for r in ps:
                for s in ps:
                    if r==s:continue
                    for a in range(1,65):
                        if gcd(a,t)!=1:continue
                        b=-a*r*r*pow(s*s,-1,q)%q
                        if not 1<=b<=64:continue
                        k=(a*r*r+b*s*s)//q
                        g=primitive_chart(t,a,b,r,s,k);cases+=1;nonprimitive+=g['e']>1
        self.assertGreater(cases,100);self.assertGreater(nonprimitive,0)
    def test_arbitrary_projective_matching(self):
        for t in (101,503,1009):
            K=isqrt(t);d=t**3;seen=set();n=0
            for a in range(K,2*K):
                for b in range(K,2*K):
                    if gcd(a,b)!=1:continue
                    r=K*a+b;s=(K+1)*a+b
                    self.assertEqual(gcd(r,s),1)
                    self.assertTrue(K*K<=r<=3*t and K*K<=s<=4*t)
                    if s%t==0:continue
                    residue=r*pow(s,-1,d)%d
                    self.assertNotIn(residue,seen);seen.add(residue);n+=1
            self.assertGreater(n,t//3)
    def test_denominator(self):
        for e in range(1,1001):
            j=least_power_multiple(e,3);self.assertEqual(j**3%e,0)
            for t in range(1,min(j+2,100)):
                self.assertEqual(t**3%e==0,t%j==0)

def compile_cpp(name,dir):
    p=dir/name
    subprocess.run(['g++','-std=c++17','-O3','-Wall','-Wextra','-Werror',str(HERE/(name+'.cpp')),'-o',str(p)],check=True)
    return p

def receipt(regenerate=False):
    expected=json.loads((HERE/'parent_expected.json').read_text())
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp);exe=compile_cpp('chart',p)
        tests=int(subprocess.check_output([str(exe),'--test']));assert tests==9429
        if regenerate:
            parent=compile_cpp('parent_reconstruct',p)
            data={str(k):json.loads(subprocess.check_output([str(parent),str(k)]))['lower_witnesses'] for k in CUTS}
        else:
            data=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
        rows=[]
        for k in CUTS:
            W=data[str(k)];v=expected[str(k)];assert len(W)==v['N6'] and digest(W)==v['lower_sha256']
            full=[w[:5] for w in W if w[-1]==4*w[0]];assert len(full)==v['N7'] and digest(full)==v['full_sha256']
            rows.append(audit(k,W))
        refs=[]
        for k in REFCUTS:
            v=json.loads(subprocess.check_output([str(exe),str(k)]));W=v.pop('lower_witnesses')
            assert W==data[str(k)]
            refs.append(dict(**v,N6=len(W),N7=sum(w[-1]==4*w[0] for w in W),lower_sha256=digest(W)))
    return dict(scope='restricted balanced unit-cofactor sector; generic signed count open',box_tests=tests,windows=rows,independent_chart_reference=refs)

if __name__=='__main__':
    import sys
    if sys.argv[1:2]==['--receipt']:
        p=argparse.ArgumentParser();p.add_argument('--regenerate',action='store_true');a=p.parse_args(sys.argv[2:]);print(json.dumps(receipt(a.regenerate),indent=2,sort_keys=True))
    else:unittest.main()
