#!/usr/bin/env python3
"""Verify immutable hosted compact artifact, exact roster, local audit and leakage receipt."""
import base64, gzip, hashlib, io, json, math, zipfile
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
b=base64.b64decode((p/'compact-native.zip.b64').read_bytes(),validate=True)
assert sha(b)=='8d2627fc0ed37f35d66d767dbe26c1ebe55c0afdaf41b88314e5cf98530ab2dd'
z=zipfile.ZipFile(io.BytesIO(b))
assert set(z.namelist())=={'app-phase-audit.json','app-phase-native.json'}
a=z.read('app-phase-audit.json');n=z.read('app-phase-native.json')
assert sha(a)=='f5c8faebb8acb1e46995c2926f046e1cfc93b6077ccb2d57a2d3ea76c73d3584'
assert sha(n)=='0291638d07403e58e3c20fa7f04b9d9fcb0562a51803b2607af5c01c6c5a43d1'
h=json.loads(a);l=json.loads(gzip.decompress(base64.b64decode((p/'audit.json.b64').read_bytes())))
max_error=0.;float_checks=0
def compare(a,b):
    global max_error,float_checks
    if isinstance(a,dict):
        assert a.keys()==b.keys()
        for k in a:compare(a[k],b[k])
    elif isinstance(a,list):
        assert len(a)==len(b)
        for x,y in zip(a,b):compare(x,y)
    elif isinstance(a,float):
        assert math.isclose(a,b,rel_tol=0.,abs_tol=1e-12)
        max_error=max(max_error,abs(a-b));float_checks+=1
    else:assert a==b
compare(h,l)
n=json.loads(n);assert n['qiskit']=='2.6.2' and not n['failures'] and n['qpy_roundtrips']==360 and n['probability_and_basis_checks']==57088
assert n['maximum_error']<1e-12
ids={x['id'] for x in l['rows']};assert len(ids)==30
roster={(i,b,m) for i in ids for b in (0,1) for m in ('full','fused','local')}
g={}
for r in n['compiled']:
    k=r['id'],r['bind'],r['mode'];assert k in roster and k not in g
    t=r['trials'];assert {v['seed'] for v in t}=={431240,431241} and len(t)==2
    assert all(v['error']<1e-9 and len(v['qpy_sha256'])==64 for v in t)
    b=min(t,key=lambda v:(v['cz'],sum(v['operations_worst_path'].values()),v['seed']))
    assert r['selected_seed']==b['seed'];g[k]=b
assert set(g)==roster
modes=('full','fused','local')
app3={m:sum(t['cz'] for (i,b,x),t in g.items() if i.startswith('app03') and x==m) for m in modes}
app4={m:sum(t['cz'] for (i,b,x),t in g.items() if i in ('app04_coherent','app04_uncorrected') and x==m) for m in modes}
assert app3=={'full':1104,'fused':1104,'local':144} and app4=={'full':1082,'fused':618,'local':618}
gates=[all(g[i,b,'local']['cz']<=g[i,b,'fused']['cz'] for i in ids if i.startswith('app03') for b in (0,1)),app3['local']<=.8*app3['full'],app4['fused']<=.9*app4['full']]
assert n['summary']=={'app03_cz':app3,'app04_base_cz':app4,'gates':gates} and all(gates)
for i,expect in [('app04_coherent',(7,169,489)),('app04_uncorrected',(5,140,452)),('app04_corrected',(5,140,453))]:
    for b in (0,1):
        v=g[i,b,'local'];assert (v['active_wires'],v['cz'],v['depth'])==expect
assert sha((p/'leakage_gate.py').read_bytes())=='3b1df58522f47134f0cffbc87c37c33cc95f9e5b293fdc02697354e419fba2de'
r=json.loads((p/'leakage-receipt.json').read_bytes());assert r['attaining_witness_checks']==162 and r['max_witness_error']<5e-8 and not r['hardware_ready']
assert len(r['angles'])==9 and r['grid_size']==1024
for a in r['angles']:
    assert len(a['rows'])==9
    for b in a['rows']:assert max(b['local_sharp'],b['grid_gauge_sharp'])<=b['universal']+1e-12
    v=next(b for b in a['rows'] if b['leakage_cap']==.05);assert v['grid_gauge_sharp']<=v['local_sharp']+1e-12
assert [x['zero_leak_shots_for_upper_bound'] for x in r['zero_leak_planning']]==[235436,58853,9409,4177]
print('PASS: original hosted ZIP and both inner hashes, 180 matched variants, 360 QPY roundtrips, 57088 probability/basis checks, 3/3 resource gates; local/hosted audit agreement',float_checks,max_error)
print('PASS: phase-specific leakage audit, 162 attaining witnesses, no hardware readiness')
