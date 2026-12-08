#!/usr/bin/env python3
"""Verify original GitHub-hosted artifact and native resource ledger."""
import base64, hashlib, io, json, zipfile
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
b=base64.b64decode((P/'hosted.zip.b64').read_bytes());assert sha(b)=='f7140ae1d99a02a374ba5d31bef7a62fcfe0d7332bb5c996a58637589b1d3674'
z=zipfile.ZipFile(io.BytesIO(b));pins={'app-boundary.json':'852fd96a838b900fa5862757922383ef528359bd1fc6d125887a4cd3de3091a3','app-spectral.json':'de7fbf8e78664df8ada9be0c87ae6886d7c603efefb8c5efa1eb28c40e4612f7','app-boundary-native.json':'eff8a900a6542a2879cb061ccc3a64d6e56bcf8c68d54b8e2acf74a7bb670a23'}
assert set(z.namelist())==set(pins)
for n,h in pins.items():assert sha(z.read(n))==h,n
r=json.loads(z.read('app-boundary-native.json'));a=json.loads(z.read('app-boundary.json'));s=json.loads(z.read('app-spectral.json'))
assert not r['failures'] and not r['hardware_ready'] and r['qiskit']=='2.6.2' and r['probability_checks']==10368 and r['qpy_roundtrips']==216 and r['maximum_error']<1e-12
arms=('reference','idle','uncorrected','full','compact','sham')
ids={x['id'] for x in a['templates']}|{'spectral_'+m+'_'+v for m in ('projected','full') for v in arms}
assert len(ids)==54 and len(r['compiled'])==108 and {(x['id'],x['bind']) for x in r['compiled']}=={(i,b) for i in ids for b in (0,1)}
cells={}
for x in r['compiled']:
 assert x['logical_error']<1e-10 and len(x['trials'])==2 and {t['seed'] for t in x['trials']}=={431240,431241}
 for t in x['trials']:
  assert t['error']<1e-9 and t['active_wires']==5 and len(t['qpy_sha256'])==64 and t['cz']==t['operations_worst_path']['cz']
 best=min(x['trials'],key=lambda t:(t['cz'],sum(t['operations_worst_path'].values()),t['seed']));assert best['seed']==x['selected_seed'];cells[x['id'],x['bind']]=best
for arm in arms:
 pair=[x for (i,b),x in cells.items() if i.startswith('boundary_'+arm+'_')];assert len(pair)==14
 row=r['summary'][arm];assert row['seven_setting_cz_sum']==sum(t['cz'] for t in pair) and row['seven_setting_cz_min']==min(t['cz'] for t in pair) and row['seven_setting_cz_max']==max(t['cz'] for t in pair)
 for m in ('projected','full'):
  assert row[m]==[{'bind':b,**{k:cells['spectral_'+m+'_'+arm,b][k] for k in ('cz','depth','active_wires')}} for b in (0,1)]
  assert all(x['cz']==(125 if arm in ('full','sham') else 107) for x in row[m])
assert s['gates']==[True,True,True]
print('PASS: original hosted ZIP digest, 3 inner hashes, both CPU receipts byte-identical, 108 compiled rows, 216 QPY receipt checks, selected native counts')
