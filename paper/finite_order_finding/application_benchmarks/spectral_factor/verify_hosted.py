#!/usr/bin/env python3
"""Verify the original hosted ZIP, exact CPU receipt and complete native ledger."""
import base64,hashlib,io,itertools,json,zipfile
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
raw=base64.b64decode((p/'hosted.zip.b64').read_bytes(),validate=True)
assert sha(raw)=='64f566092f1c1eb997cc6afe54ba7492917b2f0085c47319378e26acb5a61358'
with zipfile.ZipFile(io.BytesIO(raw)) as z:
 assert set(z.namelist())=={'factor.json','native.json'}
 cpu=z.read('factor.json'); native=z.read('native.json')
assert sha(cpu)=='676bf67102da6f57936c0d96a4a292c80b8c1afa6664fcbb7be8a8551373eac9'
assert cpu==(p/'receipt.json').read_bytes()
assert sha(native)=='6b81f047e2c66664ba3a05d0935acfc24ff626cadcd72a0c8c207423e363467c'
r=json.loads(native);assert r['qiskit']=='2.6.2' and not r['hardware_ready'] and not r['failures']
assert r['checks']==5184 and r['qpy_roundtrips']==102 and r['maximum_error']<1e-12
arms=('reference','idle','uncorrected','full','compact','sham','complement_control','coherent_mix_control');modes=('dense','factor3','factor_edge')
assert len(r['compiled'])==48 and {(x['arm'],x['bind'],x['mode']) for x in r['compiled']}==set(itertools.product(arms,range(2),modes))
assert len(r['standalone'])==3 and {x['mode'] for x in r['standalone']}==set(modes)
for x in r['compiled']+r['standalone']:
 assert len(x['trials'])==2 and {t['seed'] for t in x['trials']}=={431240,431241}
 assert all(t['error']<1e-9 and len(t['qpy_sha256'])==64 for t in x['trials'])
 b=min(x['trials'],key=lambda t:(t['cz'],sum(t['operations_worst_path'].values()),t['seed']))
 assert x['selected_seed']==b['seed'] and all(x[k]==b[k] for k in ('cz','depth','active_wires'))
summary={m:{'main_cz':sum(x['cz'] for x in r['compiled'] if x['mode']==m and x['arm'] in arms[:6]),'main_depth':sum(x['depth'] for x in r['compiled'] if x['mode']==m and x['arm'] in arms[:6]),'readout_cz':next(x['cz'] for x in r['standalone'] if x['mode']==m)} for m in modes}
assert summary==r['summary']=={'dense':{'main_cz':1356,'main_depth':4940,'readout_cz':37},'factor3':{'main_cz':1020,'main_depth':3596,'readout_cz':12},'factor_edge':{'main_cz':1032,'main_depth':3636,'readout_cz':8}}
d,e=summary['dense'],summary['factor_edge'];assert r['gates']==[e['main_cz']<=.85*d['main_cz'],e['readout_cz']<=.5*d['readout_cz'],all(x['active_wires']==5 for x in r['compiled'])]==[True,True,True]
print('PASS: original hosted ZIP and inner hashes; CPU byte equality; 51 native rows, 102 trials and QPY roundtrip receipts; all three prospective gates')
