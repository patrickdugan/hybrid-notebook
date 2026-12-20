"""Prepare QTP-05 without fitting, loading weights, or scoring a confirmation case.

Python 3.12, NumPy 2.5.4. Supply the QTP-04 phase_mixer folder as argument 1
and a fresh output directory as argument 2. Only historical CSVs are read.
"""
import csv
from collections import defaultdict
import hashlib
from itertools import product
import json
from pathlib import Path
import sys
import numpy as np

ALPHABET = 'ENSW'
STEP = dict(zip(ALPHABET, ((1,0),(0,1),(0,-1),(-1,0))))
HISTORY = ('compass.csv','qtp03/confirmation.csv','qtp04/confirmation.csv')

def state(prefix):
    x = y = u = v = 0
    for token in prefix:
        dx, dy = STEP[token]
        x, y = x + dx, y + dy
        u, v = int(u / 2) + 64 * dx, int(v / 2) + 64 * dy
    return x, y, u, v

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def cases(base, out):
    roots, used8, seen, old7 = [], set(), set(), defaultdict(set)
    for name in HISTORY:
        with (base/name).open(encoding='ascii') as stream:
            for row in csv.DictReader(stream):
                p = row['prefix']
                assert state(p) == tuple(int(row[c]) for c in 'xyuv')
                if name=='compass.csv' and row['split'] in ('long','confirmation'):
                    roots.append(p[:6])
                old7[p[:6]].add(p[:7])
                used8.add(p[:8])
                seen.add(state(p))
    assert len(set(roots)) == len(roots) == 1536
    assert len(seen) == len(used8) == 10240
    assert all(len(old7[r]) == 4 for r in roots)
    rng = np.random.default_rng(517007)
    rng.shuffle(roots)
    suffixes = [''.join(s) for s in product(ALPHABET,repeat=4)]
    with (out/'pairs.csv').open('x',encoding='ascii',newline='') as stream:
        w = csv.writer(stream, lineterminator='\n')
        w.writerow(['panel','root','first','second'])
        for i,root in enumerate(roots):
            chosen = []
            for j in rng.permutation(len(suffixes)):
                p = root + suffixes[j]
                if p[:8] in used8 or any(p[:7] == q[:7] for q in chosen):
                    continue
                h = state(p)
                if h in seen:
                    continue
                seen.add(h)
                used8.add(p[:8])
                chosen.append(p)
                if len(chosen)==2:
                    break
            assert len(chosen)==2
            w.writerow(['ABC'[i//512],root,*chosen])
    assert len(seen)==len(used8)==13312

def grids():
    j = np.arange(1,9)
    lo,hi = 2*np.pi/32, 16*np.pi/32
    primes = np.array([2,3,5,7,11,13,17,19])
    phi = (1+np.sqrt(5.))/2
    q = (j/phi + .01*(np.sqrt(primes)%1))%1
    g = {'A':lo*j, 'B':np.geomspace(lo,hi,8), 'C':lo+(hi-lo)*q}
    rng = np.random.default_rng(518008)
    for k in range(32):
        g['D%02d'%k] = rng.uniform(lo,hi,8)
    g['zero'] = np.zeros(8)
    return g

def geometry(out):
    g = grids()
    gaps = np.arange(1,65)
    rows = []
    for name,angles in g.items():
        k = np.cos(np.outer(gaps,angles)).mean(1)
        # Rational closure in arm A and zero transport in the identity arm
        # are exact by construction. Do not infer rank from rounded cosines.
        if name=='A':
            np.testing.assert_allclose(k[[31,63]],1,rtol=0,atol=1e-14)
        mask = (gaps>16)&(gaps%32!=0)
        rows.append([name,k[31],k[63],np.sqrt(np.mean(k[mask]**2)),
                     abs(k[mask]).max(),gaps[mask][abs(k[mask]).argmax()]])
    with (out/'geometry.csv').open('x',newline='') as stream:
        w = csv.writer(stream,lineterminator='\n')
        w.writerow(['grid','K32','K64','rms_off','max_abs_off','argmax_off'])
        w.writerows(rows)
    (out/'grids.json').write_text(json.dumps({n:v.tolist() for n,v in g.items()},indent=2)+'\n')

if __name__=='__main__':
    base,out = map(Path,sys.argv[1:])
    out.mkdir(parents=True,exist_ok=False)
    cases(base,out)
    geometry(out)
    metadata = {'source':'a9899e6d4308117a1ac16a7e4a68a4d123870e67',
                'historical_inputs':{n:digest(base/n) for n in HISTORY},
                'design_files':{p.name:digest(p) for p in sorted(out.glob('*'))},
                'numpy':np.__version__,'prediction_outcomes_evaluated':False}
    (out/'manifest.json').write_text(json.dumps(metadata,indent=2)+'\n')
