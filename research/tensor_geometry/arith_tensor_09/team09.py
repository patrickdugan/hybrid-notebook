"""Two separated controllers, two private measurements per public round."""
from itertools import product
from functools import lru_cache
import private09
from channels import (Q, graph, blind, mat, mul, adj, eye, total, diagonal, margin,
                      reference, apply, tr, rat, sg)
from exact import add

BITS = (0, 1)
MODES = ('alice', 'remote', 'both', 'report', 'choice')


def fixture():
    # Alice records a private result. Bob then records a private result and
    # must announce the public continue/read flag, even on the last round.
    def rows(likelihood):
        return [diagonal([a*int(i == j) for i in BITS])
                for j,x in enumerate(likelihood) for a in blind.amplitudes(x)] or [eye(2,0)]
    a = [['second',rows([Q(4 if z == x else 1,5) for z in BITS])] for x in BITS]
    b = []
    for target in ('first','read'):
        for y in (0,1,2):  # 2 is an impossible private record, still in the interface
            b.append([target,rows([(q if target == 'first' else 1-q)*
                                   (Q(3 if z == y else 1,4) if y < 2 else 0)
                                   for z,q in enumerate((Q(1,8),Q(1,16)))])])
    ket = mat([[Q(3,5)]]+[[0]]*6+[[Q(4,5)]])
    def node(actions):
        return dict(A=2,B=2,actions=actions,stop={})
    return dict(message=Q(1,100),menu=dict(start='first',reference=2,input=mul(ket,adj(ket)),
        nodes={'first':node({'sense':dict(kind='A',charge=eye(4,0),branches=a)}),
               'second':node({'announce':dict(kind='B',charge=eye(4,Q(1,200)),branches=b)}),
               'read':node({})}))


def block(menu,start,steps,continuing,q,limit=10000):
    """Full-information upper relaxation. Stop contributes the zero effect."""
    nodes,_ = graph.parse(menu)
    assert start in continuing and set(continuing) <= nodes.keys()
    assert 0 < sg.nat(steps) and 0 <= rat(q) < 1
    tables = {s:[eye(n,int(s in continuing))] for s,(n,_,_) in nodes.items()}
    for _ in range(steps):
        nxt = {}
        for s,(n,_,actions) in nodes.items():
            effects = {eye(n,0)}
            if s in continuing:
                for _,moves in actions.values():
                    for children in product(*(tables[t] for t,_ in moves)):
                        limit -= 1
                        if limit < 0:
                            raise sg.Limit
                        effects.add(graph.back((eye(n,0),moves),children))
            nxt[s] = effects
        tables = nxt
    assert all(margin(eye(nodes[start][0],rat(q)),E) for E in tables[start])
    return len(tables[start])


def rounds(task,n,q):
    p = task['menu']
    assert p['reference'] == 2 and p['start'] == 'first' and rat(task['message']) >= 0
    nodes,rho = graph.parse(p)
    assert set(nodes) == {'first','second','read'}
    assert all(not stops.keys()-{'!'} for _,stops,_ in nodes.values())
    assert not nodes['read'][2] and list(nodes['first'][2]) == ['sense']
    assert list(nodes['second'][2]) == ['announce']
    assert p['nodes']['first']['actions']['sense']['kind'] == 'A'
    assert p['nodes']['second']['actions']['announce']['kind'] == 'B'
    fa,A = nodes['first'][2]['sense']
    fb,B = nodes['second'][2]['announce']
    assert fa == eye(len(rho),0) and fb == eye(len(fb),Q(1,200))
    assert [s for s,_ in A] == ['second']*2
    assert [s for s,_ in B] == ['first']*3+['read']*3
    assert all(all(z == (0,0) for row in k for z in row) for i in (2,5) for k in B[i][1])
    checks = block(p,'first',2,{'first','second'},q)
    # Identical subnormalized matrices may share arithmetic. Distinct local
    # strings are retained even when the resulting matrices coincide.
    @lru_cache(1024)
    def step(x):
        return tuple((str(i),str(j%3),s,apply(ks,y))
                     for i,(_,rows) in enumerate(A) for y in [apply(rows,x)]
                     for j,(s,ks) in enumerate(B) if j%3 != 2)
    ref = reference(rho,2)
    live = {('',''):rho}
    for _ in range(n):
        seen,wait = {},{}
        before = reference(total(live.values()),2)
        for (a,b),state in live.items():
            for u,v,dest,z in step(state):
                if dest == 'first':
                    wait[a+u,b+v] = z
                else:
                    y = reference(z,2)
                    seen[a+u,b+v] = (y[0][0][0],y[1][1][0])
        after = reference(total(wait.values()),2)
        released = diagonal([sum(x[j] for x in seen.values()) for j in BITS])
        assert add(released,after) == before
        yield seen,before,released,after,ref,checks
        live = wait


def coarsen(seen,mode):
    # In the remote comparison Bob sees only the public clock.
    if mode not in ('remote','alice'):
        return seen
    return {(a,''):tuple(sum(v[j] for (x,_),v in seen.items() if x == a) for j in BITS)
            for a in sorted({x for x,_ in seen})}


def optimize(seen,mode,price,limit):
    D = coarsen(seen,mode)
    A,B = (sorted({key[i] for key in D}) for i in BITS)
    # For fixed decoder, Alice can use a common maximizer on equal rows.
    types = {}
    row = {a:types.setdefault(tuple(D[a,b] for b in B),len(types)) for a in A}
    def guess(items):
        return max((sum(v[z] for v in items),z) for z in BITS)
    alice = {a:guess([D[a,b] for b in B]) for a in A}
    total_a = sum(v for v,_ in alice.values())
    mass = sum(map(sum,D.values()))
    best = None
    count = 0
    for send in ([False,True] if mode == 'choice' else [mode == 'report']):
        for code in product(range(1+send),repeat=len(types)):
            count += 1
            if count > limit:
                raise sg.Limit
            message = {a:code[row[a]] for a in A}
            bob = {str(m)+b:guess([D[a,b] for a in A if message[a] == m])
                   for m in range(1+send) for b in B}
            score = (total_a if mode == 'alice' else
                     (total_a+sum(v for v,_ in bob.values()))/2 - price*send*mass)
            if best is None or score > best[0]:
                best = score,dict(send=send,alice={a:z for a,(_,z) in alice.items()},
                                  message=message,bob={b:z for b,(_,z) in bob.items()})
    return *best,count


def act(rule,mode,a,b):
    # An impossible private digit is totalized locally, never revealed to Alice.
    m = rule['message'][a]
    y = '' if mode in ('remote','alice') else b
    return rule['alice'][a],m,0 if '2' in y else rule['bob'][str(m)+y]


def play(seen,mode,price,rule):
    D = coarsen(seen,mode)
    assert set(rule) == {'alice','bob','send','message'} and type(rule['send']) is bool
    send = rule['send']
    assert mode == 'choice' or send == (mode == 'report')
    for field in ('message','alice','bob'):
        assert all(type(v) is int and v in BITS for v in rule[field].values())
    assert set(rule['alice']) == set(rule['message']) == {a for a,b in D}
    assert max(rule['message'].values()) <= int(send)
    assert set(rule['bob']) == {str(m)+b for m in range(1+send) for a,b in D}
    earned,fee = Q(0),Q(0)
    tapes = [[Q(0),Q(0)] for _ in range(1+send)]
    for (a,b),v in seen.items():
        x,m,y = act(rule,mode,a,b)
        earned += v[x] if mode == 'alice' else (v[x]+v[y])/2
        fee += price*send*sum(v)
        for j in BITS:
            tapes[m][j] += v[j]
    return earned,fee,[diagonal(t) for t in tapes]


def evaluate(task,mode,n,q,limit,cert=None):
    assert mode in MODES and sg.nat(n) > 0
    if 4**n > limit:
        raise sg.Limit
    price = rat(task['message'])
    key = graph.digest([task,mode])
    if cert is not None:
        assert cert['pin'] == key and len(cert['rules']) == n
        assert 0 <= sg.nat(cert['cut']) <= n
    curves,rules = [],[]
    score = control = fees = earned = spy = Q(0)
    for i,(seen,before,released,after,ref,checks) in enumerate(rounds(task,n,q)):
        if i == 0:
            curves.append(dict(score=Q(0),failed=ref,control=Q(0),reports=Q(0),reward=Q(0)))
        optimum,proposal,count = optimize(seen,mode,price,limit)
        rule = proposal if cert is None else cert['rules'][i]
        a,b,tapes = play(seen,mode,price,rule)
        assert a-b == optimum and total(tapes) == released
        # Spy sees both noisy strings. No guess or private label from this
        # calculation enters a local prescription or a certified bound.
        spy += sum(max(v) for v in seen.values()) - tr(before)/200
        control += tr(before)/200
        score += optimum-tr(before)/200
        earned += a
        fees += b
        assert earned-control-fees == score
        curves.append(dict(score=score,failed=after,control=control,reports=fees,reward=earned,
                           encoders=count,tapes=tapes))
        rules.append(rule)
    cut = max(range(n+1),key=lambda i:curves[i]['score'])
    if cert is not None:
        assert cut == cert['cut']
    x = curves[cut]
    lo = x['score']
    # In this calendar every policy still active at n used the same probes.
    # Their exact residual mass sharpens the uniform operator estimate.
    assert tr(after) <= q**n
    hi = min(Q(1),lo+tr(after))
    accepted = total([eye(2,0)]+[t for r in curves[1:cut+1] for t in r['tapes']])
    assert add(accepted,x['failed']) == ref
    return dict(status='CERTIFIED',lower=lo,upper=hi,gap=hi-lo,spy_at_n=spy,
                depth=2*cut,block_checks=checks,uniform=q**n,curves=curves,accepted=accepted,
                certificate=dict(pin=key,q=q,rules=rules,cut=cut))


def check(task,mode,c,limit=65536):
    return evaluate(task,mode,len(c['rules']),rat(c['q']),limit,c)


def compile_team(task,mode,eps,q=Q(1,8),limit=65536):
    eps,q = rat(eps),rat(q)
    assert eps > 0 and 0 <= q < 1
    n = 1
    while q**n > eps:
        n += 1
        if 4**n > limit:
            return dict(status='UNKNOWN')
    try:
        return evaluate(task,mode,n,q,limit)
    except sg.Limit:
        return dict(status='UNKNOWN')
