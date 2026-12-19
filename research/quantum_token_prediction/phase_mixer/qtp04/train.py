"""QTP-04 paired CPU fits. No confirmation data read during training."""
import argparse
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from time import perf_counter

import numpy as np
from scipy.optimize import minimize
from threadpoolctl import threadpool_limits

import fixture as f
import models as m
from qtp03 import train as base
from .panels import SEEDS

TRAINED = ('phase', 'local', 'sine')
HEADS = (*TRAINED, 'drop')

def nozz(w):
    if w.shape != (30,):
        raise ValueError('Expected six affine rotations')
    return np.append(w, 0.)

def objective(w, x, y):
    loss, grad = m.objective(nozz(w), 'phase', x, y)
    return loss, grad[:-1]

def predict(head, w, x):
    if head in ('local', 'drop'):
        return base.predict('phase', nozz(w), x)
    return base.predict(head, w, x)

def weights(fits, seed):
    result = {h: np.asarray(fits[seed,h]['weights']) for h in TRAINED}
    result['drop'] = result['phase'][:-1].copy()
    return result

def fit_pair(seed):
    data = f.load()
    x, y = data['train'][:2]
    out = []
    with threadpool_limits(limits=1):
        for head in TRAINED:
            if head == 'local':
                r = minimize(objective, m.initial('phase',seed)[:-1], args=(x,y),
                             method='L-BFGS-B', jac=True, options={'maxiter':200})
            else:
                r = base.fit(head, seed, x, y)
            if not np.isfinite(np.r_[r.fun,r.x,r.jac]).all():
                raise ValueError('Nonfinite fit')
            out.append(dict(seed=seed, head=head, converged=bool(r.success),
                            status=str(r.message), iterations=r.nit, evaluations=r.nfev,
                            train_loss=float(r.fun), weights=r.x.tolist()))
    return out

def load_fits(path):
    rows = [json.loads(line) for line in path.read_text().splitlines()]
    fits = {(r['seed'],r['head']):r for r in rows}
    if set(fits) != {(s,h) for s in SEEDS for h in TRAINED} or len(fits)!=len(rows):
        raise ValueError('Missing, duplicated or unexpected fit')
    return fits

def train(out):
    out.mkdir(parents=True, exist_ok=True)
    start = perf_counter()
    with (out/'fits.jsonl').open('x',encoding='utf8',newline='\n') as stream:
        with ProcessPoolExecutor(max_workers=4) as pool:
            for i, records in enumerate(pool.map(fit_pair, SEEDS),1):
                for r in records:
                    stream.write(json.dumps(r,allow_nan=False)+'\n')
                if i%4==0:
                    stream.flush()
                    print(f'{i} / {len(SEEDS)} triplets in {perf_counter()-start:.2f}s',flush=True)

if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    train(parser.parse_args().out)
