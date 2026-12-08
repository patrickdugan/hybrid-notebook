"""TG-SHOR-07: three-site Ramsey exposure diagnostic, CPU only."""
import argparse, hashlib, importlib.util, json, math, random, sys, zipfile
from pathlib import Path
import numpy as np
from qiskit import QuantumCircuit, qpy, __version__
from qiskit.circuit import Clbit
HERE=Path(__file__).resolve().parent
PREV=HERE.parent/"tensor_stage04"
spec=importlib.util.spec_from_file_location("tg04_build",PREV/"build.py")
previous=importlib.util.module_from_spec(spec)
spec.loader.exec_module(previous)
SITES=[123,136,143]; ANGLES=(-math.pi/4,-math.pi/2); SHOTS=512
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def jhash(x):return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest()
def write(path,x):
    with path.open("x") as f:json.dump(x,f,indent=2,allow_nan=False);f.write("\n")
def phase(p):return sum(a for k,a in enumerate(ANGLES) if p>>k&1)
def h(c,q):
    c.rz(math.pi/2,q);c.sx(q);c.rz(math.pi/2,q)
def circuit(mode,timing,cmd,prep,name,physical=False):
    q=QuantumCircuit(156 if physical else 3,4,name=name)
    a,b,w=SITES if physical else range(3)
    if timing=="early":h(q,w)
    q.barrier(a,b,w)
    for k,s in enumerate((a,b)):
        if prep>>k&1:q.x(s)
        q.measure(s,k);q.reset(s)
    h(q,b)
    for k,angle in enumerate(ANGLES):
        if mode=="dynamic":
            with q.if_test((q.clbits[k],1)):q.rz(angle,b)
        else:q.rz(angle if cmd>>k&1 else 0.,b)
    q.rz(-phase(cmd),b)
    h(q,b)
    q.barrier(a,b,w)
    if timing=="late":h(q,w)
    q.barrier(a,b,w)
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
            ck(depth==0 and isinstance(bit,Clbit) and int(val)==1 and len(op.blocks)==1,"condition")
            rows.append({"op":"if_else","bit":cmap[c.find_bit(bit).index],"value":int(val),"body":signature(op.blocks[0],qs,bs,depth+1)})
        else:
            ck(op.name in ("barrier","rz","sx","x","measure","reset"),"native instruction")
            ck(not depth or op.name=="rz","branch body")
            rows.append({"op":op.name,"q":qs,"c":bs,"params":[float(x) for x in op.params]})
    return rows
def ideal(mode,cmd,prep):
    a=phase(prep)-phase(cmd) if mode=="dynamic" else 0.
    p=np.zeros(16);p[prep]=(1+math.cos(a))/2;p[prep+4]=(1-math.cos(a))/2
    return p
def build(out):
    ck(__version__=="2.6.2","Qiskit version")
    parent=HERE.parent/"tensor_stage05/live_fez_gate/tg-shor-05-original.zip"
    ck(sha(parent)=="20a2f926781bbfc88d18ced85e3a47d7ea33a33988709b5c796310dd9f3d29f7","parent archive")
    with zipfile.ZipFile(parent) as z:r=json.loads(z.read("registry.json"))
    for row in r["registry_rows"]:
        if row["mode"]=="dynamic":
            cond=[v for v in row["ordered_native"] if v["op"]=="if_else"]
            ck([(v["bit"],v["body"][0]["q"],v["body"][0]["params"][0]) for v in cond]==[(0,[136],ANGLES[0]),(1,[136],ANGLES[1])],"parent phase pair")
    out.mkdir(parents=True,exist_ok=False)
    cs={};specs={};checks=[]
    for mode in ("static","dynamic"):
      for timing in ("early","late"):
       for cmd in range(4):
        name=f"{mode}_{timing}_p{cmd}"
        for prep in range(4):
            logical=circuit(mode,timing,cmd,prep,name)
            actual=previous.distribution(logical)
            err=float(np.max(np.abs(actual-ideal(mode,cmd,prep))))
            ck(err<1e-10,"branch check "+name)
            checks.append({"name":name,"forced_prefix":prep,"max_error":err})
            if prep==cmd:
                q=circuit(mode,timing,cmd,prep,name,physical=True)
                sig=signature(q)
                ck(sig==signature(logical,SITES),"physical mapping")
                native=previous.signature(q);used,ops=previous.check_native(native,set(SITES),set())
                ck(used==set(SITES) and ops.get("measure")==4 and ops.get("reset")==2 and ops.get("if_else",0)==(2 if mode=="dynamic" else 0),"resources")
                ck(sum(v["op"]=="barrier" for v in sig)==3,"frozen barrier order")
                cs[name]=q;specs[name]={"name":name,"mode":mode,"timing":timing,"command":cmd,"physical_sites":SITES,"ops":ops,"barrier_count":3,
                    "ordered_with_barriers":sig,"ordered_with_barriers_sha256":jhash(sig),"ordered_native":native,"ordered_native_sha256":previous.jhash(native),
                    "ideal_distribution":actual.tolist()}
    ck(len(cs)==16 and len(checks)==64,"roster")
    order=list(cs);random.Random(431270).shuffle(order)
    path=out/"job1.qpy"
    with path.open("xb") as f:qpy.dump([cs[n] for n in order],f)
    with path.open("rb") as f:replay=qpy.load(f)
    ck([c.name for c in replay]==order and all(signature(c)==specs[c.name]["ordered_with_barriers"] for c in replay),"QPY replay")
    result={"id":"TG-SHOR-07","scope":"generic nonentangled spectator X Ramsey exposure diagnostic; no modular arithmetic",
            "qiskit":__version__,"parent_archive_sha256":sha(parent),"physical_sites":SITES,"angles":list(ANGLES),"shots_per_pub":SHOTS,"pubs":16,"total_shots":16*SHOTS,
            "last_reported_balance":73,"previous_reserve_seconds":74,"new_execution_authorized":False,"proposed_cap_seconds":9,"max_jobs":1,
            "alpha":.05,"primary_family_size":2,"order_seed":431270,"order":order,"qpy_sha256":sha(path),"registry_rows":[specs[n] for n in order],
            "forced_prefix_checks":len(checks),"max_ideal_error":max(x["max_error"] for x in checks),"qpy_roundtrip_checks":len(replay),"forced_prefix_receipts":checks,"cpu_ready":True}
    write(out/"registry.json",result)
    summary={k:v for k,v in result.items() if k not in ("registry_rows","forced_prefix_receipts")}
    summary["rows"]=[{k:v for k,v in specs[n].items() if k not in ("ordered_with_barriers","ordered_native")} for n in order]
    write(out/"summary.json",summary)
    print("TG07_SUMMARY "+json.dumps(summary,sort_keys=True,separators=(",",":")),flush=True)
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--out",type=Path,required=True);build(a.parse_args().out)
