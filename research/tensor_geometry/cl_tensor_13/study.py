"""CL-TENSOR-13: continued-fraction and weighted lattice certificates."""
import argparse, hashlib, json, subprocess, tempfile, unittest
from collections import Counter, defaultdict
from fractions import Fraction as F
from math import gcd, isqrt
from pathlib import Path
import arithmetic_parent as ar

HERE=Path(__file__).resolve().parent
CUTS=(16,20,24,26,28,30,32)

def digest(obj):
    return hashlib.sha256(json.dumps(obj,separators=(',',':'),sort_keys=True).encode()).hexdigest()

def sf(n):
    d=1;p=2
    while p*p<=n:
        e=0
        while n%p==0:n//=p;e+=1
        if e%2:d*=p
        p+=1
    return d*n

def fundamental(d):
    return (d%4==3 and sf(d)==d) or (d%4==0 and d//4%4 in (1,2) and sf(d//4)==d//4)

def forms(t,a,b,r,s):
    d=a*b;A=t*t;y=r*s;w=2*t**7-a*r*r
    if not fundamental(d) or gcd(A,d*y)!=1:return set()
    out=set();parity=(-d)%2
    for z in {w,-w}:
        if (z-parity*y)%2:continue
        x=(z-parity*y)//2;root=-x*pow(y,-1,A)%A;B=2*root-parity
        if B>A:B-=2*A
        if (B*B+d)%(4*A):continue
        C=(B*B+d)//(4*A)
        if A>C or (A==C and B<0):continue
        f=(A,B,C);assert ar.power(f,7,-d)==ar.identity(-d) and f!=ar.identity(-d)
        out.add((-d,A,B,C))
    return out

def cf_pairs(z,q,B,P):
    assert 2*P<q
    oldr,r=q,z;olda,a=0,1
    while r and abs(a)<=B:
        if a>0 and r<=B and a*r<=P and gcd(a,r)==gcd(a,q)==1:
            assert a*z%q==r
            digit=oldr//r
            assert F(q,a*r)-2<digit<=F(q,a*r)
            yield a,r,digit
        k,newr=divmod(oldr,r);oldr,r=r,newr;olda,a=a,olda-k*a

def compact(row):
    return dict(instances=row['instances'],N5=sum(sum(n for _,n in x['nonzero_carries']) for x in row['rows']),
                carry_sha256=digest([(x['t'],x['nonzero_carries']) for x in row['rows']]),
                lower_sha256=digest(row['lower_witnesses']),full_sha256=digest(row['full_witnesses']))

def audit(row):
    X=row['X'];W=row['lower_witnesses']; full=row['full_witnesses'];N6=Counter();N7=Counter();kernel=Counter();joint=0;maxg=0;genuine=set()
    assert W==sorted(W) and len(W)==len({tuple(w) for w in W})
    assert full==[w[:5] for w in W if w[-1]==4*w[0]]
    for t,a,b,r,s,k in W:
        q=t**6;assert a*r*r+b*s*s==k*q and 3*t<k<5*t
        assert X<=a*b<2*X and a*r*r<=b*s*s and max(a*r*r,b*s*s)<4*t**7
        assert gcd(a*b*r*s,t)==1 and r!=s and 4*t**4>=X and 25*t**4<=9*X
        assert all((5*v)**8>=X**5 and (4*v)**8<=X**5 for v in (r,s))
        # Reconstruct both rational quantities directly from the sixth-power residues.
        h=gcd(a,b);aa,bb=a//h,b//h;x=r*pow(s,-1,q)%q;z=-x*x%q
        assert 2*r*s<q and 2*aa*bb<q
        assert any(u==s and v==r for u,v,_ in cf_pairs(x,q,max(r,s),r*s))
        assert any(u==aa and v==bb for u,v,_ in cf_pairs(z,q,max(aa,bb),aa*bb));joint+=1
        d1,d2=sf(a),sf(b);u,v=isqrt(a//d1),isqrt(b//d2);g=gcd(u,v);maxg=max(maxg,g)
        assert d1*u*u==a and d2*v*v==b and k%(g*g)==0
        assert gcd(u*r//g,v*s//g)==1
        assert (d1*(u*r//g)**2+d2*(v*s//g)**2)%q==0
        assert min(r*r,s*s)>=2*k*t**3 and gcd(r*s,2*k*t)==1
        assert isqrt(k*a)**2!=k*a and isqrt(k*b)**2!=k*b
        kernel['D_le_t2']+=d1*d2<=t*t;kernel['D_le_t3']+=d1*d2<=t**3;kernel['square_gcd_gt1']+=g>1
        N6[t]+=1;N7[t]+=k==4*t
    for t,a,b,r,s in full:
        fs=forms(t,a,b,r,s);assert not(genuine&fs);genuine.update(fs)
    mean=F(0);rows=[]
    for r in row['rows']:
        t=r['t'];assert r['N5']==sum(n for _,n in r['nonzero_carries'])
        assert r['N6']==N6[t] and r['N7']==N7[t]
        assert r['N6']==sum(n for k,n in r['nonzero_carries'] if k%t==0)
        mean+=F(r['N5'],t);rows.append({k:v for k,v in r.items() if k!='nonzero_carries'})
    assert row['N5']==sum(r['N5'] for r in rows) and row['N6']==len(W) and row['N7']==len(full)
    return dict(X=X,**compact(row),N6=len(W),N7=len(full),projection=str(mean),residual=str(len(W)-mean),
                primitive_candidates=row['primitive_candidates'],accepted_primitive=row['accepted_primitive'],multi_candidates=row['multi_candidates'],
                fallback_instances=row['fallback_instances'],joint_cf_certificates=joint,max_square_gcd=maxg,kernel_diagnostics=dict(kernel),
                actual_signed_forms=[list(f) for f in sorted(genuine)],full_witnesses=full,rows=rows)

class Tests(unittest.TestCase):
    def test_cf(self):
        cases=0
        for q in range(17,90):
            for z in range(1,q):
                if gcd(z,q)!=1:continue
                P=(q-1)//2;B=12
                want={(a,a*z%q) for a in range(1,B+1) if gcd(a,q)==1 and 0<a*z%q<=B and a*(a*z%q)<=P and gcd(a,a*z%q)==1}
                self.assertEqual(want,{(a,b) for a,b,_ in cf_pairs(z,q,B,P)});cases+=1
        self.assertGreater(cases,1000)
    def test_lattice_packing(self):
        cases=0
        for q in range(3,40):
            for d1 in range(1,8):
                for d2 in range(1,8):
                    if gcd(d1*d2,q)!=1:continue
                    for K in (1,2,5):
                        by=defaultdict(list)
                        for x in range(1,isqrt(K*q//d1)+1):
                            for y in range(1,isqrt(K*q//d2)+1):
                                if gcd(x,y)!=1 or gcd(x*y,q)!=1 or d1*x*x+d2*y*y>K*q or (d1*x*x+d2*y*y)%q:continue
                                by[x*pow(y,-1,q)%q].append((x,y))
                        for v in by.values():
                            self.assertLessEqual((len(v)-1)**2*d1*d2,4*K*K)
                            for i,(x,y) in enumerate(v):
                                for u,w in v[:i]:self.assertNotEqual(x*w-y*u,0);self.assertEqual((x*w-y*u)%q,0)
                        cases+=1
        self.assertGreater(cases,2000)
    def test_scale_unit(self):
        for t in range(2,25):
            for k in range(1,5*t):
                for h in range(1,2*t):
                    if gcd(h,t)==1:
                        self.assertEqual(k%t==0,(h*k)%t==0)
                        self.assertEqual(k%(t*t)==0,(h*k)%(t*t)==0)

def compile_cpp(name,dir):
    p=dir/name;subprocess.run(['g++','-std=c++17','-O3','-Wall','-Wextra','-Werror',str(HERE/(name+'.cpp')),'-o',str(p)],check=True);return p

def verify_reference(rows,dir):
    ref=compile_cpp('reference',dir);assert int(subprocess.check_output([str(ref),'--test']))==31590
    refs={}
    for k in (16,20,24,26,28):
        v=compact(json.loads(subprocess.check_output([str(ref),str(k)])))
        assert v==compact(rows[k]);refs[str(k)]=v
    r=json.loads(subprocess.check_output([str(ref),'30','131']));v=dict(rows[30]);v['rows']=[x for x in v['rows'] if x['t']==131];v['lower_witnesses']=[w for w in v['lower_witnesses'] if w[0]==131];v['full_witnesses']=[w for w in v['full_witnesses'] if w[0]==131];v['instances']=r['instances']
    assert compact(r)==compact(v);refs['30_t131']=compact(r)
    exe=compile_cpp('full_reference',dir);r=json.loads(subprocess.check_output([str(exe),'32']));unit=[w for w in r['witnesses'] if gcd(w[0],w[1]*w[2])==1]
    assert unit==rows[32]['full_witnesses'] and r['instances']==rows[32]['instances'];refs['32_full']=dict(instances=r['instances'],raw=r['raw'],unit=len(unit),raw_sha256=digest(r['witnesses']),unit_sha256=digest(unit))
    return refs

def receipt(cached=False,reference=False):
    expected=json.loads((HERE/'parent_expected.json').read_text())
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp);exe=compile_cpp('reconstruct',p);tests=int(subprocess.check_output([str(exe),'--test']));assert tests==61548
        rows={k:json.loads(Path(f'/tmp/cl13_{k}.json').read_text() if cached else subprocess.check_output([str(exe),str(k)])) for k in CUTS}
        for k in CUTS[:-1]:
            v=compact(rows[k]);w=expected[str(k)];assert all(v[x]==y for x,y in w.items())
        out=dict(scope='restricted balanced unit-cofactor sector; no general asymptotic',reconstruction_tests=tests,windows=[audit(rows[k]) for k in CUTS])
        if reference:out['reference']=verify_reference(rows,p)
        return out

if __name__=='__main__':
    import sys
    if sys.argv[1:2]==['--receipt']:
        p=argparse.ArgumentParser();p.add_argument('--cached',action='store_true');p.add_argument('--reference',action='store_true');a=p.parse_args(sys.argv[2:]);print(json.dumps(receipt(a.cached,a.reference),indent=2,sort_keys=True))
    else:unittest.main()
