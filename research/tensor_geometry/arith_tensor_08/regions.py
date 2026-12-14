"""Rational forward invariants. A vertex holds a union of intersections of convex sets."""
from itertools import combinations
from channels import (Q, mat, adj, eye, scale, sub, total, mul, tr, psd, ev, rat, apply,
                      graph, sg, diagonal)


def basis(n):
    # d^2-1 traceless coordinates and one affine origin I/d.
    rows = [diagonal([int(i == a)-int(i == n-1) for i in range(n)]) for a in range(n-1)]
    for a,b in combinations(range(n),2):
        for j in (0,1):
            def entry(i,k):
                if i == a and k == b:
                    return (1-j,j)
                return (1-j,-j) if i == b and k == a else 0
            rows.append(mat([[entry(i,k) for k in range(n)] for i in range(n)]))
    return rows+[eye(n,Q(1,n))]


def coords(x):
    n = len(x)
    assert x == adj(x)
    mass = tr(x)
    return ([x[i][i][0]-mass/n for i in range(n-1)]
            + [v for i,j in combinations(range(n),2) for v in x[i][j]] + [mass])


def affine(coeffs):
    # Homogeneous quadratic representing a linear function plus its intercept.
    c = list(map(rat,coeffs))
    n = len(c)
    return mat([[(c[i]*int(j == n-1)+c[j]*int(i == n-1))/2
                 for j in range(n)] for i in range(n)])


def real_form(a,n):
    assert len(a) == n and all(len(r) == n for r in a)
    F = mat(a)
    assert F == adj(F) and all(y == 0 for row in F for _,y in row)
    assert psd(scale(-1,tuple(tuple(r[:-1]) for r in F[:-1])))
    return F


def transport(T,H):
    return mul(adj(T),mul(H,T))


def implies(premises,goal,weights):
    w = list(map(rat,weights))
    assert len(w) == len(premises) and min(w) >= 0
    residual = sub(goal,total(scale(c,H) for c,H in zip(w,premises,strict=True)))
    assert psd(residual)


def verify(p,c):
    """One legal target piece per source piece and edge. No controller reads a piece."""
    nodes,x = graph.parse(p)
    assert c['pin'] == graph.digest(p)
    upper = rat(c['upper'])
    assert upper >= 0 and nodes.keys() == c['pieces'].keys() == c['proof'].keys()
    sets = {}
    for s,(n,_,_) in nodes.items():
        assert n <= 8 and c['pieces'][s]
        sets[s] = [[real_form(a,n*n) for a in row] for row in c['pieces'][s]]
        assert all(sets[s])
    vec = mat([[v] for v in coords(x)])
    initial = sets[p['start']][sg.nat(c['entry'])]
    assert all(tr(transport(vec,H)) >= 0 for H in initial)
    tests = 0
    for s,(n,stops,actions) in nodes.items():
        frame = basis(n)
        transitions = {}
        for a,(fee,children) in actions.items():
            assert fee == eye(n,0) and len(children) == 1
            t,ks = children[0]
            columns = [coords(apply(ks,H)) for H in frame]
            T = mat(list(zip(*columns,strict=True)))
            assert T[-1] == eye(n*n)[-1]
            transitions[a] = (t,T)
        for region,rules in zip(sets[s],c['proof'][s],strict=True):
            assert set(rules) == (stops.keys() | actions.keys())-{'!'}
            for a,H in stops.items():
                if a != '!':
                    f = [upper*tr(B)-ev(H,B) for B in frame]
                    implies(region,affine(f),rules[a])
                    tests += 1
            for a,(t,T) in transitions.items():
                j,rows = rules[a]
                for H,weights in zip(sets[t][sg.nat(j)],rows,strict=True):
                    implies(region,transport(T,H),weights)
                    tests += 1
    run = graph.execute(p,c['program'])
    assert run['score'] <= upper
    return dict(lower=run['score'],upper=upper,gap=upper-run['score'],tests=tests,run=run)


def lobes():
    """Two qubit vertices. A hidden dephasing, a phase turn and an X interchange."""
    half = Q(1,2)
    quarter = Q(1,4)
    def edge(t,ks):
        return dict(kind='A',charge=[[0,0],[0,0]],branches=[[t,ks]])
    X = [[0,1],[1,0]]
    T = [[1,0],[0,['3/5','4/5']]]
    D = [[[1,0],[0,0]],[[0,0],[0,1]]]
    p = dict(start='a',reference=1,input=[['3/4',['3/20','1/5']],[['3/20','-1/5'],'1/4']],
        nodes=dict(a=dict(A=2,B=1,stop={},actions=dict(turn=edge('b',[T]))),
                   b=dict(A=2,B=1,stop={'read':[[half]*2]*2},
                          actions=dict(swap=edge('a',[X]),erase=edge('b',D)))))
    pieces = [[diagonal([0,-1,-1,quarter**2]),affine([1,0,0,-c]),affine([-1,0,0,c])]
              for c in [quarter,-quarter]]
    same = [[1,0,0],[0,1,0],[0,0,1]]
    flip = [same[0],same[2],same[1]]
    c = dict(pin=graph.digest(p),entry=0,upper='3/4',pieces=dict(a=pieces,b=pieces),
             proof=dict(a=[dict(turn=[i,same]) for i in range(2)],
                        b=[dict(read=[2,0,0],swap=[1-i,flip],erase=[i,same]) for i in range(2)]),
             program=[['b','read',[]],['a','turn',[0]]])
    return p,c


def qutrit():
    # Hilbert-Schmidt ball in eight real coordinates. This is a physical permutation.
    op = dict(kind='A',charge=[[0]*3]*3,branches=[['a',[[[0,0,1],[1,0,0],[0,1,0]]]]])
    p = dict(start='a',reference=1,input=diagonal(['1/2','1/4','1/4']),
             nodes={'a':dict(A=3,B=1,stop={'read':diagonal([0,1,0])},actions=dict(cycle=op))})
    frame = basis(3)
    H = mat([[Q(3,8)*tr(x)*tr(y)-ev(x,y) for x in frame] for y in frame])
    c = dict(pin=graph.digest(p),entry=0,upper='1/2',pieces={'a':[[H]]},
             proof={'a':[dict(cycle=[0,[[1]]],read=[2])]},
             program=[['a','read',[]],['a','cycle',[0]]])
    return p,c
