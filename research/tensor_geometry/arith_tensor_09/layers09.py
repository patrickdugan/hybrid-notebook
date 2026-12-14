"""Nested finite public suffix MDPs with exact post-payment entry states."""
from collections import deque
from dataclasses import dataclass
from private09 import public08
from channels import (Q, graph, mat, sg, tr, eye, reference, local_rows, choi,
                      apply, units, scale, ev, kron, minorize, margin, rat, blind,
                      mul, adj, diagonal)


def classify(p,reset,d,C):
    assert 0 < d <= C
    nodes,x = graph.parse(p)
    ref = p['reference']
    free,paid,edges = {},{},{}
    kappa = Q(0)
    for s,(size,_,actions) in nodes.items():
        free[s],paid[s] = {},{}
        dim = size//ref
        for a,(fee,moves) in sorted(actions.items()):
            if fee != eye(size,0):
                assert margin(fee,eye(size,d)) and margin(eye(size,C),fee)
                paid[s][a] = fee,moves
                continue
            assert len(reset[s][a]) == len(moves)
            free[s][a] = len(moves)
            for i,(t,ks) in enumerate(moves):
                rows = local_rows(ks,ref)
                J = choi([apply(rows,E) for E in units(dim)],dim)
                prob = tr(J)/dim
                # Normalizing a visible branch is allowed only for a positive
                # scalar probability, proved by the Choi partial trace.
                assert prob > 0
                H = mat(reset[s][a][i])
                kappa = max(kappa,minorize(scale(1/prob,J),dim,H))
                edges[s,a,i] = t,prob,ks
    return nodes,x,free,paid,edges,kappa


def ledger(d,C,k,n,kappa,charged):
    tail = (1-d)**(k+1) if charged and d < 1 else Q(0)
    error = (k+1)*(1+k*C/2)*kappa**n
    return tail,error


def choose(d,C,kappa,charged,eps,limit):
    k,n = 0,1
    while True:
        tail,e = ledger(d,C,k,n,kappa,charged)
        if tail > eps/3:
            k += 1
        elif 2*e > eps/3:
            n += 1
        else:
            return k,n,(eps-tail-2*e)/(k+1)
        if max(k,n) > limit:
            raise sg.Limit


@dataclass
class Entry:
    label: str
    model: dict
    exits: dict
    prices: list
    policy: list
    horizon: int = 0
    survival: Q = Q(0)


class Family:
    def __init__(self,p,reset,d,C,limit):
        self.p,self.ref,self.limit = p,p['reference'],sg.nat(limit)
        self.d,self.C = rat(d),rat(C)
        result = classify(p,reset,self.d,self.C)
        self.nodes,self.rho,self.free,self.paid,self.edges,self.kappa = result
        self.charged = any(self.paid.values())
        self.entries = {}
        self.keys = self.zeros = 0
        self.tables = {}

    def suffix(self,s,x,n):
        root = (s,())
        queue,ids = deque([root]),{root:0}
        mu = reference(x,self.ref)
        while queue:
            self.keys += 1
            if self.keys > self.limit:
                raise sg.Limit
            key = queue.popleft()
            t,path = key
            y = x
            if len(path) == n:
                local = self.nodes[path[0][0]][0]//self.ref
                y = kron(mu,eye(local,Q(1,local)))
            for token in path:
                _,prob,ks = self.edges[token]
                y = scale(1/prob,apply(ks,y))
            assert tr(y) == 1 and reference(y,self.ref) == mu
            transitions = {}
            for a,count in self.free[t].items():
                branches = []
                for i in range(count):
                    token = t,a,i
                    u,prob,_ = self.edges[token]
                    child = u,(path+(token,))[-n:]
                    if child not in ids:
                        if len(ids) >= self.limit:
                            raise sg.Limit
                        ids[child] = len(ids)
                        queue.append(child)
                    branches.append((prob,ids[child]))
                assert sum(w for w,_ in branches) == 1
                transitions[a] = branches
            yield ids[key],t,y,transitions

    def build(self,s,x,k,n,provided):
        key = s,x,k
        if key in self.entries:
            return self.entries[key]
        label = graph.digest(key)
        model,exits = {},{}
        for i,t,y,trans in self.suffix(s,x,n):
            options = [(ev(H,y),name) for name,H in self.nodes[t][1].items()]
            if k:
                for a,(fee,moves) in self.paid[t].items():
                    value = -ev(fee,y)
                    arcs = []
                    for u,ks in moves:
                        z = apply(ks,y)
                        mass = tr(z)
                        assert mass >= 0
                        if mass:
                            child = self.build(u,scale(1/mass,z),k-1,n,provided)
                            value += mass*child.prices[0]
                            arcs.append((u,child))
                        else:
                            assert z == eye(len(z),0)
                            self.zeros += 1
                            arcs.append((u,None))
                    exits[i,a] = arcs
                    options.append((value,a))
            best,stop = max(options)
            model[i] = t,best,stop,trans,0
        if provided is None:
            # Dense rational policy evaluation also spends a quadratic budget.
            if len(model)**2 > self.limit:
                raise sg.Limit
            v,act = public08.optimize(model,self.limit)
        else:
            v,act = list(map(rat,provided[label])),[]
        assert len(v) == len(model)
        for i,(_,best,_,moves,_) in model.items():
            assert best <= v[i] <= 1
            for edges in moves.values():
                assert sum(w*v[j] for w,j in edges) <= v[i]
        assert label not in self.tables
        self.tables[label] = v
        data = Entry(label,model,exits,v,act)
        self.entries[key] = data
        return data

    def root(self,k,n,provided=None):
        assert sg.nat(n) and sg.nat(k) >= 0
        root = self.build(self.p['start'],self.rho,k,n,provided)
        if provided is not None:
            assert self.tables.keys() == provided.keys()
        return root

    def realize(self,root,s,policies=None):
        assert 0 < s < 1
        if policies is not None:
            assert policies.keys() == self.tables.keys()
        for entry in self.entries.values():
            if policies is not None:
                entry.policy = policies[entry.label]
            m,v,act = entry.model,entry.prices,entry.policy
            assert len(act) == len(m)
            for i,(_,best,stop,moves,_) in m.items():
                assert v[i] == (best if act[i] == stop else sum(w*v[j] for w,j in moves[act[i]]))
            # Tail of the chosen stationary policy. Only the entry needs a bound.
            live = [Q(act[i] != row[2]) for i,row in m.items()]
            for h in range(self.limit+1):
                if live[0] <= s:
                    entry.horizon,entry.survival = h,live[0]
                    break
                live = [sum(w*live[j] for w,j in row[3][act[i]]) if act[i] != row[2]
                        else Q(0) for i,row in m.items()]
            else:
                raise sg.Limit
        # Explicit postorder. The paid count falls on every paid edge and
        # the remaining free horizon falls on every other nonterminal edge.
        program,ids = [],{}
        def start(t,child):
            return (t,None,0,0) if child is None else (t,child.label,0,child.horizon)
        byname = {e.label:e for e in self.entries.values()}
        todo = [start(self.p['start'],root)]
        while todo:
            key = todo[-1]
            if key in ids:
                todo.pop()
                continue
            t,label,i,h = key
            a,children = '!',[]
            if label is not None:
                e = byname[label]
                u,_,_,moves,_ = e.model[i]
                assert t == u
                a = e.policy[i]
                if a in moves:
                    if h:
                        children = [(e.model[j][0],label,j,h-1) for _,j in moves[a]]
                    else:
                        a = '!'
                else:
                    children = [start(v,child) for v,child in e.exits.get((i,a),())]
            pending = [child for child in children if child not in ids]
            if pending:
                todo.extend(pending)
                continue
            if len(program) >= self.limit:
                raise sg.Limit
            ids[key] = len(program)
            program.append([t,a,[ids[c] for c in children]])
            todo.pop()
        return program

    def report(self,root,k,n,program):
        tail,error = ledger(self.d,self.C,k,n,self.kappa,self.charged)
        run = graph.execute(self.p,program)
        depth,pays = [],[]
        for s,a,ids in program:
            depth.append(1+max((depth[i] for i in ids),default=-1))
            pays.append(int(a in self.paid[s])+max((pays[i] for i in ids),default=0))
        assert pays[-1] <= k
        upper = min(Q(1),root.prices[0]+error+tail)
        assert run['score'] <= upper
        return dict(lower=run['score'],upper=upper,gap=upper-run['score'],run=run,
                    proxy=root.prices[0],paid_tail=tail,one_side=error,kappa=self.kappa,
                    entries=len(self.entries),states=self.keys,zero_exits=self.zeros,
                    depth=depth[-1],payments=pays[-1],records=len(program))


def summarize(f,root,k,n,program,eps):
    report = f.report(root,k,n,program)
    worst = max(e.survival for e in f.entries.values())
    bound = report['paid_tail']+2*report['one_side']+(k+1)*worst
    assert report['gap'] <= bound <= eps
    return dict(status='CERTIFIED',**report,ledger=bound,worst=worst,
                max_free=max(e.horizon for e in f.entries.values()))


def verify(p,c,limit=10000):
    assert c['pin'] == graph.digest(p)
    assert type(c['prices']) is dict and type(c['policies']) is dict
    f = Family(p,c['reset'],c['d'],c['C'],limit)
    k,n = c['levels'],c['window']
    root = f.root(k,n,c['prices'])
    program = f.realize(root,rat(c['survival']),c['policies'])
    assert graph.encode(program) == graph.encode(c['program'])
    return summarize(f,root,k,n,program,rat(c['eps']))


def compile_layers(p,reset,d,C,eps,limit=10000):
    eps = rat(eps)
    assert eps > 0
    try:
        f = Family(p,reset,d,C,limit)
        k,n,s = choose(f.d,f.C,f.kappa,f.charged,eps,limit)
        root = f.root(k,n)
        s = min(s,Q(1,2))
        program = f.realize(root,s)
        return dict(**summarize(f,root,k,n,program,eps),
                    certificate=dict(pin=graph.digest(p),d=f.d,C=f.C,reset=reset,
                        levels=k,window=n,prices=f.tables,program=program,eps=eps,survival=s,
                        policies={e.label:e.policy for e in f.entries.values()}))
    except (sg.Limit,RecursionError):
        return dict(status='UNKNOWN')


def try_compile(p,reset,d,C,eps,limit=10000):
    """Public front end. Invalid menus remain errors. Missing hypotheses give UNKNOWN."""
    graph.parse(p)
    assert rat(eps) > 0
    try:
        classify(p,reset,rat(d),rat(C))
    except (AssertionError,KeyError,IndexError,ValueError,TypeError,ZeroDivisionError):
        return dict(status='UNKNOWN')
    return compile_layers(p,reset,d,C,eps,limit)


def steered():
    # Conditional maps have singular reset states. Failure distinguishes
    # the measured basis values, success has several hidden amplitudes.
    r = Q(1,256)
    coins,proof = [],[]
    for b in range(2):
        rows = [eye(2,a) for a in blind.amplitudes(r/2)]
        for i in range(2):
            rows.extend(scale(a,units(2)[2*b+i]) for a in blind.amplitudes((1-r)/2))
        proof.append(scale(1-r,units(2)[3*b]))
        coins.append(['q',rows])
    ket = mat([[Q(3,5)],[0],[0],[Q(4,5)]])
    coin = dict(kind='A',charge=eye(2,0),branches=coins)
    attempt = dict(kind='A',charge=eye(2,Q(7,8)),branches=[
        ['win',[diagonal([a,0]) for a in blind.amplitudes(Q(15,16))]],
        ['q',[diagonal([Q(1,4),0])]],['q',[diagonal([0,1])]]])
    nodes = {'q':dict(A=2,B=1,stop={},actions={'coin':coin,'pay':attempt}),
             'win':dict(A=2,B=1,stop={'claim':eye(4)},actions={})}
    return dict(reference=2,input=mul(ket,adj(ket)),start='q',nodes=nodes),{'q':{'coin':proof}}


def plane(p,adjusted=False):
    if p['start'] == 'A':
        planes = {'A':[diagonal([Q(1,2),Q(3,8)])],
                  'B':[eye(2,Q(3,4))],'done':[diagonal([1,0])]}
    else:
        planes = {'q':[eye(4,0 if adjusted else Q(1,15))],
                  'win':[eye(4,Q(14,15) if adjusted else 1)]}
    nodes,_ = graph.parse(p)
    mix = {s:[[a,ids,[1]] for a,ids,_ in graph.demands(row,planes)] for s,row in nodes.items()}
    return dict(pin=graph.digest(p),planes=planes,mixtures=mix)


def steer_readout(grouped=False):
    # Identical post-measurement local states, orthogonal conditional references.
    # Each visible branch hides two genuinely different output labels.
    original,reset = steered()
    coin = original['nodes']['q']['actions']['coin']
    for branch in coin['branches']:
        branch[0] = 'read'
    branches = [['read',[scale(Q(1,2),units(2)[2*j+i]) for j in [0,1,0,1]]]
                for i in range(2)]
    if grouped:
        branches = [['read',branches[0][1]+branches[1][1]]]
    pay = dict(kind='A',charge=eye(2,Q(1,2)),branches=branches)
    guesses = {str(i):kron(units(2)[3*i],eye(2)) for i in range(2)}
    return dict(reference=2,start='q',input=original['input'],nodes={
        'q':dict(A=2,B=1,stop={},actions={'sort':pay}),
        'read':dict(A=2,B=1,stop=guesses,actions={'coin':coin})}),{'read':reset['q']}


def links():
    # Forward transfer, local public reset coin, reverse transfer.
    original,proof = steered()
    coin = original['nodes']['q']['actions']['coin']
    for branch in coin['branches']:
        branch[0] = 'B'
    def link(kind,t):
        return dict(kind=kind,to=t,dim=2,charge=diagonal([Q(1,4),Q(3,8)]))
    return dict(reference=1,start='A',input=diagonal([0,1]),nodes={
        'A':dict(A=2,B=1,stop={},actions={'give':link('F','B')}),
        'B':dict(A=1,B=2,stop={},actions={'coin':dict(coin,kind='B'),'return':link('R','done')}),
        'done':dict(A=2,B=1,stop={'claim':diagonal([1,0])},actions={})
    }),{'B':proof['q']}
