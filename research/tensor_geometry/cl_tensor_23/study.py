"""CL-TENSOR-23: signed ideal exponent geometry and power-heavy moduli.
Exact integer tests; logarithmic packing is proved separately in REPORT.md.
"""
from collections import Counter, defaultdict
from functools import lru_cache
from itertools import combinations, product
from math import gcd, isqrt, prod
from pathlib import Path
from fractions import Fraction
import gzip, json, sys, unittest
import packing_parent as K
import ratio_parent as R
import joint_parent as J
import cube_parent as C
import parent as P

HERE=Path(__file__).resolve().parent
ALPHABET=(2,3,5,7,11,13)

def cls(I,delta): return R.class_form(I,delta)
def cp(I,n,delta): return K.class_power(cls(I,delta),n,delta)
def identity(delta): return K.identity(delta)
def fac(n): return K.factors(n)
def vector(I,delta):
    sig=K.signature(I,delta)
    return {p:e*(1 if sig[p] else -1) for p,e in fac(J.norm(I))}

def add_vectors(*terms):
    out=Counter()
    for coeff,v in terms:
        for p,e in v.items():out[p]+=coeff*e
    return {p:e for p,e in out.items() if e}

def vector_key(v): return tuple(sorted(v.items()))
def vnorm(v): return prod(p**abs(e) for p,e in v.items())
def restrict(I,n):
    assert J.norm(I)%n==0
    return ((n,0),(I[1][0]%n,1))

def primitive_product(terms,delta):
    Q=J.O
    for a,I in terms:
        Q=J.prod(Q,J.power(I if a>=0 else J.bar(I,delta),abs(a),delta),delta)
    content=gcd(*(v for row in Q for v in row))
    V=J.scale(Q,content)
    assert J.primitive(V)
    return V,content

def relation(terms,delta):
    Q,g=primitive_product(terms,delta)
    v=add_vectors(*[(a,vector(I,delta)) for a,I in terms])
    assert vector(Q,delta)==v and J.norm(Q)==vnorm(v)
    assert gcd(J.norm(Q),delta)==1
    return Q,g,v

def norm_gap(I,J0,delta,n=7):
    assert cp(I,n,delta)==cp(J0,n,delta)
    Q,g,v=relation(((1,I),(-1,J0)),delta)
    assert cp(Q,n,delta)==identity(delta)
    assert J.norm(Q)*g*g==J.norm(I)*J.norm(J0)
    if I!=J0:
        assert v and Q!=J.O
        assert 4*J.norm(Q)**n>=abs(delta)
        assert 4*(J.norm(I)*J.norm(J0))**n>=abs(delta)*g**(2*n)
    else: assert Q==J.O
    return g,J.norm(Q)

def decompose(I,delta,d):
    t=J.norm(I); m=prod(p**(e//d) for p,e in fac(t)); b=t//m**d
    L,B=restrict(I,m),restrict(I,b)
    assert all(e<d for _,e in fac(b))
    assert J.prod(J.power(L,d,delta),B,delta)==I
    assert cp(L,14*d,delta)==cls(J.prod(J.power(I,14,delta),J.power(J.bar(B,delta),14,delta),delta),delta)
    return m,b,L,B

def powerful_decompose(I,delta):
    t=J.norm(I)
    if any(e==1 for _,e in fac(t)):return None
    w=prod(p for p,e in fac(t) if e%2)
    m=isqrt(t//w**3); assert m*m*w**3==t and all(e==1 for _,e in fac(w))
    L,B=restrict(I,m),restrict(I,w)
    assert J.prod(J.square(L,delta),J.power(B,3,delta),delta)==I
    assert cp(L,28,delta)==cls(J.prod(J.power(I,14,delta),J.power(J.bar(B,delta),42,delta),delta),delta)
    return m,w,L,B

def signed_pairs(S,delta):
    """Strict class injectivity on distinct exponent vectors, no orientation sampling."""
    S=sorted(set(S));Y=max(map(J.norm,S))
    assert 4*Y**4<abs(delta)
    target=cp(S[0],7,delta)
    assert K.class_power(target,2,delta)==identity(delta)
    assert all(cp(I,7,delta)==target for I in S)
    vectors={():identity(delta)}; classes={identity(delta):()}
    for I,J0 in product(S,repeat=2):
        for a,b in product((-1,1),repeat=2):
            Q,g,v=relation(((a,I),(b,J0)),delta)
            q=cls(Q,delta);key=vector_key(v)
            assert J.norm(Q)<=Y**2 and cp(Q,7,delta)==identity(delta)
            assert vectors.get(key,q)==q and classes.get(q,key)==key
            vectors[key]=q;classes[q]=key
    coprime=all(gcd(J.norm(I),J.norm(J0))==1 for I,J0 in combinations(S,2)) and all(J.norm(I)>1 for I in S)
    if coprime: assert len(vectors)==2*len(S)**2+1
    # Projective-line separation when the norm band excludes cubes and each
    # oriented conjugate pair is counted once.
    projective=0
    norms=[J.norm(I) for I in S]
    if min(norms)>1 and max(norms)<min(norms)**3:
        # Squaring removes the common 2-primary target. Powers of squares
        # represent the projective lines without computing a class-group basis.
        lines={}
        for I in S:
            q=cp(I,2,delta);assert q!=identity(delta)
            line=tuple(sorted(K.class_power(q,j,delta) for j in range(1,7)))
            if line in lines:assert I==lines[line] or I==J.bar(lines[line],delta)
            else:lines[line]=I
        projective=len(lines)
    return dict(ideals=len(S),signed_classes=len(classes),coprime=coprime,projective_lines=projective)

def finite_field_mul(x,y,m):
    # F7, F7[X]/(X^2+1), F7[X]/(X^3-2). Last two irreducible.
    a=[0]*(2*m-1)
    for i,u in enumerate(x):
        for j,v in enumerate(y):a[i+j]+=u*v
    if m>1:
        coeff=-1 if m==2 else 2
        for i in range(2*m-2,m-1,-1):a[i-m]+=coeff*a[i]
    return tuple(v%7 for v in a[:m])

def abstract_barrier(m):
    E=list(product(range(7),repeat=m));zero=(0,)*(1+2*m)
    S=[(1,)+x+finite_field_mul(x,x,m) for x in E]
    assert len(set(S))==7**m
    lines={min(tuple(a*z%7 for z in x) for a in range(1,7)) for x in S}
    assert len(lines)==len(S)
    all_sums={zero:None}
    # Distinct signed pair multisets, allowing double terms. Opposite same
    # vector gives zero. First coordinate separates the three sign patterns.
    for i,x in enumerate(S):
        for j in range(i,len(S)):
            y=S[j]
            for sign in (-1,1):
                z=tuple(sign*(a+b)%7 for a,b in zip(x,y))
                assert z not in all_sums;all_sums[z]=(sign,i,j)
        for j,y in enumerate(S):
            if i==j:continue
            z=tuple((a-b)%7 for a,b in zip(x,y))
            assert z not in all_sums;all_sums[z]=(0,i,j)
    s=len(S);assert len(all_sums)==2*s*s+1
    # In C2 x F7^(2m+1) all lifted roots (1,v) have exact order 14,
    # and their seventh power is the same nonidentity element (1,0).
    return dict(m=m,roots=s,seven_kernel=7**(2*m+1),signed_two_sums=len(all_sums),projective_lines=len(lines))

@lru_cache(None)
def small_controls():
    deltas=(-7,-15,-23,-31,-47,-56,-71,-87,-151,-427,-284,-639,-3479,-11999,-71*169,-71*841,-71*1369,-19*533**2)
    counts=Counter(); maxima=Counter(); cases=[]
    for delta in deltas:
        Y=48;S=list(K.primitive_ideals(delta,Y));groups=defaultdict(list)
        for I in S:
            for d in (2,4,8):
                m,b,L,B=decompose(I,delta,d)
                # Independent integer search for the maximal d-th-power divisor.
                assert m==max(j for j in range(1,J.norm(I)+1) if J.norm(I)%j**d==0)
                counts['dyadic_decompositions']+=1
            q=powerful_decompose(I,delta)
            n=J.norm(I)
            independently=[(m,w) for w in range(1,n+1) if not any(w%(p*p)==0 for p,_ in fac(w))
                           and n%w**3==0 for m in (isqrt(n//w**3),) if m*m*w**3==n]
            assert (q is not None)==bool(independently)
            if q is not None:assert independently==[q[:2]];counts['powerful_decompositions']+=1
            groups[cp(I,7,delta)].append(I)
        principal_groups=defaultdict(list)
        for I in S:principal_groups[cls(I,delta)].append(I)
        for L in principal_groups.values():
            for I,J0 in combinations(L,2):
                norm_gap(I,J0,delta,n=1);counts['principal_gap_pairs']+=1
        for target,L in groups.items():
            maxima['seven_fiber']=max(maxima['seven_fiber'],len(L))
            for I,J0 in combinations(L,2):
                g,n=norm_gap(I,J0,delta)
                counts['gap_pairs']+=1;counts['shared_content_pairs']+=g>1
                counts['opposite_same_norm_no_cancellation']+=I==J.bar(J0,delta) and J.norm(I)>1 and g==1
                counts['opposite_orientation_pairs']+=any(e*vector(J0,delta).get(p,0)<0 for p,e in vector(I,delta).items())
                if 4*n**7==abs(delta):counts['gap_equalities']+=1
            # Alphabet projection: two outside cutoffs and an exact
            # sufficient condition for gap >= (1/7) log Y.
            for alphabet in ((2,3),(2,3,5),(3,5,7)):
                for Bcap in (1,2):
                    A=[I for I in L if prod(p**abs(e) for p,e in vector(I,delta).items() if p not in alphabet)<=Bcap]
                    separated=4*Bcap**14*Y<=abs(delta)
                    if separated:
                        assert len(A)<=15**len(alphabet)
                        counts['alphabet_packing_boxes']+=1
                    for I,J0 in combinations(A,2):
                        v=add_vectors((1,vector(I,delta)),(-1,vector(J0,delta)))
                        inside=prod(p**abs(e) for p,e in v.items() if p in alphabet)
                        assert 4*(inside*Bcap**2)**7>=abs(delta)
                        if separated:
                            assert inside**7>=Y and inside>1
                            counts['alphabet_separated_pairs']+=1
                        counts['alphabet_projected_pairs']+=1
        # Independent full class enumeration is expensive for larger orders;
        # strict signed test below does not need the size of the class group.
        Y0=isqrt(isqrt((abs(delta)-1)//4));G=defaultdict(list)
        for I in K.primitive_ideals(delta,Y0):
            q=cp(I,7,delta)
            if K.class_power(q,2,delta)==identity(delta):G[q].append(I)
        for q,L in G.items():
            L=[I for I in L if J.norm(I)>1 and I<=J.bar(I,delta)]
            if L:
                z=signed_pairs(L,delta);counts['strict_fibers']+=1
                counts['strict_signed_classes']+=z['signed_classes']
                maxima['strict_fiber']=max(maxima['strict_fiber'],len(L))
                if len(L)>1:cases.append(dict(delta=delta,Y=Y0,target=q,norms=[J.norm(I) for I in L],hnf=L,**z))
    return dict(counts=dict(counts),maxima=dict(maxima),strict_multi_fibers=cases)

def actual_target7(c,a,b,r,s):
    t,h,delta=c['t'],c['h'],c['delta'];A=a//h
    eps=gcd(2,t**3);x=r*pow(s,-1,t**3)%(t**3)
    rho=((2*A*x//eps-delta%2)//2,1)
    RA=C.hnf(((A,0),rho));J.check_invertible(RA,delta)
    assert J.square(RA,delta)==((A,0),(0,A))
    L=J.prod(J.prod(RA,c['Lu'],delta),J.prod(J.bar(c['Cv'],delta),J.square(c['P2'],delta),delta),delta)
    q=cls(L,delta);assert cp(c['Lt'],7,delta)==q
    return q

def joint_ideal_projection(c,a,b,r,s,k):
    """Principal-norm quotient, removing at most the index-two order defect."""
    t,h,delta=c['t'],c['h'],c['delta'];A,B=a//h,b//h;M=A*B;K0=k//h
    eps=gcd(2,t**3);d=t**3//eps;I=c['Lt']
    L=J.quotient(J.power(I,3,delta),c['P2'],delta)
    Cv=J.prod(restrict(I,t//c['u']),c['Cv'],delta)
    F=J.prod(J.square(L,delta),Cv,delta)
    assert J.norm(F)==d*d*K0 and J.primitive(F)
    x=r*pow(s,-1,t**3)%(t**3)
    rho=((2*A*x//eps-delta%2)//2,1)
    RA=C.hnf(((A,0),rho));zeta=((2*A*r//eps-(delta%2)*s)//2,s)
    assert J.prod(RA,F,delta)==C.principal(zeta,delta)
    delta1=delta//4 if eps==1 and M%4==3 else delta
    index=2 if delta1!=delta else 1
    Ext=R.extend_maximal(F,delta,delta1,index)
    RA1=R.extend_maximal(RA,delta,delta1,index)
    assert J.norm(Ext)==J.norm(F)
    q=gcd(*(z for row in Ext for z in row));assert q in (1,index)
    if index==2:
        off=(delta%2-index*(delta1%2))//2
        F1=C.hnf((u+v*off,v*index) for u,v in F)
        double=tuple(tuple(2*z for z in row) for row in Ext)
        assert C.hnf((*F1,*Ext))==Ext and C.hnf((*F1,*double))==F1
        assert J.norm(F1)==2*J.norm(Ext)
    Fp=J.scale(Ext,q);assert J.primitive(Fp)
    R2=J.O
    if delta1%2==0 and J.norm(Fp)%2==0:
        assert J.norm(Fp)%4==2 # ramified local prime, no conductor at 2
        R2=restrict(Fp,2);J.check_invertible(R2,delta1)
        assert J.square(R2,delta1)==((2,0),(0,2))
    G=J.quotient(Fp,R2,delta1)
    assert J.primitive(G) and gcd(J.norm(G),delta1)==1
    assert cls(G,delta1)==cls(J.prod(J.bar(RA1,delta1),J.bar(R2,delta1),delta1),delta1)
    assert J.prod(J.prod(G,R2,delta1),((q,0),(0,q)),delta1)==Ext
    # N(F) determines t if K is sixth-power-free; otherwise its exact
    # maximal sixth divisor determines t times the sixth-root content of K.
    n=eps*eps*J.norm(F);assert n==t**6*K0
    m6=prod(p**(e//6) for p,e in fac(n))
    k6=prod(p**(e//6) for p,e in fac(K0))
    assert m6==t*k6
    t_out=prod(p**e for p,e in fac(t) if p not in ALPHABET)
    k_out=prod(p**e for p,e in fac(K0) if p not in ALPHABET)
    g_out=prod(p**e for p,e in fac(J.norm(G)) if p not in ALPHABET)
    assert g_out==t_out**6*k_out
    return dict(F=F,G=G,delta1=delta1,R2=R2,index=index,content=q,k6=k6,
                outside_budget=h*t_out**6*k_out,n=n)

def index2_controls():
    """Independent HNF search at the conductor prime 2 and ramified prime 2."""
    counts=Counter();max_fiber=0
    for M in range(3,100,2):
        delta=-4*M;fibers=defaultdict(set)
        for n in range(2,65,2):
            if gcd(n,M)!=1:continue
            for b in range(n):
                if C.inorm((b,1),delta)%n:continue
                I=((n,0),(b,1))
                if J.prod(I,J.bar(I,delta),delta)!=((n,0),(0,n)):continue
                if M%4==3:
                    d1=-M;Ext=R.extend_maximal(I,delta,d1,2)
                    assert J.norm(Ext)==n
                    q=gcd(*(z for v in Ext for z in v));assert q in (1,2)
                    F1=C.hnf((u-v,2*v) for u,v in I)
                    assert J.norm(F1)==2*n
                    assert C.hnf((*F1,*Ext))==Ext
                    assert C.hnf((*F1,*(tuple(2*z for z in v) for v in Ext)))==F1
                    fibers[Ext].add(F1);counts['index2_ideals']+=1
                    counts['rational_strip2']+=q==2
                else:
                    assert n%4==2
                    V=restrict(I,2);J.check_invertible(V,delta)
                    assert J.square(V,delta)==((2,0),(0,2))
                    assert gcd(J.norm(J.quotient(I,V,delta)),delta)==1
                    counts['ramified2_ideals']+=1
        for L in fibers.values():
            assert len(L)<=3
            max_fiber=max(max_fiber,len(L));counts['nontrivial_lift_fibers']+=len(L)>1
    return dict(counts=dict(counts),max_lifts=max_fiber)

def integer_collision():
    # Synthetic norm-factorization control only. Both carries are in the
    # original strict window, and the two t values lie in an allowed band.
    a,b=19,20
    lo=max(b**6//(5*a)+1,a**6//(5*b)+1)
    hi=min((b**6-1)//(3*a),(a**6-1)//(3*b))
    assert lo<=hi
    g=(lo+hi)//2;t1,t2=g*a,g*b;K1,K2=b**6,a**6
    assert 3*t1<K1<5*t1 and 3*t2<K2<5*t2
    n=t1**6*K1;assert n==t2**6*K2
    assert 5*t2*t2<=6*t1*t1
    m6=prod(p**(e//6) for p,e in fac(n));assert m6==t1*b==t2*a
    return dict(t1=t1,t2=t2,K1=K1,K2=K2,n=str(n),sixth_root=m6)

def audit(cut,W):
    counts=Counter();groups=defaultdict(set);fieldgroups=defaultdict(set);joint_groups=defaultdict(set);factor_groups=defaultdict(set)
    for t,a,b,r,s,k in W:
        if r>s:r,s,a,b=s,r,b,a
        c=R.ratio_certificate(t,a,b,r,s,k);delta,h=c['delta'],c['h'];I=c['Lt']
        tar=actual_target7(c,a,b,r,s)
        assert J.norm(I)==t and gcd(t,delta)==1
        key=(delta,h,a//h,b//h,c['u'],c['v'],c['Lu'],c['Cv'],c['P2'],tar)
        groups[key].add(I)
        counts['lower']+=1;full=k==4*t;counts['full']+=full
        jp=joint_ideal_projection(c,a,b,r,s,k)
        counts['joint_projections']+=1;counts['joint_index2']+=jp['index']==2
        counts['joint_strip2']+=jp['content']==2;counts['joint_ramified2']+=jp['R2']!=J.O
        counts['sixth_free_K']+=jp['k6']==1
        budget=jp['outside_budget']
        margin=budget**2<=t**3 # finite diagnostic for eta=1/2
        counts['joint_margin']+=margin;counts['joint_margin_sixth_free']+=margin and jp['k6']==1
        counts['full_joint_margin']+=full and margin
        counts['joint_margin_u_gt8']+=margin and c['u']>8
        counts['joint_margin_sixth_free_u_gt8']+=margin and jp['k6']==1 and c['u']>8
        jkey=(h,a//h,b//h,delta,jp['delta1'],jp['R2'])
        joint_groups[jkey].add(jp['G']);factor_groups[jkey+(jp['F'],)].add(t)
        for d in (2,4,8):
            m,w,_,_=decompose(I,delta,d)
            counts['dyadic_certificates']+=1
            counts[f'power_{d}']+=w==1
            counts[f'full_power_{d}']+=full and w==1
            if d==2:
                counts['square_residual_le_t_quarter']+=w**4<=t
                counts['full_square_residual_le_t_quarter']+=full and w**4<=t
        pd=powerful_decompose(I,delta);counts['powerful']+=pd is not None
        counts['full_powerful']+=full and pd is not None
        outside=prod(p**e for p,e in fac(t) if p not in ALPHABET)
        counts['alphabet_outside_1']+=outside==1
        counts['alphabet_outside_7_le_t']+=outside**7<=t
        counts['alphabet_outside_7_le_t2']+=outside**7<=t*t
        counts['bounded_u_alphabet_margin']+=c['u']<=8 and outside**7<=t
        counts['full_alphabet_margin']+=full and outside**7<=t
        if full:
            D0,f=R.fundamental_and_conductor(delta);I0=R.extend_maximal(I,delta,D0,f)
            assert J.norm(I0)==t and J.primitive(I0)
            tar0=K.full_target_check(c,a,b,r,s,D0,f,I0)
            assert cp(I0,14,D0)==identity(D0)
            counts['field_order14']+=cp(I0,2,D0)!=identity(D0) and tar0!=identity(D0)
            counts['strict_field_individual']+=4*t**4<abs(D0)
            fieldgroups[D0,tar0].add(I0)
    for key,S in groups.items():
        for I,J0 in combinations(sorted(S),2):
            norm_gap(I,J0,key[0]);counts['actual_gap_pairs']+=1
    for key,S in joint_groups.items():
        for I,J0 in combinations(sorted(S),2):
            norm_gap(I,J0,key[-2],n=1);counts['joint_principal_gap_pairs']+=1
    for key,ts in factor_groups.items():
        counts['joint_multit_fibers']+=len(ts)>1
    for (D0,tar),S in fieldgroups.items():
        Y=max(map(J.norm,S))
        if 4*Y**4<abs(D0):
            z=signed_pairs([min(I,J.bar(I,D0)) for I in S],D0)
            counts['strict_field_fibers']+=1
            counts['strict_field_signed_classes']+=z['signed_classes']
    return dict(X=1<<cut,counts=dict(counts),seven_target_fibers=len(groups),max_root_fiber=max(map(len,groups.values()),default=0),field_fibers=len(fieldgroups),joint_class_fibers=len(joint_groups),max_joint_ideal_fiber=max(map(len,joint_groups.values()),default=0),max_t_per_joint_ideal=max(map(len,factor_groups.values()),default=0))

def receipt(cuts=P.CUTS):
    W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
    exp=json.loads((HERE/'parent_expected.json').read_text());rows=[]
    for cut in cuts:
        w=W[str(cut)];v=exp[str(cut)]
        assert len(w)==v['N6'] and P.digest(w)==v['lower_sha256']
        full=[z[:5] for z in w if z[-1]==4*z[0]]
        assert len(full)==v['N7'] and P.digest(full)==v['full_sha256']
        rows.append(audit(cut,w))
    return dict(scope='signed norm-gap and power-heavy moduli; restricted balanced sector',controls=small_controls(),index2_controls=index2_controls(),integer_collision=integer_collision(),barriers=[abstract_barrier(m) for m in (1,2,3)],windows=rows)

class Tests(unittest.TestCase):
    def test_gap_and_decompositions(self):
        c=small_controls()['counts']
        assert c['gap_pairs']>100 and c['dyadic_decompositions']>100 and c['principal_gap_pairs']>0
        assert c['shared_content_pairs']>0 and c['opposite_orientation_pairs']>0
        assert c['powerful_decompositions']>20 and c['alphabet_projected_pairs']>0
        assert c['alphabet_separated_pairs']>0 and c['opposite_same_norm_no_cancellation']>0
    def test_strict_signed(self):
        # An independent strict family from all small orders; compare the
        # generic exponent-vector cardinality including conjugate signs.
        c=small_controls();assert c['counts']['strict_fibers']>0
        assert c['counts']['strict_signed_classes']>0
        assert any(r['delta']==-19*533**2 and r['ideals']==2 and r['signed_classes']==9 for r in c['strict_multi_fibers'])
    def test_abstract_barriers(self):
        for m in (1,2,3):
            q=abstract_barrier(m);assert q['signed_two_sums']==2*q['roots']**2+1
    def test_exponents(self):
        mu=Fraction(21,16)
        for d in (1,2,4,8):
            z=1+(mu-1)/(2*d)
            assert z==1+Fraction(5,32*d)
            assert 2*z-1==1+Fraction(5,16*d)
        w=Fraction(1,32)
        assert 1+Fraction(5,64)+w==1+Fraction(1,8)-w/2==Fraction(71,64)
        z=Fraction(5,48)
        assert Fraction(37,32)-z==1+z/2==Fraction(101,96)
        assert Fraction(7,64)/Fraction(101,96)==Fraction(21,202)
    def test_index2_controls(self):
        z=index2_controls();assert z['max_lifts']>1 and z['counts']['rational_strip2']>0 and z['counts']['ramified2_ideals']>0
    def test_integer_collision(self):
        r=integer_collision();assert r['t1']!=r['t2']
    def test_parent(self):
        W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
        row=audit(26,W['26']);assert row['counts']['full']==7

if __name__=='__main__':
    if sys.argv[1:2]==['--receipt']:
        print(json.dumps(receipt(tuple(map(int,sys.argv[2:])) or P.CUTS),sort_keys=True,indent=2))
    else:unittest.main()
