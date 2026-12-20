"""Verify the draft fixture and analytic identities. No confirmation inference."""
import csv
import json
from pathlib import Path
import tempfile
import numpy as np
from prepare import cases, geometry, digest, state, HISTORY

HERE=Path(__file__).resolve().parent
FROZEN=HERE/'frozen'

def store_and_read(x,y,omega,gap,r):
    """Older x and newer y. Return both direct reads and normalized overlap."""
    phase = np.exp(1j*gap*np.asarray(omega))[:,None]
    z = r**gap*phase*x + y
    a = (phase.conj()*z).real.mean(0)/r**gap
    b = z.real.mean(0)
    return a,b,float(phase.real.mean())

def recover(a,b,k,gap,r):
    """Known-gap two-write inverse. Refuse exactly or nearly singular controls."""
    if 1-abs(k) <= 1e-10:
        raise ValueError('unresolved writes')
    return (a-k*b/r**gap)/(1-k*k),(b-r**gap*k*a)/(1-k*k)

def check():
    archive=HERE/'source'
    manifest=json.loads((FROZEN/'manifest.json').read_text())
    for name,h in manifest['historical_inputs'].items():
        assert digest(archive/name)==h
    for name,h in manifest['design_files'].items():
        assert digest(FROZEN/name)==h
    assert digest(archive/'qtp04/results/fits.jsonl')=='ab08716a97ba6e000ceb4cc3f47d97a4262653ce31aa13a6494f897fb716a9f1'
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        cases(archive,tmp)
        geometry(tmp)
        assert (tmp/'pairs.csv').read_bytes()==(FROZEN/'pairs.csv').read_bytes()
        regenerated=json.loads((tmp/'grids.json').read_text())
    old=[r['prefix'] for name in HISTORY for r in csv.DictReader((archive/name).read_text().splitlines())]
    pairs=list(csv.DictReader((FROZEN/'pairs.csv').read_text().splitlines()))
    assert len(pairs)==len({r['root'] for r in pairs})==1536
    assert [sum(r['panel']==k for r in pairs) for k in 'ABC']==[512]*3
    assert all(r['first'][:6]==r['second'][:6]==r['root'] and r['first'][6]!=r['second'][6] for r in pairs)
    new=[r[key] for r in pairs for key in ('first','second')]
    assert len(set(p[:8] for p in old+new))==len(set(map(state,old+new)))==13312
    grids=json.loads((FROZEN/'grids.json').read_text())
    assert set(grids)==set(regenerated)
    for k in grids:
        np.testing.assert_allclose(grids[k],regenerated[k],atol=2e-15,rtol=0)
    # Artificial vectors independent of the experiment.
    x=np.array([.3,.1,-.2,.9])
    y=np.array([.7,-.1,.4,-.2])
    trials=singular=0
    for name,om in grids.items():
        for r in (1.,.94):
            for g in range(1,65):
                a,b,k=store_and_read(x,y,om,g,r)
                np.testing.assert_allclose(a,x+k*y/r**g,rtol=0,atol=5e-14)
                np.testing.assert_allclose(b,y+r**g*k*x,rtol=0,atol=5e-14)
                if name=='zero' or (name=='A' and g%32==0):
                    assert abs(k-1)<1e-14
                    try:
                        recover(a,b,k,g,r)
                    except ValueError:
                        singular+=1
                    else:
                        raise AssertionError('inverse accepted a singular case')
                else:
                    np.testing.assert_allclose(recover(a,b,k,g,r),[x,y],rtol=0,atol=1e-10)
                trials+=1
    assert trials==4608 and singular==132
    print('Verified 1536 pairs, 3072 new states, 36 schedules,',trials,'vector checks,',singular,'singular cases.')
    print('No confirmation labels or head predictions computed.')

if __name__=='__main__':
    check()
