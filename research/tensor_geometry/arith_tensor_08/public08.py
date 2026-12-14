"""Observed free coins. A finite suffix MDP with an exact Bellman supersolution."""
from collections import deque
from channels import (Q, sg, graph, local_rows, apply, units, choi, minorize, scale, eye,
                      mat, tr, ev, reference, kron, rat)


def abstraction(p,proof,n,limit=256):
    """Outcomes must have scalar probability on *every* input, hidden rows stay grouped."""
    nodes,x = graph.parse(p)
    r = p['reference']
    if not (1 <= sg.nat(n) <= limit and 1 <= sg.nat(limit) <= 512):
        raise sg.Limit
    edges,model,k = {},{},Q(0)
    for s,(size,_,actions) in nodes.items():
        d = size//r
        if d > 6:
            raise sg.Limit
        for a,(fee,moves) in actions.items():
            assert fee == eye(size,0)
            assert len(moves) == len(proof[s][a])
            for i,(t,ks) in enumerate(moves):
                rows = local_rows(ks,r)
                J = choi([apply(rows,E) for E in units(d)],d)
                prob = tr(J)/d
                assert prob > 0
                H = mat(proof[s][a][i])
                k = max(k,minorize(scale(1/prob,J),d,H))
                edges[s,a,i] = t,prob,ks
    # Each short history is exact. Long keys start from an arbitrary physical
    # anchor in the same fiber at the beginning of the recorded suffix.
    root = (p['start'],())
    ids,todo = {root:0},deque([root])
    while todo:
        key = todo.popleft()
        s,path = key
        if len(path) < n:
            state,err = x,Q(0)
        else:
            dim = nodes[path[0][0]][0]//r
            state,err = kron(reference(x,r),eye(dim,Q(1,dim))),k**n
        for token in path:
            _,prob,ks = edges[token]
            state = scale(1/prob,apply(ks,state))
        assert tr(state) == 1 and reference(state,r) == reference(x,r)
        reward,name = max((ev(H,state),a) for a,H in nodes[s][1].items())
        branches = {}
        for a,(_,moves) in sorted(nodes[s][2].items()):
            children = []
            for i in range(len(moves)):
                token = (s,a,i)
                t,prob,_ = edges[token]
                u = (t,(path+(token,))[-n:])
                if u not in ids:
                    if len(ids) >= limit:
                        raise sg.Limit
                    ids[u] = len(ids)
                    todo.append(u)
                children.append((prob,ids[u]))
            assert sum(pr for pr,_ in children) == 1
            branches[a] = children
        model[ids[key]] = s,reward,name,branches,err
    return model,k**n


def solve(A,b):
    # Proper policies have a nonsingular transient system. Rational pivots only.
    for i,row in enumerate(A):
        p = row[i]
        assert p
        row[i:] = [z/p for z in row[i:]]
        b[i] /= p
        for j,r in enumerate(A):
            if i != j and r[i]:
                a = r[i]
                r[i:] = [x-a*y for x,y in zip(r[i:],row[i:],strict=True)]
                b[j] -= a*b[i]
    return b


def optimize(model,limit):
    m = len(model)
    act = [model[i][2] for i in range(m)]
    for _ in range(limit):
        A = [[Q(i == j) for j in range(m)] for i in range(m)]
        b = [Q(0)]*m
        for i,(_,f,stop,actions,_) in model.items():
            if act[i] == stop:
                b[i] = f
            else:
                for mass,j in actions[act[i]]:
                    A[i][j] -= mass
        v = solve(A,b)
        # Only strict improvements. Staying at the old action breaks ties.
        for i,(_,f,stop,actions,_) in model.items():
            best,a = max([(f,stop)]+[(sum(w*v[j] for w,j in moves),a)
                                    for a,moves in actions.items()])
            if best > v[i]:
                act[i] = a
                break
        else:
            return v,act
    raise sg.Limit


def realize(model,act,tolerance,limit):
    # Abort only the mass still running after the certified horizon.
    survive = [Q(act[i] != row[2]) for i,row in model.items()]
    for n in range(limit+1):
        if survive[0] <= tolerance:
            break
        survive = [sum(w*survive[j] for w,j in row[3][act[i]]) if act[i] != row[2] else Q(0)
                   for i,row in model.items()]
    else:
        raise sg.Limit
    levels = [{0}]
    for _ in range(n):
        levels.append({j for i in levels[-1] for _,j in model[i][3].get(act[i],[])})
    program,child = [],{}
    for k in range(n,-1,-1):
        prev = {}
        for i in sorted(levels[k]):
            s,_,stop,moves,_ = model[i]
            a = '!' if k == n and act[i] != stop else act[i]
            prev[i] = len(program)
            program.append([s,a,[child[j] for _,j in moves.get(a,[])]])
        child = prev
    return program,n,survive[0]


def check(p,c):
    assert c['pin'] == graph.digest(p)
    model,e = abstraction(p,c['reset'],c['window'])
    v = list(map(rat,c['prices']))
    assert len(v) == len(model)
    # A constant shift by e commutes with every expectation.
    for i,(_,f,_,actions,err) in model.items():
        assert v[i] >= 0 and v[i]+e >= f+err
        for moves in actions.values():
            assert v[i] >= sum(w*v[j] for w,j in moves)
    run = graph.execute(p,c['program'])
    upper = min(Q(1),v[0]+e)
    assert upper >= run['score']
    return dict(lower=run['score'],upper=upper,gap=upper-run['score'],run=run)


def compile_public(p,reset,window,tolerance,limit=512):
    eps = rat(tolerance)
    assert eps > 0
    try:
        m,e = abstraction(p,reset,window)
        if 2*e >= eps:
            raise sg.Limit
        v,act = optimize(m,limit)
        program,n,survival = realize(m,act,eps-2*e,limit)
    except sg.Limit:
        return dict(status='UNKNOWN')
    c = dict(pin=graph.digest(p),reset=reset,window=window,program=program,prices=v)
    res = check(p,c)
    assert res['gap'] <= 2*e+survival <= eps
    return dict(status='CERTIFIED',depth=n,states=len(m),survival=survival,
                suffix_error=e,certificate=c,**res)


def coin_fixture():
    # Each visible result has chance 1/2. Conditional channel is (1/16) id
    # plus (15/16) preparation with F in {3/4,1/4}. The two labels matter.
    from channels import blind,diagonal
    branches,reset = [],[]
    for f in (Q(3,4),Q(1,4)):
        H = [Q(15,16)*f,Q(15,16)*(1-f)]
        rows = [eye(2,a) for a in blind.amplitudes(Q(1,32))]
        for i in range(2):
            for j,z in enumerate(H):
                for a in blind.amplitudes(z/2):
                    rows.append(mat([[a*int((u,v)==(j,i)) for v in range(2)] for u in range(2)]))
        reset.append(diagonal(H))
        branches.append(['q',rows])
    p = dict(reference=1,start='q',input=eye(2,Q(1,2)),nodes={'q':dict(A=2,B=1,
         stop={'test':diagonal([1,0])},
         actions={'coin':dict(kind='A',charge=eye(2,0),branches=branches)})})
    return p,{'q':{'coin':reset}}
