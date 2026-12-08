#!/usr/bin/env python3
"""Verify frozen receipts, exact deterministic replay, and the observed gates."""
import argparse, base64, gzip, hashlib, json, math, statistics, sys
from pathlib import Path
from itertools import product
from collections import defaultdict
P=Path(__file__).resolve().parent
PARENT=P.parent/'six_stage'
KEYS=('N','Q','profile','cohort','arm')
ARMS=('raw','summary','rank')
PROFILES=('accept','summary','mixed')
ROSTER=set(product((7,15,21),(16,32,64),PROFILES,(0,1),ARMS))
TIMING={'wall_ns','cpu_ns','first_ns','warm_ns','rep','rate'}
sha=lambda b:hashlib.sha256(b).hexdigest()
def key(r):return tuple(r[k] for k in KEYS)
def strip(r):return {k:v for k,v in r.items() if k not in TIMING}
def strip_arithmetic(a):return {**a,'records':[{**r,'arms':{k:[{i:j for i,j in row.items() if i!='compile_samples_ns'} for row in v] for k,v in r['arms'].items()}} for r in a['records']]}
def audit(x,ref):
    assert x['schema']==ref['schema']=='shor-app-followup-v1' and x['audit'] and ref['audit']
    a={key(r):strip(r) for r in x['transport']['rows']};b={key(r):strip(r) for r in ref['transport']['rows']}
    assert len(x['transport']['rows'])==len(a)==len(b)==len(ROSTER) and set(a)==ROSTER and a==b
    assert x['transport']['row_checks']==3840 and x['transport']['invalid_frames_rejected']==1782
    assert x['arithmetic']==ref['arithmetic']
    return len(a)
def verify_archive():
    pins=json.loads((P/'pins.json').read_text())
    for name,h in pins['files'].items():assert sha((P/name).read_bytes())==h,name
    for name,h in pins['parent_files'].items():assert sha((PARENT/name).read_bytes())==h,name
    vals={}
    for name,h in pins['receipts'].items():
        b=gzip.decompress(base64.b64decode((P/(name+'.gz.b64')).read_bytes(),validate=True));assert sha(b)==h,name
        vals[name]=json.loads(b)
    t=vals['transport-timed.json']['transport'];a=vals['audit.json'];r=vals['replay.json'];ar=vals['arithmetic-timed.json']['arithmetic']
    ref={key(x):strip(x) for x in a['transport']['rows']};assert len(ref)==162 and set(ref)==ROSTER
    assert audit(r,a)==162 and audit(a,a)==162
    assert len(t['rows'])==1620 and t['row_checks']==3840
    groups=defaultdict(list)
    for x in t['rows']:
        assert strip(x)==ref[key(x)] and x['widths']==[2,2,4,2]
        assert x['wall_ns']>=x['first_ns']+x['warm_ns'] and x['cpu_ns']>0
        groups[key(x)+(x['rate'],)].append(x)
    assert set(groups)=={k+(rate,) for k in ROSTER for rate in (0,2000000)}
    for rows in groups.values():assert sorted(x['rep'] for x in rows)==list(range(5))
    for N,Q,profile,cohort in product((7,15,21),(16,32,64),PROFILES,(0,1)):
        rows=[ref[N,Q,profile,cohort,arm] for arm in ARMS];assert len({r['digest'] for r in rows})==1 and len({r['checks'] for r in rows})==1
    assert strip_arithmetic(ar)==a['arithmetic']
    assert {k:v for k,v in ar.items() if k!='records'}=={'comparator_checks':11120,'constant_add_checks':21760,'controlled_basis_checks':6720,'modular_add_checks':2860}
    assert len(ar['records'])==9
    def agg(rate,arm,profiles,field):
        return sum(statistics.median((x['wall_ns']-x['warm_ns']) if field=='cold' else x[field] for x in rows) for k,rows in groups.items() if k[2] in profiles and k[-2:]==(arm,rate))
    target=('summary','mixed');warm=agg(2000000,'rank',target,'warm_ns')/agg(2000000,'summary',target,'warm_ns');cold=agg(0,'rank',target,'cold')/agg(0,'summary',target,'cold')
    alternative=(agg(0,'rank',target,'wall_ns')-agg(0,'rank',target,'warm_ns'))/(agg(0,'summary',target,'wall_ns')-agg(0,'summary',target,'warm_ns'))
    gates=[warm<=.85,cold<=1.05];assert gates==[False,True]
    checks=sum(x['checks'] for x in t['rows'])+sum(x['checks'] for z in (a,r) for x in z['transport']['rows']);assert checks==5156352
    print('PASS: receipt hashes, 1620 timed solves, 162 case-arm replay records,',checks,'integer equalities, 1782 invalid frames per audit, 42460 arithmetic checks per audit')
    print('original gate ratios',warm,cold,'separate-median alternative',alternative,'gates',gates)
    return a
def compare(a,b,path=''):
    if isinstance(a,float) or isinstance(b,float):
        assert isinstance(a,(float,int)) and not isinstance(a,bool) and isinstance(b,(float,int)) and not isinstance(b,bool) and math.isclose(a,b,rel_tol=1e-10,abs_tol=1e-10),(path,a,b)
    elif isinstance(a,dict):
        assert isinstance(b,dict) and set(a)==set(b),path
        for k in a:compare(a[k],b[k],path+'/'+k)
    elif isinstance(a,list):
        assert isinstance(b,list) and len(a)==len(b),path
        for i,(x,y) in enumerate(zip(a,b)):compare(x,y,path+'/'+str(i))
    else:assert type(a)==type(b) and a==b,(path,a,b)
def parent_archive(name):
    pins=json.loads((PARENT/'pins.json').read_text());b=gzip.decompress(base64.b64decode((PARENT/(name+'.gz.b64')).read_bytes()));assert sha(b)==pins['receipts'][name];return json.loads(b)
def main():
    p=argparse.ArgumentParser();p.add_argument('--fresh',type=Path);p.add_argument('--parent-audit',type=Path);p.add_argument('--parent-circuits',type=Path);a=p.parse_args()
    ref=verify_archive()
    if a.fresh:assert audit(json.loads(a.fresh.read_text()),ref)==162;print('PASS: fresh transport and arithmetic replay (timing and CPU affinity excluded)')
    if a.parent_audit:compare(parent_archive('audit.json'),json.loads(a.parent_audit.read_text()));print('PASS: parent suite cross-host deterministic/toleranced replay')
    if a.parent_circuits:compare(parent_archive('circuits-audit.json'),json.loads(a.parent_circuits.read_text()));print('PASS: parent logical circuits cross-host deterministic/toleranced replay')
if __name__=='__main__':main()
