"""CL-TENSOR-24: exact off-diagonal identities and elementary sieve controls.
All finite computations use integers or fractions. The asymptotic estimates
are written proofs in REPORT.md; no finite sample is used to infer a mean.
"""
from collections import Counter, defaultdict
from fractions import Fraction as Q
from functools import lru_cache
from itertools import combinations, product
from math import gcd, isqrt, lcm, prod
from pathlib import Path
import gzip, json, sys, unittest
import parent as P
import cube_parent as C
import joint_parent as J
import ratio_parent as R

HERE=Path(__file__).resolve().parent

@lru_cache(None)
def factors(n):
    assert n>=1
    f=[];p=2
    while p*p<=n:
        e=0
        while n%p==0:n//=p;e+=1
        if e:f.append((p,e))
        p+=1
    if n>1:f.append((n,1))
    return tuple(f)

def phi(n):return prod((p-1)*p**(e-1) for p,e in factors(n))
def mu(n):
    f=factors(n)
    return 0 if any(e>1 for _,e in f) else (-1)**len(f)

def splits(m):
    """Assign all odd prime powers; split the 2-part with one valuation 1."""
    parts=[(1,1)]
    for p,e in factors(m):
        a,b=(1,p**(7*e)) if p!=2 else (2,2**(7*e-1))
        parts=[(d*u,c*v) for d,c in parts for u,v in ((a,b),(b,a))]
    assert len(set(parts))==2**len(factors(m))
    assert all(d*c==m**7 for d,c in parts)
    return parts

def split_certificate(m,x,y):
    assert x>0 and y>0 and x!=y and x%2==y%2==1 and gcd(x*y,m)==1
    p,q=x-y,x+y
    assert p*q%m**7==0
    good=[(d,c) for d,c in splits(m) if p%d==q%c==0]
    assert len(good)==1
    d,c=good[0];i,j=p//d,q//c
    assert (d*i+c*j)//2==x and (c*j-d*i)//2==y
    assert (d*i+c*j)%2==0
    return d,c,i,j

def selberg(m,z):
    D=[d for d in range(1,z+1) if gcd(d,2*m)==1 and mu(d)]
    G=sum((Q(1,phi(d)) for d in D),Q(0))
    yy={d:Q(mu(d),phi(d))/G for d in D}
    lam={d:d*sum((mu(k//d)*yy[k] for k in D if k%d==0),Q(0)) for d in D}
    assert lam[1]==1 and all(abs(lam[d])<=Q(d,phi(d)) for d in D)
    for k in D:
        assert sum((lam[d]/d for d in D if d%k==0),Q(0))==yy[k]
    quad=sum((lam[d]*lam[e]/lcm(d,e) for d in D for e in D),Q(0))
    assert quad==1/G
    H=sum((Q(1,n) for n in range(1,z+1)),Q(0))
    assert G>=Q(phi(2*m),2*m)*H
    return G,lam

def sieve_controls():
    count=Counter()
    for m in (1,2,3,6,10,21,30,35,77,105,210,2310):
        for z in (5,9,16,25,40):
            G,lam=selberg(m,z);count['weight_systems']+=1
            # Long coefficient divides m^7, so is invertible at sieve primes.
            d=m**7
            for a in (1,6,17,35):
                for lo,L in ((-61,123),(1,137),(19,77)):
                    W=Q(0);survive=0
                    ps=[p for p in range(3,z+1,2) if P.isprime(p) and gcd(p,m)==1]
                    for i in range(lo,lo+L):
                        n=d*i+a
                        if all(n%p for p in ps):survive+=1
                        W+=sum((v for k,v in lam.items() if n%k==0),Q(0))**2
                    E=sum(map(abs,lam.values()))**2
                    assert survive<=W and abs(W-Q(L,1)/G)<=E
                    count['progressions']+=1;count['integer_positions']+=L
    # The multiplicative divisor majorant in the proof, checked independently.
    N=10000;w=[Q(0)]*(N+1);tau=[0]*(N+1);conv=[Q(0)]*(N+1)
    for n in range(1,N+1):
        if mu(n):w[n]=prod(Q(2,p-1) for p,_ in factors(n))
        for k in range(n,N+1,n):tau[k]+=1
    for d in range(1,N+1):
        if w[d]:
            for k in range(d,N+1,d):conv[k]+=w[d]*tau[k//d]
    for n in range(1,N+1):assert Q(2**len(factors(n))*n,phi(n))<=conv[n]
    count['weighted_divisor_cases']=N
    return dict(count)

def split_controls():
    count=Counter();ex={}
    primes=[p for p in range(3,258,2) if P.isprime(p)]
    factorizations=defaultdict(set)
    for r,s in product(primes,repeat=2):factorizations[r*s].add((r,s))
    assert all(1<=len(v)<=2 for v in factorizations.values())
    for m in range(2,19):
        groups=defaultdict(list)
        for x in sorted(factorizations):
            if gcd(x,m)==1:groups[x*x%m**7].append(x)
        for v in groups.values():
            for x,y in combinations(v,2):
                d,c,i,j=split_certificate(m,x,y)
                count['prime_product_collisions']+=1
                count['even_common_modulus']+=m%2==0
                count['both_nontrivial_factors']+=d>1 and c>1
                # Independent reconstruction of cross products into prime pairs.
                candidates={(r1,s1,r2,s2) for r1,s2 in factorizations[x] for r2,s1 in factorizations[y]}
                assert 1<=len(candidates)<=4
                assert all(r1*s2==x and r2*s1==y for r1,s1,r2,s2 in candidates)
                count['prime_factor_reconstructions']+=len(candidates)
                if m%2==0 and d>1 and c>1:ex.setdefault('even_split',[m,x,y,d,c])
                if m%2 and d>1 and c>1:ex.setdefault('odd_split',[m,x,y,d,c])
    # Direct exhaustive congruence vs split union in smaller boxes; do not use buckets.
    for m in range(1,10):
        V=[x for x in range(1,252,2) if gcd(x,m)==1]
        A=splits(m)
        for x,y in combinations(V,2):
            n=sum((x-y)%d==(x+y)%c==0 for d,c in A)
            assert n==int((x*x-y*y)%m**7==0)
            count['direct_split_comparisons']+=1
    return dict(counts=dict(count),examples=ex)

@lru_cache(None)
def full_cert(w):
    t,a,b,r,s,k=w
    assert k==4*t and a*r*r+b*s*s==4*t**7
    v=J.cert(*w);q=R.ratio_certificate(*w)
    C0=q['Cv'] if t%2 else J.O
    assert J.prod(v['RA'],J.prod(J.power(q['Lt'],7,v['delta']),C0,v['delta']),v['delta'])==C.principal(v['zeta'],v['delta'])
    return v,q['Lt'],C0

def pair_identity(w1,w2):
    v,I,C0=full_cert(tuple(w1));u,L,C1=full_cert(tuple(w2))
    assert all(v[k]==u[k] for k in ('A','B','h','eps','delta')) and C0==C1
    delta=v['delta'];A,B,eps=v['A'],v['B'],v['eps'];nu=J.norm(C0)
    IL=J.prod(I,J.bar(L,delta),delta);g=gcd(*(x for row in IL for x in row))
    Q0=J.scale(IL,g);n=J.norm(Q0)
    t1,a,b,r1,s1,k=w1;t2,_,_,r2,s2,_=w2
    assert n*g*g==t1*t2 and J.primitive(Q0)
    xi=tuple(divexact(x,A*nu*g**7) for x in C.imul(v['zeta'],C.iconj(u['zeta'],delta),delta))
    x,y=2*xi[0]+delta%2*xi[1],xi[1]
    assert x==divexact(2*(A*r1*r2+B*s1*s2),eps**2*nu*g**7)
    assert y==divexact(r2*s1-r1*s2,eps*nu*g**7)
    assert x*x-delta*y*y==4*n**7
    assert C.principal(xi,delta)==J.power(Q0,7,delta)
    assert (y==0)==(r1==r2 and s1==s2)
    if w1!=w2:
        assert y and n>1 and 4*n**7>=-delta
        m=gcd(t1,t2);split_certificate(m,r1*s2,r2*s1)
    return dict(t1=t1,t2=t2,g=g,n=n,x=x,y=y,delta=delta,eps=eps,carry_norm=nu)

def divexact(a,b):
    q,r=divmod(a,b);assert r==0;return q

# These are exact norm-equation examples outside the balanced band, not new
# arithmetic witnesses for the seven original X windows. Some coordinates
# are composite. The last pair has all prime coordinates and a shared r.
SYNTHETIC=(
 ((5,2,2,249,307,20),(13,2,2,2105,11003,52),(65,2,2,904277,2997789,260),(65,2,2,266103,3119879,260),(85,2,2,4098947,6878521,340),(85,2,2,5430337,5884459,340)),
 ((2,1,7,13,7,8),(22,1,7,71195,26481,88),(22,1,7,41697,34307,88),(46,1,7,1320267,4865,184),(46,1,7,436579,470967,184)),
 ((5,1,11,507,71,20),(15,1,11,26117,349,60)),
 ((48,353006471,1,13,1512817,192),(30,353006471,1,13,166799,120)),
)

def synthetic_controls():
    pairs=[];count=Counter();shared=[]
    for group in SYNTHETIC:
        for w1,w2 in combinations(group,2):
            out=pair_identity(w1,w2);pairs.append(out)
            count['nonzero_pairs']+=1;count['even_pairs']+=out['eps']==2
            count['same_t_pairs']+=w1[0]==w2[0];count['nontrivial_g']+=out['g']>1
            count['all_four_prime_coordinates']+=all(P.isprime(p) for p in (w1[3],w1[4],w2[3],w2[4]))
            if w1[3]==w2[3] or w1[4]==w2[4]:
                if w1[3]==w2[3]:
                    t1,a,b,r,s1,_=w1;t2,_,_,_,s2,_=w2
                else:
                    t1,b,a,s1,r,_=w1;t2,_,_,s2,_,_=w2
                assert 4*(t1**7-t2**7)==b*(s1-s2)*(s1+s2)
                R0=4*t1**7-b*s1*s1;assert R0==a*r*r
                assert all(P.isprime(p) for p in (r,s1,s2))
                count['shared_side_prime_pairs']+=1;shared.append([list(w1),list(w2)])
    return dict(counts=dict(count),certificates=pairs,shared_side_examples=shared)

def cached_audit():
    W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
    expected=json.loads((HERE/'parent_expected.json').read_text());rows=[]
    for cut in P.CUTS:
        w=W[str(cut)];e=expected[str(cut)]
        full=[v for v in w if v[-1]==4*v[0]]
        assert len(w)==e['N6'] and P.digest(w)==e['lower_sha256']
        assert len(full)==e['N7'] and P.digest([v[:5] for v in full])==e['full_sha256']
        coeff=defaultdict(list);fibers=defaultdict(list);fields=set()
        for v in full:
            q,I,C0=full_cert(tuple(v));coeff[v[1],v[2]].append(v)
            fibers[v[1],v[2],q['eps'],C0].append(v)
            D0,f=R.fundamental_and_conductor(q['delta']);fields.add(D0)
            assert pair_identity(v,v)['y']==0
        off=0
        for V in fibers.values():
            for v,u in combinations(V,2):pair_identity(v,u);off+=2
        rows.append(dict(X=1<<cut,authenticated_lower=len(w),full=len(full),coefficient_fibers=len(coeff),fixed_twist_fibers=len(fibers),max_coefficient_fiber=max(map(len,coeff.values()),default=0),offdiag_coefficient_pairs=sum(len(v)*(len(v)-1) for v in coeff.values()),offdiag_fixed_twist_pairs=off,maximal_fields=len(fields)))
    return rows

def receipt():
    return dict(scope='CL-TENSOR-24 restricted full-sector off-diagonal study; synthetic controls outside balanced bands',windows=cached_audit(),synthetic=synthetic_controls(),splits=split_controls(),sieve=sieve_controls())

class Tests(unittest.TestCase):
    def test_cache(self):
        rows=cached_audit();self.assertEqual(sum(r['authenticated_lower'] for r in rows),7607);self.assertEqual(sum(r['full'] for r in rows),59)
    def test_ideal_pair(self):
        c=synthetic_controls()['counts'];self.assertGreater(c['nonzero_pairs'],20);self.assertGreater(c['even_pairs'],0);self.assertGreater(c['same_t_pairs'],0);self.assertGreater(c['nontrivial_g'],0);self.assertGreater(c['shared_side_prime_pairs'],0)
    def test_prime_split(self):
        c=split_controls()['counts'];self.assertGreater(c['prime_product_collisions'],1000);self.assertGreater(c['both_nontrivial_factors'],0);self.assertGreater(c['direct_split_comparisons'],1000)
    def test_sieve(self):
        c=sieve_controls();self.assertEqual(c['weight_systems'],60);self.assertEqual(c['progressions'],720)

if __name__=='__main__':
    if '--receipt' in sys.argv:print(json.dumps(receipt(),sort_keys=True,indent=2))
    else:unittest.main()
