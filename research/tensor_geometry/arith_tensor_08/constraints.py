"""All-run expected constraints. Free external lottery, scalar resources on paid actions."""
from copy import deepcopy
from channels import graph, Q, rat, eye, scale, mat, classify
from exact import add
from compiler08 import strict_caps,schedule
from examples08 import singleton,entangled


def weighted(p,resources,alpha,multipliers):
    out = deepcopy(p)
    assert 0 <= alpha <= 1 and all(l >= 0 for l in multipliers)
    for s,node in out['nodes'].items():
        for name,H in node['stop'].items():
            node['stop'][name] = scale(alpha,mat(H))
        for a,spec in node['actions'].items():
            C = mat(spec['charge'])
            price = sum(l*rat(row.get(s,{}).get(a,0)) for l,row in
                        zip(multipliers,resources,strict=True))
            spec['charge'] = add(C,eye(len(C),price))
    return out


def evaluate(p,resources,program):
    run = graph.execute(p,program)
    usage = []
    for row in resources:
        q = deepcopy(p)
        for s,node in q['nodes'].items():
            for a,spec in node['actions'].items():
                spec['charge'] = eye(len(spec['charge']),rat(row.get(s,{}).get(a,0)))
        usage.append(graph.execute(q,program)['fee'])
    return dict(run,usage=usage)


def check(p,contract,c):
    target = rat(contract['target'])
    bounds = list(map(rat,contract['budgets']))
    resources = contract['resources']
    assert len(bounds) == len(resources)
    nodes,_ = graph.parse(p)
    maxima = []
    for row in resources:
        values = [Q(0)]
        for s,actions in row.items():
            n,_,menu = nodes[s]
            for a,v in actions.items():
                assert menu[a][0] != eye(n,0) and rat(v) >= 0
                values.append(rat(v))
        maxima.append(max(values))
    runs = [(rat(w),evaluate(p,resources,program)) for w,program in c['mixture']]
    assert min(w for w,_ in runs) >= 0 and sum(w for w,_ in runs) == 1
    cost = sum(w*r['fee'] for w,r in runs)
    reward = sum(w*r['reward'] for w,r in runs)
    usage = [sum(w*r['usage'][i] for w,r in runs) for i in range(len(bounds))]
    assert reward >= target and all(x <= y for x,y in zip(usage,bounds))
    alpha = rat(c['alpha'])
    lams = list(map(rat,c['lambdas']))
    adjusted = weighted(p,resources,alpha,lams)
    u,_ = graph.upper(adjusted,c['dual'])
    lower = alpha*target-sum(l*b for l,b in zip(lams,bounds,strict=True))-u
    assert cost >= lower
    result = dict(lower=lower,upper=cost,gap=cost-lower,reward=reward,usage=usage,
                  runs=runs,stopping='UNKNOWN')
    strict = evaluate(p,resources,c['strict'])
    sf = strict['reward']-target
    margins = [b-y for b,y in zip(bounds,strict['usage'])]
    if sf > 0 and all(x > 0 for x in margins):
        spec = c['spec']
        d,C = rat(spec['min_fee']),rat(spec['max_fee'])
        layers,paid = classify(p,spec['levels'],spec['rules'],d,C)
        # Use only nonnegativity as L0 to audit the rate independently of this dual.
        A,Cmax = strict_caps(strict['fee'],0,sf,margins,maxima,C)
        h = schedule(layers,paid,A,d,Cmax,spec['eps'])
        h['horizon'] = max(h['horizon'],len(c['strict'])-1)
        result.update(stopping='CERTIFIED',rate=h,reward_cap=A,fee_cap=Cmax,slacks=[sf]+margins)
    return result


def sample():
    p,cfg,_ = entangled()
    del p['nodes']['lost']
    q = p['nodes']['q']['actions']
    del q['read']
    fees = dict(first='1/4',second='1/3',safe='1/2')
    for name,fee in fees.items():
        q[name] = dict(kind='F',dim=2,to='win',charge=eye(2,fee))
    p['nodes']['win'].update(A=1,B=2,stop={'deliver':p['input']})
    cfg.update(levels=dict(q=0,win=0),min_fee='1/4',max_fee='1/2')
    contract = dict(target='3/4',budgets=['1/4','1/4'],
                    resources=[{'q':{'first':1}},{'q':{'second':1}}])
    def send(a):
        return [['win','deliver',[]],['q',a,[0]]]
    alpha,lams = Q(1,2),[Q(1,4),Q(1,6)]
    adjusted = weighted(p,contract['resources'],alpha,lams)
    dual = singleton(adjusted,dict(q=0,win=alpha))
    c = dict(mixture=[['1/4',send(a)] for a in fees]+[['1/4',[['q','!',[]]]]],
             strict=send('safe'),alpha=alpha,lambdas=lams,dual=dual,spec=cfg)
    return p,contract,c
