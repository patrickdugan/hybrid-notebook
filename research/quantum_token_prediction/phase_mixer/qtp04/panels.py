"""Freeze new compass continuations using no predictions."""
import csv
import itertools
import sys
from pathlib import Path

import numpy as np
import fixture as f
from qtp03 import panels as previous

HERE = Path(__file__).resolve().parent
FILE = HERE / 'confirmation.csv'
PANELS, SEEDS = previous.PANELS, previous.SEEDS
ROOTS, SIBLINGS = previous.ROOTS, previous.SIBLINGS
PANEL_SEED = 417007

def history():
    old = f.load()
    eligible = [s[:6] for k in ('confirmation', 'long') for s in old[k][3]]
    prior = [s for *_, ss in old.values() for s in ss]
    prior += [s for *_, ss in previous.load().values() for s in ss]
    return eligible, prior

def generate(path):
    roots, prior = history()
    seen = {f.state(s) for s in prior}
    used = {s[:7] for s in prior}
    assert len(roots) == len(set(roots)) == 1536
    assert len(seen) == len(used) == 7168
    rng = np.random.default_rng(PANEL_SEED)
    rng.shuffle(roots)
    suffixes = [''.join(t) for t in itertools.product(f.ALPHABET, repeat=3)]
    with path.open('w', newline='', encoding='ascii') as stream:
        writer = csv.writer(stream, lineterminator='\n')
        writer.writerow(['split', 'prefix', 'x', 'y', 'u', 'v', 'target', 'gap'])
        for panel in PANELS:
            for _ in range(ROOTS):
                root = roots.pop()
                base, = [root+t for t in f.ALPHABET if root+t not in used]
                eighths = set()
                for i in rng.permutation(len(suffixes)):
                    prefix = base + suffixes[i]
                    h = f.state(prefix)
                    if h in seen or prefix[7] in eighths:
                        continue
                    seen.add(h)
                    eighths.add(prefix[7])
                    scores = f.scores(h)
                    top, second = sorted(scores, reverse=True)[:2]
                    writer.writerow([panel, prefix, *h, f.NAMES[scores.index(top)], top-second])
                    if len(eighths) == SIBLINGS:
                        break
                assert len(eighths) == SIBLINGS
    assert not roots

def load():
    if f.digest(FILE) != (HERE/'confirmation.sha256').read_text().split()[0]:
        raise ValueError('Unexpected confirmation digest')
    with FILE.open(encoding='ascii') as stream:
        rows = list(csv.DictReader(stream))
    out = {}
    for name in PANELS:
        group = [r for r in rows if r['split']==name]
        x = np.array([[int(r[c]) for c in 'xyuv'] for r in group])/f.SCALE
        y = np.array([f.NAMES.index(r['target']) for r in group])
        ps = [r['prefix'] for r in group]
        assert len(ps) == ROOTS*SIBLINGS
        assert all(a[:7]==b[:7] and a[7]!=b[7] for a,b in zip(ps[::2],ps[1::2],strict=True))
        out[name] = x, y, ps
    return out

if __name__=='__main__':
    generate(Path(sys.argv[1]))
