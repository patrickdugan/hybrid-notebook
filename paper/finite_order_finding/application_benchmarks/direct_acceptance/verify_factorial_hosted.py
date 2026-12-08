#!/usr/bin/env python3
"""Verify the original hosted artifact and frozen conditional planning receipt."""
import argparse,base64,hashlib,io,json,zipfile
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((P/'factorial_plan.py').read_bytes())=='e723efb71b3b0ca72b095eb4d7605c8ecdead50bc05e10065cb6db733b9c4682'
b=base64.b64decode((P/'original-native.zip.b64').read_bytes(),validate=False)
assert sha(b)=='87c0cbe33449005c2c3873a2a70a6f3109862c6c0d50a7f73288b45306405867'
z=zipfile.ZipFile(io.BytesIO(b)); assert set(z.namelist())=={'direct-acceptance.json','direct-native.json'}
assert sha(z.read('direct-acceptance.json'))=='31b40b8063a02ecdef8b9d0a7860afd6840bcab8902ad43a953f6a56ef5414d0'
n=z.read('direct-native.json');assert sha(n)=='4efe600556c121786b9c80d7b218a8dd8ee2cc0591df7aaad5d37d7a0f9bcbc0'

def native(a,old=False):
    assert not a['hardware_ready'] and not a['failures']
    if old:assert 'qiskit' not in a # preserve original failed metadata contract verbatim
    else:assert a['qiskit']=='2.6.2'
    assert len(a['compiled'])==16 and len(a['isolated'])==8 and a['qpy_roundtrips']==48 and a['matrix_and_probability_checks']==4608 and a['maximum_error']<1e-9
    by={(x['width'],x['arm'],x['bind'],x['encoded']):x for x in a['compiled']};assert len(by)==16
    assert {(x['encoded'],x['power']) for x in a['isolated']}=={(v,i) for v in (False,True) for i in range(4)}
    for x in a['compiled']+a['isolated']:
        assert sorted(t['seed'] for t in x['trials'])==[431240,431241]
        best=min(x['trials'],key=lambda t:(t['cz'],sum(t['operations_worst_path'].values()),t['seed']))
        assert all(x[k]==best[k] for k in ('cz','depth','active_wires')) and x['selected_seed']==best['seed']
        assert all(t['error']<1e-9 and len(t['qpy_sha256'])==64 for t in x['trials'])
    g=[all(x['active_wires']==x['n'] for x in a['compiled']),all(x['active_wires']==4 for x in a['compiled'] if x['encoded'] and x['width']==2),all(x['cz']<=by[x['width'],x['arm'],x['bind'],False]['cz'] for x in a['compiled'] if x['encoded'])]
    assert g==a['gates']==[True,True,True]
    return by
old=native(json.loads(n),True)
assert [(old[w,'uncorrected',0,e]['cz'],old[w,'uncorrected',0,e]['depth'],old[w,'uncorrected',0,e]['active_wires']) for w,e in ((4,False),(4,True),(2,False),(2,True))]==[(169,489,7),(129,430,6),(140,452,5),(103,373,4)]
f=(P/'factorial-receipt.json').read_bytes();assert sha(f)=='322a13144f772e6b50696f6b6f8063f8beedc3480b284711f327ed2a925a08bd'
r=json.loads(f);assert not r['hardware_ready'] and r['brute_gate_checks']==79137 and r['maximum_brute_error']<1e-12 and len(r['records'])==63
keys={(x['scenario'],x['shots_per_arm']) for x in r['records']};assert len(keys)==63
for x in r['records']:
    assert 0<=x['incremental_4v5']<=x['extension_4v7']+1e-12<=x['primary_5v7']+2e-12<=1+3e-12
    assert x['total_proposed_shots']==4*x['shots_per_arm']+16384
    if x['scenario']=='five_vs_seven_boundary':assert x['primary_5v7']<=.05+1e-12
    if x['scenario'] in ('four_vs_seven_boundary','four_floor_boundary','four_harm'):assert x['extension_4v7']<=.05+1e-12
    if x['scenario']=='four_vs_five_boundary':assert x['incremental_4v5']<=.05+1e-12
p=argparse.ArgumentParser();p.add_argument('--native',type=Path);p.add_argument('--fresh',type=Path);a=p.parse_args()
if a.native:
    new=native(json.loads(a.native.read_text()))
    # Timing and QPY serialization hashes may change; require matched native resources.
    for k,x in old.items():
        assert all(x[i]==new[k][i] for i in ('cz','depth','active_wires')),(k,x,new[k])
if a.fresh:
    x=json.loads(a.fresh.read_text());assert x.keys()==r.keys()
    def same(u,v):
        if isinstance(u,float):assert abs(u-v)<1e-10,(u,v)
        elif isinstance(u,dict):assert u.keys()==v.keys();[same(u[k],v[k]) for k in u]
        elif isinstance(u,list):assert len(u)==len(v);[same(x,y) for x,y in zip(u,v)]
        else:assert u==v,(u,v)
    same(r,x)
print('PASS: original ZIP and inner byte hashes, full native selection/width ledger, 63 factorial records and null gates; optional corrected replay verified when supplied')
