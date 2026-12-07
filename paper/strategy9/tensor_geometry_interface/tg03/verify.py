#!/usr/bin/env python3
"""Replay TG-03 archived counters; exhaust decoder masks and tile-row bases."""
import base64, gzip, hashlib, json, os, subprocess, sys
from collections import Counter
from fractions import Fraction as F
from itertools import combinations, product
from pathlib import Path

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from tile_cache import IDS, W, bits


def inverse(m):
    a=[[F(v) for v in row]+[F(i==j) for j in range(4)] for i,row in enumerate(m)]
    for j in range(4):
        k=next((k for k in range(j,4) if a[k][j]),None)
        if k is None: return None
        a[j],a[k]=a[k],a[j]; d=a[j][j]; a[j]=[v/d for v in a[j]]
        for i in range(4):
            if i!=j and a[i][j]:
                d=a[i][j]; a[i]=[x-d*y for x,y in zip(a[i],a[j])]
    return [row[4:] for row in a]


def decoder():
    counts=Counter(); max_abs=0
    for s in range(65536):
        w=tuple(sum(W[i][j] for i in bits(s)) for j in range(12))
        nz=sum(v!=0 for v in w); k=s.bit_count(); max_abs=max(max_abs,max(map(abs,w)))
        counts.update(n=1,direct_terms=k,rank_terms=nz,rank_l1=sum(map(abs,w)),
            unit_terms=sum(abs(v)==1 for v in w),nonunit_terms=sum(abs(v)>1 for v in w))
        counts['fewer' if nz<k else 'equal' if nz==k else 'more']+=1
    assert counts==dict(n=65536,direct_terms=524288,rank_terms=598016,rank_l1=917504,
        unit_terms=344064,nonunit_terms=253952,fewer=11933,equal=14391,more=39212)
    assert max_abs==4
    D=tuple(i for i in range(16) if i not in IDS)
    K=[[int(j==d)-sum(W[d][k]*int(j==i) for k,i in enumerate(IDS)) for j in range(16)] for d in D]
    assert all(sum(row[i]*W[i][j] for i in range(16))==0 for row in K for j in range(12))
    # K has rank four because its omitted-column block is the identity.
    hist=Counter(); integral=Counter(); best=[]; bestv=9999; checks=0; patterns=list(product((0,1),repeat=4))
    for omit in combinations(range(16),4):
        keep=tuple(i for i in range(16) if i not in omit)
        inv=inverse([[row[i] for i in omit] for row in K])
        if inv is None: continue
        M=[[-sum(inv[i][k]*K[k][j] for k in range(4)) for j in keep] for i in range(4)]
        for i in range(4):
            for col in range(12):
                assert sum(M[i][k]*W[j][col] for k,j in enumerate(keep))==W[omit[i]][col]
                checks+=1
        score=0
        for j in range(12):
            for pat in patterns:
                val=sum(p*M[i][j] for i,p in enumerate(pat)); score+=int(val!=0)+int(val+1!=0)
        hist[score]+=1
        if all(v.denominator==1 for row in M for v in row): integral[score]+=1
        if score<bestv: bestv=score; best=[omit]
        elif score==bestv: best.append(omit)
    assert hist=={272:192,277:256,291:192,292:192,302:16,304:16,317:64}
    assert integral=={272:192,277:256,291:192,292:192,317:64}
    assert checks==44544 and len(best)==192 and bestv==272
    return dict(masks=dict(counts),max_abs=max_abs,candidates=1820,valid=sum(hist.values()),singular=1820-sum(hist.values()),
        integral=sum(integral.values()),score_denominator=32,histogram=sorted(hist.items()),
        integral_histogram=sorted(integral.items()),best_score=bestv,best_count=len(best),first_best_omitted=best[0],
        reconstruction_checks=checks)


def replay():
    raw=gzip.decompress(base64.b64decode((HERE/'receipt.json.gz.b64').read_bytes()))
    assert hashlib.sha256(raw).hexdigest()=='12c95d05747faf8cc1ea0ecdc4aba322ec74e66e70c3a1892e4d09f556422986'
    assert hashlib.sha256((HERE/'tg03.py').read_bytes()).hexdigest()=='b33233ebe0c0949cf7370fd70af9d2e14691a947d27a401efeb32fd96f9ffbad'
    dep=HERE.parent/'tile_cache.py'
    if not dep.exists(): dep=HERE/'tile_cache.py'
    assert hashlib.sha256(dep.read_bytes()).hexdigest()=='516229e5aba58bb20accdc42fe48cb7a9d652062eecac741e201c48de7d7a98f'
    env=dict(os.environ,PYTHONPATH=str(dep.parent)+os.pathsep+os.environ.get('PYTHONPATH',''))
    r=json.loads(raw); a=json.loads(subprocess.check_output([sys.executable,str(HERE/'tg03.py'),'--audit'],env=env))
    assert a['integer_checks']*3==r['integer_checks']==338688
    assert len(a['cases'])==len(r['cases'])==42
    assert all({k:v for k,v in x.items() if k!='ns'}=={k:v for k,v in y.items() if k!='ns'} for x,y in zip(a['cases'],r['cases']))
    return a['integer_checks']


if __name__=='__main__':
    result=decoder()
    if '--decoder-only' not in sys.argv: result['replayed_integer_checks']=replay()
    print(json.dumps(result,sort_keys=True,separators=(',',':')))
