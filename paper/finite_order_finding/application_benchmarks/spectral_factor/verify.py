#!/usr/bin/env python3
"""Check pinned source/receipt and optional CPU/native replay. No QPU work."""
import argparse,hashlib,json,itertools
from pathlib import Path
P=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text())
def close(a,b):
    if isinstance(a,float) or isinstance(b,float):
        assert abs(a-b)<1e-12,(a,b)
    elif isinstance(a,dict):
        assert set(a)==set(b)
        for k in a:close(a[k],b[k])
    elif isinstance(a,list):
        assert len(a)==len(b)
        for x,y in zip(a,b):close(x,y)
    else:assert a==b,(a,b)
def main():
    p=argparse.ArgumentParser();p.add_argument('--cpu',type=Path);p.add_argument('--native',type=Path);a=p.parse_args()
    for f,h in [('factor_readout.py','963d80dd2081021b0f91148ade8f557ab3ee117488a588c23daa200d1f3836e1'),('receipt.json','676bf67102da6f57936c0d96a4a292c80b8c1afa6664fcbb7be8a8551373eac9')]:assert hashlib.sha256((P/f).read_bytes()).hexdigest()==h,f
    r=read(P/'receipt.json')
    assert r['gl3_sizes']==[168,168] and len(r['all_encoders'])==18
    assert (r['matrix_entry_checks'],r['ensemble_probability_checks'],r['score_leakage_checks'])==(5760,16384,1024)
    assert max(r[k] for k in ('maximum_matrix_error','maximum_probability_error','maximum_score_error'))<1e-12
    assert not r['hardware_ready']
    assert len(r['plans']['factor3']['cx'])==3 and len(r['plans']['factor_edge']['cx'])==5
    if a.cpu:close(r,read(a.cpu))
    print('PASS CPU source, archive, proof checks and optional fresh replay')
    if a.native:
        n=read(a.native);assert not n['hardware_ready'] and not n['failures'] and n['qiskit']=='2.6.2'
        arms=('reference','idle','uncorrected','full','compact','sham','complement_control','coherent_mix_control')
        modes=('dense','factor3','factor_edge')
        assert len(n['compiled'])==48 and {(x['arm'],x['bind'],x['mode']) for x in n['compiled']}==set(itertools.product(arms,range(2),modes))
        assert len(n['standalone'])==3 and {x['mode'] for x in n['standalone']}==set(modes)
        for x in n['compiled']+n['standalone']:
            assert len(x['trials'])==2 and {t['seed'] for t in x['trials']}=={431240,431241}
            assert all(t['error']<1e-9 and len(t['qpy_sha256'])==64 for t in x['trials'])
            b=min(x['trials'],key=lambda t:(t['cz'],sum(t['operations_worst_path'].values()),t['seed']))
            assert x['selected_seed']==b['seed']
            assert all(x[k]==b[k] for k in ('cz','depth','active_wires'))
        assert n['qpy_roundtrips']==102 and n['checks']==5184 and n['maximum_error']<1e-9
        summary={m:{'main_cz':sum(x['cz'] for x in n['compiled'] if x['mode']==m and x['arm'] in arms[:6]),'main_depth':sum(x['depth'] for x in n['compiled'] if x['mode']==m and x['arm'] in arms[:6]),'readout_cz':next(x['cz'] for x in n['standalone'] if x['mode']==m)} for m in modes}
        assert n['summary']==summary
        d,e=summary['dense'],summary['factor_edge']
        gates=[e['main_cz']<=.85*d['main_cz'],e['readout_cz']<=.5*d['readout_cz'],all(x['active_wires']==5 for x in n['compiled'])]
        assert gates==n['gates']
        print('PASS complete native ledger; gates:',gates,summary)
if __name__=='__main__':main()
