"""CL-TENSOR-11: coherent complementary-residue lift blocks.
Python standard library and the pinned CL-10 projection.cpp (GCC C++17 + Boost).
"""
from collections import Counter, defaultdict
from fractions import Fraction as F
from itertools import product
from math import gcd, isqrt
from pathlib import Path
import argparse, hashlib, json, subprocess, tempfile, unittest

HERE = Path(__file__).resolve().parent


def blocks(t, edges):
    """Edges are pairs of positive integer one-side products, not residue pairs."""
    d=t**6; Q=t*d
    out={}; seen=set()
    for n,m in edges:
        assert 0<n<m<4*Q and gcd(n*m,t)==1 and (n+m)%d==0
        assert (n,m) not in seen; seen.add((n,m))
        a,b=n%d,m%d
        assert a+b==d and a!=b
        if a>b: n,m,a,b=m,n,b,a
        left,right,h=out.setdefault(a,(set(),set(),Counter()))
        left.add(n);right.add(m);h[(n+m)//d%t]+=1
    return out


def metrics(t, edges):
    out=blocks(t,edges); mean=var=F(0)
    worst=full=singleton_edges=flat_edges=0; max_nodes=0; multi=0; same_pairs=0
    for left,right,h in out.values():
        a,b=len(left),len(right); e=sum(h.values())
        for side in (left,right):
            assert max(Counter(n//(t**6)%t for n in side).values())<=4
        M=max(h.values());assert M<=4*min(a,b)<=16*t
        max_nodes=max(max_nodes,a,b)
        same_pairs+=a*(a-1)+b*(b-1)
        mean+=F(e,t);var+=F(sum(v*v for v in h.values()),t)-F(e,t)**2
        full+=h[0];worst+=M
        if e==1:singleton_edges+=1
        else:multi+=1
        if M==e:flat_edges+=e
    assert var<=16*len(edges)
    return dict(blocks=len(out),edges=len(edges),full=full,mean=str(mean),variance=str(var),
                worst=worst,singleton_edges=singleton_edges,flat_edges=flat_edges,
                multi_edge_blocks=multi,max_side_nodes=max_nodes,ordered_same_side_pairs=same_pairs)


def rotate_digit(n,t,u):
    d=t**6;Q=t*d
    return (n+u*d)%Q


def explicit_rotated_count(t,left,right,edges,u,v):
    """Frozen edges, independent translations of all product residues on each side."""
    Q=t**7
    return sum((rotate_digit(n,t,u)+rotate_digit(m,t,v))%Q==0 for n,m in edges)


def isprime(n):
    return n>=2 and all(n%d for d in range(2,isqrt(n)+1))


def fermat_quotient(x,p):
    assert isprime(p) and gcd(x,p)==1
    z=pow(x,p-1,p*p); assert (z-1)%p==0
    return (z-1)//p


def slices(records):
    counts=defaultdict(Counter)
    for t,a,b,r,s,k in records:
        x=r*pow(s,-1,t*t)%(t*t); full=k==4*t
        labels=['all']
        if x<t: labels.append('zero_second_digit')
        if any(pow(x,n,t*t)==1 for n in range(1,7)):labels.append('order_at_most_6')
        if isprime(t):
            labels.append('prime_t');q=fermat_quotient(x,t)
            assert (2*q-fermat_quotient(-b,t)+fermat_quotient(a,t))%t==0
            if q==0:labels.append('prime_q_zero')
            if q in {0,1,t-1}:labels.append('prime_q_zero_pm_one')
            if any(pow(x,n,t*t)==1 for n in range(1,isqrt(t)+1)):labels.append('prime_order_at_most_sqrt_t')
        for name in labels:
            counts[name]['lower']+=1;counts[name]['full']+=full
    return {name:dict(lower=counts[name]['lower'],full=counts[name]['full']) for name in
            ('all','zero_second_digit','order_at_most_6','prime_t','prime_q_zero','prime_q_zero_pm_one','prime_order_at_most_sqrt_t')}


def audit(row, expected):
    rec=row['lower_witnesses']; X=row['X']; dig=hashlib.sha256(json.dumps(rec,separators=(',',':')).encode()).hexdigest()
    assert dig==expected['lower_witness_sha256'] and row['instances']==expected['instances']
    assert len(rec)==expected['lower_total'] and row['full_witnesses']==expected['full_witnesses']
    assert row['rows']==expected['rows']
    by=defaultdict(list); mapping={}
    for t,a,b,r,s,k in rec:
        d=t**6;Q=t*d; n=a*r*r;m=b*s*s
        assert n<m and n+m==k*d and 3*t<k<5*t and X<=a*b<2*X
        assert isprime(r) and isprime(s) and r!=s and r*r*s*s>4*Q
        for z,ar in ((n,(a,r)),(m,(b,s))):
            assert mapping.setdefault((t,z),ar)==ar
        by[t].append((n,m))
    rows=[dict(t=t,**metrics(t,es)) for t,es in sorted(by.items())]
    totals={k:sum(r[k] for r in rows) for k in ('blocks','edges','full','worst','singleton_edges','flat_edges','multi_edge_blocks','ordered_same_side_pairs')}
    totals['max_side_nodes']=max((r['max_side_nodes'] for r in rows),default=0)
    totals['mean']=str(sum((F(r['mean']) for r in rows),F(0)))
    totals['variance']=str(sum((F(r['variance']) for r in rows),F(0)))
    assert totals['mean']==expected['projection'] and totals['full']==expected['full_total']
    return dict(X=X,instances=row['instances'],lower_sha256=dig,**totals,slices=slices(rec),rows=rows)


class Tests(unittest.TestCase):
    def test_block_rotations(self):
        cases=0
        for t in range(2,9):
            d=t**6;Q=t*d
            for a in (1,d-1):
                left=[Q+a+i*d for i in range(t)]
                right=[2*Q+d-a+i*d for i in range(t)]
                E=[(n,m) for i,n in enumerate(left) for j,m in enumerate(right) if (i+2*j)%3!=1]
                M=metrics(t,E);h=Counter((n+m)//d%t for n,m in E)
                vals=[]
                for u,v in product(range(t),repeat=2):
                    z=explicit_rotated_count(t,left,right,E,u,v);self.assertEqual(z,h[-(u+v)%t]);vals.append(z);cases+=1
                mean=F(sum(vals),t*t);var=F(sum(z*z for z in vals),t*t)-mean**2
                self.assertEqual(mean,F(M['mean']));self.assertEqual(var,F(M['variance']));self.assertEqual(max(vals),M['worst'])
                j=max(range(t),key=lambda k:h[k]);vs=[-(j+u)%t for u in range(t)]
                self.assertEqual(sorted(vs),list(range(t)))
                self.assertTrue(all(explicit_rotated_count(t,left,right,E,u,v)==M['worst'] for u,v in enumerate(vs)))
        self.assertEqual(cases,406)
    def test_capacity_four(self):
        t=5;d=t**6;Q=t*d;a=1
        L=[a+i*d+j*Q for i in range(t) for j in range(4)]
        R=[d-a+i*d+j*Q for i in range(t) for j in range(4)]
        E=[tuple(sorted((x,y))) for x,y in product(L,R)]
        M=metrics(t,E);self.assertEqual(M['worst'],16*t);self.assertEqual(F(M['variance']),0)
        self.assertEqual(M['edges'],16*t*t)
    def test_synthetic_singletons(self):
        for t in range(3,10):
            d=t**6;Q=t*d;a=[v for v in range(1,d//2) if gcd(v,t)==1][:t*t]
            E=[(Q+v+(i%t)*d,2*Q+d-v+((-2*i)%t)*d) for i,v in enumerate(a)]
            M=metrics(t,E);self.assertEqual(M['worst'],len(E));self.assertEqual(M['singleton_edges'],len(E))
            self.assertEqual(F(M['mean']),F(len(E),t))
            self.assertTrue(all(3*Q<n+m<5*Q for n,m in E))
    def test_fermat_quotient(self):
        for p in (2,3,5,7,11,13,17,19,23,31):
            for a in range(1,p):
                qs=[fermat_quotient(a+p*j,p) for j in range(p)]
                self.assertEqual(sorted(qs),list(range(p)))
                for j in range(p):self.assertEqual(qs[j],(qs[0]-j*pow(a,-1,p))%p)
    def test_root_extensions(self):
        # Independently enumerate all unit roots at t^3 and group by t^2.
        for t in range(2,20):
            d=t*t;Q=t**3;groups=Counter((x%d,x*x%Q) for x in range(1,Q) if gcd(x,t)==1)
            self.assertLessEqual(max(groups.values()),4)
            if t%2:self.assertEqual(max(groups.values()),1)
    def test_farey(self):
        for R,d in ((5,26),(7,50),(9,82),(12,145)):
            seen={}
            for r,s in product(range(1,R+1),repeat=2):
                if gcd(r,s)==1 and gcd(s,d)==1:
                    x=r*pow(s,-1,d)%d;self.assertNotIn(x,seen);seen[x]=(r,s)


def receipt(cuts=(16,20,24,26,28,30),cached=False):
    expected={r['X']:r for r in json.loads((HERE/'parent_summary.json').read_text())}
    with tempfile.TemporaryDirectory() as tmp:
        exe=Path(tmp)/'projection'
        if not cached:
            subprocess.run(['g++','-std=c++17','-O3','-Wall','-Wextra','-Werror',str(HERE/'projection.cpp'),'-o',str(exe)],check=True)
            assert int(subprocess.check_output([str(exe),'--test'],text=True))==31590
        rows=[]
        for k in cuts:
            row=json.loads(Path(f'/tmp/cl11_{k}.json').read_text() if cached else subprocess.check_output([str(exe),str(k)],text=True))
            rows.append(audit(row,expected[1<<k]))
    return dict(scope='frozen lower-congruence graph; rotations are not arithmetic prime-square products',floor_sum_cases=31590,windows=rows)


if __name__=='__main__':
    import sys
    if sys.argv[1:2]==['--receipt']:
        parser=argparse.ArgumentParser();parser.add_argument('--cuts',nargs='+',type=int,default=[16,20,24,26,28,30]);parser.add_argument('--cached',action='store_true');a=parser.parse_args(sys.argv[2:]);print(json.dumps(receipt(tuple(a.cuts),a.cached),indent=2,sort_keys=True))
    else:unittest.main()
