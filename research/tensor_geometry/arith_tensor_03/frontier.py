"""Exact rational certificates for the fixed-reference hard-dimension frontier."""
import argparse
import json
import math
import random
import unittest
from fractions import Fraction as Q


def decompose(q):
    """Systematic sampling of the hypersimplex, with rational interval weights."""
    q = list(map(Q, q))
    assert all(0 <= x <= 1 for x in q) and sum(q).denominator == 1
    k = int(sum(q))
    c = [Q(0)]
    for x in q:
        c.append(c[-1] + x)
    cuts = sorted({Q(0), Q(1)} | {x % 1 for x in c})
    out = []
    for a, b in zip(cuts, cuts[1:]):
        t = (a+b)/2
        s = tuple(i for i in range(len(q)) if any(c[i] <= t+j < c[i+1] for j in range(k)))
        assert len(s) == k
        out.append((b-a, s))
    return out


def certificate(lam, d):
    """Inputs are descending positive rational probabilities. Returns exact data."""
    lam = list(map(Q, lam))
    r = len(lam)
    assert 1 <= d <= r and all(x > 0 for x in lam) and sum(lam) == 1
    assert lam == sorted(lam, reverse=True)
    for ell in range(d):
        theta2 = sum(x*x for x in lam[ell:])/(d-ell)
        if (ell == 0 or lam[ell-1]**2 >= theta2) and theta2 >= lam[ell]**2:
            break
    else:
        raise AssertionError('threshold not found')
    q = [x*x/theta2 for x in lam[ell:]]
    branches = [(w, tuple(range(ell))+tuple(ell+i for i in s)) for w,s in decompose(q)]
    a = sum(lam[:ell], Q(0))
    b = (d-ell)**2*theta2
    # F=(a+sqrt(b))^2. Branch Kraus diagonal squared entries:
    # w on the head; w*theta2/lambda_i^2 on the selected tail; 0 otherwise.
    return dict(ell=ell, theta2=theta2, a=a, b=b, branches=branches)


def verify(lam,d,c):
    lam = list(map(Q,lam))
    ell,theta2 = c['ell'],c['theta2']
    a,b = c['a'],c['b']
    assert a == sum(lam[:ell]) and b == (d-ell)**2*theta2
    assert theta2 >= lam[ell]**2 and (not ell or lam[ell-1]**2 >= theta2)
    assert sum(w for w,_ in c['branches']) == 1
    diag = [Q(0)]*len(lam)
    for w,s in c['branches']:
        assert w>0 and len(s)==d and len(set(s))==d and set(range(ell))<=set(s)
        for j in s:
            diag[j] += w if j<ell else w*theta2/lam[j]**2
    assert diag == [1]*len(lam)
    # Dual objective equals primal symbolically: C=sum(head lambda)+(d-ell)*theta.
    # z_j=lambda_j/C on head, theta/C on tail; sum of largest d z =1.
    # sum lambda_j^2/z_j = C*(a+sum_tail lambda^2/theta)=C^2.
    assert sum(x*x for x in lam[ell:]) == (d-ell)*theta2
    return (float(a)+math.sqrt(float(b)))**2


def row(lam,d):
    c=certificate(lam,d)
    f=verify(lam,d,c)
    return dict(lam=list(map(str,lam)),d=d,ell=c['ell'],theta2=str(c['theta2']),
                a=str(c['a']),b=str(c['b']),fidelity=round(f,12),
                free_fidelity=str(sum(lam[:d])),
                branches=[[str(w),list(s)] for w,s in c['branches']])


def qubit_certificate(a, c):
    """Exact forward qubit ensemble; fidelity = purity + 2*sqrt(rad)."""
    a,c = Q(a),Q(c)
    assert Q(1,2) <= a < 1 and 0 <= c <= 1-a
    w = (a-c)/(1-2*c) if c != Q(1,2) else Q(1)
    assert 0 <= w <= 1 and w*(1-c)+(1-w)*c == a
    purity = a*a+(1-a)**2
    rad = a*(1-a)*c*(1-c)
    return dict(a=str(a),cost=str(c),weight=str(w),purity=str(purity),rad=str(rad),
                fidelity=round(float(purity)+2*math.sqrt(float(rad)),12))


class Tests(unittest.TestCase):
    def test_classical(self):
        p=list(map(Q,['1/2','1/4','1/8','1/8']))
        c=certificate(p,1)
        self.assertEqual(c['a'],0)
        self.assertEqual(c['b'],sum(x*x for x in p))
        self.assertAlmostEqual(verify(p,1,c),.34375)

    def test_nonflat(self):
        p=list(map(Q,['1/2','1/4','1/8','1/8']))
        c=certificate(p,2)
        self.assertEqual((c['ell'],c['a'],c['b']),(1,Q(1,2),Q(3,32)))
        self.assertAlmostEqual(verify(p,2,c),(.5+math.sqrt(3/32))**2)

    def test_flat(self):
        for r in range(1,20):
            p=[Q(1,r)]*r
            for d in range(1,r+1):
                self.assertAlmostEqual(verify(p,d,certificate(p,d)),d/r)

    def test_full(self):
        p=list(map(Q,['3/4','1/4']))
        self.assertAlmostEqual(verify(p,2,certificate(p,2)),1)

    def test_parent_reference(self):
        p=list(map(Q,['3/4','1/4']))
        self.assertEqual(certificate(p,1)['b'],Q(5,8))

    def test_decomposition(self):
        q=list(map(Q,['0','1','1/3','2/3','1/2','1/2']))
        a=decompose(q)
        self.assertEqual([sum(w for w,s in a if i in s) for i in range(len(q))],q)
        self.assertEqual(sum(w for w,_ in a),1)

    def test_random(self):
        rng=random.Random(103)
        for _ in range(120):
            w=sorted([rng.randrange(1,100) for _ in range(rng.randrange(2,15))],reverse=True)
            p=[Q(x,sum(w)) for x in w]
            prev=0.
            for d in range(1,len(p)+1):
                c=certificate(p,d)
                f=verify(p,d,c)
                self.assertGreaterEqual(f+1e-12,prev)
                self.assertLessEqual(f,float(sum(p[:d]))+1e-12)
                prev=f
            self.assertAlmostEqual(prev,1.)

    def test_qubit(self):
        for a in (Q(1,2),Q(3,4),Q(9,10),Q(99,100)):
            self.assertEqual(Q(qubit_certificate(a,0)['purity']),a*a+(1-a)**2)
            self.assertAlmostEqual(qubit_certificate(a,1-a)['fidelity'],1.)
            for j in range(1,10):
                c=(1-a)*j/10
                f=qubit_certificate(a,c)['fidelity']
                p=float(a*a+(1-a)**2)
                recovered=(1-math.sqrt(1-(f-p)**2/float(a*(1-a))))/2
                self.assertAlmostEqual(float(c),recovered,places=9)

    def test_direction_price(self):
        # Full-support input (3/4,1/4), unit binary gap, perfect identity transfer.
        self.assertEqual(Q(1,4),sum(x*y for x,y in zip([0,1],[Q(3,4),Q(1,4)])))
        self.assertEqual(Q(1,2),sum(x*y for x,y in zip([0,1],[Q(1,2)]*2)))


def report():
    ps=[list(map(Q,x)) for x in (['3/4','1/4'],['1/2','1/4','1/8','1/8'],['1/4']*4,
                                 ['7/10','1/10','1/10','1/10'])]
    return dict(study='ARITH-TENSOR-03',rows=[row(p,d) for p in ps for d in range(1,len(p)+1)],
                qubit=[qubit_certificate(Q(3,4),c) for c in (Q(0),Q(1,100),Q(1,20),Q(1,8),Q(1,4))],
                perfect_binary_direction={'forward':'1/4','reverse':'1/2'},
                scope='hard dimension and qubit forward certificates; direction example analytic; no general energy solver',
                qpu_seconds=0)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--test',action='store_true')
    args=parser.parse_args()
    if args.test:
        unittest.main(argv=['frontier.py'])
    else:
        print(json.dumps(report(),sort_keys=True,separators=(',',':')))
