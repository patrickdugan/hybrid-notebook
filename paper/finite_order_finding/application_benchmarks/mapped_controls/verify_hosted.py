#!/usr/bin/env python3
"""Verify immutable hosted archive and compare mapped operand coverage.
No Qiskit, provider account or device calls required.
"""
import base64, hashlib, io, json, zipfile
from pathlib import Path
P=Path(__file__).resolve().parent
SHA='69e126d9b9e951a9e0d33ac3b7c67a37cd291caefd7302f6906d455d63316e1c'
SITES=(136,123,143,142,144,145,146)
sha=lambda b:hashlib.sha256(b).hexdigest()
def selected(x):
    ts=x['trials'];assert sorted(t['seed'] for t in ts)==[431240,431241]
    t=min(ts,key=lambda t:(t['cz'],sum(t['operations_worst_path'].values()),t['seed']))
    assert x['selected_seed']==t['seed']
    assert [SITES[i] for i in t['measurement_map']]==x['physical_measurement_sites']
    return t
def pairs(t):
    return {(r['bit'],SITES[q]) for r in t['branches'] for op in r['ops'] if op['name']=='rz' for q in op['sites']}
def resets(t):return {SITES[q] for q in t['reset_sites']}
def audit():
    raw=base64.b64decode((P/'hosted.zip.b64').read_bytes(),validate=True)
    assert sha(raw)==SHA
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        assert set(z.namelist())=={'mapped-planning.json','mapped-native.json'}
        p=z.read('mapped-planning.json');b=z.read('mapped-native.json')
    assert sha(p)=='b2cb51d311f58c5ee5512aa71f9bd9a7b080d3832102504d5776dd755d4f878e'
    assert p==(P/'planning.json').read_bytes()
    assert sha(b)=='cb98118241a2a09ba61119b5897bfc2c79c73c307e6b1ddbb82569a6fd9b6515'
    n=json.loads(b);assert n['qiskit']=='2.6.2' and not n['hardware_ready']
    assert (n['matrix_probability_checks'],n['qpy_roundtrips'])==(960,40)
    assert n['maximum_error']<1e-9
    by={(a['width'],a['encoded']):a for a in n['algorithms']}
    assert {k:a['cz'] for k,a in by.items()}=={(4,False):169,(4,True):129,(2,False):140,(2,True):103}
    controls={(a['width'],a['encoded'],a['kind'],a['cmd']):a for a in n['controls']}
    assert len(n['controls'])==len(controls)==16
    assert len(n['fault_controls'])==8 and all(x['fault_success']<1-1e-9 for x in n['fault_controls'])
    rows=[]
    for k,a in sorted(by.items()):
        t=selected(a);assert t['active_wires']==a['n']
        roster=[v for key,v in controls.items() if key[:2]==k]
        expect={('endpoint',x) for x in (0,3)} if k[0]==4 else {('copy',x) for x in (0,3)}|{('phase',x) for x in range(4)}
        assert {(v['kind'],v['cmd']) for v in roster}==expect
        phase=set();rs=set()
        for c in roster:
            q=selected(c);assert q['cz']==0 and q['measurement_map']==t['measurement_map']
            assert c['expected_word']==(15 if c['cmd'] else 0) if c['kind']=='endpoint' else c['expected_word']==(5*c['cmd'] if c['kind']=='copy' else c['cmd'])
            for trial in c['trials']:
                assert trial['measurement_map']==t['measurement_map'] and trial['error']<1e-9
                assert sorted(trial['reset_sites'])==sorted(t['measurement_map'][2:] if k[0]==2 else [])
            rs|=resets(q);phase|=pairs(q)
        rows.append({'width':k[0],'encoded':k[1],'active_wires':a['n'],'cz':a['cz'],'depth':a['depth'],'measurement_sites':a['physical_measurement_sites'],'algorithm_reset_sites':sorted(resets(t)),'control_reset_sites':sorted(rs),'missing_reset_sites':sorted(resets(t)-rs),'algorithm_unique_phase_bit_sites':sorted(pairs(t)),'control_unique_phase_bit_sites':sorted(phase),'missing_phase_bit_sites':sorted(pairs(t)-phase),'algorithm_reset_count':len(t['reset_sites']),'algorithm_conditional_count':len(t['branches'])})
    a=next(x for x in rows if x['width']==2 and not x['encoded']);b=next(x for x in rows if x['width']==2 and x['encoded'])
    assert a['missing_reset_sites']==[142] and a['missing_phase_bit_sites']==[(0,144),(1,144)]
    assert not b['missing_reset_sites'] and not b['missing_phase_bit_sites']
    return {'schema':'app04g-hosted-coverage-v1','hosted_zip_sha256':SHA,'planning_byte_identical':True,'matrix_probability_checks':960,'qpy_roundtrips':40,'maximum_error':n['maximum_error'],'rows':rows,'control_scope':'unique (classical bit, physical site) RZ operands and reset sites only; not branch order, angle, intervening work dynamics, timing or physical fault coverage','hardware_ready':False}
if __name__=='__main__':
    print(json.dumps(audit(),sort_keys=True,separators=(',',':')))
