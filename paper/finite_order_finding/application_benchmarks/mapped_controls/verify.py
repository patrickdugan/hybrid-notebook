#!/usr/bin/env python3
"""Verify frozen planning receipt, replay, and optional offline compiler ledger."""
import argparse, hashlib, json, math
from pathlib import Path
P=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(P/'controls.py')=='37fad10632fa26fa875801507b0deb7dee7b0ea7aaf9c856fc7f49004c8c2a56'
assert sha(P/'planning.json')=='b2cb51d311f58c5ee5512aa71f9bd9a7b080d3832102504d5776dd755d4f878e'
a=argparse.ArgumentParser();a.add_argument('--fresh',type=Path);a.add_argument('--native',type=Path);args=a.parse_args()
r=json.loads((P/'planning.json').read_text())
assert not r['hardware_ready'] and not r['live_balance_verified']
assert r['checks']['analytic_control_cases']==2352 and r['checks']['mixed_prefix_fault_cases']==576
assert r['checks']['minimum_fault_detection_probability']>.17
assert len(r['roster'])==14 and not any(t['serial_delay_fits_archived_headroom'] for t in r['roster'])
for t in r['roster']:
    assert t['total_shots']==t['algorithm_shots']+t['control_shots']
    assert t['serial_delay_only_s']==(t['total_shots']-t['pubs'])*250/1e6
if args.fresh:
    x=json.loads(args.fresh.read_text())
    assert abs(x['checks']['minimum_fault_detection_probability']-r['checks']['minimum_fault_detection_probability'])<1e-12
    x['checks']['minimum_fault_detection_probability']=r['checks']['minimum_fault_detection_probability']
    assert x==r
    print('fresh planning byte-identical',sha(args.fresh)==sha(P/'planning.json'))
if args.native:
    n=json.loads(args.native.read_text())
    assert n['qiskit']=='2.6.2' and not n['hardware_ready']
    assert len(n['algorithms'])==4 and len(n['controls'])==16 and len(n['fault_controls'])==8
    assert n['qpy_roundtrips']==40 and n['matrix_probability_checks']==960 and n['maximum_error']<1e-9
    by={(x['width'],x['encoded']):x for x in n['algorithms']}
    assert {k:v['cz'] for k,v in by.items()}=={(4,False):169,(4,True):129,(2,False):140,(2,True):103}
    sites=(136,123,143,142,144,145,146)
    def sel(x):
        assert len(x['trials'])==2 and sorted(t['seed'] for t in x['trials'])==[431240,431241]
        y=min(x['trials'],key=lambda t:(t['cz'],sum(t['operations_worst_path'].values()),t['seed']))
        assert y['seed']==x['selected_seed']
        assert [sites[i] for i in y['measurement_map']]==x['physical_measurement_sites']
        return y
    for x in n['algorithms']: assert sel(x)['active_wires']==x['n']
    keys=set()
    for x in n['controls']:
        k=(x['width'],x['encoded']);keys.add((*k,x['kind'],x['cmd']))
        y=sel(x);m=sel(by[k])['measurement_map']
        assert y['cz']==0 and y['measurement_map']==m
        for t in x['trials']:
            assert t['measurement_map']==m and sorted(t['reset_sites'])==sorted(m[2:] if k[0]==2 else [])
        assert x['expected_word']==(15 if x['cmd'] else 0) if x['kind']=='endpoint' else x['expected_word']==(5*x['cmd'] if x['kind']=='copy' else x['cmd'])
    assert len(keys)==16 and all(x['fault_success']<1-1e-9 for x in n['fault_controls'])
    print('PASS: 4 algorithms, 16 mapped controls, 8 swapped-broadcast negatives, 40 compilation trials')
print('PASS: frozen source, planning receipt and replay')
