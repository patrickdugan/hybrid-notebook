#!/usr/bin/env python3
"""Verify archived summary and the complete replay receipt when supplied."""
import argparse,base64,gzip,hashlib,json
from pathlib import Path
from itertools import product
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((p/'calibrate.py').read_bytes())=='43561e7869843a31bcf48eeb15b6cd9785c97a3b321868f18c3c4a3a8003212e'
raw=gzip.decompress(base64.b64decode((p/'summary.json.gz.b64').read_bytes()))
assert sha(raw)=='6324185366e31fe74e6407fda8058abc4338776f05e1e7bd86721c958c23678a'
x=json.loads(raw);rows=x['summary'];assert not x['hardware_ready']
assert x['record_count']==53760 and len(rows)==420 and x['trials']==128 and x['oracle_equalities']==384
assert len(x['groups'])==12 and x['max_solve_residual']<1e-10
assert x['gates']==dict(affordable_joint_certificate=False,joint_bias_improvement=True,lumpable_group_rmse=True,stationary_validation_coverage=True)
key=lambda r:(r['scenario'],r['train_per_label'],r['val_per_label'],r['app_per_arm'],r['method'])
assert {key(r) for r in rows}=={(s,*b,n,m) for s,b,n,m in product(x['scenarios'],x['budgets'],x['app_shots'],x['methods'])}
assert all(r['trials']==r['validation_cover']==128 and r['calibration_shots']==32*(r['train_per_label']+r['val_per_label']) and r['application_shots']==4*r['app_per_arm'] for r in rows)
assert all(r['joint_gate']==0 for r in rows if r['scenario']=='joint')
assert all(r['test_cover']==0 for r in rows if r['scenario']=='stale_drift' and r['val_per_label']==131072)
parser=argparse.ArgumentParser();parser.add_argument('--receipt',type=Path);args=parser.parse_args()
if args.receipt:
    b=args.receipt.read_bytes()
    if args.receipt.suffix=='.gz':b=gzip.decompress(b)
    assert len(b)==x['complete_receipt_bytes'] and sha(b)==x['complete_receipt_sha256']
    v=json.loads(b);a=v.pop('records');assert len(a)==53760
    assert len({(*key(r),r['trial']) for r in a})==len(a)
    assert v=={k:j for k,j in x.items() if k not in ('complete_receipt_sha256','complete_receipt_bytes','record_count')}
print('PASS: source and summary pins, 420 condition summaries, 53,760 record roster and frozen 3/4 gate vector'+('; complete receipt SHA256 and exact roster verified' if args.receipt else '; raw receipt reproducible via calibrate.py'))
