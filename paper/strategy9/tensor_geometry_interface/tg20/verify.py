#!/usr/bin/env python3
"""Verify the frozen TG-20 experiment and optional independently rerun CSVs."""
import base64, csv, gzip, hashlib, io, statistics, sys
from collections import defaultdict
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
pins={'tg20.cpp':'4dfce8bf165a9b64316b3c87dfbaffdfeef6b3176a7b9996870bdf7f40dbc468','prepare.py':'e3662cb34223f9152556b3ed112c53176914f1760487d09064fd18a191ba3ef1','../tg19/tg19.cpp':'f9018e34f976e02a66a7b2c65c6ff15ea288aabac8f900a5c2881f6d39e5ef58','../tg19/prepare.py':'c56cf0fb31033004abfacea800755d952dce1574f10278c9eafc7dd792365acc','../tg18/tg18.cpp':'28c65c69c5401496eaa60e3ce1dcaf96ce8b75e608c8dcd91e74d6bcb1ffbdbe','../tg17/tg17.cpp':'5e8eb040c6bacb170188040545b89b500619b7949fa9ce8c02b88187e91268d1','../tg17/basis.tsv':'351cd7e80dc9ece421c0852f3b0c09410240328a6a27e546432e2e551e02e3a1'}
rawpins={'timed.csv':'2b6244d2048d801272a7de1e331189963c30e78d0ba03a01b6019fe7868871f5','audit.csv':'c2669e774e634aaed509aaace68891f0f8ab2f6b7f707097dda52751e1d95f3d','ubsan.csv':'5a0b5a6c84fc0e1d586eac564d91d5cdca9018a71463f3c3f2f4e6db5bc74a20'}
sha=lambda b:hashlib.sha256(b).hexdigest()
for f,h in pins.items():assert sha((p/f).read_bytes())==h,f
arms=('forward','guard','four32','mix32','update16','cost16','credit16','screen16','border16','screenborder16')
shapes=('stable2','plane4','plane6','plane8','return6','sparse8','full','range32','range64','gap16','gap32','late8','costshift','tailmiss','denseminor','shortstop')
seeds=(200801,200802,200901,200902)
roster=set(product((128,512),seeds,shapes,arms)); keys=('d','seed','shape','arm'); omit={'rep','ns','cpu_ns'}
# Retain the original CSV bytes, including row order and every sample.
def archived(f):
    if (p/f).exists():
        raw=(p/f).read_bytes()
    elif f=='timed.csv' and (p/'timed.csv.part00').exists():
        raw=b''.join((p/f'timed.csv.part{i:02d}').read_bytes() for i in range(4))
    else:
        raw=gzip.decompress(base64.b64decode((p/(f+'.gz.b64')).read_bytes(),validate=False))
    assert sha(raw)==rawpins[f],f
    if (p/f).exists(): assert (p/f).read_bytes()==raw,f
    return raw

def read(raw,reps):
    rows=list(csv.DictReader(io.StringIO(raw.decode('ascii')))); assert len(rows)==len(roster)*reps
    r=defaultdict(list)
    for x in rows:
        y={k:v if k in ('shape','arm') else int(v) for k,v in x.items()}; k=tuple(y[i] for i in keys)
        assert k in roster and min(y['ns'],y['cpu_ns'])>0
        r[k].append(y)
    assert set(r)==roster
    for k,v in r.items():
        assert sorted(x['rep'] for x in v)==list(range(reps)),k
        assert all({i:j for i,j in x.items() if i not in omit}=={i:j for i,j in v[0].items() if i not in omit} for x in v),k
    return r
r=read(archived('timed.csv'),5)
det={k:{i:j for i,j in v[0].items() if i not in omit} for k,v in r.items()}
for replay in [read(archived(f),1) for f in ('audit.csv','ubsan.csv')]+[read(Path(f).read_bytes(),1) for f in sys.argv[1:]]:
    for k,v in replay.items(): assert {i:j for i,j in v[0].items() if i not in omit}==det[k],k
for d,s,h in product((128,512),seeds,shapes):
    f=det[d,s,h,'forward']; g=det[d,s,h,'guard']; assert g['conv']+g['propHits']==f['conv']
    assert f['conv']<=64 and (f['conv']==64 if h!='shortstop' else 16<=f['conv']<=32)
    for a in arms:
        x=det[d,s,h,a]; budget=0 if a in ('forward','guard') else 16*d
        assert x['digest']==f['digest'] and x['reserved']==5600+48*d+budget and x['peakPayload']<=budget
        assert x['peakRank']<=(0 if budget==0 else 4 if a=='four32' else 8)
        assert x['storeVisits']==d*(x['pub16']+x['pub32']+x['pub64'])
        if a not in ('forward','guard'):assert x['conv']+x['span']==g['conv'] and x['propHits']==g['propHits']
        if h in ('gap16','gap32') and a=='update16':assert x['rejectBudget']==x['afterReject']==4
    c=det[d,s,h,'cost16']
    for a in ('screen16','border16','screenborder16'):
        x=det[d,s,h,a]; allowed={'arm','screenTests','screenReject','witnessSet','blockChecks','blockTerms','identityChecks','certVisits'}
        assert all(x[k]==v for k,v in c.items() if k not in allowed),(d,s,h,a)
        if a=='border16':assert x['certVisits']==c['certVisits']
        if a=='screen16':assert x['identityChecks']==c['identityChecks'] and x['blockChecks']==x['blockTerms']==0
        else:assert x['identityChecks']==0
    assert det[d,s,h,'screen16']['certVisits']==det[d,s,h,'screenborder16']['certVisits']

def sums(ss=shapes,cohort=seeds,field='ns'):
    return {a:sum(statistics.median(x[field] for x in v) for k,v in r.items() if k[1] in cohort and k[2] in ss and k[3]==a) for a in arms}
def counter(a,f,ss=shapes):return sum(v[f] for k,v in det.items() if k[-1]==a and k[2] in ss)
a=sums(); t=sums(('plane6','plane8','return6')); tail=('tailmiss',); late=('tailmiss','late8')
ratios=[a['cost16']/a['mix32'],t['cost16']/t['four32'],a['screenborder16']/a['cost16'],counter('screenborder16','certVisits',tail)/counter('cost16','certVisits',tail),a['border16']/a['cost16'],t['screenborder16']/t['four32']]
thresholds=[1.05,.85,1.05,.60,1.05,.85];gates=[v<=q for v,q in zip(ratios,thresholds)]
assert gates==[True,True,True,False,True,True]
assert counter('cost16','span',late)-counter('credit16','span',late)==96 and counter('screenborder16','span',late)==counter('cost16','span',late)
assert counter('screenborder16','certVisits',tail)==52416 and counter('cost16','certVisits',tail)==83040
print('wall ns sums',a,'target',t);print('gate ratios',ratios,'pass',gates)
for coh in (seeds[:2],seeds[2:]):
    v=sums(cohort=coh);w=sums(('plane6','plane8','return6'),coh)
    print('cohort',coh,'cost16/mix32',v['cost16']/v['mix32'],'cost16/four32 target',w['cost16']/w['four32'],'screenborder16/cost16',v['screenborder16']/v['cost16'])
print('CPU ns sums',sums(field='cpu_ns'))
print('case-arm deterministic records',len(roster),'timed solves',len(roster)*5,'two replay solves',len(roster)*2,'scalar equalities',len(roster)*7*64*3,'independent coefficient checks',2*64*64*(128+512))
print('PASS: pins, raw receipt bytes, complete roster, all exact digests and matched core ledgers; one registered performance gate failed')
