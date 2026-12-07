"""Validate interval receipts, freeze a threshold policy, and score full pipelines."""
import argparse
from collections import Counter, defaultdict
import hashlib
import itertools
import json
from pathlib import Path
import statistics as st

HIST=[0,1,2,3,5,6]
ARMS=[f'{h}-{a}' for h in HIST for a in range(3)]
FIELDS='L K n density ratio real raw agg multi effort symmetry zero'.split()

def parse(path,reps,selection):
    cases={};refs={};boxes={};arms=ARMS+(['selector'] if selection else [])
    for line in Path(path).read_text().splitlines():
        k,name,*v=line.split()
        if k=='C':
            assert name not in cases
            cases[name]={'features':dict(zip(FIELDS,map(int,v))), 'runs':{a:[] for a in arms}}
        elif k=='R':
            q,l,h,D=map(int,v);assert (name,q) not in refs;refs[name,q]=(l,h,D)
        elif k=='T':
            rep=int(v[0]);arm=v[1];ns=dict(zip('ha aa bits type projection prepare action selector total'.split(),map(int,v[2:])))
            cases[name]['runs'][arm].append({'rep':rep,**ns})
        elif k=='B':
            rep,arm,q,l,h=v;key=(name,int(rep),arm,int(q));assert key not in boxes;boxes[key]=(int(l),int(h))
        else:raise ValueError(k)
    maxrad=0.;checks=0
    for name,c in cases.items():
        n=c['features']['n'];c['medians']={}
        for arm,rs in c['runs'].items():
            assert [r['rep'] for r in rs]==list(range(reps))
            assert len({(r['ha'],r['aa'],r['bits'],r['type']) for r in rs})==1
            for r in rs:
                for q in range(n):
                    lo,hi,D=refs[name,q];a,b=boxes[name,r['rep'],arm,q];assert a<=lo<=hi<=b and 100*(b-a)<=D
                    maxrad=max(maxrad,(b-a)/(2*D));checks+=1
            c['medians'][arm]={s:st.median(r[s] for r in rs) for s in ['projection','prepare','action','selector','total']}
        c['best_direct']=min(c['medians'][a]['total'] for a in ARMS if int(a[0])<4)
        c['best_fixed']=min(c['medians'][a]['total'] for a in ARMS)
        c['direct_forward']=c['medians']['1-0']['total']
        if selection:c['choice']=f"{c['runs']['selector'][0]['ha']}-{c['runs']['selector'][0]['aa']}"
    assert len(boxes)==checks
    digest=hashlib.sha256(''.join(f'R {k[0]} {k[1]} {v[0]} {v[1]} {v[2]}\n' for k,v in refs.items()).encode()).hexdigest()
    return cases,refs,{'batches':len(cases),'queries':len(refs),'timed_interval_checks':checks,'max_radius':maxrad,'reference_sha256':digest,'raw_sha256':hashlib.sha256(Path(path).read_bytes()).hexdigest()}

def hchoose(f,p):
    density,radix,real,agg=p
    if f['density']>=density and f['ratio']>=radix:return 6 if f['multi'] else 5
    if f['agg']*100<agg*f['raw']:return 2 if f['real']<real else 3
    return 0 if f['real']<real else 1

def achoose(f,p):
    cache,screen=p
    if f['zero']:return 0
    if f['symmetry']<=screen:return 1
    return 2 if f['n']>=2 and f['effort']*(f['n']-1)>=cache else 0

def calibrate(cases):
    assert all(k.startswith('cal-') for k in cases)
    samples=[]
    for c in cases.values():
        h={k:st.median(r['projection'] for a,rs in c['runs'].items() if int(a[0])==k for r in rs) for k in HIST}
        a={k:st.median(r['action'] for a,rs in c['runs'].items() if int(a[-1])==k for r in rs) for k in range(3)}
        samples.append((c['features'],h,a))
    # Freeze finite candidate families; optimize average per-case relative stage cost.
    hg=list(itertools.product([0,50,125,250],[125,250,500,1000,2000,4000,8000,16000,1000000],[0,250,500,1000,2000,4000],[50,75,100,125]))
    ag=list(itertools.product([0,50,100,250,500,1000,2000,5000,10000,1000000],[0,500,1000,1953,3000,5000,10000,50000]))
    def hscore(p):return sum(h[hchoose(f,p)]/max(1,min(h.values())) for f,h,a in samples)/len(samples)
    def ascore(p):return sum(a[achoose(f,p)]/max(1,min(a.values())) for f,h,a in samples)/len(samples)
    hp=min(hg,key=lambda p:(hscore(p),p));ap=min(ag,key=lambda p:(ascore(p),p))
    return {'rule':list(hp+ap),'names':['density','radix','real','agg','cache','screen'],'h_candidates':len(hg),'a_candidates':len(ag),'h_stage_mean_ratio':hscore(hp),'a_stage_mean_ratio':ascore(ap),'objective':'equal-weight mean relative stage cost against best calibration arm; ties lexicographic','calibration_seed':390517,'confirmation_seed':390923}

def summarize(cases):
    arms=list(next(iter(cases.values()))['medians'])
    n=len(cases);out={'batches':n,'queries':sum(c['features']['n'] for c in cases.values()),'best_direct_total_ns':sum(c['best_direct'] for c in cases.values()),'best_fixed_total_ns':sum(c['best_fixed'] for c in cases.values()),'direct_forward_total_ns':sum(c['direct_forward'] for c in cases.values())}
    out['arms']={a:{'total_ns':sum(c['medians'][a]['total'] for c in cases.values()),'aggregate_ratio_to_best_direct':sum(c['medians'][a]['total'] for c in cases.values())/out['best_direct_total_ns'],'median_ratio_to_best_direct':st.median(c['medians'][a]['total']/max(1,c['best_direct']) for c in cases.values()),'wins_vs_best_direct':sum(c['medians'][a]['total']<c['best_direct'] for c in cases.values()),'stages_ns':{k:sum(c['medians'][a][k] for c in cases.values()) for k in ['projection','prepare','action','selector']}} for a in arms}
    if 'selector' in arms:
        out['choices']=dict(Counter(c['choice'] for c in cases.values()))
        out['selector_overhead_ns']=sum(c['medians']['selector']['selector'] for c in cases.values())
        out['selector_vs_best_fixed']=sum(c['medians']['selector']['total'] for c in cases.values())/out['best_fixed_total_ns']
        out['selector_vs_same_fixed']=sum(c['medians']['selector']['total'] for c in cases.values())/sum(c['medians'][c['choice']]['total'] for c in cases.values())
        out['selector_vs_raw_forward']=sum(c['medians']['selector']['total'] for c in cases.values())/out['direct_forward_total_ns']
    return out

def main():
    p=argparse.ArgumentParser();p.add_argument('mode',choices=['cal','confirm','toy']);p.add_argument('receipt',type=Path);p.add_argument('--reps',type=int,default=3);p.add_argument('--policy',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--parent',type=Path);a=p.parse_args()
    cs,refs,ch=parse(a.receipt,a.reps,a.mode!='cal')
    if a.mode=='cal':
        policy=calibrate(cs);policy['receipt_sha256']=ch['raw_sha256'];policy['cases']=len(cs);a.policy.write_text(json.dumps(policy,indent=2)+'\n')
    else:
        policy=json.loads(a.policy.read_text());r=policy['rule']
        for c in cs.values():assert c['choice']==f"{hchoose(c['features'],r[:4])}-{achoose(c['features'],r[4:])}"
    if a.parent:
        j=json.loads(a.parent.read_text());expect={(f"toy-{q['fixture']}",q['radius']):(*map(int,q['exact_box']),int(q['denominator'])) for q in j['toy']};assert refs==expect;ch['parent_exact_matches']=len(refs)
    assert all(k.startswith(a.mode+'-') for k in cs)
    s=summarize(cs);groups={}
    if a.mode=='confirm':
        for shape in ['full','cluster','few','multiscale']:groups[shape]=summarize({k:v for k,v in cs.items() if k.split('-')[3]==shape})
    data={'checks':ch,'policy':policy,'summary':s,'groups':groups,'cases':cs};a.out.write_text(json.dumps(data,indent=2)+'\n');print(json.dumps({'checks':ch,'policy':policy,'summary':s if a.mode=='cal' else {k:v for k,v in s.items() if k!='arms'}|{'selector':s['arms']['selector'],'fixed_best':min(s['arms'],key=lambda a:s['arms'][a]['total_ns'])}},indent=2))
if __name__=='__main__':main()
