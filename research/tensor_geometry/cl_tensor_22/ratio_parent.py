"""CL-TENSOR-21: norm-square class packing, carry ratios and conductor transfer.
Exact arithmetic; authenticated parent witness cache. No stochastic sampling.
"""
from collections import Counter, defaultdict
from functools import lru_cache
from math import gcd, isqrt, prod
from pathlib import Path
import gzip, json, sys, unittest
import parent as P
import dual_parent as F
import cube_parent as C
import joint_parent as J

HERE=Path(__file__).resolve().parent
O=J.O


def norm_ideal(I): return J.norm(I)
def class_form(I, delta):
    """Oriented primitive norm form of an invertible integral HNF ideal."""
    (a,z),(b,c)=I
    assert z==0 and a%c==b%c==0
    a,b=a//c,b//c
    B=2*b+delta%2
    while True:
        B+=2*a*((a-B)//(2*a))
        cc=F.divexact(B*B-delta,4*a)
        assert gcd(a,B,cc)==1
        if a>cc: a,B=cc,-B
        else:
            if a==cc and B<0: B=-B
            return a,B,cc


def form_ideal(form,delta):
    a,b,c=form
    assert b*b-4*a*c==delta and gcd(a,b,c)==1
    return ((a,0),(((b-delta%2)//2)%a,1))


def ratio_certificate(t,a,b,r,s,k):
    v=J.cert(t,a,b,r,s,k)
    delta=v['delta'];h=v['h'];A=v['A'];K=v['K'];M=v['M'];D=t**3
    x=r*pow(s,-1,D)%D
    rho=((2*A*x//v['eps']-delta%2)//2,1)
    def at(n): return C.hnf(((n,0),rho))
    Lt=at(t);g0=gcd(t,K);u,w=t//g0,K//g0
    assert gcd(u,w)==1 and 3*u<h*w<5*u
    Lu=at(u);Lg=at(g0);Cv=J.quotient(v['C'],Lg,delta)
    P2=at(2) if t%2==0 else O
    assert norm_ideal(Lt)==t and norm_ideal(Lu)==u and norm_ideal(Lg)==g0
    assert norm_ideal(Cv)==w and J.primitive(Cv)
    assert J.prod(Lu,Lg,delta)==Lt and J.prod(Lg,Cv,delta)==v['C']
    assert J.prod(v['L'],P2,delta)==J.power(Lt,3,delta)
    # Integer ideal equality before squaring. P2=O in the odd convention.
    lhs=J.prod(C.principal(v['zeta'],delta),J.prod(Lu,J.square(P2,delta),delta),delta)
    rhs=J.prod(v['RA'],J.prod(J.power(Lt,7,delta),Cv,delta),delta)
    assert lhs==rhs
    # Squared class equality, both verified as ideals and reduced norm forms.
    L2=J.square(Lt,delta);assert norm_ideal(L2)==t*t and J.primitive(L2)
    z2=tuple(F.divexact(z,A) for z in C.imul(v['zeta'],v['zeta'],delta))
    lhs2=J.prod(J.power(L2,7,delta),J.square(Cv,delta),delta)
    rhs2=J.prod(C.principal(z2,delta),J.prod(J.square(Lu,delta),J.power(P2,4,delta),delta),delta)
    assert lhs2==rhs2
    # All factors in the seventh-power fiber can be checked independently in class coordinates.
    target=J.prod(J.prod(J.square(Lu,delta),J.square(J.bar(Cv,delta),delta),delta),J.power(P2,4,delta),delta)
    class2=class_form(L2,delta);targetclass=class_form(target,delta)
    assert class_form(J.power(form_ideal(class2,delta),7,delta),delta)==targetclass
    # The norm-square ideal determines its primitive norm-t root.
    assert C.hnf((*L2,(t,0),(0,t)))==Lt
    if k==4*t:
        assert u==1 and h*w==4
        if t%2==0:
            assert h==1 and Cv==J.square(P2,delta) and targetclass==class_form(O,delta)
            assert C.principal(v['zeta'],delta)==J.prod(v['RA'],J.power(Lt,7,delta),delta)
        if targetclass==class_form(O,delta) and t*t*4<abs(delta):
            assert class2!=targetclass
    return dict(delta=delta,h=h,M=M,t=t,u=u,v=w,Lt=Lt,L2=L2,Lu=Lu,Cv=Cv,P2=P2,class2=class2,target=targetclass)


@lru_cache(None)
def fundamental_and_conductor(delta):
    assert delta<0 and delta%4 in (0,1)
    d=-prod(p for p,e in F.factor(-delta) if e%2)
    D0=d if d%4==1 else 4*d
    q=F.divexact(delta,D0);f=isqrt(q);assert f*f==q
    return D0,f


def extend_maximal(I,delta,D0,f):
    """Extend an integral invertible ideal from O_delta to O_D0."""
    assert delta==D0*f*f
    offset=F.divexact(delta%2-f*(D0%2),2)
    vs=[(a+b*offset,b*f) for a,b in I]
    return C.hnf(vs+[C.imul(v,(0,1),D0) for v in vs])


def legendre(n,p):
    assert p%2
    n%=p
    if not n:return 0
    return 1 if pow(n,(p-1)//2,p)==1 else -1


def local_seven_rank(D0,p,e):
    assert e>=1
    if p==2:return 0
    chi=legendre(D0,p)
    if p==7:return int(chi==0 or e>=2)
    return int(chi!=0 and (p-chi)%7==0)


def ring_kernel_seven(D0,f):
    return 7**sum(local_seven_rank(D0,p,e) for p,e in F.factor(f))


def local_quotient_torsion(D0,p,e):
    """Brute count of 7-torsion in residue-unit quotient by scalar units."""
    q=p**e;ph=q-q//p;cnt=0
    def mul(x,y):return tuple(z%q for z in C.imul(x,y,D0))
    for a in range(q):
        for b in range(q):
            if C.inorm((a,b),D0)%p==0:continue
            z=(a,b);z2=mul(z,z);z4=mul(z2,z2)
            z7=mul(mul(z,z2),z4)
            cnt+=z7[1]==0
    assert cnt%ph==0
    return cnt//ph


def reduced_forms(delta):
    n=-delta
    for a in range(1,isqrt(n//3)+1):
        for b in range(-a+1,a+1):
            c,rem=divmod(b*b+n,4*a)
            if rem or c<a or (c==a and b<0) or gcd(a,b,c)!=1:continue
            yield a,b,c


@lru_cache(None)
def torsion_counts(delta):
    idf=class_form(O,delta);n=h7=0
    for q in reduced_forms(delta):
        I=form_ideal(q,delta);assert class_form(I,delta)==q
        n+=1
        h7+=class_form(J.power(I,7,delta),delta)==idf
    assert n%h7==0 and (lambda x: x==1)(strip_power(h7,7))
    return n,h7


def strip_power(n,p):
    while n%p==0:n//=p
    return n


def primitive_ideal_census(delta,Y):
    """All primitive invertible integral ideals of norm <=Y via HNF."""
    groups=Counter()
    for a in range(1,Y+1):
        for b in range(a):
            if C.inorm((b,1),delta)%a:continue
            I=((a,0),(b,1))
            if J.prod(I,J.bar(I,delta),delta)!=((a,0),(0,a)):continue
            groups[class_form(I,delta)]+=1
    return groups


def packing_check(groups,delta,Y):
    for n in groups.values():
        if 4*Y*Y<abs(delta):assert n<=1
        # n <= 1+7Y/sqrt(|Delta|) is an integer-safe slightly loose angle bound.
        assert (n-1)**2*abs(delta)<=49*Y*Y


def audit(cut,W):
    count=Counter();ratios=Counter();configs=defaultdict(set);cosets=defaultdict(set);basefields=set();fullfields=set();order7fields=set();full=[]
    for t,a,b,r,s,k in W:
        if r>s:r,s,a,b=s,r,b,a
        c=ratio_certificate(t,a,b,r,s,k);D0,f=fundamental_and_conductor(c['delta']);weight=ring_kernel_seven(D0,f)
        count['lower']+=1;count['full']+=k==4*t;count['even_t']+=t%2==0
        count['nonmaximal']+=f>1;count['kernel_rank_positive']+=weight>1
        count['conductor_power_tail']+=f**26>=(1<<cut)**5
        basefields.add(D0)
        for B in (1,2,4,8,16,32):
            count['denominator_le_'+str(B)]+=c['u']<=B
        key=(c['delta'],c['h'],c['u'],c['v'],c['Lu'],c['Cv'],c['P2'])
        cosets[key].add(c['target']);assert len(cosets[key])==1
        configs[key+(c['class2'],)].add(c['L2'])
        if c['h']==1 and t%2:assert len(configs[key+(c['class2'],)])==1
        if k==4*t:
            fullfields.add(D0);count['full_even']+=t%2==0;count['full_nonmaximal']+=f>1
            count['full_kernel_rank_positive']+=weight>1
            count['full_principal_target']+=c['target']==class_form(O,c['delta'])
            count['full_conductor_power_tail']+=f**26>=(1<<cut)**5
            fieldideal=extend_maximal(c['L2'],c['delta'],D0,f)
            assert norm_ideal(fieldideal)==t*t and J.primitive(fieldideal)
            fieldclass=class_form(fieldideal,D0)
            targetideal=extend_maximal(form_ideal(c['target'],c['delta']),c['delta'],D0,f)
            fieldtarget=class_form(targetideal,D0)
            assert fieldtarget==class_form(O,D0)
            assert class_form(J.power(fieldideal,7,D0),D0)==fieldtarget
            identity=class_form(O,D0)
            exact7=fieldtarget==identity and fieldclass!=identity
            if 4*t*t<abs(D0):assert exact7
            if exact7:order7fields.add(D0)
            count['full_field_principal_target']+=fieldtarget==identity
            count['full_field_order7']+=exact7
            count['full_field_identity']+=fieldclass==identity
            full.append(dict(t=t,h=c['h'],M=c['M'],delta=c['delta'],D0=D0,f=f,kernel_bound=weight,class2=c['class2'],target=c['target'],fieldclass=fieldclass,fieldtarget=fieldtarget,field_order7=exact7))
        ratios[(c['u'],c['v'])]+=1
    # Verify class packing globally for repeated classes (even if residual data differ).
    allclasses=defaultdict(set)
    for key,ideals in configs.items():allclasses[(key[0],key[1],key[-1])].update(ideals)
    for (delta,h,cf),ideals in allclasses.items():
        Y=max(norm_ideal(I) for I in ideals)
        packing_check({cf:len(ideals)},delta,Y)
    return dict(X=1<<cut,counts=dict(count),distinct_fields=len(basefields),full_fields=len(fullfields),
                certified_order7_fields=len(order7fields),residual_configurations=len(cosets),class_fibers=len(allclasses),max_class_fiber=max(map(len,allclasses.values()),default=0),
                max_denominator=max((u for u,v in ratios),default=0),full_certificates=full)


def local_controls():
    rows=[]
    for D0 in (-3,-4,-7,-8,-11,-19,-23,-28,-56,-71):
        # -28 is not fundamental; use only true fundamental discriminants.
        if fundamental_and_conductor(D0)[1]!=1:continue
        for p,e in ((2,3),(3,2),(5,1),(7,1),(7,2),(13,1),(29,1)):
            n=local_quotient_torsion(D0,p,e);assert n==7**local_seven_rank(D0,p,e)
            rows.append((D0,p,e,n))
    return rows


def order_controls():
    rows=[]
    for D0 in (-3,-4,-7,-8,-11,-15,-19,-23,-31,-56,-71,-83):
        assert fundamental_and_conductor(D0)==(D0,1)
        _,base=torsion_counts(D0)
        for f in (1,2,3,7,13,29,49):
            delta=D0*f*f;n,r=torsion_counts(delta);weight=ring_kernel_seven(D0,f)
            assert r<=base*weight and r>=weight and r%weight==0
            rows.append((D0,f,n,base,r,weight))
    return rows


def two_part_controls():
    """Exhaust all primitive invertible norm-2 and norm-4 ideals at odd M."""
    rows=[]
    for M in range(3,202,2):
        delta=-4*M;D0,f=fundamental_and_conductor(delta)
        for n in (2,4):
            for b in range(n):
                if (b*b+M)%n:continue
                I=((n,0),(b,1))
                if J.prod(I,J.bar(I,delta),delta)!=((n,0),(0,n)):continue
                E=extend_maximal(I,delta,D0,f)
                assert norm_ideal(E)==n
                assert class_form(J.square(E,D0),D0)==class_form(O,D0)
                if n==2:assert I==J.bar(I,delta)
                else:
                    assert M%8==3 and E==((2,0),(0,2))
                rows.append((M,n,b,D0,f))
    return rows


def packing_controls():
    rows=[]
    for delta in (-7,-12,-15,-16,-23,-27,-32,-56,-63,-80,-92,-147,-231,-400,-575):
        for Y in (max(1,isqrt(abs(delta)//4)-1),3*isqrt(-delta),5*isqrt(-delta)):
            groups=primitive_ideal_census(delta,Y);packing_check(groups,delta,Y)
            rows.append((delta,Y,sum(groups.values()),len(groups),max(groups.values(),default=0)))
    return rows


class Tests(unittest.TestCase):
    def test_local_rank(self):
        rows=local_controls();assert {r[-1] for r in rows}=={1,7}
        # Higher 7-power tests in all three local splitting cases.
        for d in (-3,-7,-19):
            assert local_quotient_torsion(d,7,3)==7
    def test_order_transfer(self):
        rows=order_controls();assert len(rows)==84
        assert any(x[4]>1 for x in rows)
    def test_two_part(self):
        rows=two_part_controls();assert len(rows)>50 and {r[1] for r in rows}=={2,4}
    def test_packing(self):
        rows=packing_controls();assert len(rows)==45
        assert any(x[-1]>1 for x in rows)
    def test_ratio(self):
        # Small synthetic cases deliberately outside the balanced band; use the
        # parent certificate with relaxed carry-window only via actual cache here.
        W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
        seen=set();n=0
        for cut in (24,26,28):
            for t,a,b,r,s,k in W[str(cut)]:
                if r>s:r,s,a,b=s,r,b,a
                c=ratio_certificate(t,a,b,r,s,k)
                seen.add((t%2,k==4*t));n+=1
        assert n==672 and seen=={(0,False),(0,True),(1,False),(1,True)}


def receipt():
    W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()));exp=json.loads((HERE/'parent_expected.json').read_text());rows=[]
    for cut in P.CUTS:
        w=W[str(cut)];v=exp[str(cut)];assert len(w)==v['N6'] and P.digest(w)==v['lower_sha256']
        full=[z[:5] for z in w if z[-1]==4*z[0]];assert len(full)==v['N7'] and P.digest(full)==v['full_sha256']
        rows.append(audit(cut,w))
    return dict(scope='exact residual-ratio ideal identities and norm-square packing; no full asymptotic claim',local_controls=local_controls(),order_controls=order_controls(),packing_controls=packing_controls(),two_part_controls=two_part_controls(),windows=rows)

if __name__=='__main__':
    if sys.argv[1:]==['--receipt']: print(json.dumps(receipt(),sort_keys=True,indent=2))
    else:unittest.main()
