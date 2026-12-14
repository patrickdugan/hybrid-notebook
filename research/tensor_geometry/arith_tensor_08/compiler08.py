"""Finite visible-history compiler, certified horizon and independent upper replay."""
from fractions import Fraction as Q
from functools import lru_cache
from channels import graph, cones, modulus, classify, apply, ev, rat, sg, tr, scale


def tails(A,d,k):
    """Retain both preparation bounds and the sharp AT-04 STOP.md comparison."""
    sg.nat(k)
    A,d = rat(A),rat(d)
    assert A >= 0 and d > 0
    if A <= d:
        return dict(before=Q(0), geometric=Q(0), sharp=Q(0))
    B = A/d-1
    q = int(B)
    p = 1 if k <= q else B/(q+1)*(B/(B+1))**(k-q-1)
    r = 1-d/A
    return dict(before=(A-d)*p, geometric=A*r**k, sharp=A*r**(k+1))


def strict_caps(cost, lower, slack, margins, maxima, ceiling):
    """Inputs require a separately verified strict tree and lower cost bound."""
    B = rat(cost)-rat(lower)
    sf = rat(slack)
    assert sf > 0 and 0 <= B <= rat(cost)
    A,C = B/sf,rat(ceiling)
    for s,h in zip(margins,maxima,strict=True):
        assert rat(s) > 0 and rat(h) >= 0
        C += B/rat(s)*rat(h)
    return A,C


def geometry(A,C,k,m,b,r,n):
    """One free component. This also implements the original JS arithmetic."""
    w = (k+1)*A+C*k*(k+1)/2
    return k+(k+1)*(m-1+b*n), w*r**n


def first_power(base,scale,goal,limit):
    assert 0 <= base < 1 and scale >= 0 and goal > 0
    if scale <= goal:
        return 0
    a,b = 0,1
    while b < limit and scale*base**b > goal:
        a,b = b,min(limit,2*b)
    if b > limit or scale*base**b > goal:
        raise sg.Limit('power budget')
    while b-a > 1:
        i = (a+b)//2
        if scale*base**i <= goal:
            b = i
        else:
            a = i
    return b


def phase_net(weight,goal,limit):
    places = 1
    while weight*4 > goal*10**places:
        places += 1
    a,b,d = 1,0,1
    for j in range(1,limit+1):
        a,b,d = 3*a-4*b,4*a+3*b,5*d
        if a > 0 and b and weight*2*(d-a) <= goal*d:
            turns,loss = modulus.mesh(j,places)
            assert weight*loss <= goal
            return dict(step=j, places=places, turns=turns, loss=loss)
    raise sg.Limit('phase budget')


def schedule(layers,paid,A,d,C,eps,limit=20000):
    A,d,C,eps = map(rat,(A,d,C,eps))
    assert 0 <= A and 0 < d <= C and eps > 0 and layers
    slots = sum(int(l['phase'])+int(bool(l['block'])) for l in layers)
    k = 0
    if paid and A > d:
        k = first_power(1-d/A, A-d, eps/(2 if slots else 1),limit)
    bounds = tails(A,d,k)
    pe = min(bounds.values()) if paid else Q(0)
    weight = (k+1)*A+C*k*(k+1)/2
    goal = (eps-pe)/slots if slots else Q(0)
    per_segment,loss,rows = len(layers)-1,Q(0),[]
    for layer in layers:
        b,r = layer['block'],layer['kappa']
        row = {}
        if b:
            n = first_power(r,weight,goal,limit)
            per_segment += len(layer['vertices'])-1+b*n
            loss += r**n
            row['windows'] = n
        if layer['phase']:
            row['mesh'] = phase_net(weight,goal,limit)
            per_segment += row['mesh']['turns']
            loss += row['mesh']['loss']
        rows.append(row)
    h = k+(k+1)*per_segment
    err = pe+loss*weight
    assert err <= eps
    return dict(horizon=h, paid=k, bounds=bounds, paid_loss=pe, weight=weight,
                segments=rows, free_per_segment=per_segment, free_loss=weight*loss, error=err)


def rate(p,spec):
    d,C = rat(spec['min_fee']),rat(spec['max_fee'])
    layers,paid = classify(p,spec['levels'],spec['rules'],d,C)
    return dict(layers=layers, has_paid=paid, **schedule(layers,paid,1,d,C,spec['eps']))


def outcomes():
    # The normalized state is computational data derived from the public history.
    # Carry each actual probability in the recurrence, even for merged states.
    @lru_cache(maxsize=512)
    def branch(ks,x):
        y = apply(ks,x)
        p = tr(y)
        assert p >= 0
        return p,scale(1/p,y) if p else y
    return branch


def reach(p,n,budget):
    """Sorted keys make a layer's price vector portable without trusting state IDs."""
    nodes,x = graph.parse(p)
    if sg.nat(n) > sg.nat(budget):
        raise sg.Limit('depth budget')
    branch = outcomes()
    layers = [[(p['start'],x)]]
    for i in range(n+1):
        more = set()
        layer = layers[-1]
        for s,rho in layer:
            budget -= 1
            if budget < 0:
                raise sg.Limit('state budget')
            if i == n:
                continue
            for _,children in nodes[s][2].values():
                for t,ks in children:
                    more.add((t,branch(ks,rho)[1]))
                    if len(more) > budget:
                        raise sg.Limit('state budget')
        if i != n:
            layers.append(sorted(more))
    return nodes,layers,branch


def finite(p,n,budget):
    nodes,layers,branch = reach(p,n,budget)
    choices,table,below = {},[],{}
    for i in range(n,-1,-1):
        values = {}
        for key in layers[i]:
            s,x = key
            _,stop,actions = nodes[s]
            best,a = max((ev(f,x),a) for a,f in stop.items())
            use = []
            if i < n:
                for name,(fee,children) in sorted(actions.items()):
                    moves = [(t,branch(ks,x)) for t,ks in children]
                    ids = [(t,y) for t,(_,y) in moves]
                    v = sum(prob*below[t,y] for t,(prob,y) in moves)-ev(fee,x)
                    if v > best:
                        a,best,use = name,v,ids
            values[key] = best
            choices[i,key] = (s,a,[(i+1,j) for j in use])
        table.append(list(values.values()))
        below = values
    root = (0,layers[0][0])
    stack,ids,program = [(root,False)],{},[]
    while stack:
        k,post = stack.pop()
        if k in ids:
            continue
        s,a,kids = choices[k]
        if kids and not post:
            stack.append((k,True))
            stack.extend((j,False) for j in reversed(kids))
        else:
            ids[k] = len(program)
            program.append([s,a,[ids[j] for j in kids]])
    return list(reversed(table)), program


def finite_upper(p,table,budget):
    """No optimization or trust in producer choices. Check every action inequality."""
    n = len(table)-1
    nodes,layers,_ = reach(p,n,budget)
    branch = outcomes()
    below = {}
    for i in range(n,-1,-1):
        row = dict(zip(layers[i],map(rat,table[i]),strict=True))
        for (s,x),v in row.items():
            _,stop,actions = nodes[s]
            assert all(v >= ev(f,x) for f in stop.values())
            if i == n:
                continue
            for fee,branches in actions.values():
                demand = Q(0)
                for t,ks in branches:
                    prob,y = branch(ks,x)
                    demand += prob*below[t,y]
                assert v+ev(fee,x) >= demand
        below = row
    return next(iter(below.values()))


def check(p,c,budget=20000):
    assert c['pin'] == graph.digest(p)
    plan = c['program']
    run = graph.execute(p,plan)
    hi = Q(1)
    if 'disk' in c:
        hi = min(hi, cones.disk_upper(p,c['disk'])[0])
    if 'planes' in c:
        hi = min(hi, graph.upper(p,c['planes'])[0])
    if 'spec' in c:
        h = rate(p,c['spec'])
        assert graph.encode(h) == graph.encode(c['rate'])
        if 'table' in c:
            assert len(c['table']) == h['horizon']+1
            hi = min(hi,finite_upper(p,c['table'],budget)+h['error'])
    else:
        assert 'table' not in c and 'rate' not in c
    assert hi >= run['score']
    return dict(lower=run['score'],upper=hi,gap=hi-run['score'],run=run)


def compile_menu(p,spec,depth,*,disk=None,planes=None,budget=20000):
    """Resource cuts preserve a checked short policy, never a guessed upper bound."""
    sg.nat(depth)
    eps = rat(spec['eps'])
    assert eps > 0
    graph.parse(p)
    c = dict(pin=graph.digest(p))
    if disk is not None:
        c['disk'] = disk
    if planes is not None:
        c['planes'] = planes
    try:
        h = rate(p,spec)
        c.update(spec=spec,rate=h)
        n = min(depth,h['horizon'])
    except (sg.Limit,AssertionError,KeyError):
        n = depth
    try:
        table,c['program'] = finite(p,n,budget)
        if 'rate' in c and n == h['horizon']:
            c['table'] = table
    except sg.Limit:
        n = 0
        c['program'] = [[p['start'],'!',[]]]
    result = check(p,c,budget)
    status = 'CERTIFIED' if result['gap'] <= eps else 'UNKNOWN'
    return dict(status=status, depth=n, certificate=c, **result)
