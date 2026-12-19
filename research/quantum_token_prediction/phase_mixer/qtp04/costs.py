"""Warm CPU, one prediction at a time, QTP-02 timing boundary. Never sample."""
import json
import platform
import sys
from pathlib import Path
from time import perf_counter_ns as clock

import numpy as np
from scipy.special import softmax
from threadpoolctl import threadpool_limits

import fixture as f
import models as m
from . import panels, train

def trial(prefix, name, w):
    start = clock()
    h = f.state(prefix)
    t1 = clock()
    if name == 'teacher':
        t2 = t1
        p = f.scores(h)
    else:
        x = (np.asarray(h)/f.SCALE)[None]
        if name == 'sine':
            a = m.affine(x,w[:15].reshape(3,5))
            t2 = clock()
            p = softmax(m.affine(np.sin(a),w[15:].reshape(4,4)),axis=1)[0]
        else:
            a = m.encode('phase',w,x)
            t2 = clock()
            p = m.simulate(w,a)[0][0]
    t3 = clock()
    y = p.index(max(p)) if name=='teacher' else int(p.argmax())
    t4 = clock()
    return y,(t1-start,t2-t1,t3-t2,t4-t3,t4-start)

def benchmark(out):
    fits = train.load_fits(out/'fits.jsonl')
    fresh = panels.load()
    prefixes = [s for _,_,ps in fresh.values() for s in ps]
    names = (*train.HEADS,'teacher')
    rng = np.random.default_rng(41007)
    with np.load(out/'audit.npz') as audit:
        pred,y = audit['pred'],audit['y']
    weights = [train.weights(fits,seed) for seed in panels.SEEDS]
    for w in weights:
        for h in ('drop','local'):
            w[h] = train.nozz(w[h])
    for name in names:
        for prefix in prefixes[:64]:
            trial(prefix,name,weights[0].get(name))
    samples = {k:[] for k in names}
    for rep in range(3):
        for i in rng.permutation(len(prefixes)):
            idx = (i+rep)%len(weights)
            for j in rng.permutation(len(names)):
                name = names[j]
                guess,t = trial(prefixes[i],name,weights[idx].get(name))
                assert guess == (y[i] if name=='teacher' else pred[idx,j,i])
                samples[name].append(t)
    fields = ['recurrence','encoding','scoring','choice','total']
    result = dict(python=platform.python_version(),machine=platform.machine(),
                  shots=0,qpu_seconds=0,seed=41007,warmups_per_head=64,
                  calls_per_head=len(prefixes)*3,units='microseconds',times={})
    for name,t in samples.items():
        p = np.percentile(t,[50,95],axis=0)/1000.
        result['times'][name] = {k:dict(zip(fields,row.tolist())) for k,row in zip(('p50','p95'),p)}
    (out/'timing.json').write_text(json.dumps(result,indent=2)+'\n')

if __name__=='__main__':
    with threadpool_limits(limits=1):
        benchmark(Path(sys.argv[1]))
