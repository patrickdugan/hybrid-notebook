"""TG-SHOR-08 candidate: offline historical timing audit and native XY circuits."""
import argparse,csv,hashlib,importlib.util,json,math,random
from collections import Counter
from decimal import Decimal
from io import BytesIO,StringIO
from pathlib import Path
from zipfile import ZipFile
import numpy as np
import qiskit
from qiskit import QuantumCircuit,qpy
from qiskit.circuit import Clbit
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS

HERE=Path(__file__).resolve().parent
PARENT=HERE.parent/"tensor_stage07"
SITES=[123,136,143]
ANGLES=(-math.pi/4,-math.pi/2)
SHOTS=256
TARGET_TICKS=1024
HISTORICAL_DT_S=Decimal("4e-9")
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def load(p):return json.loads(p.read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def jhash(x):return sha(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode())
def write(p,x):
    with p.open("x") as f:json.dump(x,f,indent=2,allow_nan=False);f.write("\n")
def module(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    x=importlib.util.module_from_spec(spec);spec.loader.exec_module(x);return x
old=module("tg07_build",PARENT/"build.py")
parent_verify=module("tg07_verify",PARENT/"verify_payload.py")
def pulses(trace):
    return [(branch,op,ch,int(t),int(d),kind) for branch,op,ch,t,d,kind in csv.reader(StringIO(trace["timing"]))]
def historical_audit():
    gate=load(PARENT/"live_fez_gate/live-gate-receipt.json")
    ex=load(PARENT/"hardware_execution/execution-summary.json")
    schedules=load(PARENT/"hardware_execution/scheduler-timing.json")
    ordering=load(PARENT/"hardware_execution/scheduler-ordering.json")
    ck(gate["calibration_last_update"]==ex["calibration_timestamp"],"calibration provenance")
    ck("delay" in gate["live_backend_configuration"]["supported_instructions"],"historical delay advertisement")
    calibration={(x["instruction"],tuple(x["physical_qubits"])):Decimal(str(x["duration_s"])) for x in gate["selected_calibration"]}
    evidence=[];gaps={}
    def compare(name,op,q,ticks):
        expected=calibration[(op,(q,))]
        ck(ticks>0 and expected==HISTORICAL_DT_S*ticks,"historical tick cross-check "+str((name,op,q,ticks)))
        evidence.append({"pub":name,"operation":op,"site":q,"ticks":ticks,"calibrated_s":float(expected)})
    for name,trace in schedules.items():
        ps=pulses(trace);w=[]
        for q in SITES:
            ch=f"Qubit {q}"
            for _,op,c,t,d,kind in ps:
                if c==ch and kind=="play" and op in (f"sx_{q}",f"x_{q}"):
                    compare(name,op.split("_")[0],q,d)
                    if op=="sx_143":w.append((t,t+d))
            reset=[(t,t+d) for _,op,_,t,d,_ in ps if op==f"reset_{q}"]
            if reset:compare(name,"reset",q,max(v[1] for v in reset)-min(v[0] for v in reset))
            # Only terminal q136/q143 measurement envelopes, excluding
            # intermediate gaps that can include unmeasured feedback latency.
            if q in (136,143):
                start=max(t for _,op,c,t,_,kind in ps if c==ch and op==f"measure_{q}" and kind=="play")
                end=min(t for _,op,c,t,_,kind in ps if c==ch and op=="barrier" and kind=="barrier" and t>start)
                compare(name,"measure",q,end-start)
        w.sort();ck(len(w)==2 and [list(x) for x in w]==ordering["pubs"][name]["spectator_sx_windows_ticks"],"spectator timing")
        gaps[name]=w[1][0]-w[0][1]
    counts=dict(Counter(e["operation"] for e in evidence))
    ck(counts=={"sx":64,"x":16,"reset":32,"measure":32},"historical evidence roster")
    plan=load(HERE/"receipt.json")
    for row in plan["duration_plan"]:
        name=f'{row["mode"]}_{row["timing"]}_p{row["command"]}'
        ck(gaps[name]==row["archived_gap_ticks"],"pinned timing plan")
    return {"historical_dt_s":float(HISTORICAL_DT_S),"evidence_count":len(evidence),"operation_counts":counts,
            "evidence":evidence,"calibration_timestamp":ex["calibration_timestamp"],"gaps_ticks":gaps,
            "live_dt_verified":False,"live_delay_alignment_verified":False,
            "source":"IBM scheduler timing documentation states Duration is in backend.dt; archived SX, X, reset and terminal measurement envelopes agree with 4 ns."}
def phase(p):return sum(a for k,a in enumerate(ANGLES) if p>>k&1)
def h(q,b):
    q.rz(math.pi/2,b);q.sx(b);q.rz(math.pi/2,b)
def circuit(mode,timing,cmd,prep,axis,padding,name,physical=False,phase_test=0.,include_delay=True):
    q=QuantumCircuit(156 if physical else 3,4,name=name)
    a,b,w=SITES if physical else range(3)
    if timing=="early":
        h(q,w)
        if phase_test:q.rz(phase_test,w)
    q.barrier(a,b,w)
    for k,s in enumerate((a,b)):
        if prep>>k&1:q.x(s)
        q.measure(s,k);q.reset(s)
    h(q,b)
    for k,angle in enumerate(ANGLES):
        if mode=="dynamic":
            with q.if_test((q.clbits[k],1)):q.rz(angle,b)
        else:q.rz(angle if cmd>>k&1 else 0.,b)
    q.rz(-phase(cmd),b);h(q,b)
    q.barrier(a,b,w)
    if timing=="late":
        h(q,w)
        if phase_test:q.rz(phase_test,w)
    if padding and include_delay:
        ck(timing=="early" and isinstance(padding,int) and padding>0,"delay contract")
        # The global following barrier forces the other sites to wait too.
        # The actual schedule is a separate measured gate.
        q.delay(padding,w,unit="dt")
    q.barrier(a,b,w)
    if axis=="Y":q.rz(-math.pi/2,w)
    else:ck(axis=="X","axis")
    h(q,w);q.measure(b,2);q.measure(w,3)
    return q
def signature(c,qmap=None,cmap=None,depth=0):
    if qmap is None:qmap=list(range(c.num_qubits))
    if cmap is None:cmap=list(range(c.num_clbits))
    rows=[]
    for ins in c.data:
        op=ins.operation
        qs=[qmap[c.find_bit(q).index] for q in ins.qubits]
        bs=[cmap[c.find_bit(b).index] for b in ins.clbits]
        if op.name=="if_else":
            bit,val=op.condition
            ck(depth==0 and isinstance(bit,Clbit) and int(val)==1 and len(op.blocks)==1,"single-bit conditional")
            rows.append({"op":"if_else","bit":cmap[c.find_bit(bit).index],"value":int(val),"body":signature(op.blocks[0],qs,bs,depth+1)})
        else:
            ck(op.name in ("barrier","rz","sx","x","measure","reset","delay"),"native op")
            ck(not depth or op.name=="rz","branch operation")
            if op.name=="delay":
                ck(op.unit=="dt" and int(op.duration)==op.duration and op.duration>0,"native integer delay")
                rows.append({"op":"delay","q":qs,"c":bs,"params":[int(op.duration)],"unit":"dt"})
            else:rows.append({"op":op.name,"q":qs,"c":bs,"params":[float(x) for x in op.params]})
    return rows
def original_projection(sig,axis,padding):
    rows=[r for r in sig if r["op"]!="delay"]
    barriers=[i for i,r in enumerate(rows) if r["op"]=="barrier"]
    ck(len(barriers)==3,"three ordering directives")
    if axis=="Y":
        i=barriers[-1]+1
        ck(rows[i]=={"op":"rz","q":[143],"c":[],"params":[-math.pi/2]},"Y readout insertion")
        rows=rows[:i]+rows[i+1:]
    delays=[r for r in sig if r["op"]=="delay"]
    ck(delays==([{"op":"delay","q":[143],"c":[],"params":[padding],"unit":"dt"}] if padding else []),"exact pad")
    if padding:
        i=next(i for i,r in enumerate(sig) if r["op"]=="delay")
        ck(sig[i-1]["op"]=="barrier" and sig[i+1]["op"]=="barrier","padding bracketed by barriers")
    return rows
def expected(mode,cmd,prep,axis,theta):
    t=math.cos(phase(prep)-phase(cmd) if mode=="dynamic" else 0.)
    w=math.cos(theta) if axis=="X" else math.sin(theta)
    p=np.zeros(16)
    for x in (0,1):
        for z in (0,1):p[prep+4*x+8*z]=(1+(1-2*x)*t)*(1+(1-2*z)*w)/4
    return p
def verify_runtime(circuits,reg):
    options=SamplerOptions(max_execution_time=5)
    options.execution.init_qubits=True
    options.execution.rep_delay=.00025
    options.execution.scheduler_timing=True
    options.twirling.enable_gates=False;options.twirling.enable_measure=False
    options.dynamical_decoupling.enable=False
    program,execution=prepare(circuits,options,shots=SHOTS,backend=None)
    program._semantic_role="sampler_v2"
    converter=QUANTUM_PROGRAM_PARAMS_CONVERTERS[runtime.Executor._SCHEMA_VERSION]
    params=converter.encoder(program,execution).model_dump(mode="json")
    decoded,opts=converter.decoder(converter.model.model_validate_json(json.dumps(params)))
    # max_execution_time is an outer job-envelope cost, not part of the
    # decoder's Sampler options. Verify it before serializing the wire params.
    ck(execution.max_execution_time==5,"local execution envelope cap")
    ck(params["options"]["scheduler_timing"] is True,"serialized scheduler request")
    ck(decoded.shots==SHOTS and len(decoded.items)==16,"decoded PUB contract")
    ck(opts.execution.init_qubits is True and opts.execution.rep_delay==.00025,"decoded execution options")
    # Runtime 0.52's decoder does not reconstruct scheduler_timing from
    # the wire schema. The encoded outbound field above is the contract.
    decoded_scheduler_timing=opts.execution.scheduler_timing
    print("TG08_LOCAL_OPTION_AUDIT "+json.dumps({"wire_scheduler_timing":params["options"]["scheduler_timing"],"decoded_scheduler_timing_repr":repr(decoded_scheduler_timing),"envelope_cap":execution.max_execution_time}),flush=True)
    for item,c,row in zip(decoded.items,circuits,reg["registry_rows"],strict=True):
        actual=item.circuit
        ck(actual.name==c.name and actual.num_qubits==156 and actual.cregs==c.cregs and actual.global_phase==c.global_phase and actual.data==c.data,"Executor circuit equality")
        ck(signature(actual)==row["ordered_with_barriers"],"Executor preserved delay and branches")
    return {"local_only":True,"pubs":len(decoded.items),"scheduler_timing_requested_on_wire":True,"decoded_scheduler_timing_repr":repr(decoded_scheduler_timing),"max_execution_time":5,"shots_per_pub":SHOTS,"delay_instructions":sum(r["padding_ticks"]>0 for r in reg["registry_rows"])}
def build(out):
    ck(qiskit.__version__=="2.6.2" and runtime.__version__=="0.52.0","pinned software")
    archive=PARENT/"live_fez_gate/tg-shor-07-original.zip"
    ck(parent_verify.verify(archive)["original_payload_verified"],"original parent")
    with ZipFile(archive) as z:pr=json.loads(z.read("registry.json"));pc=qpy.load(BytesIO(z.read("job1.qpy")))
    parents={r["name"]:r for r in pr["registry_rows"]}
    ck(all(old.signature(c)==parents[c.name]["ordered_with_barriers"] for c in pc),"parent QPY signatures")
    audit=historical_audit()
    plan=load(HERE/"receipt.json")
    ck(plan["planning_gate_pass"] and plan["planning"]["selected_shots_per_pub"]==SHOTS,"frozen planning")
    cs={};specs={};checks=[]
    for row in plan["duration_plan"]:
        mode,timing,cmd,axis=(row[k] for k in ("mode","timing","command","axis"))
        pad=row["illustrative_padding_ticks"];name=row["name"];prior=f"{mode}_{timing}_p{cmd}"
        ck(pad+row["archived_gap_ticks"]==row["target_gap_ticks"],"duration plan")
        for prep in range(4):
            # Test both readout signs on four independent equatorial phases.
            # The ideal reference explicitly excludes any physical evolution during idle.
            for theta in (0.,math.pi/2,-math.pi/2,math.pi):
                logical=circuit(mode,timing,cmd,prep,axis,pad,name,phase_test=theta,include_delay=False)
                a=old.previous.distribution(logical);b=expected(mode,cmd,prep,axis,theta)
                err=float(np.max(np.abs(a-b)));ck(err<1e-10,"forced prefix/phase readout "+name)
                checks.append({"name":name,"forced_prefix":prep,"test_phase":theta,"max_error":err})
        q=circuit(mode,timing,cmd,cmd,axis,pad,name,physical=True)
        sig=signature(q)
        noidle=signature(circuit(mode,timing,cmd,cmd,axis,pad,name,physical=True,include_delay=False))
        ck([v for v in sig if v["op"]!="delay"]==noidle,"only delay omitted in ideal test")
        ck(original_projection(sig,axis,pad)==parents[prior]["ordered_with_barriers"],"parent structure projection")
        native=[v for v in sig if v["op"]!="barrier"]
        ck([(r["q"],r["c"]) for r in sig if r["op"]=="measure"]==[([123],[0]),([136],[1]),([136],[2]),([143],[3])],"fixed measurements")
        cs[name]=q;specs[name]={"name":name,"mode":mode,"timing":timing,"command":cmd,"axis":axis,
               "padding_ticks":pad,"target_gap_ticks":row["target_gap_ticks"],"parent_name":prior,
               "parent_signature":parents[prior]["ordered_with_barriers_sha256"],"ordered_with_barriers":sig,
               "ordered_with_barriers_sha256":jhash(sig),"ordered_native":native,"ordered_native_sha256":jhash(native),
               "ideal_distribution":expected(mode,cmd,cmd,axis,0.).tolist()}
    ck(len(cs)==16 and len(checks)==256,"candidate roster")
    order=list(cs);random.Random(431282).shuffle(order)
    out.mkdir(parents=True,exist_ok=False)
    path=out/"job1.qpy"
    with path.open("xb") as f:qpy.dump([cs[n] for n in order],f)
    with path.open("rb") as f:replay=qpy.load(f)
    ck([q.name for q in replay]==order and all(signature(q)==specs[q.name]["ordered_with_barriers"] for q in replay),"QPY replay")
    reg={"id":"TG-SHOR-08","scope":"generic unentangled spectator XY Ramsey calibration candidate; no modular arithmetic",
         "cpu_candidate_ready":True,"hardware_ready":False,"new_execution_authorized":False,
         "historical_dt_s":float(HISTORICAL_DT_S),"early_target_ticks":TARGET_TICKS,"late_target_ticks":0,
         "gap_tolerance_ticks":6,"physical_sites":SITES,"angles":list(ANGLES),
         "shots_per_pub":SHOTS,"pubs":16,"total_shots":4096,"max_jobs":1,"proposed_cap_seconds":5,
         "last_reported_balance":69,"reserve_seconds":64,"order_seed":431282,"order":order,"qpy_sha256":sha(path.read_bytes()),
         "parent_archive_sha256":sha(archive.read_bytes()),"registry_rows":[specs[n] for n in order],
         "ideal_checks":256,"max_ideal_error":max(r["max_error"] for r in checks),"ideal_check_receipts":checks,"qpy_roundtrip_checks":16,
         "historical_timing_evidence_count":audit["evidence_count"],"barrier_count":48}
    reg["runtime_roundtrip"]=verify_runtime(replay,reg)
    write(out/"registry.json",reg);write(out/"timing-audit.json",audit)
    summary={k:v for k,v in reg.items() if k not in ("registry_rows","ideal_check_receipts")}
    summary["rows"]=[{k:v for k,v in specs[n].items() if k not in ("ordered_with_barriers","ordered_native")} for n in order]
    write(out/"summary.json",summary)
    print("TG08_CANDIDATE "+json.dumps(summary,sort_keys=True,separators=(",",":")),flush=True)
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--out",type=Path,required=True);build(a.parse_args().out)
