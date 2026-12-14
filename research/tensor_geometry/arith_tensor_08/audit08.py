"""Cross-language differential checks and independent finite products."""
import json
from fractions import Fraction as Q
from random import Random
from pathlib import Path
from subprocess import check_output
import supports as sg
from compiler08 import geometry,tails

ROOT = Path(__file__).resolve().parent
NODE = ['node','--single-threaded','--v8-pool-size=1','--max-old-space-size=256']
JS = """
const C = require('./contraction.js');
const input = JSON.parse(require('fs').readFileSync(0,'utf8'));
const results = input.map(([m,d,edges]) => {
  const g = C.model(m,d,edges);
  return ['pair','reset'].map(mode => {
    const c = C.supportGraph(g,mode);
    if(c.cycle) C.verifyCycle(g,c);
    return c;
  })
});
const g = C.model(1,2,[[0,0,[[1,1],[1,1]]]]);
const accepted = C.verifyCycle(g,{status:'NO_UNIFORM_BLOCK',mode:'pair',
  root:{v:0,supports:['1','4']},prefix:[0],cycle:[0]});
console.log(JSON.stringify({results,accepted}));
"""


def prep():
    receipt = {}
    for name in ('contraction','ellipsoid'):
        b = check_output([*NODE,name+'.js'],cwd=ROOT)
        assert b == (ROOT/(name.upper()+'.json')).read_bytes()
        receipt[name] = len(json.loads(b)['tests'])
    return receipt


def random_graph(r):
    m,d = r.randint(1,5),r.randint(2,7)
    edges = []
    for s in range(m):
        for _ in range(r.randint(1,2)):
            density = r.randint(1,8)
            a = [[0]*d for _ in range(d)]
            for row in a:
                for _ in range(density):
                    row[r.randrange(d)] += 1
            edges.append([s,r.randrange(m),a])
    return [m,d,edges]


def cross():
    r = Random(80701)
    raw = [random_graph(r) for _ in range(120)]
    oracle = json.loads(check_output([*NODE,'-e',JS],input=json.dumps(raw).encode(),cwd=ROOT))
    assert oracle['accepted'] is True
    good = bad = exact = large = max_states = 0
    for params,checks in zip(raw,oracle['results'],strict=True):
        g = sg.model(*params)
        roots = list(range(g.m))
        large += int(g.d >= 4)
        answers = []
        for mode,c in zip(('pair','reset'),checks,strict=True):
            cert = sg.proof(g,roots,mode)
            v = sg.check(g,roots,mode,json.loads(json.dumps(cert)))
            assert v['status'] == c['status']
            answers.append(v)
            if 'rank' not in cert:
                bad += 1
                # Translate the independently generated JS lasso, checking bit ranges.
                masks = list(map(int,c['root']['supports']))
                assert all(0 < x < 2**g.d and x.bit_count() == 1 for x in masks)
                root = c['root']['v'],[(x.bit_length()-1,) for x in masks]
                assert v == sg.check(g,roots,mode,dict(root=root,prefix=c['prefix'],cycle=c['cycle']))
                continue
            good += 1
            assert v['block'] == c['block'] and v['states'] == c['states']
            assert v['kappa'] == Q(c['kappa_bound']) and v['q'] == Q(c['min_entry'])
            max_states = max(max_states,v['states'])
            b = v['block']
            if b <= 4:
                assert sg.exact(g,roots,mode,b) <= v['kappa']
                if b > 1:
                    assert sg.exact(g,roots,mode,b-1) == 1
                exact += 1
        pair,reset = answers
        assert pair['status'] == reset['status']
        if 'block' in pair:
            assert pair['block'] <= reset['block'] <= pair['block']*(g.d-1).bit_length()
    return dict(seed=80701,graphs=len(raw),larger=large,windows=good,cycles=bad,
                product_checks=exact,max_states=max_states,malformed_js_cycle_accepted=True)


def original():
    # Re-derive the original schedule, including both older losses.
    d,C,r,eps = Q(1,4),Q(1,2),Q(1,2),Q(1,1000)
    for k in range(100):
        bounds = tails(1,d,k)
        before = min(bounds['before'],bounds['geometric'])
        if 2*before <= eps:
            break
    for n in range(100):
        h,loss = geometry(Q(1),C,k,2,2,r,n)
        if 2*loss <= eps:
            break
    assert (k,n,h) == (27,19,1119)
    assert before+loss == Q(15081660710843,18014398509481984)
    return dict(paid=k,blocks=n,horizon=h,prepared=before+loss,
                at_same_horizon=bounds['sharp']+loss)
