"""Exact synchronized private game with unbounded optional waiting."""
from itertools import product
import private09
from channels import Q, graph, rat, sg


def fixture():
    # Index = (private A, private B, target). Conditional on a joint wait,
    # the referee draws an entire fresh triple even given the old hidden row.
    law = [Q(i,40) for i in (18,2,1,1,1,1,8,8)]
    return dict(initial=law,again=[law[:] for _ in law])


def parse(p):
    assert set(p) == {'initial','again'}
    law = list(map(rat,p['initial']))
    assert len(law) == len(p['again']) == 8 and min(law) >= 0 and sum(law) == 1
    assert all(list(map(rat,row)) == law for row in p['again'])
    return law


def options(law):
    # 0,1 declare a value. 2 is wait. A unilateral wait is flagged failure.
    for a,b in product(product(range(3),repeat=2),repeat=2):
        win = back = fail = Q(0)
        for (i,j,z),w in zip(product(range(2),repeat=3),law,strict=True):
            if a[i] == b[j] == z:
                win += w
            if a[i] == b[j] == 2:
                back += w
            if (a[i] == 2) != (b[j] == 2):
                fail += w
        yield a,b,win,back,fail


def check(p,c,limit=10000):
    law = parse(p)
    assert c['pin'] == graph.digest(p)
    u = rat(c['price'])
    assert 0 <= u <= 1 and sg.nat(c['steps']) <= limit
    assert all(type(z) is int for k in ('a','b') for z in c[k])
    selected = None
    for a,b,w,r,f in options(law):
        assert w+r*u <= u
        if (a,b) == (tuple(c['a']),tuple(c['b'])):
            selected = w,r,f
    assert selected is not None
    w,r,f = selected
    score = lost = Q(0)
    for _ in range(c['steps']):
        score,lost = w+r*score,f+r*lost
    timeout = r**c['steps']
    return dict(status='CERTIFIED',lower=score,upper=u,gap=u-score,timeout=timeout,
                failed=lost+timeout,accepted=1-lost-timeout,wait=r,certificate=c)


def compile_restart(p,eps,limit=10000):
    eps = rat(eps)
    assert eps > 0
    law = parse(p)
    v,r,a,b = max((w/(1-r),r,a,b) for a,b,w,r,_ in options(law) if r < 1)
    for n in range(limit+1):
        if v*r**n <= eps:
            return check(p,dict(pin=graph.digest(p),price=v,a=a,b=b,steps=n),limit)
    return dict(status='UNKNOWN')
