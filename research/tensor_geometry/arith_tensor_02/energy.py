"""ARITH-TENSOR-02: exact spectral prices and small CPU experiments (stdlib)."""
import argparse
import json
import math
import unittest
from fractions import Fraction as F


def dual(e, lam, f, t):
    """Certified bound at any positive rational t; no optimizer required."""
    return max(F(0), f / sum(l / (x+t) for x, l in zip(e, lam)) - t)


def profile(e, lam, t):
    w = [l / (x+t)**2 for x, l in zip(e, lam)]
    z = sum(w)
    # Fidelity is rational: square roots cancel for this family.
    f = sum(l/(x+t) for x, l in zip(e, lam))**2/z
    c = sum(x*y for x, y in zip(e, w))/z
    return f, c, [y/z for y in w]


def price(e, lam, f):
    """Float illustration of the exact one-crossing frontier, e[0]=0."""
    if f > sum(lam)+1e-12:
        raise ValueError('infeasible')
    ground = sum(l for x, l in zip(e, lam) if x == 0)
    if f <= ground:
        return 0.0
    if f >= sum(lam)-1e-14:
        return sum(x*l for x, l in zip(e, lam))/sum(lam)
    a, b = -60., 60.
    for _ in range(160):
        m = (a+b)/2
        if profile(e, lam, math.exp(m))[0] < f:
            a = m
        else:
            b = m
    return profile(e, lam, math.exp((a+b)/2))[1]


def angular(f, l):
    return max(0., math.sqrt(f*(1-l))-math.sqrt((1-f)*l))**2


def tails(e, lam, f):
    """One mandatory message, zero ground, product start; rounded diagnostics."""
    s = integrated = markov = 0.
    for i in range(len(e)-1):
        s += lam[i]
        gap = e[i+1]-e[i]
        integrated += gap*angular(f, min(1., s))
        markov = max(markov, e[i+1]*max(0., f-s)**2)
    return markov, integrated


def kl_credit(f, l):
    if f <= l:
        return 0.
    if f == 1:
        return -math.log(l)
    return f*math.log(f/l)+(1-f)*math.log((1-f)/(1-l))


def heat_bound(f, l, uses, A, p=3):
    h = kl_credit(f, l)
    return p/(p+1)*h*(h/((p+1)*uses*A))**(1/p)


def mode_cumulative(n):
    return sum(((math.isqrt(1+4*k*(n-k))-1)//2+1)**2
               for k in range(1, n+1))


def boson_shells(budget, copies=1):
    """Toy ceil(k+j(j+1)/k), 2j+1 labels, copies independent ports."""
    g = [0]+[mode_cumulative(i)-mode_cumulative(i-1) for i in range(1,budget+1)]
    logder = [0]*(budget+1)
    for c in range(1,budget+1):
        for k in range(c,budget+1,c):
            logder[k] += copies*c*g[c]
    a = [1]
    for n in range(1,budget+1):
        v, r = divmod(sum(logder[k]*a[n-k] for k in range(1,n+1)), n)
        assert r == 0
        a.append(v)
    return a


def cheapest_mean(shells, rank):
    """Perfect flat target: average of rank lowest states, partial shell exact."""
    if rank < 1:
        raise ValueError('positive rank required')
    left, total = rank, 0
    for n, g in enumerate(shells):
        take = min(left, g)
        total += n*take
        left -= take
        if not left:
            return n, F(total,rank)
    raise ValueError('insufficient spectral window')


def convolution(a,b):
    assert len(a)==len(b)
    return [sum(a[k]*b[n-k] for k in range(n+1)) for n in range(len(a))]


class Tests(unittest.TestCase):
    def test_exact_dual(self):
        e = [F(x) for x in (0,1,4,7)]
        lam = [F(1,2),F(1,4),F(1,8),F(1,8)]
        for t in (F(1,100),F(1),F(10),F(1000)):
            f,c,p = profile(e,lam,t)
            self.assertEqual(sum(p),1)
            self.assertEqual(p,sorted(p,reverse=True))
            self.assertEqual(c,dual(e,lam,f,t))
            self.assertAlmostEqual(price(e,lam,float(f)),float(c),places=7)

    def test_endpoints(self):
        self.assertEqual(price([0,1,2,3],[.25]*4,.25),0)
        self.assertEqual(price([0,1,2,3],[.25]*4,1),1.5)
        self.assertEqual(price([0,0,2,3],[.25]*4,.5),0)
        self.assertEqual(price([0,1],[.25]*2,.5),.5)
        with self.assertRaises(ValueError):
            price([0,1],[.25]*2,.6)

    def test_bounds(self):
        for r in (2,4,8,16,64):
            e, lam = list(range(r)), [1/r]*r
            for f in (.2,.5,.9,.99,1.):
                m,a = tails(e,lam,f)
                c = price(e,lam,f)
                self.assertLessEqual(m,a+1e-10)
                self.assertLessEqual(a,c+1e-10)
            self.assertAlmostEqual(tails(e,lam,1.)[1],(r-1)/2)

    def test_tail_monotone(self):
        # Local diagonal instrument on Schmidt vector; exact probabilities.
        p = [F(1,2), F(1,3), F(1,6)]
        a = [F(1,5), F(2,3), F(3,4)]
        branches = [sorted([x*y for x,y in zip(p,a)],reverse=True),
                    sorted([x*(1-y) for x,y in zip(p,a)],reverse=True)]
        for k in range(4):
            self.assertLessEqual(sum(sum(b[k:]) for b in branches),sum(p[k:]))

    def test_modes(self):
        for n in range(1,20):
            brute=sum(2*j+1 for k in range(1,n+1) for j in range(n+1)
                      if k*k+j*(j+1)<=n*k)
            self.assertEqual(mode_cumulative(n),brute)

    def test_bosons(self):
        a=boson_shells(8)
        self.assertEqual(boson_shells(8,2),convolution(a,a))
        self.assertEqual(boson_shells(8,4),convolution(convolution(a,a),convolution(a,a)))
        self.assertEqual(sum(boson_shells(16)),144421)

    def test_cheapest(self):
        self.assertEqual(cheapest_mean([1,3,5],6),(2,F(7,6)))
        self.assertEqual(cheapest_mean([1],1),(0,0))
        with self.assertRaises(ValueError):
            cheapest_mean([1,3,5],10)
        for copies in range(1,5):
            a=[math.comb(copies,k) for k in range(copies+1)]
            self.assertEqual(cheapest_mean(a,2**copies),(copies,F(copies,2)))

    def test_heat(self):
        self.assertEqual(kl_credit(.2,.25),0)
        self.assertAlmostEqual(kl_credit(1.,.25),math.log(4))
        self.assertAlmostEqual(heat_bound(1.,2**-16,8,1.)/heat_bound(1.,2**-16,1,1.),.5)


def report():
    rows=[]
    for r in (4,16,64):
        e,lam=list(range(r)),[1/r]*r
        for f in (.5,.9,.99,1.):
            m,a=tails(e,lam,f)
            rows.append(dict(rank=r,fidelity=f,markov=round(m,9),
                             integrated=round(a,9),exact_frontier=round(price(e,lam,f),9)))
    # Independent ports are a joint additive spectrum, not a general feedback network.
    toy=[]
    A=math.pi**4/90
    for copies in (1,2,4,8):
        a=boson_shells(1024,copies)
        for n in (8,16,32,64,128,256):
            shell,c=cheapest_mean(a,2**n)
            toy.append(dict(ports=copies,bits=n,last_shell=shell,mean_exact=str(c),
                            mean=round(float(c),9),
                            entropy_bound_certified=round(heat_bound(1.,2.**-n,copies,13.5*A),9),
                            entropy_bound_asymptotic_proxy=round(heat_bound(1.,2.**-n,copies,A),9)))
    return dict(study='ARITH-TENSOR-02',oscillator=rows,toy=toy,
                repeat_control={'one_oscillator_rank16':'15/2','four_binary_sends_rank16':'2'},
                toy_note='Asymptotic A=zeta(4) proxy is not a certified finite-budget upper heat constant.',
                cpu_only=True,qpu_seconds=0,external_dependencies=[])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--test',action='store_true')
    a=p.parse_args()
    if a.test:
        unittest.main(argv=['energy.py'])
    else:
        print(json.dumps(report(),separators=(',',':'),sort_keys=True))
