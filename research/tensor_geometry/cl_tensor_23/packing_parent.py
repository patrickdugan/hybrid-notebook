"""CL-TENSOR-22: compatible ideal product packing in power-map fibers.
All finite checks are exact; no stochastic sampling.
"""
from collections import Counter, defaultdict
from fractions import Fraction
from functools import lru_cache
from itertools import product
from math import comb, gcd, isqrt, prod
from pathlib import Path
import gzip, json, sys, unittest
import parent as P
import ratio_parent as R
import cube_parent as C
import joint_parent as J
import dual_parent as F

HERE = Path(__file__).resolve().parent


@lru_cache(None)
def class_power(q, n, delta):
    return R.class_form(J.power(R.form_ideal(q, delta), n, delta), delta)


def identity(delta):
    return R.class_form(J.O, delta)


@lru_cache(None)
def factors(n):
    return tuple(F.factor(n))


def tau_k(n, k):
    return prod(comb(e+k-1, k-1) for _, e in factors(n))


def signature(I, delta):
    """Split-prime orientation of a primitive ideal prime to Delta."""
    n = J.norm(I)
    assert J.primitive(I) and gcd(n, delta) == 1
    assert I[0] == (n, 0) and I[1][1] == 1
    b = I[1][0]
    assert C.inorm((b, 1), delta) % n == 0
    sig = {}
    for p, _ in factors(n):
        a, other = b % p, (-b-delta % 2) % p
        assert a != other
        sig[p] = int(a > other)
    return sig


def compatible(ideals, delta):
    """Conditional expectation, derandomizing the orientation average."""
    live = {I: (signature(I, delta), Fraction(1, 2**len(factors(J.norm(I))))) for I in sorted(set(ideals))}
    initial = sum((w for _, w in live.values()), Fraction())
    primes = sorted({p for sig, _ in live.values() for p in sig})
    for p in primes:
        weights = [sum((w for sig, w in live.values() if sig.get(p) == b), Fraction()) for b in (0, 1)]
        bit = int(weights[1] > weights[0])
        live = {I: (sig, w*(2 if p in sig else 1)) for I, (sig, w) in live.items()
                if p not in sig or sig[p] == bit}
    assert all(w == 1 for _, w in live.values()) and len(live) >= initial
    assert all(len({sig[p] for sig, _ in live.values() if p in sig}) <= 1 for p in primes)
    return sorted(live), initial


@lru_cache(None)
def torsion(delta):
    forms = list(R.reduced_forms(delta)); ident = identity(delta)
    assert len(forms) == len(set(forms))
    counts = {n: 0 for n in (2, 7, 14)}
    for q in forms:
        for n in counts:
            if class_power(q, n, delta) == ident:
                counts[n] += 1
                if n == 2:
                    a, b, c = q
                    assert b == 0 or b == a or a == c
    assert counts[14] == counts[2]*counts[7]
    assert counts[2] <= 3*tau_k(abs(delta), 2)
    return counts


def primitive_ideals(delta, Y):
    """Independent HNF enumeration, retaining unramified norms."""
    for n in range(1, Y+1):
        if gcd(n, delta) != 1:
            continue
        for b in range(n):
            if C.inorm((b, 1), delta) % n == 0:
                I = ((n, 0), (b, 1))
                assert J.prod(I, J.bar(I, delta), delta) == ((n, 0), (0, n))
                yield I


def check_products(ideals, delta, target, k=2, kernel_size=None):
    """Exact ordered products and packing of the selected orientation sector."""
    S = sorted(set(ideals)); assert S
    for I in S:
        assert class_power(R.class_form(I, delta), 14, delta) == target
    L, weight = compatible(S, delta)
    Y = max(map(J.norm, S))
    goal = class_power(target, k, delta)
    counts = Counter()
    for seq in product(L, repeat=k):
        Q = J.O
        for I in seq:
            Q = J.prod(Q, I, delta)
        assert J.primitive(Q) and J.norm(Q) == prod(map(J.norm, seq))
        counts[Q] += 1
    groups = Counter()
    for I, multiplicity in counts.items():
        assert multiplicity <= tau_k(J.norm(I), k)
        q = R.class_form(I, delta)
        assert class_power(q, 14, delta) == goal
        groups[q] += 1
    R.packing_check(groups, delta, Y**k)
    if kernel_size is not None:
        assert len(groups) <= kernel_size
    sidon = 0
    if all(P.isprime(J.norm(I)) for I in S):
        assert len(L)*2 >= len(S)
        if k == 2:
            assert max(counts.values()) <= 2
            if 4*Y**4 < abs(delta):
                classes = {identity(delta)}
                for I, J0 in product(L, repeat=2):
                    if I == J0:
                        continue
                    Q = J.prod(I, J.bar(J0, delta), delta)
                    assert J.primitive(Q)
                    q = R.class_form(Q, delta)
                    assert class_power(q,14,delta) == identity(delta) and q not in classes
                    classes.add(q)
                assert len(classes) == len(L)*(len(L)-1)+1
                if kernel_size is not None:
                    assert len(classes) <= kernel_size
                sidon = len(L)*(len(L)-1)
    return dict(sidon_nontrivial=sidon, ideals=len(S), weight=str(weight), compatible=len(L), ordered_products=len(L)**k,
                distinct_products=len(counts), product_classes=len(groups), max_multiplicity=max(counts.values()),
                max_per_class=max(groups.values()))


@lru_cache(None)
def small_controls():
    """Complete small order fibers, including nonmaximal orders with 7-torsion."""
    rows = []
    deltas = (-3,-4,-7,-8,-15,-23,-31,-47,-56,-71,-87,-151,-427,-71*4,-71*9,-71*49,-71*169,-71*841)
    for delta in deltas:
        kernel = torsion(delta)[14]
        for Y in (12, 30, 60):
            groups = defaultdict(list)
            for I in primitive_ideals(delta, Y):
                groups[class_power(R.class_form(I, delta), 14, delta)].append(I)
            summary = Counter(); largest = Counter()
            for target, S in groups.items():
                for k in ((2,3) if Y == 12 else (2,)):
                    d = check_products(S, delta, target, k, kernel)
                    summary['fibers'] += 1
                    for key in ('ideals','compatible','ordered_products','distinct_products'):
                        summary[key] += d[key]
                    for key in ('ideals','max_multiplicity','max_per_class'):
                        largest[key] = max(largest[key], d[key])
                S_prime = [I for I in S if P.isprime(J.norm(I))]
                if S_prime:
                    d = check_products(S_prime, delta, target, 2, kernel)
                    summary['prime_fibers'] += 1
                    summary['prime_ordered_products'] += d['ordered_products']
                    summary['sidon_nontrivial'] += d['sidon_nontrivial']
                    largest['prime_max_multiplicity'] = max(largest['prime_max_multiplicity'], d['max_multiplicity'])
            rows.append(dict(delta=delta,Y=Y,kernel=kernel,totals=dict(summary),maxima=dict(largest)))
    return rows


def is_square(a):
    return isqrt(a)**2 == a


def ambiguity_controls():
    """Test the precise 2-primary class target after maximal extension."""
    counts = Counter()
    for M in range(5, 301):
        delta = -4*M; D0, f = R.fundamental_and_conductor(delta)
        if D0 >= -4:
            continue
        for A in C.divisors(M):
            B = M//A
            if gcd(A,B)!=1:
                continue
            RA = ((A,0),(0,1))
            J.check_invertible(RA,delta)
            I = R.extend_maximal(RA,delta,D0,f)
            assert J.norm(I)==A and J.square(I,D0)==((A,0),(0,A))
            principal=R.class_form(I,D0)==identity(D0)
            assert principal == (is_square(A) or is_square(B))
            counts['unitary_divisors']+=1; counts['principal']+=principal
            if M%4==1:
                C2=((2,0),(1,1)); J.check_invertible(C2,delta)
                V=R.extend_maximal(C2,delta,D0,f)
                assert J.square(V,D0)==((2,0),(0,2))
                assert R.class_form(J.prod(I,V,D0),D0)!=identity(D0)
                counts['twisted_nonprincipal']+=1
    return dict(counts)


def full_target_check(c,a,b,r,s,D0,f,I0):
    t,h,delta=c['t'],c['h'],c['delta']; A,B=a//h,b//h
    eps=gcd(2,t**3); x=r*pow(s,-1,t**3)%(t**3)
    rho=((2*A*x//eps-delta%2)//2,1)
    RA=C.hnf(((A,0),rho)); J.check_invertible(RA,delta)
    RA0=R.extend_maximal(RA,delta,D0,f)
    Cv0=R.extend_maximal(c['Cv'],delta,D0,f)
    P20=R.extend_maximal(c['P2'],delta,D0,f)
    target=J.prod(J.prod(RA0,J.bar(Cv0,D0),D0),J.square(P20,D0),D0)
    q=R.class_form(I0,D0); tar=R.class_form(target,D0)
    assert class_power(q,7,D0)==tar
    assert class_power(tar,2,D0)==identity(D0)
    if D0 < -4:
        assert (R.class_form(RA0,D0)==identity(D0))==(is_square(A) or is_square(B))
        if h==2:
            assert t%2 and A*B%4==1 and tar!=identity(D0)
        else:
            assert h in (1,4)
            assert (tar==identity(D0))==(is_square(A) or is_square(B))
        if is_square(A) or is_square(B):
            assert f*f >= min(A,B)
    return tar


def audit(cut, W):
    groups = defaultdict(set); multiplicities = Counter(); counts = Counter()
    full_fields = set()
    for t,a,b,r,s,k in W:
        if r>s: r,s,a,b=s,r,b,a
        c = R.ratio_certificate(t,a,b,r,s,k)
        delta,h,M = c['delta'],c['h'],c['M']; I=c['Lt']; target=c['target']
        assert J.norm(I)==t and gcd(t,delta)==1
        assert class_power(R.class_form(I,delta),14,delta)==target
        key=(delta,h,M,c['u'],c['v'],c['Lu'],c['Cv'],c['P2'],target)
        groups[key].add(I); multiplicities[key+(I,)]+=1
        assert multiplicities[key+(I,)]<=12
        counts['lower']+=1
        if k==4*t:
            counts['full']+=1; assert c['u']==1
            D0,f=R.fundamental_and_conductor(delta)
            I0=R.extend_maximal(I,delta,D0,f)
            q0=R.class_form(I0,D0)
            assert J.norm(I0)==t and J.primitive(I0)
            assert class_power(q0,14,D0)==identity(D0)
            tar=full_target_check(c,a,b,r,s,D0,f,I0)
            counts['full_ambiguous_target_nontrivial']+=tar!=identity(D0)
            counts['full_h2_twist']+=h==2
            q2=class_power(q0,2,D0)
            assert class_power(q2,7,D0)==identity(D0)
            if q2!=identity(D0):
                full_fields.add(D0); counts['field_nontrivial_seven']+=1
            if q2!=identity(D0):
                counts['field_root_order_7' if class_power(q0,7,D0)==identity(D0) else 'field_root_order_14']+=1
            counts['full_f_tail_old']+=f**26>=(1<<cut)**5
            counts['full_f_tail_new']+=f**42>=(1<<cut)**5
    for key,S in groups.items():
        d=check_products(S,key[0],key[-1]); counts['residual_fibers']+=1
        counts['distinct_norm_roots']+=d['ideals']; counts['compatible_roots']+=d['compatible']
        counts['pair_products']+=d['ordered_products']; counts['distinct_products']+=d['distinct_products']
        counts['non_singleton_fibers']+=len(S)>1
    return dict(X=1<<cut,counts=dict(counts),max_fiber=max(map(len,groups.values()),default=0),
                max_physical_multiplicity=max(multiplicities.values(),default=0),distinct_nontrivial_full_fields=len(full_fields))


def receipt(cuts=P.CUTS):
    W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
    exp=json.loads((HERE/'parent_expected.json').read_text())
    rows=[]
    for cut in cuts:
        w=W[str(cut)]; v=exp[str(cut)]
        assert len(w)==v['N6'] and P.digest(w)==v['lower_sha256']
        full=[z[:5] for z in w if z[-1]==4*z[0]]
        assert len(full)==v['N7'] and P.digest(full)==v['full_sha256']
        rows.append(audit(cut,w))
    return dict(scope='compatible ideal products in fourteen-power cosets; restricted balanced sector',controls=small_controls(),ambiguity_controls=ambiguity_controls(),windows=rows)


class Tests(unittest.TestCase):
    def test_orientation(self):
        # Compare the exact greedy lower bound with all orientations on tiny boxes.
        for delta in (-3,-7,-15,-23,-56,-71,-284):
            S=list(primitive_ideals(delta,16)); L,w=compatible(S,delta)
            sigs=[signature(I,delta) for I in S]; ps=sorted(set().union(*(set(s) for s in sigs)))
            vals=[sum(all(s[p]==b for p,b in zip(ps,bits) if p in s) for s in sigs)
                  for bits in product((0,1),repeat=len(ps))]
            assert Fraction(sum(vals),len(vals))==w and len(L)>=w
    def test_cosets(self):
        rows=small_controls()
        assert len(rows)==54 and any(r['kernel']>2 for r in rows)
        assert any(r['maxima']['max_multiplicity']>2 for r in rows)
        assert any(r['maxima']['max_per_class']>1 for r in rows)
    def test_ambiguous(self):
        for d in range(-250,-2):
            if d%4 in (0,1):
                torsion(d)
    def test_ambiguity_twists(self):
        counts=ambiguity_controls()
        assert counts['unitary_divisors']>100 and counts['twisted_nonprincipal']>100
    def test_sidon(self):
        # Exercise the strict norm-packing range on multiple distinct primes.
        total=0
        for d in range(-2000,-100):
            if d%4 not in (0,1): continue
            Y=isqrt(isqrt((abs(d)-1)//4))
            groups=defaultdict(list)
            for I in primitive_ideals(d,Y):
                if P.isprime(J.norm(I)):
                    groups[class_power(R.class_form(I,d),14,d)].append(I)
            for target,S in groups.items():
                if len({J.norm(I) for I in S})>=2:
                    z=check_products(S,d,target); total+=z['sidon_nontrivial']
        assert total>0
    def test_parent(self):
        W=json.loads(gzip.decompress((HERE/'lower_witnesses.json.gz').read_bytes()))
        d=audit(24,W['24']); assert d['counts']['lower']==37


if __name__=='__main__':
    if sys.argv[1:2]==['--receipt']:
        print(json.dumps(receipt(tuple(map(int,sys.argv[2:])) or P.CUTS),sort_keys=True,indent=2))
    else:
        unittest.main()
