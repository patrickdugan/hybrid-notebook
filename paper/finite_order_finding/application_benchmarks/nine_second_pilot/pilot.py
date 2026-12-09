#!/usr/bin/env python3
"""Public N=7 finite-width exploratory pilot. Offline only; no job submission."""
import argparse, base64, collections, hashlib, io, json, math, sys, zipfile
from pathlib import Path
P = Path(__file__).resolve().parent
SITES = (136,123,143,142,144,145,146)
ACCEPT = (5,6,10,11)
ARCHIVE = '69e126d9b9e951a9e0d33ac3b7c67a37cd291caefd7302f6906d455d63316e1c'
DESIGNS = ((7,4,False),(6,4,True),(5,2,False),(4,2,True))
ORDER = ('a7','b6_0','a4','b5_3','p4_1','b7_3','p5_2','a6',
         'b4_0','b7_0','p5_1','b6_3','a5','b4_3','p4_2','b5_0')
PROPOSED_CAP = 8
PROPOSED_RESERVE = 1

def require(ok, message):
    if not ok: raise ValueError(message)

def sha(b): return hashlib.sha256(b).hexdigest()
def write(p, obj): p.write_text(json.dumps(obj, sort_keys=True, indent=2, allow_nan=False)+'\n')
def archive():
    raw=base64.b64decode((P.parent/'mapped_controls'/'hosted.zip.b64').read_bytes(),validate=True)
    require(sha(raw)==ARCHIVE,'parent archive digest')
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        n=json.loads(z.read('mapped-native.json'))
    require(n['qiskit']=='2.6.2' and len(n['algorithms'])==4 and len(n['controls'])==16,'parent roster')
    return n

def selected(x):
    t=min(x['trials'],key=lambda y:(y['cz'],sum(y['operations_worst_path'].values()),y['seed']))
    require(t['seed']==x['selected_seed'],'parent seed selection');return t

def ideal():
    # Independent finite Fourier sum for known public input |1>.
    import cmath
    labels=[pow(2,k,7) for k in range(16)]
    return [sum(abs(sum(cmath.exp(-2j*math.pi*k*y/16) for k in range(16) if labels[k]==v))**2 for v in set(labels))/256 for y in range(16)]

def plan():
    n=archive();rows={};by={(x['width'],x['encoded']):x for x in n['algorithms']}
    for size,w,e in DESIGNS:
        x=by[w,e];t=selected(x)
        require(x['n']==size and t['active_wires']==size,'algorithm width')
        rows['a'+str(size)]={'id':'a'+str(size),'kind':'algorithm','design':size,'width':w,'encoded':e,'shots':1024,'seed':t['seed'],'cz':t['cz'],'depth':t['depth'],'measurement_map':t['measurement_map'],'reset_sites':t['reset_sites'],'branches':t['branches']}
        for cmd in (0,3):
            c=next(c for c in n['controls'] if (c['width'],c['encoded'],c['kind'],c['cmd'])==(w,e,'endpoint' if w==4 else 'copy',cmd))
            key=f'b{size}_{cmd}';rows[key]={'id':key,'kind':'basic','design':size,'shots':256,'seed':c['selected_seed'],'cmd':cmd,'expected_word':c['expected_word'],'ops':c['ops']}
        if w==2:
            for cmd in (1,2):
                key=f'p{size}_{cmd}';rows[key]={'id':key,'kind':'mixed_phase','design':size,'shots':256,'seed':431240,'cmd':cmd,'expected_word':cmd}
    require(set(rows)==set(ORDER) and len(rows)==16,'fixed roster')
    rows=[rows[k] for k in ORDER];total=sum(x['shots'] for x in rows);require(total==7168,'shot total')
    return {'schema':'hybrid-shor-pilot-01-v1','purpose':'exploratory raw performance of public N7 a2 Q16; no confirmatory decision or new hardware authorization','parent_archive_sha256':ARCHIVE,'scope':'offline preparation only','physical_site_order':SITES,'accept_bins':ACCEPT,'ideal_distribution':ideal(),'proposed_cap_s':PROPOSED_CAP,'proposed_reserve_s':PROPOSED_RESERVE,'user_reported_remaining_s':9,'live_balance_verified':False,'hardware_ready':False,'shots_total':total,'serial_delay_only_s_at_250us':(total-len(rows))*.00025,'rows':rows}

def screen(p, remaining, delay):
    require(type(remaining) in (int,float) and math.isfinite(remaining) and remaining>=0,'invalid balance')
    require(type(delay) in (int,float) and math.isfinite(delay) and delay>=0,'invalid delay')
    budget=min(remaining,9)-p['proposed_reserve_s']
    estimate=(p['shots_total']-len(p['rows']))*delay
    return {'live_balance_input_s':remaining,'delay_input_s':delay,'proposed_cap_s':p['proposed_cap_s'],'cap_within_budget':p['proposed_cap_s']<=budget,'serial_delay_only_s':estimate,'delay_only_within_cap':estimate<p['proposed_cap_s'],'hardware_ready':False,'status':'HOLD_DEVICE','reason':'Input-only arithmetic; actual ISA, context/schedule, serialized mixed-shot job, conservative charge cap and explicit authorization required.'}

def load_counts(path):
    def unique(pairs):
        d={}
        for k,v in pairs:
            require(k not in d,'duplicate JSON key');d[k]=v
        return d
    return json.loads(path.read_text(),object_pairs_hook=unique)

def analyze(counts):
    return analyze_plan(counts, plan())

def analyze_plan(counts, p):
    require(isinstance(counts,dict) and set(counts)==set(ORDER),'missing/extra PUBs')
    result={};alpha=.05;family=len(ORDER);ideal_p=p['ideal_distribution']
    for row in p['rows']:
        key=row['id'];d=counts[key];require(isinstance(d,dict),'count map')
        a=[0]*16
        for bit,k in d.items():
            require(isinstance(bit,str) and len(bit)==4 and set(bit)<=set('01'),'exact 4-bit count labels required')
            require(type(k) is int and k>=0,'invalid count');a[int(bit,2)]=k
        n=row['shots'];require(sum(a)==n,'all-shot denominator mismatch '+key)
        s=sum(a[i] for i in ACCEPT) if row['kind']=='algorithm' else a[row['expected_word']]
        v=s/n;h=math.sqrt(math.log(2*family/alpha)/(2*n))
        result[key]={'counts':a,'shots':n,'success_count':s,'raw_rate':v,'simultaneous_95_interval':[max(0,v-h),min(1,v+h)]}
        if row['kind']=='algorithm':result[key]['tv_to_ideal']=sum(abs(a[i]/n-ideal_p[i]) for i in range(16))/2
    pairs={}
    for a,b in [('a5','a7'),('a4','a7'),('a6','a7'),('a4','a5'),('a4','a6'),('a5','a6')]:
        x,y=result[a],result[b];L,H=x['simultaneous_95_interval'];l,h=y['simultaneous_95_interval']
        pairs[a+'-'+b]={'difference':x['raw_rate']-y['raw_rate'],'simultaneous_rectangle_interval':[L-h,H-l]}
    return {'schema':'hybrid-shor-pilot-01-analysis-v1','scope':'exploratory observed performance; Hoeffding+Bonferroni across all 16 rates conditional on independent bounded shots; pair intervals derived from rectangles','rows':result,'contrasts':pairs,'controls_below_90_percent':[k for k in ORDER if not k.startswith('a') and result[k]['raw_rate']<.9],'confirmatory_claim':False}

def selftest():
    p=plan();require(abs(sum(p['ideal_distribution'])-1)<1e-12,'ideal mass')
    require(abs(sum(p['ideal_distribution'][i] for i in ACCEPT)-.5767677536661794)<1e-12,'ideal acceptance')
    require(screen(p,9,.00025)['cap_within_budget'] and not screen(p,8,.00025)['cap_within_budget'],'reserve screen')
    require(not screen(p,9,.002)['delay_only_within_cap'],'delay screen')
    fixture={r['id']:{format(5 if r['kind']=='algorithm' else r['expected_word'],'04b'):r['shots']} for r in p['rows']}
    a=analyze(fixture);require(all(r['raw_rate']==1 for r in a['rows'].values()) and not a['confirmatory_claim'],'analysis fixture')
    import copy
    for mutate in (lambda x:x.pop('a7'),lambda x:x['a7'].update({'101':1}),lambda x:x['a7'].update({'0101':1023}),lambda x:x['a7'].update({'0101':True}),lambda x:x['a7'].update({'1111':-1})):
        bad=copy.deepcopy(fixture);mutate(bad)
        try:analyze(bad)
        except ValueError:continue
        raise RuntimeError('malformed counts accepted')
    return {'selftest':'PASS','roster_rows':16,'shots':7168,'malformed_count_rejections':5,'hardware_ready':False,'native_tested_here':False}

def prepare(out):
    """Rebuild pinned selected circuits and add actual operand diagnostics; never connects to IBM."""
    import numpy as np
    from qiskit import QuantumCircuit, transpile, qpy, __version__
    from qiskit.circuit import Clbit
    require(__version__=='2.6.2','Qiskit 2.6.2 required')
    sys.path.insert(0,str(P.parent/'direct_acceptance'));import direct as D
    sys.path.insert(0,str(P.parent/'phase_followup'));import compile_compact as K
    N=K.N;p=plan();algs={};circuits={};ledger={};checks=0;errors=[];faults=[]
    def info(q):
        m={};r=[];br=[]
        for ins in q.data:
            name=ins.operation.name;qs=[q.find_bit(v).index for v in ins.qubits]
            if name=='measure':
                b=q.find_bit(ins.clbits[0]).index;require(b not in m,'duplicate output measurement');m[b]=qs[0]
            elif name=='reset':r+=qs
            elif name=='if_else':
                bit,v=ins.operation.condition;require(isinstance(bit,Clbit) and int(v)==1 and len(ins.operation.blocks)==1,'unexpected branch')
                body=ins.operation.blocks[0];ops=[]
                for o in body.data:
                    ops.append({'name':o.operation.name,'sites':[qs[body.find_bit(t).index] for t in o.qubits],'params':[float(t) for t in o.operation.params]})
                br.append({'bit':q.find_bit(bit).index,'ops':ops})
        require(set(m)==set(range(4)),'four classical bits');return {'map':[m[i] for i in range(4)],'resets':r,'branches':br}
    def compile_one(q,ref,seed):
        nonlocal checks
        t,edges=N.target(q.num_qubits,'nested');native=transpile(q,target=t,initial_layout=list(range(q.num_qubits)),optimization_level=1,seed_transpiler=seed)
        for v in (q,native):
            e=float(np.max(abs(N.distribution(v)-ref)));require(e<1e-9,'ideal distribution mismatch');checks+=len(ref);errors.append(e)
        N.roundtrip(native)
        return native,{**N.native_counts(native,edges),**info(native)}
    for r in p['rows']:
        if r['kind']!='algorithm':continue
        g,n=D.build(r['width'],r['encoded'],'uncorrected');fused,_=K.A.fuse(g)
        q=K.logical({'id':r['id'],'n':n,'c':4},fused,{})
        u,t=compile_one(q,np.array(p['ideal_distribution']),r['seed'])
        require((t['active_wires'],t['cz'],t['depth'],t['map'],t['resets'])==(r['design'],r['cz'],r['depth'],r['measurement_map'],r['reset_sites']),'archived algorithm ledger changed')
        strip=[{'bit':b['bit'],'ops':[{k:v for k,v in o.items() if k!='params'} for o in b['ops']]} for b in t['branches']]
        require(strip==r['branches'],'archived branch operand ledger changed')
        algs[r['design']]=t;circuits[r['id']]=u;ledger[r['id']]=t
    def basic(n,ops):
        q=QuantumCircuit(n,4)
        for op,s,*v in ops:
            if op=='x':q.x(s)
            elif op=='m':q.measure(s,v[0])
            elif op=='reset':q.reset(s)
            elif op=='if_x':
                with q.if_test((q.clbits[v[0]],1)):q.x(s)
            else:raise ValueError('unexpected basic operation')
        return q
    def mixed(n,a,cmd,fault=False):
        q=QuantumCircuit(n,4);m=a['map'];rs=a['resets'];targets=[];terms=[]
        for b in a['branches']:
            for o in b['ops']:
                require(o['name']=='rz' and len(o['sites'])==len(o['params'])==1,'unexpected algorithm conditional')
                s=o['sites'][0];terms.append((b['bit'],s,o['params'][0]))
                if s not in targets:targets.append(s)
        require(len(terms)==4 and len(targets) in (1,2),'unexpected phase roster')
        require(set(targets)&set(m[:2])<=set(rs),'unreset measured target')
        for i,s in enumerate(m[:2]):
            if (cmd>>i)&1:q.x(s)
            q.measure(s,i)
        for s in rs:q.reset(s)
        for s in targets:q.h(s)
        q.barrier()
        for b,s,angle in terms:
            with q.if_test((q.clbits[b^int(fault)],1)):q.rz(angle,s)
            if (cmd>>b)&1:q.rz(-angle,s)
            q.barrier()
        q.barrier()
        for s in targets:q.h(s)
        terminal=targets+[s for s in rs if s not in targets][:2-len(targets)]
        require(len(terminal)==2,'diagnostic output map')
        for i,s in enumerate(terminal):q.measure(s,i+2)
        return q,m[:2]+terminal,rs,terms
    for r in p['rows']:
        if r['kind']=='algorithm':continue
        n=r['design'];a=algs[n]
        if r['kind']=='basic':
            q=basic(n,r['ops']);m=a['map'];rs=[s for op,s,*_ in r['ops'] if op=='reset'];terms=None
        else:
            q,m,rs,terms=mixed(n,a,r['cmd'])
            bad,*_=mixed(n,a,r['cmd'],True);success=float(N.distribution(bad)[r['expected_word']]);require(success<1-1e-9,'mixed-prefix swap invisible');faults.append({'id':r['id'],'fault_success':success})
        u,t=compile_one(q,np.eye(16)[r['expected_word']],r['seed'])
        require(t['map']==m and sorted(t['resets'])==sorted(rs) and t['cz']==0,'control map or CZ changed')
        if terms is not None:
            got=[(b['bit'],o['sites'][0],o['params'][0]) for b in t['branches'] for o in b['ops'] if o['name']=='rz']
            require(len(got)==len(terms) and all(x[:2]==y[:2] and abs(math.remainder(x[2]-y[2],2*math.pi))<1e-12 for x,y in zip(got,terms)),'mixed-phase branch order/angles changed')
        circuits[r['id']]=u;ledger[r['id']]=t
    out.mkdir(parents=True,exist_ok=False);ordered=[]
    for r in p['rows']:
        u=circuits[r['id']];u.name=r['id'];ordered.append(u)
        r['native']=ledger[r['id']];r['physical_layout']=list(SITES[:u.num_qubits]);r['physical_measurements']=[SITES[s] for s in ledger[r['id']]['map']]
    f=out/'historical-local.qpy'
    with f.open('wb') as h:qpy.dump(ordered,h)
    with f.open('rb') as h:reload=qpy.load(h)
    require(reload==ordered,'QPY roundtrip');p.update(qpy_sha256=sha(f.read_bytes()),qiskit=__version__,probability_checks=checks,maximum_error=max(errors),mixed_swap_negatives=faults)
    write(out/'manifest.json',p);print(json.dumps({'prepared':len(ordered),'checks':checks,'max_error':max(errors),'faults':faults,'hardware_ready':False}))

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);s=ap.add_subparsers(dest='cmd',required=True)
    for name in ('plan','selftest','prepare'):
        t=s.add_parser(name);t.add_argument('--out',type=Path,required=True)
    t=s.add_parser('screen');t.add_argument('--remaining',type=float,required=True);t.add_argument('--delay',type=float,required=True);t.add_argument('--out',type=Path,required=True)
    t=s.add_parser('analyze');t.add_argument('--counts',type=Path,required=True);t.add_argument('--out',type=Path,required=True)
    a=ap.parse_args()
    if a.cmd=='prepare':prepare(a.out)
    else:
        obj={'plan':lambda:plan(),'selftest':selftest,'screen':lambda:screen(plan(),a.remaining,a.delay),'analyze':lambda:analyze(load_counts(a.counts))}[a.cmd]();write(a.out,obj);print(json.dumps(obj,sort_keys=True) if a.cmd in ('selftest','screen') else str(a.out))
