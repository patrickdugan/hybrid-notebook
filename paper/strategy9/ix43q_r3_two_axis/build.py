"""CPU-only freeze of two-axis native circuits."""
import argparse, hashlib, json, math
from pathlib import Path
HERE=Path(__file__).resolve().parent
def ck(ok,msg):
    if not ok: raise ValueError(msg)
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def blob(p):
    b=p.read_bytes()
    return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def write(p,obj):
    with p.open("x") as f:json.dump(obj,f,indent=2,allow_nan=False);f.write("\n")
def build(out):
    from qiskit import QuantumCircuit,qpy,__version__
    from qiskit.quantum_info import Statevector
    ck(__version__=="2.6.2","Qiskit version")
    m=read(HERE/"manifest.json")
    p42=HERE.parent/"ix42q_matched_phase/manifest.json";p2=HERE.parent/"ix43q_r2_attenuation/manifest.json"
    ck(blob(p42)==m["parent_manifest_blobs"]["ix42q"] and blob(p2)==m["parent_manifest_blobs"]["ix43q_r2"],"parent manifests")
    old=read(p42);prev=read(p2)
    ck(m["layout"]==prev["layout"]==[136,145,123,142,144,146,143] and m["edges"]==prev["edges"],"layout")
    ck(m["processor_width"]==156 and m["shots_per_pub"]==512 and m["pubs"]==52 and m["total_shots"]==26624 and m["max_jobs"]==2 and m["conditional_cost_cap_s_per_job"]==9 and m["conditional_cost_cap_s"]==18 and m["alpha"]==.05 and m["family_size"]==22,"frozen resource/statistical contract")
    base={s["name"]:s["gates"] for s in old["circuits"] if s["arm"]=="matched"}
    oldg={s["name"]:s["gates"] for s in prev["templates"]}
    def phase(p,axis):
        g0=base[f"matched_p0_{axis}"];g1=base[f"matched_p1_{axis}"]
        ck(len(g0)==len(g1),"skeleton length")
        result=[]
        for g,h in zip(g0,g1):
            if g[0]=="rz":
                ck(g[:2]==h[:2],"phase operand");result.append(g[:2]+[g[2]+p*(h[2]-g[2])])
            else:
                ck(g==h,"phase skeleton");result.append(g)
        return result
    for p in (0,1,3,4):
        for a in ("X","Y"):ck(phase(p,a)==base[f"matched_p{p}_{a}"],"historical slopes")
    templates={t["name"]:t for t in m["templates"]}
    expected={f"depth{k}_p{p}_{a}" for k in range(3) for p in (0,2,4,6) for a in ("X","Y")}|{"readout_z0","readout_z1"}
    ck(len(m["templates"])==len(templates)==26 and set(templates)==expected,"template roster")
    for name,t in templates.items():
        if t["axis"]=="Z":
            ck(t["bit"] in (0,1) and name==f'readout_z{t["bit"]}',"Z label")
            g=[["x",6]] if t["bit"] else [];ideal=1-2*t["bit"]
        else:
            k,p,a=t["k"],t["p"],t["axis"]
            ck(k in (0,1,2) and p in (0,2,4,6) and a in ("X","Y") and name==f"depth{k}_p{p}_{a}","label")
            b=phase(p,a)
            g=b[:4]+[["rz",6,2*p]]+b[-4:] if k==0 else b if k==1 else b[:4]+base["matched_p0_X"][4:-4]+b[4:]
            if p in (0,4):ck(g==oldg[name],"R2 replay sequence")
            ideal=([1,0,-1,0] if a=="X" else [0,1,0,-1])[p//2]
        ck(t["gates"]==g and t["ideal"]==ideal and sum(x[0]=="cz" for x in g)==30*t.get("k",0),"frozen template")
    order=m["order"]
    ck(len(order)==52 and len({o["name"] for o in order})==52 and [o["job"] for o in order]==[1]*26+[2]*26,"job roster")
    for j in (1,2):
        ck({o["template"] for o in order if o["job"]==j}==expected,"job templates")
    ck(all(o["name"]==f'j{o["job"]}_{o["template"]}' for o in order),"labels")
    ck(m["job_groups"]==[{"job":j,"order":[o["name"] for o in order if o["job"]==j]} for j in (1,2)],"order")
    layout=m["layout"];rows=[];circuits={}
    def native(c):
        return [{"op":i.operation.name,"q":[c.find_bit(q).index for q in i.qubits],"c":[c.find_bit(b).index for b in i.clbits],"params":[float(x) for x in i.operation.params]} for i in c.data]
    def hash_native(x):
        return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest()
    edges={frozenset(e) for e in m["edges"]}
    for o in order:
        t=templates[o["template"]];q=QuantumCircuit(156,1,name=o["name"]);s=QuantumCircuit(7)
        for c,ls in ((q,layout),(s,list(range(7)))):
            for op,a,*rest in t["gates"]:
                if op=="rz":c.rz(rest[0]*math.pi/8,ls[a])
                elif op=="cz":
                    ck(frozenset((a,rest[0])) in edges,"native CZ edge");c.cz(ls[a],ls[rest[0]])
                else:
                    ck(op in ("sx","x"),"gate");getattr(c,op)(ls[a])
        v=Statevector.from_instruction(s);pr=v.probabilities(qargs=[6]);mean=float(pr[0]-pr[1])
        ck(abs(mean-t["ideal"])<1e-10,"statevector "+o["name"])
        if t["axis"]!="Z":ck(sum(float(abs(x)**2) for i,x in enumerate(v.data) if i%64!=1)<1e-10,"coordinate support")
        q.measure(143,0);circuits[o["name"]]=q;n=native(q)
        rows.append({"name":o["name"],"job":o["job"],"template":o["template"],"ordered_native":n,"ordered_native_sha256":hash_native(n),"native_counts":dict(q.count_ops()),"depth":q.depth(),"ideal_mean":mean})
    out.mkdir(parents=True,exist_ok=False);groups=[]
    for g in m["job_groups"]:
        path=out/f'job{g["job"]}.qpy'
        with path.open("xb") as f:qpy.dump([circuits[n] for n in g["order"]],f)
        with path.open("rb") as f:replay=qpy.load(f)
        ck([c.name for c in replay]==g["order"] and all(native(c)==native(circuits[c.name]) for c in replay),"QPY round trip")
        groups.append({**g,"filename":path.name,"sha256":sha(path),"pubs":26,"shots_per_pub":512,"total_shots":13312,"conditional_qpu_cap_s":9})
    result={"id":m["id"],"manifest_sha256":sha(HERE/"manifest.json"),"qiskit":__version__,"statevector_checks":52,"qpy_roundtrip_checks":52,"unique_templates":26,"prior_exact_templates":12,"groups":groups,"rows":rows}
    write(out/"registry.json",result);print(json.dumps({k:v for k,v in result.items() if k!="rows"},sort_keys=True))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);build(p.parse_args().out)
