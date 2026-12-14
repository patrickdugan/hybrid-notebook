"""CL-TENSOR-15: exact symmetric-square chart tensor and dual lattice controls.
No external data or randomness. Parent witness cache is authenticated by CL-13 hashes.
"""
from collections import Counter, defaultdict
from math import gcd, isqrt, prod
from pathlib import Path
import gzip, hashlib, json, sys, unittest
import parent as P

HERE = Path(__file__).resolve().parent
CUTS = (16,20,24,26,28,30,32)
CHART_T = (11,17,23,31,42,60)

def tensor(x,D):
    B=P.reduced_basis(x,D); C=P.coefficient_basis(x,D)
    (u,v),(w,z)=B
    M=tuple(P.coords(f,C) for f in ((v*v,-u*u),(v*z,-u*w),(z*z,-w*w)))
    e=P.det(*B)//P.det(*C)
    k=(P.det(M[1],M[2]),-P.det(M[0],M[2]),P.det(M[0],M[1]))
    assert k==(e*w*z,-e*(u*z+w*v),e*u*v)
    assert gcd(gcd(k[0],k[1]),k[2])==1
    assert k[1]**2-4*k[0]*k[2]==D*D
    assert all(sum(k[j]*M[j][i] for j in range(3))==0 for i in range(2))
    assert gcd(u,w)==gcd(v,z)==1
    return B,C,M,k

def apply(M,m,n):
    return tuple(M[0][i]*m*m+2*M[1][i]*m*n+M[2][i]*n*n for i in range(2))

def lin(B,m,n): return tuple(m*B[0][i]+n*B[1][i] for i in range(2))

def chart_digits(x,D,B,C,M,m,n):
    r,s=lin(B,m,n); F=apply(M,m,n)
    a,b=lin(C,*F)
    assert (a,b)==(s*s,-r*r)
    assert (r-x*s)%D==(b+x*x*a)%D==0
    J=(r-x*s)//D; L=(b+x*x*a)//D
    assert (a,L)==(s*s,-2*x*s*J-D*J*J)
    return F

def signed_inverse_orbit(x,D):
    y=pow(x,-1,D)
    return {x,(-x)%D,y,(-y)%D}

def root_count(d,u,v):
    return sum((u*x*x+v)%d==0 for x in range(d) if gcd(x,d)==1)

def coefficient_box(x,D,B):
    z=-x*x%D
    return sum((B-z*a)//D-(-B-1-z*a)//D for a in range(-B,B+1))

def line_bound(D,B,v):
    H=max(map(abs,v))
    return (1+4*B*H//D)*(1+2*B//H)

def chart_scan(t):
    D=t**3; counts=Counter(); groups={}; content=Counter();
    # Tensor representation kept in the actual deterministic Gauss bases.
    for x in range(1,D):
        if gcd(x,D)!=1: continue
        B,C,M,k=tensor(x,D)
        a,b=B[0],C[0]; e=gcd(*b)
        assert D%e==0
        sp=P.norm(a)<=t*t; sc=P.norm(b)<=t*t
        wp=4*P.norm(a)>=D; wc=4*P.norm(b)>=D
        counts.update({'charts':1,'prime_short_euclid':int(sp),'cofactor_short_euclid':int(sc),
                       'both_short_euclid':int(sp and sc),'prime_well_rounded':int(wp),
                       'cofactor_well_rounded':int(wc),'both_well_rounded':int(wp and wc),
                       'cofactor_nonprimitive':int(e>1),'cofactor_content_multiple_t':int(e%t==0),
                       'cofactor_ratio_den_le4':int(t//gcd(t,e)<=4)})
        content[e]+=1
        if M in groups:
            x0,n=groups[M]
            assert x in signed_inverse_orbit(x0,D)
            groups[M]=(x0,n+1)
        else:groups[M]=(x,1)
    return dict(t=t,counts=dict(counts),distinct_tensors=len(groups),
                tensor_collision_excess=sum(n*(n-1) for _,n in groups.values()),
                max_tensor_multiplicity=max(n for _,n in groups.values()),
                cofactor_content_histogram=dict(sorted(content.items())))

def load_parent():
    expected=json.loads((HERE/'parent_expected.json').read_text())
    data=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
    for k in CUTS:
        W=data[str(k)]; E=expected[str(k)]
        assert len(W)==E['N6'] and P.digest(W)==E['lower_sha256']
        full=[w[:5] for w in W if w[-1]==4*w[0]]
        assert len(full)==E['N7'] and P.digest(full)==E['full_sha256']
    return data

def witness_scan(cut,W):
    counts=Counter(); content=Counter(); chart_groups=defaultdict(set); mats={}
    X=1<<cut
    for t,a,b,r,s,k in W:
        D=t**3
        # Canonicalize by the prime pair, not the larger integer product.
        if r>s:r,s,a,b=s,r,b,a
        x=r*pow(s,-1,D)%D
        B,C,M,ker=tensor(x,D); m,n=P.coords((r,s),B); c=P.coords((a,b),C)
        F=chart_digits(x,D,B,C,M,m,n)
        assert abs(P.det(c,F))==k*D
        assert P.det(c,F)%D==0 and gcd(m,n)==1
        assert gcd(*c)==gcd(a,b)
        eP,eC=gcd(*B[0]),gcd(*C[0]);assert D%eC==0
        H=max(map(abs,C[0])); d=D//eC
        uu,vv=C[0][0]//eC,C[0][1]//eC
        assert gcd(uu,vv)==1 and (uu*x*x+vv)%d==0
        assert gcd(uu*vv,d)==1
        assert (a*r*r+b*s*s)==k*D*D and X<=a*b<2*X
        # The exact primitive factorization gives a necessary condition on the actual chart tensor.
        key=(t,M)
        if key in mats:assert x in signed_inverse_orbit(mats[key],D)
        else:mats[key]=x
        full=k==4*t
        # All criteria are predeclared. Sup norm of this Euclidean minimum <=t
        # is sufficient for membership in the analytic short-vector region.
        shortP=max(map(abs,B[0]))<=t and eP==1
        shortC=H<=t
        ratioP=t//gcd(eP,t)<=4; ratioC=t//gcd(eC,t)<=4
        flags={'lower':True,'full':full,'cofactor_short_sup':shortC,
               'cofactor_short_euclid':P.norm(C[0])<=t*t,
               'cofactor_nonprimitive':eC>1,'cofactor_ratio_den_le4':ratioC,
               'cofactor_content_multiple_t':eC%t==0,
               'cofactor_linear_union':shortC or ratioC,
               'parent_selected_union':shortP or ratioP,
               'new_only':(shortC or ratioC) and not(shortP or ratioP),
               'combined_union':shortP or ratioP or shortC or ratioC,
               'both_well_rounded':4*P.norm(B[0])>=D and 4*P.norm(C[0])>=D,
               'prime_t_cofactor_nonprimitive':P.isprime(t) and eC>1}
        for key,val in flags.items():
            counts[key]+=int(val)
            if key not in ('lower','full'):counts['full_'+key]+=int(full and val)
        content[eC]+=1;chart_groups[t,x].add((r,s,a,b,k))
    return dict(X=X,counts=dict(counts),cofactor_content_histogram=dict(sorted(content.items())),
                charts=len(chart_groups),distinct_tensors=len(mats),max_chart_occupancy=max(map(len,chart_groups.values()),default=0),
                lower_sha256=P.digest(W))

class Tests(unittest.TestCase):
    def test_exact_tensor_and_rigidity(self):
        cases=0
        for D in range(2,121):
            seen={}
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                B,C,M,k=tensor(x,D)
                if M in seen:self.assertIn(x,signed_inverse_orbit(seen[M],D))
                seen[M]=x
                for m,n in ((1,0),(0,1),(1,1),(-2,3),(3,-1)):
                    chart_digits(x,D,B,C,M,m,n)
                cases+=1
        self.assertGreater(cases,4000)
    def test_box_line_bound(self):
        cases=0
        for D in range(2,81):
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                C=P.coefficient_basis(x,D);v=C[0];e=gcd(*v)
                self.assertEqual(D%e,0)
                for B in (1,3,7,15):
                    self.assertLessEqual(coefficient_box(x,D,B),line_bound(D,B,v))
                    cases+=1
        self.assertGreater(cases,7000)
    def test_root_extensions(self):
        cases=0
        for D in range(2,81):
            for x in range(1,D):
                if gcd(x,D)!=1:continue
                C=P.coefficient_basis(x,D);e=gcd(*C[0]);u,v=(z//e for z in C[0]);d=D//e
                self.assertEqual((u*x*x+v)%d,0)
                # At most e lifts per root in stripped modulus.
                self.assertLessEqual(root_count(D,e*u,e*v),e*root_count(d,u,v))
                # Unit square roots of one fixed full ratio extending x.
                y=x+(x%3)*D
                if gcd(y,D)!=1:continue
                roots=[x+j*D for j in range(D) if ((x+j*D)**2-y*y)%(D*D)==0]
                self.assertLessEqual(len(roots),4)
                cases+=1
        self.assertGreater(cases,1800)
    def test_primitive_fraction_separation(self):
        for D in (11,13,16,25,27):
            R=isqrt((D*D-1)//2)
            seen={}
            for r in range(1,R+1):
                for s in range(1,R+1):
                    if gcd(r,s)>1 or gcd(r*s,D)>1:continue
                    z=r*pow(s,-1,D*D)%(D*D)
                    self.assertNotIn(z,seen);seen[z]=(r,s)
    def test_denominator_conditions(self):
        for t in range(2,101):
            for e in range(1,2*t+1):
                self.assertEqual(t**3%e==0,t%P.least_power_multiple(e,3)==0)
                g=gcd(e,t);f=e//g;den=t//g
                self.assertEqual(t**3%e==0,t%den==0 and t%P.least_power_multiple(f,2)==0)

def receipt():
    data=load_parent()
    return {'scope':'restricted balanced unit-cofactor sector; full arithmetic average open',
            'chart_census':[chart_scan(t) for t in CHART_T],
            'windows':[witness_scan(k,data[str(k)]) for k in CUTS],
            'parent_cache_sha256':hashlib.sha256((HERE/'lower_witnesses.json.gz').read_bytes()).hexdigest()}

if __name__=='__main__':
    if sys.argv[1:]==['--receipt']:print(json.dumps(receipt(),sort_keys=True,indent=2))
    else:unittest.main()
