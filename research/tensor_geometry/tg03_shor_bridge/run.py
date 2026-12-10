#!/usr/bin/env python3
"""Generate or verify the TGB-03 CPU bridge from tensor codecs to Shor tasks."""
import argparse
from fractions import Fraction
import json
import math
from pathlib import Path
import platform
import time

import numpy as np
import sympy

import bounds
import elliptic_cpu
import period_cpu
import phase_compiler

BASE='f47641c28bd9d7b591f8bb12f8bd7cc34c48f904'


def json_bytes(value):
    return (json.dumps(value,indent=2,sort_keys=True,allow_nan=False)+'\n').encode()


def compute():
    exact=bounds.run_study()
    elliptic=elliptic_cpu.run_study()
    period=period_cpu.run_study()
    compiler=phase_compiler.run_study()
    integration=0
    for case in elliptic['cases']:
        labels=[value&1 for value in case['public_point_hash_encoding']]
        row=case['fixed_affine_sign_hash']
        assert bounds.phase_hash_success(labels)==Fraction(*row['phase_hash_recovery_exact'])
        assert bounds.hashed_oracle_success(labels)==Fraction(*row['value_hash_recovery_exact'])
        integration+=2
    for case in compiler['cases']:
        source=next(x for x in elliptic['cases'] if x['curve']['group_order']==case['curve']['group_order'])
        assert case['phase_recovery_exact']==source['fixed_affine_sign_hash']['phase_hash_recovery_exact']
        assert case['setup_contains_classical_discrete_log_lookup']
        assert not case['polynomial_scale_construction_established']
        integration+=3
    rank7=next(x for x in elliptic['cases'] if x['curve']['group_order']==7)
    row=next(x for x in rank7['channel_results'] if x['name']=='character_partition_k3')
    assert row['actual_classical_outcomes']==bounds.minimum_relation_outcomes(7,3)
    assert abs(row['verified_ratio_recovery']-6/7)<3e-10
    integration+=2
    summary={'study':'TGB-03 tensor compression applied to Shor tasks','base_commit':BASE,'qpu_seconds':0,
        'exact_bound_checks':exact['checks'],'elliptic_checks':elliptic['checks'],
        'elliptic_curves':elliptic['curves'],'elliptic_private_key_fixtures':elliptic['nonzero_private_key_fixtures'],
        'elliptic_channel_key_cases':elliptic['channel_key_cases'],'elliptic_hash_key_cases':elliptic['hash_key_cases'],
        'factoring_cases':period['case_count'],'factoring_mid_oracle_cuts':period['mid_oracle_cuts'],
        'factoring_channel_arms':period['mid_oracle_channel_arms'],'factoring_hash_masks':period['hash_masks_evaluated'],
        'compiled_toy_phase_oracles':compiler['compiled_public_oracles'],'compiler_checks':compiler['checks'],
        'independent_integration_checks':integration,
        'maximum_elliptic_formula_residual':elliptic['maximum_formula_residual'],
        'maximum_compiler_residual':compiler['maximum_numeric_residual'],
        'q7_channel_comparison':rank7['channel_results'],
        'q19_fixed_phase_hash_recovery_exact':[360,361],
        'general_n_peak_qubit_reduction_from_this_study':'unestablished; direct low-workspace oracle arithmetic remains required',
        'toy_compiler_preprocessing':'per-public-key exponential truth table; full group enumeration exposes a classical discrete-log lookup',
        'resource_scope':'Boundary memory, output registers, full live inputs, native gates and arithmetic workspace are separate ledger entries.'}
    return {'bounds.json':exact,'elliptic.json':elliptic,'period.json':period,
            'phase_compiler.json':compiler,'summary.json':summary}


def compare(left,right,path='root'):
    if isinstance(left,dict):
        assert isinstance(right,dict) and left.keys()==right.keys(),path
        for key in left:compare(left[key],right[key],path+'/'+key)
    elif isinstance(left,list):
        assert isinstance(right,(list,tuple)) and len(left)==len(right),path
        for i,(a,b) in enumerate(zip(left,right)):compare(a,b,path+'/'+str(i))
    elif isinstance(left,float):
        assert isinstance(right,(float,int)) and math.isclose(left,right,abs_tol=2e-10,rel_tol=2e-8),(path,left,right)
    else:assert left==right,(path,left,right)


def main():
    parser=argparse.ArgumentParser();group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--out',type=Path);group.add_argument('--verify',type=Path)
    args=parser.parse_args();start=time.perf_counter();receipts=compute()
    if args.out:
        args.out.mkdir(exist_ok=True,parents=True)
        for name,value in receipts.items():(args.out/name).write_bytes(json_bytes(value))
        (args.out/'environment.json').write_bytes(json_bytes({'python':platform.python_version(),
            'numpy':np.__version__,'sympy':sympy.__version__,'machine':platform.machine(),
            'elapsed_seconds':time.perf_counter()-start,'timing_scope':'one CPU receipt generation; excludes other tests and replays'}))
    else:
        for name,value in receipts.items():compare(json.loads((args.verify/name).read_text()),value,name)
    summary=receipts['summary.json']
    print(json.dumps({'status':'generated' if args.out else 'verified',**{k:v for k,v in summary.items()
        if k not in ('q7_channel_comparison','resource_scope','toy_compiler_preprocessing','general_n_peak_qubit_reduction_from_this_study')}},indent=2))


if __name__=='__main__':main()
