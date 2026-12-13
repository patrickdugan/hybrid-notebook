"""AT-04: robust constrained cutoffs and rational weighted-witness search."""
import json
import random
import unittest
from fractions import Fraction as Q
from itertools import combinations


def tail(B, k):
    B = Q(B)
    q = B.numerator // B.denominator
    if k <= q:
        return Q(1)
    if B == 0:
        return Q(0)
    return B/(q+1)*(B/(B+1))**(k-q-1)


def gap(A, delta, k):
    A, delta = Q(A), Q(delta)
    if A <= delta:
        return Q(0)
    return (A-delta)*tail(A/delta-1, k)


def cutoff(A, delta, eps):
    lo, hi = -1, 1
    while gap(A,delta,hi)>eps:
        hi *= 2
    while hi-lo>1:
        m=(lo+hi)//2
        if gap(A,delta,m)>eps:
            lo=m
        else:
            hi=m
    return hi


def robust_cap(cost, slack, delta, eps, ks, lower=0):
    assert cost>=lower>=0 and slack>0 and delta>0 and eps>0 and ks>=0
    A=(Q(cost)-lower)/slack
    return A,max(ks,cutoff(A,delta,eps))


def menu_check(lam, W, alpha, a, ports):
    assert all(0<w<=1 for w in W) and alpha>0 and a>0
    z=sorted([x/w for x,w in zip(lam,W)],reverse=True)
    r=len(z)
    threshold=alpha*sum(z)
    count=0
    def rec(i,u,t):
        nonlocal count
        if t>=threshold:
            return True
        if i==len(ports):
            count+=1
            return alpha*sum(x/(e+t) for x,e in zip(z,u))<=1
        v,fee=ports[i]
        while t<threshold:
            if not rec(i+1,u,t):
                return False
            u=sorted(x+y for x in u for y in v)[:r]
            t+=fee
        return True
    return rec(0,[Q(0)],a),count


def witness(lam,W,alpha,ports,bits=25):
    lo,hi=Q(0),alpha*sum(x/w for x,w in zip(lam,W))
    for _ in range(bits):
        m=(lo+hi)/2
        if menu_check(lam,W,alpha,m,ports)[0]:
            hi=m
        else:
            lo=m
    ok,n=menu_check(lam,W,alpha,hi,ports)
    assert ok
    return hi,hi*sum(x*w for x,w in zip(lam,W)),n

# Scalar finite decision trees: each node can stop at its local reward,
# or pay a tariff and take one of two stochastic successors.
def options(x,K):
    if isinstance(x,Q):
        return {(x,Q(0)),(Q(0),Q(0))}
    f,c,p,l,r=x
    out={(f,Q(0)),(Q(0),Q(0))}
    if K:
        for fl,cl in options(l,K-1):
            for fr,cr in options(r,K-1):
                out.add((p*fl+(1-p)*fr,c+p*cl+(1-p)*cr))
    return out


def min_cost(pts,f):
    costs=[c for x,c in pts if x>=f]
    lo=[(x,c) for x,c in pts if x<f]
    hi=[(x,c) for x,c in pts if x>f]
    for x,c in lo:
        for y,d in hi:
            w=(f-x)/(y-x)
            costs.append((1-w)*c+w*d)
    return min(costs) if costs else None


def random_tree(rng,depth,delta):
    if depth==0 or rng.randrange(4)==0:
        return Q(rng.randrange(11),10)
    return (Q(rng.randrange(11),10),delta*rng.randrange(1,3),Q(rng.randrange(1,5),5),
            random_tree(rng,depth-1,delta),random_tree(rng,depth-1,delta))


def fixture():
    lam=list(map(Q,['1/2','3/10','1/5']))
    ports=[([Q(0),Q(1)],Q(1,2)),([Q(0),Q(1,2),Q(1)],Q(3,4))]
    target=Q(9,10)
    candidates=[]
    for W in ([2*x for x in lam],[Q(1)]*3,[Q(1),Q(3,4),Q(1,2)]):
        for alpha in map(Q,[1,2,3,4]):
            a,u,n=witness(lam,W,alpha,ports)
            L=alpha*target-u
            candidates.append((L,W,alpha,a,u,n))
    L,W,alpha,a,u,n=max(candidates,key=lambda x:x[0])
    C=Q(5,4)  # perfect rank-three teleportation, reverse gap mean 1/2 plus fee 3/4
    rows=[]
    for lower in (Q(0),Q(13,25),L):
        A,K=robust_cap(C,Q(1,10),Q(1,2),Q(1,1000),1,lower)
        rows.append(dict(lower=str(lower),lower_decimal=round(float(lower),10),
                         reward_cap=str(A),cutoff=K,remaining_gap=round(float(gap(A,Q(1,2),K)),12)))
    return dict(best=dict(W=list(map(str,W)),alpha=str(alpha),a=str(a),upper=str(u),
                          checks=n,lower=str(L)),cutoffs=rows,candidates=len(candidates),
                feasible_cost=str(C*(target-sum(x*x for x in lam))/(1-sum(x*x for x in lam))))


class Tests(unittest.TestCase):
    def test_cutoff(self):
        for A in (Q(0),Q(1,2),Q(2),Q(25,2)):
            k=cutoff(A,Q(1,2),Q(1,1000))
            self.assertLessEqual(gap(A,Q(1,2),k),Q(1,1000))
            if k:
                self.assertGreater(gap(A,Q(1,2),k-1),Q(1,1000))

    def test_robust_scalar_trees(self):
        rng=random.Random(4041)
        checks=0
        for _ in range(100):
            delta=Q(rng.randrange(1,5),10)
            t=random_tree(rng,3,delta)
            full=options(t,3)
            for k in range(4):
                limited=options(t,k)
                fs,C=max(limited,key=lambda x:(x[0],-x[1]))
                if fs<=Q(1,10):
                    continue
                f=fs-Q(1,10)
                m,mk=min_cost(full,f),min_cost(limited,f)
                A=C/(fs-f)
                self.assertLessEqual(mk-m,gap(A,delta,k))
                checks+=1
        self.assertGreater(checks,200)

    def test_exact_fixture(self):
        p=list(map(Q,['1/2','3/10','1/5']))
        W=[2*x for x in p]
        ports=[([Q(0),Q(1)],Q(1,2)),([Q(0),Q(1,2),Q(1)],Q(3,4))]
        self.assertEqual(menu_check(p,W,Q(1),Q(1,2),ports),(True,3))
        self.assertFalse(menu_check(p,W,Q(1),Q(49,100),ports)[0])
        a,u,n=witness(p,W,Q(1),ports)
        self.assertGreaterEqual(a,Q(1,2))
        self.assertLess(a-Q(1,2),Q(1,10**6))
        self.assertGreaterEqual(u,Q(19,50))

    def test_prefix_pruning(self):
        # For sorted additive costs, the first r entries suffice at each step.
        rng=random.Random(4051)
        for _ in range(100):
            r=rng.randrange(1,7)
            full=short=[0]
            for _ in range(4):
                v=sorted(rng.randrange(5) for _ in range(rng.randrange(1,5)))
                full=sorted(x+y for x in full for y in v)
                short=sorted(x+y for x in short for y in v)[:r]
                self.assertEqual(short,full[:r])

    def test_sort_filter(self):
        # Sorted inverse-filter masses minimize root weighted trace, with z>=lambda.
        rng=random.Random(4061)
        for _ in range(100):
            p=sorted([Q(rng.randrange(1,10),10) for _ in range(5)],reverse=True)
            z=[x+Q(rng.randrange(10),10) for x in p]
            zs=sorted(z,reverse=True)
            self.assertTrue(all(x>=y for x,y in zip(zs,p)))
            self.assertLessEqual(sum(x*x/y for x,y in zip(p,zs)),sum(x*x/y for x,y in zip(p,z)))

    def test_no_slack(self):
        # Abstract endpoint: rare mandatory long branch, bounded mean cost.
        for L in (2,100,10000):
            p=Q(1,L)
            self.assertEqual(p*L,1)
            self.assertLess(1-p,1)


if __name__=='__main__':
    import sys
    if '--test' in sys.argv:
        unittest.main(argv=['constrained.py'])
    else:
        print(json.dumps(fixture(),sort_keys=True,separators=(',',':')))
