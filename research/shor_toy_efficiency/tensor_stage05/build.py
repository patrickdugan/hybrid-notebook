"""TG-SHOR-05: CPU-only matched conditional phase Ramsey calibration."""
import argparse, hashlib, json, math, random, sys, zipfile
from pathlib import Path
import numpy as np
from qiskit import QuantumCircuit, qpy, __version__
HERE=Path(__file__).resolve().parent
PARENT=HERE.parent/"tensor_stage04"
sys.path.insert(0,str(PARENT))
import build as previous
from verify_payload import verify
SHOTS=512
ANGLES=(-math.pi/4,-math.pi/2)
SITES=[123,136]
def ck(ok,msg):
    if not ok: raise ValueError(msg)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def write(path,obj):
    with path.open("x") as f:json.dump(obj,f,indent=2,allow_nan=False);f.write("\n")
def phase(p):return sum(ANGLES[k] for k in range(2) if p>>k&1)
def h(c,q):
    # H up to global phase, all native gates.
    c.rz(math.pi/2,q);c.sx(q);c.rz(math.pi/2,q)
def circuit(mode,cmd,prep,axis,name):
    c=QuantumCircuit(2,4,name=name)
    for k in range(2):
        if prep>>k&1:c.x(k)
        c.measure(k,k)
        c.reset(k)
    h(c,1)
    for k,angle in enumerate(ANGLES):
        if mode=="dynamic":
            with c.if_test((c.clbits[k],1)):c.rz(angle,1)
        elif mode=="static":c.rz(angle if cmd>>k&1 else 0.,1)
        else:raise ValueError(mode)
    # Same compensation in both arms, set before execution from command.
    c.rz(-phase(cmd),1)
    if axis=="Y":c.rz(-math.pi/2,1)
    else:ck(axis=="X","axis")
    h(c,1);c.measure(1,2)
    return c
def ideal(mode,cmd,prep,axis):
    angle=phase(prep)-phase(cmd) if mode=="dynamic" else 0.
    mean=math.cos(angle) if axis=="X" else math.sin(angle)
    p=np.zeros(16);p[prep]=(1+mean)/2;p[prep+4]=(1-mean)/2
    return p
def build(out):
    ck(__version__=="2.6.2","Qiskit version")
    archive=PARENT/"live_fez_gate/tg-shor-04-original.zip"
    ck(verify(archive)["artifact_verified"],"parent frozen artifact")
    with zipfile.ZipFile(archive) as z:parent=json.loads(z.read("registry.json"))
    rows=next(r["ordered_native"] for r in parent["registry_rows"] if r["name"]=="j1_block2")
    source=next(r for r in parent["registry_rows"] if r["name"]=="j1_block2")
    ck(source["ordered_native_sha256"]=="972dda27eea54d0f7f020774f97040ad3b25836f07785e965cceaf9cdb2a2805","parent circuit pin")
    cond=[r for r in rows if r["op"]=="if_else"]
    ck(len(cond)==4,"parent conditions")
    ck([(r["bit"],r["value"],r["body"][0]["q"],r["body"][0]["params"][0]) for r in cond]==[(0,1,[136],-math.pi/8),(1,1,[136],-math.pi/4),(0,1,[136],-math.pi/4),(1,1,[136],-math.pi/2)],"parent RZ branches")
    ck(all(len(r["body"])==1 and r["body"][0]["op"]=="rz" for r in cond),"parent true bodies")
    ck([(r["q"],r["c"]) for r in rows if r["op"]=="measure"][:2]==[([123],[0]),([136],[1])],"parent measured prefix")
    controls=[];cs={};specs={}
    for mode in ("static","dynamic"):
        for cmd in range(4):
            for prep in range(4):
                for axis in ("X","Y"):
                    name=f"{mode}_p{cmd}_{axis}"
                    c=circuit(mode,cmd,prep,axis,name)
                    p=previous.distribution(c)
                    err=float(np.max(np.abs(p-ideal(mode,cmd,prep,axis))))
                    ck(err<1e-10,"forced-prefix statevector "+name)
                    controls.append({"mode":mode,"command":cmd,"forced_prefix":prep,"axis":axis,"max_distribution_error":err})
                    if prep==cmd:
                        q=previous.embed(c,SITES,name);sig=previous.signature(q)
                        used,ops=previous.check_native(sig,set(SITES),set())
                        ck(used==set(SITES) and ops.get("measure")==3 and ops.get("reset")==2 and ops.get("cz",0)==0 and ops.get("if_else",0)==(2 if mode=="dynamic" else 0),"physical resources")
                        cs[name]=q
                        specs[name]={"name":name,"mode":mode,"command":cmd,"axis":axis,"physical_sites":sorted(used),"ops":ops,
                                     "ordered_native":sig,"ordered_native_sha256":previous.jhash(sig),"ideal_distribution":p.tolist()}
    ck(len(controls)==64 and len(cs)==16,"roster")
    order=list(cs);random.Random(431250).shuffle(order)
    out.mkdir(parents=True,exist_ok=False)
    path=out/"job1.qpy"
    with path.open("xb") as f:qpy.dump([cs[n] for n in order],f)
    with path.open("rb") as f:replay=qpy.load(f)
    ck([c.name for c in replay]==order and all(previous.signature(c)==specs[c.name]["ordered_native"] for c in replay),"QPY roundtrip")
    reg={"id":"TG-SHOR-05","scope":"two-site conditional RZ Ramsey diagnostic, no modular arithmetic, no channel identification",
         "qiskit":__version__,"parent_archive_sha256":sha(archive),"parent_block2_fingerprint":source["ordered_native_sha256"],
         "parent_branch_pair":"second (larger-angle) pair","angles":list(ANGLES),"physical_sites":SITES,
         "shots_per_pub":SHOTS,"pubs":16,"total_shots":8192,"max_jobs":1,"conditional_qpu_cap_s":9,
         "minimum_reserve_seconds":74,"last_reported_balance":84,"alpha":.05,"primary_family_size":2,
         "order_seed":431250,"order":order,"qpy_sha256":sha(path),"registry_rows":[specs[n] for n in order],
         "forced_prefix_checks":len(controls),"max_ideal_error":max(v["max_distribution_error"] for v in controls),
         "qpy_roundtrip_checks":16,"control_receipts":controls,"hardware_ready_cpu_only":True}
    write(out/"registry.json",reg)
    compact={k:v for k,v in reg.items() if k not in ("registry_rows","control_receipts")}
    compact["rows"]=[{k:v for k,v in specs[n].items() if k!="ordered_native"} for n in order]
    write(out/"summary.json",compact)
    print("TG05_SUMMARY "+json.dumps(compact,sort_keys=True,separators=(",",":")),flush=True)
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True);build(p.parse_args().out)
