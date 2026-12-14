"""Exact imaginary quadratic p-torsion census. Python 3.10+, stdlib only."""
from collections import Counter
from math import gcd, isqrt, prod
from fractions import Fraction
import argparse, json, unittest


def fundamental_flags(X):
    sf = bytearray(b'\1')*(X+1)
    sf[0] = 0
    for k in range(2, isqrt(X)+1):
        q = k*k
        sf[q::q] = b'\0'*(X//q)
    return bytearray((d % 4 == 3 and sf[d]) or
                     (d % 4 == 0 and (d//4)%4 in (1,2) and sf[d//4])
                     for d in range(X+1))


def reduced_forms(X):
    """Canonical primitive reduced positive forms, indexed by |fundamental D|."""
    flags = fundamental_flags(X)
    rows = [[] for _ in range(X+1)]
    for a in range(1, isqrt(X//3)+1):
        for b in range(a+1):
            for c in range(a, (X+b*b)//(4*a)+1):
                d = 4*a*c-b*b
                if flags[d]:
                    rows[d].append((a,b,c))
                    if 0 < b < a < c:
                        rows[d].append((a,-b,c))
    return rows


def reduce_form(a,b,D):
    """Shift b to (-a,a], then exchange a,c until reduced."""
    while True:
        b += 2*a*((a-b)//(2*a))
        c, rem = divmod(b*b-D,4*a)
        assert rem == 0
        if a > c:
            a,b = c,-b
        else:
            if a == c and b < 0:
                b = -b
            return a,b,c


def egcd(a,b):
    x,y,u,v = 1,0,0,1
    while b:
        q,a,b = a//b,b,a%b
        x,u = u,x-q*u
        y,v = v,y-q*v
    if a < 0:
        return -a,-x,-y
    return a,x,y


def hnf(vs):
    """Column lattice basis (A,0),(B,C), A,C>0 and 0<=B<A."""
    g, x = 0,0
    index = 0
    for i,(u,v) in enumerate(vs):
        h,r,s = egcd(g,v)
        x,g = r*x+s*u,h
        for z,w in vs[:i]:
            index = gcd(index,u*w-v*z)
    assert g > 0 and index > 0 and index % g == 0
    A = index//g
    return A,x%A,g


def ideal(form,D):
    a,b,_ = form
    return a, (-(b+(D%2))//2)%a, 1


def imul(I,J,D):
    s = D%2
    q = (s*s-D)//4
    A,B,C = I
    E,F,G = J
    vs = [(A*E,0),(A*F,A*G),(B*E,C*E),
          (B*F-q*C*G,B*G+C*F+s*C*G)]
    out = hnf(vs)
    assert out[0]*out[2] == A*C*E*G
    return out


def compose(f,g,D):
    A,B,C = imul(ideal(f,D),ideal(g,D),D)
    assert A%C == B%C == 0
    return reduce_form(A//C,-2*(B//C)-D%2,D)


def identity(D):
    return reduce_form(1,D%2,D)


def power(f,k,D):
    r = identity(D)
    while k:
        if k&1:
            r = compose(r,f,D)
        k >>= 1
        if k:
            f = compose(f,f,D)
    return r


def ideal_power(f,k,D):
    r = (1,0,1)
    v = ideal(f,D)
    while k:
        if k&1:
            r = imul(r,v,D)
        k >>= 1
        if k:
            v = imul(v,v,D)
    return r


def norm_witness(I,D):
    """Find alpha in I with norm N(I), iff I is principal. Slow control."""
    A,B,C = I
    N = A*C
    s = D%2
    for y in range(0,isqrt(4*N//(-D))+1,C):
        z2 = 4*N+D*y*y
        z = isqrt(z2)
        if z*z != z2:
            continue
        for w in {z,-z}:
            if (w-s*y)%2:
                continue
            x = (w-s*y)//2
            if (x-B*(y//C))%A == 0:
                return x,y
    return None


def root_lift(f,p,D):
    """Unramified Hensel lift for I=(a,w-r); valid for composite a too."""
    a,b,_ = f
    if gcd(a,D) != 1:
        raise ValueError('ramified a')
    if a == 1:
        return 0
    s = D%2
    q = (s*s-D)//4
    r = ((s+b)//2)%a
    m = a
    assert (r*r-s*r+q)%m == 0
    for _ in range(1,p):
        delta = (-(r*r-s*r+q)//m * pow(2*r-s,-1,a))%a
        r += m*delta
        m *= a
        assert (r*r-s*r+q)%m == 0
    return r


def primitive_norm_witness(f,p,D):
    """Exact norm-fiber control, also for ramified a. No ideal multiplication."""
    a,b,_ = f
    if a == 1:
        return (1,0)
    assert p%2 == 1
    g = gcd(a,-D)
    m = a//g
    assert gcd(m,-D) == 1
    N = g*m**p
    s = D%2
    r = (s+b)//2
    for y in range(1,isqrt(4*N//(-D))+1):
        if gcd(y,a) != 1:
            continue
        z2 = 4*N+D*y*y
        z = isqrt(z2)
        if z*z != z2:
            continue
        for w in sorted({z,-z}):
            if (w-s*y)%2:
                continue
            x = (w-s*y)//2
            if (x+r*y)%a == 0:
                return x,y
    return None


def decode_norm_fibers(D,p):
    """Eliminate b via a root residue; independently enumerate nonidentity torsion."""
    d=-D
    s=D%2
    out=[]
    for a in range(2,isqrt(d//3)+1):
        g=gcd(a,d)
        m=a//g
        if gcd(m,d)!=1 or any(g%(k*k)==0 for k in range(2,isqrt(g)+1)):
            continue
        N=g*m**p
        for y in range(1,isqrt(4*N//d)+1):
            if gcd(y,a)!=1:
                continue
            z2=4*N-d*y*y
            z=isqrt(z2)
            if z*z!=z2:
                continue
            for w in sorted({z,-z}):
                if (w-s*y)%2:
                    continue
                x=(w-s*y)//2
                r=(-x*pow(y,-1,a))%a
                b=2*r-s
                b+=2*a*((a-b)//(2*a))
                c,rem=divmod(b*b+d,4*a)
                assert rem==0
                if a<=c and (a!=c or b>=0):
                    out.append(((a,b,c),(x,y)))
    return out


def rank2_certificates(high, p):
    """For p^2 exactly dividing h, certify two independent order-p classes."""
    if not high:
        return []
    rows = reduced_forms(max(d for d,_,_ in high))
    out = []
    for d,h,t in high:
        if t != p*p or h%(p**3)==0:
            continue
        fs = rows[d]
        D = -d
        assert len(fs)==h
        cyclic = {identity(D)}
        generators = []
        for f in fs:
            if f in cyclic:
                continue
            if power(f,p,D) != identity(D):
                continue
            w = primitive_norm_witness(f,p,D)
            assert w is not None
            generators.append(dict(form=f,witness=w))
            cyclic = {compose(e,power(f,i,D),D) for e in cyclic for i in range(p)}
            if len(generators)==2:
                break
        assert len(generators)==2 and len(cyclic)==p*p
        out.append(dict(D=D,h=h,generators=generators,distinct_products=len(cyclic)))
    return out

def torsion_count(forms,p,D):
    """Size of Cl(D)[p]; shortcut only when its Sylow order is <=p."""
    h = len(forms)
    if h%p:
        return 1
    if h%(p*p):
        return p
    one = identity(D)
    # Pair inverse classes: for odd p a nonidentity self-inverse cannot be p-torsion.
    total = 1
    for f in forms:
        a,b,c = f
        if 0 < b < a < c and power(f,p,D) == one:
            total += 2
    assert total <= h and h%total == 0
    r = total
    while r%p == 0:
        r //= p
    assert r == 1
    return total


def summarize(hist,p):
    n = sum(hist.values())
    s1 = sum(t*c for t,c in hist.items())
    s2 = sum(t*t*c for t,c in hist.items())
    sur1 = s1-n
    sur2 = sum((t-1)*(t-p)*c for t,c in hist.items())
    return dict(fields=n, histogram={str(t):c for t,c in sorted(hist.items())},
                first_sum=s1,second_sum=s2,first=str(Fraction(s1,n)),second=str(Fraction(s2,n)),
                sur1=str(Fraction(sur1,n)),sur2=str(Fraction(sur2,n)),
                divisible=sum(c for t,c in hist.items() if t>1),
                second_tail_ge_p2=sum(t*t*c for t,c in hist.items() if t>=p*p))


def census(cuts,primes=(3,5,7)):
    rows = reduced_forms(max(cuts))
    hs = {p:Counter() for p in primes}
    high = {p:[] for p in primes}
    out = []
    for d,forms in enumerate(rows):
        if forms:
            for p in primes:
                t = torsion_count(forms,p,-d)
                hs[p][t] += 1
                if t>=p*p:
                    high[p].append([d,len(forms),t])
        if d in cuts:
            out.append(dict(X=d,primes={str(p):summarize(hs[p],p) for p in primes}))
    return dict(snapshots=out,high_rank={str(p):v for p,v in high.items()},scope='exact finite census of negative fundamental discriminants; no asymptotic claimed')


class Tests(unittest.TestCase):
    def test_fundamentals(self):
        self.assertEqual([i for i,b in enumerate(fundamental_flags(40)) if b],
                         [3,4,7,8,11,15,19,20,23,24,31,35,39,40])
    def test_known_groups(self):
        rows = reduced_forms(4027)
        for d,h in [(3,1),(4,1),(15,2),(23,3),(47,5),(71,7),(163,1),(4027,9)]:
            self.assertEqual(len(rows[d]),h)
        self.assertEqual(torsion_count(rows[4027],3,-4027),9)
    def test_group_laws(self):
        for d,fs in enumerate(reduced_forms(300)):
            if not fs:
                continue
            D = -d
            S = set(fs)
            e = identity(D)
            for f in fs:
                self.assertEqual(compose(f,e,D),f)
                self.assertEqual(compose(f,reduce_form(f[0],-f[1],D),D),e)
                for g in fs:
                    fg = compose(f,g,D)
                    self.assertIn(fg,S)
                    self.assertEqual(fg,compose(g,f,D))
                    for h in fs:
                        self.assertEqual(compose(fg,h,D),compose(f,compose(g,h,D),D))
    def test_norm_control(self):
        for d,fs in enumerate(reduced_forms(250)):
            for f in fs:
                D = -d
                for p in (3,5,7):
                    I = ideal_power(f,p,D)
                    self.assertEqual(norm_witness(I,D) is not None,power(f,p,D)==identity(D))
                    if gcd(f[0],D)==1:
                        a = f[0]**p
                        self.assertEqual(I,(a,-root_lift(f,p,D)%a,1))
    def test_primitive_norm_fiber(self):
        for d,fs in enumerate(reduced_forms(700)):
            for f in fs:
                D=-d
                for p in (3,5,7):
                    w = primitive_norm_witness(f,p,D)
                    self.assertEqual(w is not None,power(f,p,D)==identity(D))
                    a,b,_=f
                    g=gcd(a,d)
                    A,B,C=ideal_power(f,p,D)
                    self.assertEqual(C,g**((p-1)//2))
                    self.assertEqual(A//C,g*(a//g)**p)
                    if w is not None:
                        x,y=w
                        self.assertEqual((2*x+D%2*y)**2+d*y*y,4*g*(a//g)**p)
                        self.assertEqual((x+((D%2+b)//2)*y)%a,0)
                        self.assertEqual(gcd(y,a),1)
    def test_decoded_fibers(self):
        for d,fs in enumerate(reduced_forms(1000)):
            if not fs:
                continue
            for p in (3,5,7):
                expected={f for f in fs if f[0]>1 and power(f,p,-d)==identity(-d)}
                decoded=decode_norm_fibers(-d,p)
                self.assertEqual(len(decoded),len(expected))
                self.assertEqual({f for f,w in decoded},expected)
    def test_shortcut(self):
        for d,fs in enumerate(reduced_forms(5000)):
            if fs:
                for p in (3,5,7):
                    self.assertEqual(torsion_count(fs,p,-d),sum(power(f,p,-d)==identity(-d) for f in fs))
    def test_moment_identity(self):
        for p in (3,5,7):
            h = Counter({1:8,p:3,p*p:1})
            m=summarize(h,p)
            self.assertEqual(Fraction(m['second']),1+(p+1)*Fraction(m['sur1'])+Fraction(m['sur2']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cuts',nargs='+',type=int)
    parser.add_argument('--test',action='store_true')
    a=parser.parse_args()
    if a.test:
        unittest.main(argv=['arithmetic.py','-v'])
    elif a.cuts:
        result=census(sorted(set(a.cuts)))
        result['p7_certificates']=rank2_certificates(result['high_rank']['7'],7)
        print(json.dumps(result,sort_keys=True,indent=2))
    else:
        parser.error('supply --test or --cuts')
