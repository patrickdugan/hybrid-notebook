"""Public suffix certificates with a regenerative, state-dependent paid instrument."""
from copy import deepcopy
from functools import lru_cache
from private09 import Q, graph, eye, diagonal, rat, sg, public08
from channels import apply, units, tr, scale


def fixture():
    p,proof = public08.coin_fixture()
    q = p['nodes']['q']
    q['stop'] = {}
    retry = [[[0,'1/2'],[0,0]]]*2+[[[0,0],[0,'1/2']]]*2
    q['actions']['try'] = dict(kind='A',charge=eye(2,Q(3,16)),
        branches=[['won',[diagonal([1,0])]],['q',retry]])
    p['nodes']['won'] = dict(A=2,B=1,stop={'accept':eye(2)},actions={})
    return p,proof


def split(p):
    """Derive the free subproblem. Check the complete retry map, not just its mass."""
    nodes,rho = graph.parse(p)
    assert set(nodes) == {'q','won'} and p['start'] == 'q' and p['reference'] == 1
    assert all((v['A'],v['B']) == (2,1) for v in p['nodes'].values())
    _,stops,menu = nodes['q']
    assert set(stops) == {'!'} and not nodes['won'][2]
    assert set(nodes['won'][1]) == {'!','accept'} and nodes['won'][1]['accept'] == eye(2)
    charge,((win,success),(back,retry)) = menu['try']
    d = charge[0][0][0]
    assert (win,back) == ('won','q') and charge == eye(2,d) and 0 < d < 1
    for i,E in enumerate(units(2)):
        assert tr(apply(success,E)) == int(i == 0)
        assert apply(retry,E) == scale(int(i == 3),rho)
    free = deepcopy(p)
    del free['nodes']['won']
    del free['nodes']['q']['actions']['try']
    free['nodes']['q']['stop'] = {'population':diagonal([1,0])}
    return free,d


def ceiling(p,reset,n):
    free,d = split(p)
    model,e = public08.abstraction(free,reset,n)
    # At every key, success is bounded by the proxy population plus local error.
    cap = max(min(Q(1),f+err) for _,f,_,_,err in model.values())
    u = max(Q(0),1-d/cap) if cap else Q(0)
    return u,len(model),e


def verify(p,c):
    assert c['pin'] == graph.digest(p)
    free,d = split(p)
    model,_ = public08.abstraction(free,c['reset'],c['window'])
    prices = list(map(rat,c['prices']))
    assert len(model) == len(prices) and all(0 <= v <= 1 for v in prices)
    # The restart has exactly the original input, so the child uses key zero.
    for i,(_,f,_,moves,err) in model.items():
        x = min(Q(1),f+err)
        assert prices[i] >= x+(1-x)*prices[0]-d
        for children in moves.values():
            assert prices[i] >= sum(w*prices[j] for w,j in children)
    run = graph.execute(p,c['program'])
    assert run['score'] <= prices[0]
    return dict(upper=prices[0],lower=run['score'],gap=prices[0]-run['score'],run=run)


def program(n,k,h):
    """Wait for n favorable announcements. Stop after k attempts or a timeout."""
    assert 0 < sg.nat(n) <= sg.nat(h) and sg.nat(k) > 0
    out = []
    @lru_cache(None)
    def emit(name,children=()):
        out.append(['won' if name == 'accept' else 'q',name,list(children)])
        return len(out)-1
    # Work backwards to avoid recursion through the full waiting horizon.
    restart = emit('!')
    win = emit('accept')
    for _ in range(k):
        trial = emit('try',(win,restart))
        after = [0]*n
        for left in range(1,h+1):
            now = []
            for streak in range(n):
                if left+streak < n:
                    now.append(0)
                else:
                    good = trial if streak+1 == n else after[streak+1]
                    now.append(emit('coin',(good,after[0])))
            after = now
        restart = after[0]
    # Emit only reachable records. Index 0 is the flagged abort.
    used = {restart}
    for j in range(restart,-1,-1):
        if j in used:
            used.update(out[j][2])
    order = sorted(used)
    ids = {old:i for i,old in enumerate(order)}
    return [[out[j][0],out[j][1],[ids[i] for i in out[j][2]]] for j in order]


def timeout(n,h):
    # Probability of not seeing a length-n run in h fair tosses.
    mass = [Q(1)]+[Q(0)]*(n-1)
    for _ in range(h):
        mass = [sum(mass)/2]+[x/2 for x in mass[:-1]]
    return sum(mass)


def pilot(n=3,k=6,h=108):
    p,reset = fixture()
    u,m,e = ceiling(p,reset,n)
    c = dict(pin=graph.digest(p),reset=reset,window=n,prices=[u]*m,program=program(n,k,h))
    result = verify(p,c)
    # This analytic comparison is specific to the fair affine fixture.
    opt = Q(3,4)
    miss = Q(1,2*16**n)
    retry = 1-opt+miss
    s = timeout(n,h)
    loss = retry**k + (s+(1-opt)*miss)/(1-retry)
    assert result['lower'] <= opt <= u and opt-result['lower'] <= loss
    return dict(problem=p,certificate=c,keys=m,proxy_error=e,attempts=k,
                wait=h,timeout=s,analytic_width=u-opt+loss,optimum=opt,**result)
