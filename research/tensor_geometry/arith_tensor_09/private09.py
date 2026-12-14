"""One active private observer. Only the observer acts until the local test."""
from fractions import Fraction as Q
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent/'arith_tensor_08'))
try:
    from channels import (graph, blind, mat, mul, adj, eye, scale, total, margin,
                          diagonal, kron, rat, sg)
    from compiler08 import finite, finite_upper, first_power
    import public08
finally:
    sys.path.pop(0)


def fixture(coarse=False):
    # The hidden label is a computational input index. The observer only sees
    # a no-click or a noisy report. Distinct Kraus rows are never decisions.
    hazard = (Q(1,4),Q(1,2))
    def rows(probs):
        return [diagonal([a*int(j == i) for j in range(2)])
                for i,x in enumerate(probs) for a in blind.amplitudes(x)]
    reports = [rows([x*Q(3 if i == j else 1,4) for i,x in enumerate(hazard)])
               for j in range(2)]
    if coarse:
        reports = [reports[0]+reports[1]]
    moves = [['wait',rows([1-x for x in hazard])]]+[['read',r] for r in reports]
    a = dict(kind='A',charge=eye(2,0),branches=moves)
    v = mat([[1],[0],[0],[1]])
    tests = {str(i):kron(diagonal([int(i==j) for j in range(2)]),eye(2)) for i in range(2)}
    return dict(start='wait',reference=2,input=scale(Q(1,2),mul(v,adj(v))),nodes={
        'wait':dict(A=2,B=1,stop={},actions={'probe':a}),
        'read':dict(A=2,B=1,stop=tests,actions={})})


def progress(p,owner,r):
    """The assignment of who can read observations is part of the trusted task."""
    assert owner == 'A' and 0 <= r < 1 and p['start'] == 'wait'
    nodes,_ = graph.parse(p)
    assert set(nodes) == {'wait','read'} and not nodes['read'][2]
    assert all(node['B'] == 1 for node in p['nodes'].values())
    n,_,menu = nodes['wait']
    assert menu
    for name,(fee,branches) in menu.items():
        assert p['nodes']['wait']['actions'][name]['kind'] == owner and fee == eye(n,0)
        running = [mul(adj(K),K) for t,ks in branches if t == 'wait' for K in ks]
        S = total(running) if running else eye(n,0)
        assert margin(eye(n,r),S)


def verify(p,owner,c,limit=10000):
    assert c['pin'] == graph.digest(p) and c['owner'] == owner
    r = rat(c['continuation'])
    progress(p,owner,r)
    depth = len(c['table'])-1
    run = graph.execute(p,c['program'])
    upper = min(Q(1),finite_upper(p,c['table'],limit)+r**depth)
    assert upper >= run['score']
    return dict(lower=run['score'],upper=upper,gap=upper-run['score'],run=run)


def generate(p,owner,r,eps,limit=10000):
    r,eps = rat(r),rat(eps)
    assert eps > 0
    graph.parse(p)
    try:
        progress(p,owner,r)
        n = first_power(r,Q(1),eps,limit)
        table,program = finite(p,n,limit)
    except (sg.Limit,AssertionError):
        return dict(status='UNKNOWN')
    c = dict(pin=graph.digest(p),owner=owner,continuation=r,table=table,program=program)
    result = verify(p,owner,c,limit)
    assert result['gap'] <= eps
    return dict(status='CERTIFIED',depth=n,certificate=c,**result)


def oracle(coarse,n):
    """Separate closed-form click calculation for this fixture alone."""
    def best(t):
        x,y = Q(1,8)*Q(3,4)**t,Q(1,4)*Q(1,2)**t
        return max(x,y) if coarse else (max(3*x,y)+max(x,3*y))/4
    switch = 2 if coarse else 5
    value = sum(best(t) for t in range(switch))+Q(1,2)*Q(3,4)**switch
    return dict(finite=sum(best(t) for t in range(n)),switch=switch,supremum=value)
