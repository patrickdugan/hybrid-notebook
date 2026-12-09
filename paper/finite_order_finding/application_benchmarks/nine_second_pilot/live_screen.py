#!/usr/bin/env python3
"""Read-only configured-account screen, plus offline physical embedding. No job submission."""
import argparse, importlib.util, json, math
from pathlib import Path
from datetime import datetime, timezone
import pilot as P

def embed(packet, out, backend_width):
    from qiskit import QuantumCircuit, qpy
    from qiskit.circuit import Clbit
    m=json.loads((packet/'manifest.json').read_text());f=packet/'historical-local.qpy'
    P.require(P.sha(f.read_bytes())==m['qpy_sha256'],'local QPY digest')
    # The planned roster is immutable, except for the compilation receipt fields.
    p=json.loads(json.dumps(P.plan()));P.require(all(m[k]==v for k,v in p.items() if k not in ('rows',)),'plan mismatch')
    P.require(len(m['rows'])==len(p['rows']),'row count')
    for x,y in zip(m['rows'],p['rows']):P.require(all(x[k]==v for k,v in y.items()),'row contract')
    with f.open('rb') as h:local=qpy.load(h)
    P.require(len(local)==16 and backend_width>max(P.SITES),'backend width or roster')
    def signature(c, qm, cm):
        result=[]
        for a in c.data:
            o=a.operation;qs=[qm[c.find_bit(x).index] for x in a.qubits];cs=[cm[c.find_bit(x).index] for x in a.clbits]
            if o.name=='if_else':
                b,v=o.condition;P.require(isinstance(b,Clbit) and int(v)==1 and len(o.blocks)==1,'unsupported branch')
                body=o.blocks[0];result.append((o.name,qs,cs,cm[c.find_bit(b).index],int(v),signature(body,qs,cs)))
            else:result.append((o.name,qs,cs,[str(t) for t in o.params]))
        return (str(c.global_phase),result)
    physical=[]
    for c,row in zip(local,m['rows']):
        layout=row['physical_layout'];P.require(c.name==row['id'] and len(layout)==c.num_qubits and c.num_clbits==4,'local circuit contract')
        q=QuantumCircuit(backend_width,4,name=c.name);q.compose(c,qubits=layout,clbits=list(range(4)),inplace=True)
        a=signature(c,layout,list(range(4)));b=signature(q,list(range(backend_width)),list(range(4)))
        P.require(a==b,'physical embedding changed recursive sequence '+c.name)
        physical.append(q)
    out.mkdir(parents=True,exist_ok=False);f=out/'physical.qpy'
    with f.open('wb') as h:qpy.dump(physical,h)
    with f.open('rb') as h:loaded=qpy.load(h)
    P.require(loaded==physical,'physical QPY roundtrip')
    receipt={'schema':'hybrid-shor-pilot-01-physical-embedding-v1','manifest_sha256':P.sha((packet/'manifest.json').read_bytes()),'physical_qpy_sha256':P.sha(f.read_bytes()),'backend_width':backend_width,'recursive_sequences_verified':len(physical),'hardware_ready':False}
    P.write(out/'embedding.json',receipt);return receipt

def read_live():
    r={'schema':'hybrid-shor-pilot-01-readonly-v1','checked_at_utc':datetime.now(timezone.utc).isoformat(),'status':'HOLD_DEVICE','live_balance_verified':False,'hardware_ready':False,'submission_attempts':0,'qpu_seconds_spent':0}
    missing=[m for m in ('qiskit','qiskit_ibm_runtime') if importlib.util.find_spec(m) is None]
    if missing:r['blocker']='Missing SDK modules: '+', '.join(missing);return r
    try:
        from qiskit_ibm_runtime import QiskitRuntimeService, __version__ as rv
        from qiskit import __version__ as qv
        s=QiskitRuntimeService();u=s.usage();remaining=u['usage_remaining_seconds'];b=s.backend('ibm_fez');c=b.configuration();status=b.status()
        screen=P.screen(P.plan(),remaining,c.default_rep_delay)
        r.update(live_balance_verified=True,live_balance_s=remaining,backend='ibm_fez',operational=bool(status.operational),backend_width=b.num_qubits,dt_s=b.dt,default_rep_delay_s=c.default_rep_delay,max_shots=c.max_shots,max_experiments=c.max_experiments,qiskit=qv,runtime=rv,required_instructions_advertised={'rz','sx','x','cz','measure','reset','if_else'}<=set(c.supported_instructions),screen=screen)
        r['blocker']='Physical ISA/fault validation, current schedule and complete charge bound, mixed-shot wire verification and explicit cap approval remain required.'
    except Exception as e:r['blocker']='Read-only query incomplete: '+type(e).__name__
    return r

if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);sub=a.add_subparsers(dest='cmd',required=True)
    x=sub.add_parser('embed');x.add_argument('--packet',type=Path,required=True);x.add_argument('--out',type=Path,required=True);x.add_argument('--backend-width',type=int,required=True)
    x=sub.add_parser('live');x.add_argument('--out',type=Path,required=True)
    z=a.parse_args()
    if z.cmd=='embed':print(json.dumps(embed(z.packet,z.out,z.backend_width),sort_keys=True))
    else:r=read_live();P.write(z.out,r);print(json.dumps(r,sort_keys=True))
