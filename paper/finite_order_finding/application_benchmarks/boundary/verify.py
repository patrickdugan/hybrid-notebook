#!/usr/bin/env python3
"""Verify pinned boundary and spectral CPU receipts; compare fresh cross-host audits."""
import argparse,base64,gzip,hashlib,json,math
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
PINS={'boundary.py':'864a3c3622148a60c129bb2793e417513165ad42f59e48039a5cfd1517fe70cc','spectral.py':'29eb30175f74b5a56631bccd0be10c1afc01c18213bfa24ff88360fd392ba6b9','receipt.json.gz.b64':'87cf1da7d6204532f7c1f9c148fb80c535300913bba9d645c927e88976a10161','spectral-receipt.json.gz.b64':'5d5367d025710da00f2ee5d84e8a1d58622b8ed91ba03ac393713c6b2ce78deb'}
for f,h in PINS.items():assert sha((P/f).read_bytes())==h,f
raw={}
for f,h in [('receipt.json','852fd96a838b900fa5862757922383ef528359bd1fc6d125887a4cd3de3091a3'),('spectral-receipt.json','de7fbf8e78664df8ada9be0c87ae6886d7c603efefb8c5efa1eb28c40e4612f7')]:
 b=gzip.decompress(base64.b64decode((P/(f+'.gz.b64')).read_bytes()));assert sha(b)==h;raw[f]=json.loads(b)
a=raw['receipt.json'];s=raw['spectral-receipt.json'];assert not a['hardware_ready'] and not s['hardware_ready']
assert len(a['templates'])==42 and a['logical_probability_checks']==8064 and a['effect_checks']==64 and a['tomography_operator_checks']==256 and a['random_ensemble_bound_checks']==256
assert a['max_logical_error']<1e-12 and s['max_random_error']<1e-12 and s['random_ensemble_checks']==1024 and s['gates']==[True,True,True]
assert len(a['simulation'])==64 and len(s['simulation'])==64
assert all(x['joint_pass']==0 for x in a['simulation'] if x['scenario']=='stable' and x['n_average']<=8192)
for row in a['simulation']:assert sum(row['per_setting_shots'])==7*row['n_average'] and row['holdout_total_shots']==42*row['n_average']
for row in s['simulation']:assert row['holdout_total_shots']==6*row['shots_per_arm']
at=lambda name,mode:next(x for x in s['simulation'] if x['scenario']==name and x['mode']==mode and x['shots_per_arm']==8192)['joint_pass']
assert at('stable','full')==231 and at('stable','projected')==191 and all(at(n,'full')==0 for n in ('leakage','drift','attenuation','prefix_phase'))
counts=[0,0];mx=0.
def compare(x,y):
 global mx
 if isinstance(x,dict):assert x.keys()==y.keys();[compare(x[k],y[k]) for k in x]
 elif isinstance(x,list):assert len(x)==len(y);[compare(i,j) for i,j in zip(x,y)]
 elif isinstance(x,float):assert isinstance(y,(int,float)) and math.isclose(x,y,rel_tol=1e-10,abs_tol=1e-10),(x,y);counts[0]+=1;mx=max(mx,abs(x-y))
 else:assert x==y,(x,y);counts[1]+=1
p=argparse.ArgumentParser();p.add_argument('--boundary',type=Path);p.add_argument('--spectral',type=Path);args=p.parse_args()
for k,f in [('receipt.json',args.boundary),('spectral-receipt.json',args.spectral)]:
 if f:compare(raw[k],json.loads(f.read_text()))
print('PASS: source/receipt pins, both frozen rosters and gates, exact logical/projection checks, optional replay fields',counts,'max float residual',mx)
