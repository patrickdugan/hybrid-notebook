"""Fit on calibration only. Verify fresh confirmation using frozen policy bytes."""
import hashlib
import itertools
import json
import statistics as st
import sys
from pathlib import Path
from gen import cases
from independent import exact

def read(path,mode):
    rows={};refs={};boxes=0
    for line in path.read_text().splitlines():
        a=line.split()
        if a[0]=='C':
            _,name,L,k,n,density,ratio=a
            assert name not in rows
            rows[name]={'L':int(L),'k':int(k),'n':int(n),'density':int(density),'ratio':int(ratio),'timings':{},'used':{}}
        elif a[0]=='R':
            _,name,j,lo,hi,D=a
            refs[name,int(j)]=(int(lo),int(hi),int(D))
        elif a[0]=='T':
            _,name,rep,arm,ns,used=a
            r=rows[name];arm=int(arm);rep=int(rep)
            assert int(ns)>0
            r['timings'].setdefault(arm,[]).append(int(ns))
            assert r['used'].setdefault(arm,int(used))==int(used)
        elif a[0]=='B':
            _,name,rep,arm,j,lo,hi=a
            rlo,rhi,D=refs[name,int(j)]
            lo,hi=int(lo),int(hi)
            assert lo<=rlo<=rhi<=hi and 100*(hi-lo)<=D
            boxes+=1
    expected=list(cases(mode))
    assert list(rows)==[c[0] for c in expected]
    independent=0
    for c in expected:
        if c[1]<=64:
            for j,v in enumerate(exact(c)):
                assert v==refs[c[0],j]
                independent+=1
    n_arms=2 if mode=='cal' else 3
    assert boxes==sum(r['n'] for r in rows.values())*3*n_arms
    for r in rows.values():
        assert sorted(r['timings'])==list(range(n_arms))
        assert all(len(x)==3 for x in r['timings'].values())
        r['med']={a:st.median(x) for a,x in r['timings'].items()}
        assert r['used'][0]==0 and r['used'][1]==1
    return rows,{'batches':len(rows),'queries':sum(r['n'] for r in rows.values()),'interval_checks':boxes,'independent_exact_checks':independent,'receipt_sha256':hashlib.sha256(path.read_bytes()).hexdigest()}

def choose(r,p):
    d,k,kfrac,n=p
    return r['density']>=d and r['ratio']>=k and 1000*r['k']>=kfrac*r['L'] and r['n']>=n

def fit(rows):
    base=sum(r['med'][0] for r in rows.values())
    candidates=list(itertools.product([250,350,450,1001],[0,1000,2000,4000],[125,250,500,1000],[1,2,4]))
    best=None
    for p in candidates:
        costs=[r['med'][int(choose(r,p))] for r in rows.values()]
        ratios=[a/r['med'][0] for a,r in zip(costs,rows.values())]
        if st.median(ratios)>1.05:continue
        key=(sum(costs)/base,sum(choose(r,p) for r in rows.values()),p)
        if best is None or key<best:best=key
    assert best
    return {'rule':list(best[2]),'calibration_ratio':best[0],'calibration_selected':best[1],'candidate_count':len(candidates),'objective':'min sum median solve time, calibration median case ratio <=1.05, fewer fused selections then lexicographic tie'}

def cohort(rs):
    rs=list(rs)
    a=sum(r['med'][0] for r in rs);b=sum(r['med'][1] for r in rs);c=sum(r['med'][2] for r in rs)
    return {'batches':len(rs),'parent_ns':a,'fused_ns':b,'selector_ns':c,'selector_speedup':a/c,'fused_speedup':a/b,
            'selector_median_ratio':st.median(r['med'][2]/r['med'][0] for r in rs),
            'selector_wins':sum(r['med'][2]<r['med'][0] for r in rs),'fused_selected':sum(r['used'][2] for r in rs)}

if __name__=='__main__':
    mode,path,policy,output=sys.argv[1:];path,policy,output=map(Path,(path,policy,output))
    rows,checks=read(path,mode)
    if mode=='cal':
        p=fit(rows);p['calibration_receipt_sha256']=checks['receipt_sha256']
        policy.write_text(json.dumps(p,sort_keys=True,indent=2)+'\n')
        result={'checks':checks,'policy':p}
    else:
        p=json.loads(policy.read_text())
        for r in rows.values():assert r['used'][2]==choose(r,p['rule'])
        groups={'all':cohort(rows.values())}
        for name in ('dense','rectangle','sparse','full','cluster','few','multiscale'):
            groups[name]=cohort(r for key,r in rows.items() if name in key.split('-')[2:4])
        result={'checks':checks,'policy':p,'policy_sha256':hashlib.sha256(policy.read_bytes()).hexdigest(),'groups':groups,
                'advancement_gate':groups['dense']['selector_speedup']>=1.20 and groups['all']['selector_median_ratio']<=1.10}
    output.write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
    print(json.dumps(result,sort_keys=True))
