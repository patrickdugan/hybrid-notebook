"""CL-TENSOR-12: diagonal-free ratio correlations and t^5 carry replay."""
from collections import Counter, defaultdict
from fractions import Fraction as F
from math import gcd, isqrt, prod
from pathlib import Path
import argparse, hashlib, json, subprocess, tempfile, unittest

HERE=Path(__file__).resolve().parent
CUTS=(16,20,24,26,28)

def factors(n):
    out=[];p=2
    while p*p<=n:
        if n%p==0:
            e=0
            while n%p==0:n//=p;e+=1
            out.append((p,e))
        p+=1
    if n>1:out.append((n,1))
    return out

def sign_split(x,y,t,j):
    """For unequal units with x^2=y^2 mod t^j, assign all prime-power divisibility."""
    q=t**j;assert x!=y and gcd(x*y,t)==1 and (x*x-y*y)%q==0
    a=b=1
    for p,e in factors(t):
        z=p**(e*j)
        if p==2:
            assert j>=2
            if (x-y)%4==0:a*=z//2;b*=2
            else:a*=2;b*=z//2
        elif (x-y)%p==0:a*=z
        else:b*=z
    assert a*b==q and (x-y)%a==0 and (x+y)%b==0
    return a,b

def prime_band(t):
    X=(400*t**4+120)//121;X5=X**5
    hi=isqrt(isqrt(isqrt(X5)))//4
    sieve=bytearray(b'\1')*(hi+1);sieve[:2]=b'\0\0'
    for p in range(2,isqrt(hi)+1):
        if sieve[p]:sieve[p*p::p]=b'\0'*((hi-p*p)//p+1)
    return [p for p in range(2,hi+1) if sieve[p] and gcd(p,70*t)==1 and (5*p)**8>=X5 and (4*p)**8<=X5]

def prime_ratios(P,t,j):
    q=t**j;out=Counter();first={};witnesses=[]
    inv={s:pow(s,-2,q) for s in P}
    for r in P:
        for s in P:
            if r==s:continue
            z=r*r*inv[s]%q
            if z in first:
                rr,ss=first[z];x,y=r*ss,rr*s
                a,b=sign_split(x,y,t,j)
                if len(witnesses)<3:witnesses.append([r,s,rr,ss,a,b])
            else:first[z]=(r,s)
            out[z]+=1
    return out,witnesses

def scan(t):
    # Deliberately small separable diagnostic box, not the full CL-11 curved domain.
    L=t*t;U=2*L-1;A=[a for a in range(L,U+1) if gcd(a,t)==1];P=prime_band(t)
    assert P and 2*max(P)**2<t**5 and 2*U*U<t**5
    q=t**6;d=t**5
    B5,w5=prime_ratios(P,t,5);B6,w6=prime_ratios(P,t,6)
    prefix=[0]*(U+1)
    for x in range(1,U+1):prefix[x]=prefix[x-1]+(gcd(x,t)==1)
    E=0;N5p=N5m=N6p=N6m=0
    for i,b in enumerate(A):
        inv=pow(b,-1,q)
        for a in A[:i]:
            z=a*inv%q;z5=z%d
            N5p+=2*B5[z5];N5m+=2*B5[-z5%d]
            N6p+=2*B6[z];N6m+=2*B6[-z%q]
            h=gcd(a,b);u,v=a//h,b//h
            lo=(L+u-1)//u;hi=U//v
            E+=2*(prefix[hi]-prefix[lo-1])
    freq=Counter(a*r*r%q for a in A for r in P);lower=Counter()
    for z,n in freq.items():lower[z%d]+=n
    def counts(f,m):return sum(n*(n-1) for n in f.values()),sum(n*f.get(-z%m,0) for z,n in f.items())
    assert counts(freq,q)==(N6p,N6m) and counts(lower,d)==(N5p,N5m)
    EB5=sum(x*x for x in B5.values());EB6=sum(x*x for x in B6.values());base=len(P)*(len(P)-1)
    assert EB6>=base and EB5>=EB6
    if len(factors(t))==1 and (t%2 or t**6//2>2*max(P)**2):assert EB6==base
    return dict(t=t,coefficients=len(A),primes=len(P),products=len(A)*len(P),positive5=N5p,negative5=N5m,positive6=N6p,negative6=N6m,
                neg_projection=str(F(N5m,t)),neg_residual=str(N6m-F(N5m,t)),coefficient_energy=E,prime_energy5=EB5,prime_energy6=EB6,
                prime_ratio_offdiag5=EB5-base,prime_ratio_offdiag6=EB6-base,prime_collision_examples5=w5,prime_collision_examples6=w6,
                high_coefficient_energy=str(E-F(E,t)),high_prime_energy=str(EB6-F(EB5,t)))

def audit(row,expected):
    rec=row['lower_witnesses'];digest=hashlib.sha256(json.dumps(rec,separators=(',',':')).encode()).hexdigest()
    assert digest==expected['lower_witness_sha256'] and row['instances']==expected['instances']
    assert row['full_witnesses']==expected['full_witnesses']
    assert len(rec)==expected['lower_total']
    by=defaultdict(Counter);ratios=defaultdict(Counter);cof=defaultdict(Counter);prime_pairs=defaultdict(lambda:defaultdict(set))
    for t,a,b,r,s,k in rec:
        q=t**6;assert (a*r*r+b*s*s)==k*q and gcd(a*b*r*s,t)==1
        assert 3*t<k<5*t and row['X']<=a*b<2*row['X']
        h=gcd(a,b);by[t]['N6']+=1;by[t]['N7']+=k==4*t
        by[t]['content_ge_t']+=h>=t
        by[t]['one_square_cofactor']+=isqrt(a)**2==a or isqrt(b)**2==b
        z=r*r*pow(s,-2,q)%q;ratios[t][z]+=1;cof[t][(a//h,b//h)]+=1;prime_pairs[t][z].add((r,s))
    rows=[]
    for rr in row['rows']:
        t=rr['t'];n5=rr['lower'];n6=sum(n for k,n in rr['nonzero_carries'] if k%t==0)
        assert n6==by[t]['N6'] and rr['full']==by[t]['N7']
        rows.append(dict(t=t,N5=n5,N6=n6,N7=rr['full'],projection=str(F(n5,t)),residual=str(n6-F(n5,t)),
                         content_ge_t=by[t]['content_ge_t'],one_square_cofactor=by[t]['one_square_cofactor'],
                         repeated_squared_slope_edges=sum(n for n in ratios[t].values() if n>1),
                         squared_slope_distinct_prime_pair_collisions=sum(len(v)*(len(v)-1) for v in prime_pairs[t].values()),
                         repeated_primitive_cofactor_edges=sum(n for n in cof[t].values() if n>1)))
    return dict(X=row['X'],instances=row['instances'],brute_digits=row['brute_digits'],lower_witness_sha256=digest,
                N5=sum(r['N5'] for r in rows),N6=len(rec),N7=len(row['full_witnesses']),
                projection=str(sum((F(r['projection']) for r in rows),F(0))),rows=rows)

class Tests(unittest.TestCase):
    def test_split(self):
        count=0
        for t in range(2,16):
            q=t*t
            for x in range(1,q):
                if gcd(x,t)!=1:continue
                for y in range(1,x):
                    if gcd(y,t)==1 and (x*x-y*y)%q==0:
                        sign_split(x,y,t,2);count+=1
        self.assertGreater(count,500)
    def test_ratio_identities(self):
        for t in (11,12,13,15):
            row=scan(t);self.assertGreater(row['products'],0)
            L=t*t;A=[a for a in range(L,2*L) if gcd(a,t)==1];q=t**6
            C=Counter(a*pow(b,-1,q)%q for a in A for b in A if a!=b)
            self.assertEqual(row['coefficient_energy'],sum(v*v for v in C.values()))
    def test_even_sign_split(self):
        for t in (2,4,6,8,10,12):
            q=t**2
            sign_split(1,1+q//2,t,2)
    def test_distinct_ratio(self):
        for t in (7,11,13,17):
            P=prime_band(t);B,_=prime_ratios(P,t,6)
            self.assertEqual(sum(B.values()),len(P)*(len(P)-1));self.assertTrue(all(n==1 for n in B.values()))

def receipt(cached=False,cuts=CUTS):
    expected={r['X']:r for r in json.loads((HERE/'parent_summary.json').read_text())}
    with tempfile.TemporaryDirectory() as tmp:
        exe=Path(tmp)/'lower'
        if not cached:
            subprocess.run(['g++','-std=c++17','-O3','-Wall','-Wextra','-Werror',str(HERE/'lower_projection.cpp'),'-o',str(exe)],check=True)
            assert int(subprocess.check_output([str(exe),'--test'],text=True))==31590
        rows=[audit(json.loads(Path(f'/tmp/cl12_{k}.json').read_text() if cached else subprocess.check_output([str(exe),str(k)],text=True)),expected[1<<k]) for k in cuts]
    return dict(scope='actual W_t nested carry census plus independent small separable ratio boxes',floor_sum_cases=31590,
                boxes=[scan(t) for t in (11,17,23,31,35,42,47,60,72)],windows=rows)

if __name__=='__main__':
    import sys
    if sys.argv[1:2]==['--receipt']:
        p=argparse.ArgumentParser();p.add_argument('--cached',action='store_true');p.add_argument('--cuts',nargs='+',type=int,default=CUTS);a=p.parse_args(sys.argv[2:]);print(json.dumps(receipt(a.cached,a.cuts),indent=2,sort_keys=True))
    else:unittest.main()
