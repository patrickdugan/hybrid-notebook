#!/usr/bin/env python3
"""Offline mapped controls for the public finite four-bit diagnostic, no provider calls."""
import argparse, hashlib, json, math, sys
from pathlib import Path
from itertools import product
P=Path(__file__).resolve().parent
SITES=(136,123,143,142,144,145,146)
DESIGNS=((4,False),(4,True),(2,False),(2,True))
EXPECTED_CZ={(4,False):169,(4,True):129,(2,False):140,(2,True):103}
SEEDS=(431240,431241)

def control_ops(width,measure,kind,cmd,fault=False):
    # Local physical-site indices, one mapped count output per classical bit.
    assert len(measure)==4 and len(set(measure[:width]))==width
    if width==4:
        assert kind=='endpoint' and cmd in (0,3)
        g=[('x',q) for q in measure if cmd]+[('m',q,k) for k,q in enumerate(measure)]
        return g,15 if cmd else 0
    assert width==2 and len(set(measure[2:]))==2
    assert kind in ('copy','phase') and cmd in (0,1,2,3)
    g=[('x',measure[k]) for k in range(2) if (cmd>>k)&1]
    g += [('m',measure[k],k) for k in range(2)]
    g += [('reset',q) for q in measure[2:]]
    for j,q in enumerate(measure[2:]):
        if kind=='copy':
            g += [('if_x',q,j^int(fault))]
        else:
            g += [('h',q)]
            for k in range(2):
                theta=-2*math.pi*2**(j+k)/16
                g += [('if_p',q,k^int(fault),theta)]
                if (cmd>>k)&1:g += [('p',q,-theta)]
            g += [('h',q)]
    g += [('m',q,2+j) for j,q in enumerate(measure[2:])]
    return g,cmd+4*cmd if kind=='copy' else cmd

def pure_checks():
    # Exhaust all ordered two-site prefix/terminal pairs on four abstract sites.
    # Independent classical/analytic deterministic predictions, with a deliberately
    # swapped broadcast on mixed prefixes. Native branch enumeration is separate.
    from itertools import permutations
    count=0;faults=0;min_fault=1.
    for a,b in product(permutations(range(4),2),repeat=2):
        m=a+b
        for cmd,kind in product(range(4),('copy','phase')):
            for fault in (False,True):
                ops,want=control_ops(2,m,kind,cmd,fault)
                assert sum(x[0]=='m' for x in ops)==4 and sum(x[0]=='reset' for x in ops)==2
                if kind=='copy':
                    actual=cmd+4*(int(f'{cmd:02b}'[::-1],2) if fault else cmd)
                    correct=float(actual==want)
                else:
                    residual=[sum(-2*math.pi*2**(j+k)/16*(((cmd>>(k^int(fault)))&1)-((cmd>>k)&1)) for k in range(2)) for j in range(2)]
                    correct=math.prod(math.cos(t/2)**2 for t in residual)
                if fault and cmd in (1,2):assert correct<1-1e-12;faults+=1;min_fault=min(min_fault,1-correct)
                else:assert abs(correct-1)<1e-12
                count+=1
    for m in permutations(range(4)):
        for cmd in (0,3):
            ops,want=control_ops(4,m,'endpoint',cmd);assert want==(15 if cmd else 0) and len(ops)==(8 if cmd else 4);count+=1
    return dict(analytic_control_cases=count,mixed_prefix_fault_cases=faults,minimum_fault_detection_probability=min_fault)

def planning():
    # Archived TG04/TG08 intents both recorded rep_delay=.00025; no current check.
    # Conditional serial within-PUB model, one sequence per PUB. No conversion to billing.
    delay_us=250;available=2;rows=[]
    for n in (512,1024,2048,4096,8192,16384,32768):
        for phase in (False,True):
            pubs=8+16+(16 if phase else 0)
            algorithm=4*n;controls=(pubs-8)*1024;total=algorithm+controls
            ticks=total-pubs
            rows.append(dict(n_per_algorithm=n,phase_controls=phase,algorithm_shots=algorithm,control_shots=controls,pubs=pubs,total_shots=total,serial_delay_only_s=ticks*delay_us/1e6,serial_delay_fits_archived_headroom=ticks*delay_us<=available*1e6))
    assert not any(r['serial_delay_fits_archived_headroom'] for r in rows)
    return {'schema':'app04g-mapped-controls-planning-v1','historical_balance_s':66,'reserve_s':64,'live_balance_verified':False,'rep_delay_us_historical':delay_us,'scope':'serial within-PUB repetition-delay arithmetic only, not a billed-time bound; assumes no subdivision within PUB; excludes gate, measure, reset, feedback, initialization and job overhead','archived_run_metrics':[{'study':'TG04_job1','shots':6144,'device_circuit_seconds':1.684808704,'billed_s':4},{'study':'TG04_job2','shots':6144,'device_circuit_seconds':1.68480896,'billed_s':4},{'study':'TG08','shots':4096,'device_circuit_seconds':1.074951168,'billed_s':3}],'roster':rows,'checks':pure_checks(),'hardware_ready':False}

def native_audit():
    import numpy as np
    from qiskit import QuantumCircuit,transpile,__version__
    from qiskit.circuit import Clbit
    assert __version__=='2.6.2'
    sys.path.insert(0,str(P.parent/'direct_acceptance'));import direct as D
    sys.path.insert(0,str(P.parent/'phase_followup'));import compile_compact as K
    N=K.N;records=[];algorithms=[];negative=[];checks=0;roundtrips=0;maxerr=0.
    def map_native(q):
        measures={};resets=[];branches=[]
        for ins in q.data:
            name=ins.operation.name
            qs=[q.find_bit(x).index for x in ins.qubits]
            if name=='measure':
                c=q.find_bit(ins.clbits[0]).index;assert c not in measures;measures[c]=qs[0]
            if name=='reset':resets.extend(qs)
            if name=='if_else':
                bit,val=ins.operation.condition;assert isinstance(bit,Clbit) and int(val)==1 and len(ins.operation.blocks)==1
                body=ins.operation.blocks[0]
                branches.append({'bit':q.find_bit(bit).index,'ops':[{'name':x.operation.name,'sites':[qs[body.find_bit(y).index] for y in x.qubits]} for x in body.data]})
        assert sorted(measures)==list(range(4))
        return [measures[i] for i in range(4)],resets,branches
    def select(trials):return min(trials,key=lambda x:(x[0]['cz'],sum(x[0]['operations_worst_path'].values()),x[0]['seed']))
    def compile_trials(q,ref,expected_map=None,expected_reset=None):
        nonlocal checks,roundtrips,maxerr
        error=float(np.max(abs(N.distribution(q)-ref)));assert error<1e-10;checks+=len(ref);maxerr=max(maxerr,error)
        target,edges=N.target(q.num_qubits,'nested');ts=[]
        for seed in SEEDS:
            u=transpile(q,target=target,initial_layout=list(range(q.num_qubits)),optimization_level=1,seed_transpiler=seed)
            e=float(np.max(abs(N.distribution(u)-ref)));assert e<1e-9;checks+=len(ref);maxerr=max(maxerr,e)
            m,z,br=map_native(u)
            if expected_map is not None:assert m==expected_map and sorted(z)==sorted(expected_reset)
            ts.append(({'seed':seed,'error':e,**N.native_counts(u,edges),'measurement_map':m,'reset_sites':z,'branches':br,'qpy_sha256':N.roundtrip(u)},u));roundtrips+=1
        return ts
    def make(n,ops):
        q=QuantumCircuit(n,4)
        for g in ops:
            name,s,*rest=g
            if name=='m':q.measure(s,rest[0])
            elif name=='reset':q.reset(s)
            elif name=='x':q.x(s)
            elif name=='h':q.h(s)
            elif name=='p':q.p(rest[0],s)
            elif name in ('if_x','if_p'):
                with q.if_test((q.clbits[rest[0]],1)):
                    if name=='if_x':q.x(s)
                    else:q.p(rest[1],s)
            else:raise ValueError(g)
        return q
    for width,encoded in DESIGNS:
        g,n=D.build(width,encoded,'uncorrected');fused,_=K.A.fuse(g)
        q=K.logical({'id':'algorithm','n':n,'c':4},fused,{})
        ref=D.independent_fourier(1);ts=compile_trials(q,ref);best,u=select(ts)
        assert best['active_wires']==n and best['cz']==EXPECTED_CZ[width,encoded]
        m=best['measurement_map']
        algorithms.append({'width':width,'encoded':encoded,'n':n,'physical_measurement_sites':[SITES[i] for i in m],'selected_seed':best['seed'],'cz':best['cz'],'depth':best['depth'],'trials':[t[0] for t in ts]})
        roster=[('endpoint' if width==4 else 'copy',c) for c in (0,3)]
        if width==2:roster += [('phase',c) for c in range(4)]
        for kind,cmd in roster:
            ops,want=control_ops(width,m,kind,cmd);c=make(n,ops);ref=np.eye(16)[want]
            ct=compile_trials(c,ref,m,m[2:] if width==2 else []);b,v=select(ct)
            # Compare actual mapped sites and allowed native operations; only count
            # wires are used. Work dynamics and actual feedback context are absent.
            assert b['cz']==0
            records.append({'width':width,'encoded':encoded,'n':n,'kind':kind,'cmd':cmd,'expected_word':want,'physical_measurement_sites':[SITES[i] for i in m],'ops':ops,'selected_seed':b['seed'],'trials':[t[0] for t in ct]})
        if width==2:
            for kind,cmd in product(('copy','phase'),(1,2)):
                ops,want=control_ops(width,m,kind,cmd,True);c=make(n,ops);p=N.distribution(c);assert p[want]<1-1e-9
                # Two all-zero/all-one endpoint commands alone cannot expose a swapped broadcast.
                negative.append({'encoded':encoded,'kind':kind,'cmd':cmd,'expected_word':want,'fault_success':float(p[want])})
    assert len(algorithms)==4 and len(records)==16 and len(negative)==8 and roundtrips==40
    return {'schema':'app04g-mapped-controls-native-v1','qiskit':__version__,'scope':'historical topology only; mapped measurement sites, synthetic deterministic controls; no work-state/context equivalence, live scheduling or device','algorithms':algorithms,'controls':records,'fault_controls':negative,'matrix_probability_checks':checks,'qpy_roundtrips':roundtrips,'maximum_error':maxerr,'hardware_ready':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--native',action='store_true');a=p.parse_args();r=native_audit() if a.native else planning();a.out.write_text(json.dumps(r,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n');print(json.dumps({k:v for k,v in r.items() if k not in ('roster','algorithms','controls','fault_controls')},sort_keys=True))
