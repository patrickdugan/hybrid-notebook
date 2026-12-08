#!/usr/bin/env python3
"""Verify byte-pinned archive and optionally replay exact CPU suite on this host."""
import base64, gzip, hashlib, json, subprocess, sys, tempfile
from pathlib import Path
p=Path(__file__).resolve().parent
pins=json.loads((p/'pins.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
for name,h in pins['files'].items():assert sha((p/name).read_bytes())==h,name
z={}
for name,h in pins['receipts'].items():
    # The complete recorded JSON byte stream is retained losslessly.
    b=gzip.decompress(base64.b64decode((p/(name+'.gz.b64')).read_bytes()))
    assert sha(b)==h,name;z[name]=json.loads(b)
    if (p/name).exists():assert sha((p/name).read_bytes())==h,name
x=z['timed.json']; a=z['audit.json']; c=z['circuits.json']; d=z['circuits-audit.json']
assert x['app01']['gates']==[False,False] and x['app06']['gates']==[False,False]
assert a['app01']['exact_count_checks']==25744 and a['app01']['row_coordinate_checks']==3840
assert a['app01']['max_tv_error']<1e-12 and a['app05']['maximum_block_tv']<1e-12
assert a['app05']['basis_checks']==6720 and a['app05']['probability_checks']==1344
assert a['app06']['exact_response_checks']==16992
assert [r['gate'] for r in a['app03']['records']]==[True,False,False,False,False]
assert not a['app04']['hardware_gate']
assert c['scalar_probability_checks']==10212 and len(c['templates'])==102 and c['max_abs_error']<1e-12 and not c['native_compiled']
assert d['supplemental_arithmetic']['identity_elision_basis_checks']==1680
for r in x['app01']['records']:
    for k in ('timing','fourier'):r.pop(k,None)
for k in ('warm_ratio','cold_ratio','gates'):x['app01'].pop(k,None);x['app06'].pop(k,None)
for r in x['app06']['records']:
    for arm in r['arms'].values():
        for k in ('timing','cold_samples_ns','warm_samples_ns'):arm.pop(k,None)
assert x==a
for r in c['supplemental_arithmetic']['records']:r.pop('compile_median_sum_ns',None)
assert c==d
if '--replay' in sys.argv:
    with tempfile.TemporaryDirectory() as t:
        for source,out in [('suite.py','audit.json'),('circuits.py','circuits-audit.json')]:
            target=Path(t)/out
            subprocess.run([sys.executable,str(p/source),'--out',str(target)],check=True)
            assert sha(target.read_bytes())==pins['receipts'][out],out
print('PASS: pinned sources and complete receipts, deterministic timed/audit agreement, four failed classical timing gates, one of five synthetic witness gates, exact logical circuit checks'+(', byte-identical fresh replay' if '--replay' in sys.argv else ''))
