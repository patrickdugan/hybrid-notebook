"""AT-04: exact rational stopping bounds and scalar witness preflight."""
import argparse
import json
import random
import unittest
from fractions import Fraction as Q


def tail_cap(B, L):
    B = Q(B)
    assert B >= 0 and L >= 0
    q = B.numerator // B.denominator
    if L <= q:
        return Q(1)
    if B == 0:
        return Q(0)
    return B/(q+1)*(B/(B+1))**(L-q-1)


def extremal(B, L):
    """Independently construct minimal reversed survival sequence, then normalize."""
    B = Q(B)
    assert B > 0 and L >= 0
    b = [Q(1)]
    for _ in range(L):
        b.append(max(b[-1], sum(b)/B))
    return [x/b[-1] for x in reversed(b)]


def pre_tail_cap(B, L):
    """Sharp count envelope using the history just before each counted action."""
    B = Q(B)
    assert B >= 0 and L >= 0
    if L == 0:
        return Q(1)
    if B < 1:
        return Q(0)
    return tail_cap(B-1,L-1)


def gap(alpha, delta, K):
    alpha, delta = Q(alpha), Q(delta)
    assert alpha >= 0 and delta > 0 and K >= 0
    return max(Q(0), alpha-delta)*pre_tail_cap(alpha/delta, K+1)


def cutoff(alpha, delta, eps):
    assert Q(eps) > 0
    lo, hi = -1, 1
    while gap(alpha,delta,hi) > eps:
        hi *= 2
    while hi-lo > 1:
        m = (hi+lo)//2
        if gap(alpha,delta,m) > eps:
            lo = m
        else:
            hi = m
    return hi


# A scalar tree is either a terminal rational reward or (cost, branches).
# Positive costs are counted actions; zero-cost branches model free rounds.
def stats(x):
    if isinstance(x,Q):
        return x,Q(0),[Q(1)]
    c, children = x
    val, n = -c, Q(c>0)
    tails = [Q(1)]
    for p, child in children:
        v,k,s = stats(child)
        val += p*v
        n += p*k
        shift = int(c>0)
        if len(tails) < len(s)+shift:
            tails += [Q(0)]*(len(s)+shift-len(tails))
        for i in range(1-shift,len(s)):
            tails[i+shift] += p*s[i]
    return val,n,tails


def prune(x):
    if isinstance(x,Q):
        return x
    c,children=x
    y=(c,[(p,prune(t)) for p,t in children])
    return y if stats(y)[0] >= 0 else Q(0)


def truncate(x,K):
    if isinstance(x,Q):
        return x
    c,children=x
    if c>0 and K==0:
        return Q(0)
    return c,[(p,truncate(t,K-int(c>0))) for p,t in children]


def random_tree(rng,depth,delta):
    if depth==0 or rng.randrange(4)==0:
        return Q(rng.randrange(11),10)
    p=Q(rng.randrange(1,10),10)
    c=delta*rng.randrange(3)
    return c,[(p,random_tree(rng,depth-1,delta)),(1-p,random_tree(rng,depth-1,delta))]


def weighted_dual(lam, W, energies, f, t):
    """Diagonal positive W<=I; sorted target filtered Schmidt masses."""
    assert len(lam)==len(W) and all(0<w<=1 for w in W) and t>0
    assert energies==sorted(energies) and energies[0]>=0
    tau=sorted((l/w for l,w in zip(lam,W)),reverse=True)
    S=sum(l/(e+t) for l,e in zip(tau,energies))
    w=sum(l*v for l,v in zip(lam,W))
    return max(Q(0),f/S-t*w),S,w


def menu_witness(lam,W,alpha,a0,ports):
    """Check all nonautomatic spectra for a reusable positive-fee menu.

    Each port is (sorted excitation list, positive use fee). All arithmetic
    is rational. Returns the exact root bound and number of explicit checks.
    """
    assert all(0<w<=1 for w in W) and len(lam)==len(W) and alpha>0 and a0>0
    assert all(v and v[0]>=0 and v==sorted(v) and fee>0 for v,fee in ports)
    tau=sorted((l/w for l,w in zip(lam,W)),reverse=True)
    threshold=alpha*sum(tau)
    r=len(lam)
    checked=0

    def visit(i,u,t):
        nonlocal checked
        if t>=threshold:
            return
        if i==len(ports):
            S=sum(l/(e+t) for l,e in zip(tau,u))
            assert alpha*S<=1, (u,t,alpha*S)
            checked+=1
            return
        v,fee=ports[i]
        while t<threshold:
            visit(i+1,u,t)
            u=sorted(x+y for x in u for y in v)[:r]
            t+=fee

    visit(0,[Q(0)],a0)
    return a0*sum(l*w for l,w in zip(lam,W)),checked


class Tests(unittest.TestCase):
    def test_formula(self):
        for B in (Q(1,3),Q(1),Q(3,2),Q(2),Q(7,3),Q(5),Q(21,2)):
            for L in range(20):
                s=extremal(B,L)
                self.assertEqual(s[-1],tail_cap(B,L))
                self.assertEqual(s[0],1)
                self.assertEqual(s,sorted(s,reverse=True))
                self.assertTrue(all(sum(s[k+1:])<=B*s[k] for k in range(L+1)))
        self.assertEqual(tail_cap(0,0),1)
        self.assertEqual(tail_cap(0,1),0)

    def test_pre_action_sharpness(self):
        self.assertEqual(pre_tail_cap(Q(1,2),1),0)
        self.assertEqual(pre_tail_cap(1,1),1)
        self.assertEqual(pre_tail_cap(1,2),0)
        for B in (Q(3,2),Q(2),Q(7,3),Q(5),Q(21,2)):
            for L in range(1,20):
                s=[Q(1)]+extremal(B-1,L-1)
                self.assertEqual(s[-1],pre_tail_cap(B,L))
                self.assertTrue(all(sum(s[k:])<=B*s[k] for k in range(1,L+1)))

    def test_cutoff(self):
        for d in (Q(1,10),Q(1,4),Q(2,3),Q(1),Q(2)):
            for eps in (Q(1,10),Q(1,1000),Q(1,1000000)):
                k=cutoff(1,d,eps)
                self.assertLessEqual(gap(1,d,k),eps)
                if k:
                    self.assertGreater(gap(1,d,k-1),eps)

    def test_pruning_and_truncation(self):
        rng=random.Random(404)
        for _ in range(120):
            d=Q(rng.randrange(1,10),10)
            x=random_tree(rng,7,d)
            y=prune(x)
            v,n,s=stats(y)
            self.assertGreaterEqual(v,stats(x)[0])
            self.assertEqual(sum(s[1:]),n)
            self.assertTrue(all(t<=pre_tail_cap(1/d,k) for k,t in enumerate(s)))
            for K in range(8):
                self.assertLessEqual(v-stats(truncate(y,K))[0],gap(1,d,K))

    def test_free_rounds(self):
        # Tariff alone cannot bound arbitrary zero-cost depth.
        x=Q(1)
        for _ in range(100):
            x=(Q(0),[(Q(1),x)])
        self.assertEqual(stats(truncate(x,0)),(Q(1),Q(0),[Q(1)]))

    def test_weighted_classical(self):
        lam=[Q(3,4),Q(1,4)]
        _,S,w=weighted_dual(lam,[Q(1),Q(1,3)],[Q(0)],Q(5,8),Q(1))
        self.assertEqual(S*w,Q(5,8))

    def test_weighted_energy(self):
        lam=[Q(3,4),Q(1,4)]
        f=Q(17,20)
        v,_,_=weighted_dual(lam,[Q(1),Q(1,2)],[Q(0),Q(1)],f,Q(3,10))
        u,_,_=weighted_dual(lam,[Q(1),Q(1)],[Q(0),Q(1)],f,Q(3,10))
        self.assertGreater(v,2*u)
        self.assertGreater(v,Q(3,100))
        # A feasible free-target rank-two profile costs 2/125.
        c=Q(2,125)
        self.assertLessEqual((f-(lam[0]*(1-c)+lam[1]*c))**2,4*lam[0]*lam[1]*c*(1-c))
        self.assertGreater(v,2*c)

    def test_weighted_crossing_diagonal(self):
        # Receiver rows sorted by old weighted mass, new eigenvalues sorted.
        rng=random.Random(405)
        for _ in range(120):
            u=sorted(rng.randrange(10) for _ in range(3))
            v=sorted(rng.randrange(10) for _ in range(2))
            rows=sorted([[rng.randrange(20) for _ in v] for _ in u],key=sum,reverse=True)
            a=list(map(sum,rows))
            b=sorted((x for row in rows for x in row),reverse=True)
            joint=sorted(x+y for x in u for y in v)
            self.assertLessEqual(sum(x*y for x,y in zip(joint,b)),
                sum(x*y for x,y in zip(u,a))+sum(v[j]*row[j] for row in rows for j in range(len(v))))

    def test_menu(self):
        p=[Q(1,2),Q(3,10),Q(1,5)]
        W=[2*x for x in p]
        ports=[([Q(0),Q(1)],Q(1,2)),([Q(0),Q(1,2),Q(1)],Q(3,4))]
        self.assertEqual(menu_witness(p,W,Q(1),Q(1,2),ports),(Q(19,50),3))
        with self.assertRaises(AssertionError):
            menu_witness(p,W,Q(1),Q(1,2),[([Q(0),Q(0),Q(0)],Q(1,10))])


def report():
    rows=[]
    for d in (Q(1,2),Q(1,4),Q(1,10),Q(1,100)):
        for eps in (Q(1,100),Q(1,1000),Q(1,1000000)):
            k=cutoff(1,d,eps)
            m=(2/d).__ceil__()
            j=0
            while Q(1,2)**j>eps:
                j+=1
            rows.append(dict(delta=str(d),epsilon=str(eps),sharp_K=k,block_K=m*j,
                             bound_decimal=round(float(gap(1,d,k)),12)))
    lam=[Q(3,4),Q(1,4)]
    v,S,w=weighted_dual(lam,[Q(1),Q(1,2)],[Q(0),Q(1)],Q(17,20),Q(3,10))
    p=[Q(1,2),Q(3,10),Q(1,5)]
    bound,checks=menu_witness(p,[2*x for x in p],Q(1),Q(1,2),
                              [([Q(0),Q(1)],Q(1,2)),([Q(0),Q(1,2),Q(1)],Q(3,4))])
    return dict(study='ARITH-TENSOR-04',cutoffs=rows,weighted_example=dict(bound=str(v),S=str(S),w=str(w)),
                mixed_menu=dict(exact_score=str(bound),explicit_checks=checks),
                scope='scalar trees and diagonal arithmetic only; quantum network argument analytical',qpu_seconds=0)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--test',action='store_true')
    a=p.parse_args()
    if a.test:
        unittest.main(argv=['stopping.py'])
    else:
        print(json.dumps(report(),sort_keys=True,separators=(',',':')))
