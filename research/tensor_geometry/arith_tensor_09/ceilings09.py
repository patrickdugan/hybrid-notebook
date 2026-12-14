"""Constrained cost. Keep exact feasibility separate from paid truncation."""
from copy import deepcopy
from functools import lru_cache
from layers09 import compile_layers, verify, steered
from channels import Q, rat, graph, scale, mat, eye
from exact import add


def contract():
    return dict(target=Q(9,10),budgets=[Q(11,10),Q(3,5)],
                resources=[{'q':{'pay':1}},{'q':{'pay':Q(1,2)}}])


def adjusted(p,resources,alpha,lams):
    assert 0 <= alpha <= 1 and len(resources) == len(lams) and all(v >= 0 for v in lams)
    out = deepcopy(p)
    for row in resources:
        for s,actions in row.items():
            for name,v in actions.items():
                fee = mat(p['nodes'][s]['actions'][name]['charge'])
                assert rat(v) >= 0 and fee != eye(len(fee),0)
    for s,node in out['nodes'].items():
        for a,H in node['stop'].items():
            node['stop'][a] = scale(alpha,mat(H))
        for a,spec in node['actions'].items():
            C = mat(spec['charge'])
            v = sum(z*rat(row.get(s,{}).get(a,0)) for z,row in zip(lams,resources,strict=True))
            spec['charge'] = add(C,eye(len(C),v))
    return out


def check(p,task,c):
    target,bounds = rat(task['target']),list(map(rat,task['budgets']))
    alpha,lams = rat(c['alpha']),list(map(rat,c['multipliers']))
    resources = task['resources']
    assert 0 <= target <= 1 and len(bounds) == len(resources)
    weighted = adjusted(p,resources,alpha,lams)
    dual = verify(weighted,c['dual'])
    lower = max(Q(0),alpha*target-sum(x*y for x,y in zip(lams,bounds,strict=True))-dual['upper'])
    # Feasibility must hold on the original menu, including failed runs.
    programs = c['programs']
    @lru_cache(None)
    def account(i):
        assert type(i) is int and 0 <= i < len(programs)
        r = graph.execute(p,programs[i])
        usage = []
        for row in resources:
            q = deepcopy(p)
            for s,node in q['nodes'].items():
                for a,spec in node['actions'].items():
                    spec['charge'] = eye(len(spec['charge']),rat(row.get(s,{}).get(a,0)))
            usage.append(graph.execute(q,programs[i])['fee'])
        return r['fee'],r['reward'],*usage
    def mix(weights):
        w = list(map(rat,weights))
        assert len(w) == len(programs) and min(w) >= 0 and sum(w) == 1
        return [sum(x*y for x,y in zip(w,values,strict=True))
                for values in zip(*(account(i) for i in range(len(w))),strict=True)]
    cost,reward,*use = mix(c['mixture'])
    assert reward >= target and all(a <= b for a,b in zip(use,bounds,strict=True))
    strict,f,*u = mix(c['strict'])
    slack = [f-target]+[b-a for a,b in zip(u,bounds,strict=True)]
    assert min(slack) > 0 and min(cost,strict) >= lower
    return dict(lower=lower,upper=cost,gap=cost-lower,reward=reward,usage=use,
                slack=slack,strict_cost=strict,dual_upper=dual['upper'])


def witness(run):
    p,h = steered()
    cfg = contract()
    alpha,lams = Q(14,15),[Q(0),Q(0)]
    w = cfg['target']/run['run']['reward']
    dual = compile_layers(adjusted(p,cfg['resources'],alpha,lams),h,'7/8','7/8','1/1000')
    assert dual['status'] == 'CERTIFIED'
    return dict(programs=[run['certificate']['program'],[['q','!',[]]]],
                mixture=[w,1-w],strict=[1,0],alpha=alpha,multipliers=lams,
                dual=dual['certificate'])
