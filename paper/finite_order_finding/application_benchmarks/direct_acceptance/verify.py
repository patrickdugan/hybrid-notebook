#!/usr/bin/env python3
"""Check complete receipt pins and optional independent CPU/native receipts."""
import argparse,base64,gzip,hashlib,json,math
from pathlib import Path
P=Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--fresh',type=Path);p.add_argument('--native',type=Path);a=p.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((P/'direct.py').read_bytes())=='d528bdf9e220daacee7dfda2c47cdb4219741d05b9123d2780652cfd69ef5355'
assert sha((P/'native.py').read_bytes())=='1a271fbbc06b248d397c70bec2a47b5248004b061d26a297047376ff5d75359e'
b=gzip.decompress(base64.b64decode((P/'receipt.json.gz.b64').read_bytes()))
assert sha(b)=='31b40b8063a02ecdef8b9d0a7860afd6840bcab8902ad43a953f6a56ef5414d0'
r=json.loads(b);s=r['statistics'];q=r['sector'];assert not r['hardware_ready'] and not s['hardware_ready'] and not q['hardware_ready']
assert s['threshold_and_bruteforce_checks']==326592 and s['maximum_bruteforce_error']<1e-11
assert s['archive_counts']=={'block2':[296,284],'block3':[285,275],'coherent4':[345,327],'recycle1':[238,227]}
assert s['archive_feedback']==[1008,952,1009,955] and not any(s['retrospective_primary_sensitivity'].values())
assert len(s['power'])==156 and len(s['allocations'])==75 and len(q['templates'])==8 and len(q['records'])==96
assert q['unitary_basis_checks']==576 and q['probability_checks']==2112 and q['maximum_error']<1e-12
assert sorted((x['width'],x['encoded'],x['n']) for x in q['templates'] if x['arm']=='uncorrected')==[(2,False,5),(2,True,4),(4,False,7),(4,True,6)]
for name,key in [('ni_boundary','primary'),('floor_boundary','primary'),('harm','primary'),('no_efficacy','rescue'),('equivalence_boundary','substitution')]:assert max(x[key] for x in s['power'] if x['scenario']==name and x['method']!='legacy7')<=.05+1e-12
if a.fresh:
    z=json.loads(a.fresh.read_text());stats=[0,0.]
    def same(u,v):
        if isinstance(u,float):assert isinstance(v,(float,int));e=abs(u-v);assert e<=1e-10,(u,v);stats[0]+=1;stats[1]=max(stats[1],e)
        elif isinstance(u,dict):assert u.keys()==v.keys();[same(u[k],v[k]) for k in u]
        elif isinstance(u,list):assert len(u)==len(v);[same(x,y) for x,y in zip(u,v)]
        else:assert u==v,(u,v)
    same(r,z);print('fresh replay',stats,'byte_identical',sha(a.fresh.read_bytes())==sha(b))
if a.native:
    n=json.loads(a.native.read_text());assert not n['hardware_ready'] and not n['failures'] and n['qiskit']=='2.6.2'
    assert len(n['compiled'])==16 and len(n['isolated'])==8 and n['qpy_roundtrips']==48 and n['matrix_and_probability_checks']==4608 and n['maximum_error']<1e-9
    by={(x['width'],x['arm'],x['bind'],x['encoded']):x for x in n['compiled']};assert len(by)==16
    for x in n['compiled']+n['isolated']:
        assert len(x['trials'])==2 and sorted(t['seed'] for t in x['trials'])==[431240,431241]
        best=min(x['trials'],key=lambda t:(t['cz'],sum(t['operations_worst_path'].values()),t['seed']))
        assert all(x[k]==best[k] for k in ('cz','depth','active_wires')) and x['selected_seed']==best['seed']
    g=[all(x['active_wires']==x['n'] for x in n['compiled']),all(x['active_wires']==4 for x in n['compiled'] if x['encoded'] and x['width']==2),all(x['cz']<=by[x['width'],x['arm'],x['bind'],False]['cz'] for x in n['compiled'] if x['encoded'])]
    assert g==n['gates'];print('native gates',g)
print('PASS: frozen source and complete receipt hashes, exact gate/width ledgers, negative controls and replay comparison')
