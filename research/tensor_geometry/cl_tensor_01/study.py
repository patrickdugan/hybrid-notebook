"""CL-TENSOR-01: exact finite-ring moment controls. Python 3.10+, stdlib only."""
from collections import Counter
from fractions import Fraction as F
from itertools import product
import json
import unittest


def gaussian(p, n, k):
    if not 0 <= k <= n:
        return 0
    v = F(1)
    for i in range(k):
        v *= F(p**n - p**i, p**k - p**i)
    assert v.denominator == 1
    return int(v)


def subgroup_counts(p, lam):
    """(log_p order, generator rank) -> number of subgroups; lam is conjugate type."""
    out = Counter()
    for mu in product(*(range(v + 1) for v in lam)):
        if any(x < y for x, y in zip(mu, mu[1:])):
            continue
        v = 1
        for l, m, nxt in zip(lam, mu, mu[1:] + (0,)):
            v *= p**(nxt * (l - m)) * gaussian(p, l - nxt, m - nxt)
        out[sum(mu), mu[0] if mu else 0] += v
    return out


def coefficients(p, lam, n):
    """Number of maps R^n -> H with image of order p^s."""
    out = Counter()
    for (s, d), count in subgroup_counts(p, lam).items():
        if d > n:
            continue
        sur = F(p**(s*n))
        for i in range(d):
            sur *= 1 - F(p**i, p**n)
        assert sur.denominator == 1
        out[s] += count * int(sur)
    return dict(sorted(out.items()))


def moment(p, lam, n, t):
    return sum((F(c, p**(s*t)) for s, c in coefficients(p, lam, n).items()), F(0))


def mixture_moment(p, lam, n, alphas):
    """Independent columns, each zero with extra probability alpha, else uniform."""
    total = F(0)
    for s, c in coefficients(p, lam, n).items():
        w = F(c)
        for a in alphas:
            if not 0 <= a <= 1:
                raise ValueError('alpha outside [0,1]')
            w *= a + (1-a)*F(1, p**s)
        total += w
    return total


def limit(p, lam, u=0):
    return sum((c * F(p)**(-s*u) for (s, _), c in subgroup_counts(p, lam).items()), F(0))


def det(mat):
    a = [list(map(F, row)) for row in mat]
    out = F(1)
    for i in range(len(a)):
        j = next((j for j in range(i, len(a)) if a[j][i]), None)
        if j is None:
            return F(0)
        if j != i:
            a[i], a[j] = a[j], a[i]
            out = -out
        v = a[i][i]
        out *= v
        for j in range(i+1, len(a)):
            f = a[j][i]/v
            for k in range(i+1, len(a)):
                a[j][k] -= f*a[i][k]
            a[j][i] = 0
    return out


def brute_subgroups(p, exponents):
    """Independent enumeration by adjoining cyclic generators; tiny groups only."""
    mods = tuple(p**e for e in exponents)
    elements = list(product(*(range(m) for m in mods)))
    zero = tuple(0 for _ in mods)
    groups = {frozenset([zero])}
    stack = list(groups)
    while stack:
        g = stack.pop()
        for v in elements:
            if v in g:
                continue
            h = frozenset(tuple((x[i]+k*v[i]) % m for i,m in enumerate(mods))
                          for x in g for k in range(max(mods, default=1)))
            if h not in groups:
                groups.add(h)
                stack.append(h)
    def logp(n):
        s = 0
        while n > 1:
            assert n % p == 0
            n //= p
            s += 1
        return s
    return Counter((logp(len(g)), logp(len(g)//len({tuple(p*x[i] % m for i,m in enumerate(mods)) for x in g})))
                   for g in groups)


def brute_moment(p, a, n, t, k, alphas=None):
    """Enumerate matrices and all maps to R; raise annihilator count to k."""
    q = p**a
    vs = list(product(range(q), repeat=n))
    zero = (0,)*n
    alphas = [F(0)]*t if alphas is None else alphas
    total = F(0)
    for cols in product(vs, repeat=t):
        weight = F(1)
        for v, alpha in zip(cols, alphas):
            weight *= (1-alpha)/len(vs) + (alpha if v == zero else 0)
        count = sum(all(sum(x*y for x,y in zip(w,v)) % q == 0 for v in cols) for w in vs)
        total += weight * count**k
    return total


class Tests(unittest.TestCase):
    def test_subgroups(self):
        for p, exps in [(2,(1,1,1)), (2,(2,1)), (2,(2,2)), (2,(3,)), (3,(1,1)), (3,(2,))]:
            lam = tuple(sum(e >= i for e in exps) for i in range(1,max(exps)+1))
            self.assertEqual(subgroup_counts(p,lam), brute_subgroups(p,exps))

    def test_matrices(self):
        for p,a,n,t,k in [(2,1,3,3,1),(2,1,3,3,2),(3,1,2,2,2),(2,2,2,2,1),
                          (2,2,2,2,2),(2,3,2,1,2),(3,2,1,2,2),(2,1,0,2,1),(2,1,2,0,2)]:
            self.assertEqual(moment(p,(k,)*a,n,t), brute_moment(p,a,n,t,k))

    def test_mixture(self):
        for p,a,n,k,aa in [(2,1,2,2,[F(1,3),F(2,5)]),(2,2,2,2,[F(1,4),F(3,7)])]:
            self.assertEqual(mixture_moment(p,(k,)*a,n,aa),brute_moment(p,a,n,len(aa),k,aa))

    def test_hankel(self):
        for p,lam,n in [(2,(2,),3),(3,(2,2),2),(2,(3,2,1),2),(5,(2,),1),(2,(2,),0),(2,(),2)]:
            c = coefficients(p,lam,n)
            width = 1 + sum(min(n,l) for l in lam)
            self.assertEqual(list(c), list(range(width)))
            self.assertEqual(sum(c.values()),p**(n*sum(lam)))
            m = [moment(p,lam,n,t) for t in range(2*width+1)]
            h = [[m[i+j] for j in range(width)] for i in range(width)]
            expected = F(1)
            for s in c:
                expected *= c[s]
                for r in range(s):
                    expected *= (F(1,p**s)-F(1,p**r))**2
            self.assertGreater(expected,0)
            self.assertEqual(det(h),expected)
            self.assertEqual(det([[m[i+j] for j in range(width+1)] for i in range(width+1)]),0)

    def test_limits(self):
        for p in (2,3,5,7):
            for u in (0,1,2):
                self.assertEqual(limit(p,(1,),u),1+F(1,p**u))
                self.assertEqual(limit(p,(2,),u),1+F(p+1,p**u)+F(1,p**(2*u)))
                for lam in ((2,),(2,2),(3,2,1)):
                    d = lam[0]
                    for n in range(d,d+4):
                        L = limit(p,lam,u)
                        self.assertTrue(0 <= L-moment(p,lam,n,n+u) <= L*F(p**d-1,(p-1)*p**n))

    def test_hidden_relation(self):
        # Exhaust every binary n=3 relation matrix and each pair of columns.
        vs = list(product(range(2),repeat=3))
        pairs = [Counter() for _ in range(3)]
        total = F(0)
        for x,y in product(vs,repeat=2):
            z = tuple(a^b for a,b in zip(x,y))
            for h,(a,b) in enumerate(((x,y),(x,z),(y,z))):
                pairs[h][a,b] += 1
            total += sum(all(sum(a*b for a,b in zip(w,v))%2==0 for v in (x,y,z)) for w in vs)
        self.assertTrue(all(len(c)==64 and set(c.values())=={1} for c in pairs))
        self.assertEqual(total/64,moment(2,(1,),3,2))
        self.assertGreater(total/64,moment(2,(1,),3,3))


def receipt():
    rows = []
    for p in (3,5,7):
        for n in (4,8):
            rows.append(dict(p=p,n=n,mean=str(moment(p,(1,),n,n)),second=str(moment(p,(2,),n,n)),
                             real_second=str(moment(p,(2,),n,n+1))))
    return dict(finite=rows, mixed_Z25_squared=dict(width=5, limit=str(limit(5,(2,2))),
                subgroup_counts={str(key):v for key,v in sorted(subgroup_counts(5,(2,2)).items())}),
                relation=dict(p=5,n=8,mean=str(moment(5,(1,),8,7)),second=str(moment(5,(2,),8,7))),
                scope='finite random-matrix model only; no arithmetic class-group transfer proved')


if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['--receipt']:
        print(json.dumps(receipt(),sort_keys=True,indent=2))
    else:
        unittest.main()
