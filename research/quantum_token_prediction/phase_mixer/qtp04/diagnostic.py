"""Post hoc only. See DIAGNOSTIC.md for the reason for these checks."""
import csv
import json
from pathlib import Path
import sys

import numpy as np
from threadpoolctl import threadpool_limits

import models as m
from qtp03 import analyze as prev
from . import train, panels

def product_weights(w):
    k = int(np.rint(w[-1]/np.pi))
    local = w[:30].copy()
    local[[14,19]] += k*np.pi
    return local, k

def product_marginals(p):
    table = p.reshape(-1,2,2)
    return (table.sum(axis=1,keepdims=True)*table.sum(axis=2,keepdims=True)).reshape(-1,4)

def run(out):
    fits = train.load_fits(out/'fits.jsonl')
    fresh = panels.load()
    x = np.vstack([v[0] for v in fresh.values()])
    y = np.concatenate([v[1] for v in fresh.values()])
    rows, hits = [], []
    names = ('phase','drop','product_gate','product_marginals')
    for seed in panels.SEEDS:
        w = train.weights(fits,seed)['phase']
        local,k = product_weights(w)
        full = train.predict('phase',w,x)
        product = train.predict('local',local,x)
        np.testing.assert_allclose(product,train.predict('phase',np.r_[w[:-1],k*np.pi],x),
                                   rtol=0,atol=5e-15)
        ps = [full,train.predict('drop',w[:-1],x),product,product_marginals(full)]
        guesses = np.column_stack([p.argmax(1) for p in ps])
        hit = guesses==y[:,None]
        hits.append(hit.reshape(3,512,2,len(names)))
        rows.append(dict(seed=seed,theta=w[-1],k=k,residual=w[-1]-k*np.pi,
                         marginal_flips=int((guesses[:,0]!=guesses[:,3]).sum()),
                         **dict(zip(names,hit.sum(0).tolist()))))
    hits = np.array(hits)
    boot = prev.bootstrap(hits)
    acc = hits.mean((2,3))
    stats = {h:prev.compare(acc[:,:,0]-acc[:,:,j],boot[:,:,0]-boot[:,:,j])
             for j,h in enumerate(names) if j}
    stats['accuracy'] = dict(zip(names,hits.mean(axis=(0,1,2,3)).tolist()))
    stats['near_pi'] = [r['seed'] for r in rows if r['k']!=0]
    stats['net_hits_near_pi'] = sum(r['phase']-r['drop'] for r in rows if r['k']!=0)
    stats['net_hits_all'] = sum(r['phase']-r['drop'] for r in rows)
    stats['marginal_flips'] = sum(r['marginal_flips'] for r in rows)
    (out/'diagnostic.json').write_text(json.dumps(stats,indent=2)+'\n')
    with (out/'diagnostic.csv').open('w',newline='') as stream:
        writer=csv.DictWriter(stream,fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

if __name__=='__main__':
    with threadpool_limits(limits=1):
        run(Path(sys.argv[1]))
