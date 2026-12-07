"""CPU-only frozen native preflight. No provider client or submission path."""
import argparse, hashlib, json, math
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
def ck(ok,msg):
    if not ok: raise ValueError(msg)
def load(p): return json.loads(p.read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def gitblob(p):
    data=p.read_bytes()
    return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
def write(p,o): p.write_text(json.dumps(o,indent=2,allow_nan=False)+"\n")
def validate(m):
    ck(m["layout"]==[136,145,123,142,144,146,143] and m["processor_width"]==156,"layout")
    ck(m["shots_per_pub"]==256 and m["pubs"]==28 and m["total_shots"]==7168 and m["max_jobs"]==1 and m["conditional_cost_cap_s"]==6 and m["alpha"]==0.05,"budget")
    for src in m["parent_sources"]: ck(gitblob(ROOT/src["path"])==src["git_blob"],"parent source hash "+src["path"])
    p=load(ROOT/m["parent_sources"][0]["path"]);q=load(ROOT/m["parent_sources"][1]["path"])
    old={s["name"]:s["gates"] for s in p["circuits"] if s["arm"]=="matched"}
    prev={s["name"]:s["gates"] for s in q["circuits"]}
    ck(m["edges"]==q["edges"] and m["layout"]==q["layout"],"parent layout")
    ts={s["name"]:s for s in m["templates"]}
    expected={f"depth{k}_p{phase}_{axis}" for k in (0,1,2) for phase in (0,4) for axis in ("X","Y")}|{"readout_z0","readout_z1"}
    ck(len(m["templates"])==len(ts)==14 and set(ts)==expected,"templates")
    for name,s in ts.items():
        if s["axis"]=="Z":
            ck(name==f'readout_z{s["bit"]}' and s["bit"] in (0,1),"Z label")
            g=[["x",6]] if s["bit"] else [];ideal=1-2*s["bit"]
        else:
            k,phase,axis=s["k"],s["p"],s["axis"]
            ck(k in (0,1,2) and phase in (0,4) and axis in ("X","Y") and name==f"depth{k}_p{phase}_{axis}","template label")
            b=old[f"matched_p{phase}_{axis}"]
            g=b[:4]+[["rz",6,2*phase]]+b[-4:] if k==0 else b if k==1 else b[:4]+old["matched_p0_X"][4:-4]+b[4:]
            if k: ck(g==prev[name],"IX-43q native sequence")
            ideal=(1 if phase==0 else -1) if axis=="X" else 0
        ck(s["gates"]==g and s["ideal"]==ideal,"frozen native gates "+name)
        ck(sum(x[0]=="cz" for x in g)==30*s.get("k",0),"CZ count")
    order=m["order"]
    ck(len(order)==28 and [o["replicate"] for o in order]==[1]*14+[2]*14,"ordered sets")
    for r in (1,2):
        ck({o["template"] for o in order if o["replicate"]==r}==expected,"replicate coverage")
    ck(len({o["name"] for o in order})==28 and all(o["name"]==f'r{o["replicate"]}_{o["template"]}' for o in order),"PUB names")
    return ts
def build(m,out):
    from qiskit import QuantumCircuit,qpy
    from qiskit.quantum_info import Statevector
    ts=validate(m);out.mkdir(parents=True,exist_ok=False)
    layout=m["layout"];rows=[];circuits=[]
    def ordered_native(c):
        return [{"op":i.operation.name,"q":[c.find_bit(q).index for q in i.qubits],"c":[c.find_bit(b).index for b in i.clbits],"params":[float(x) for x in i.operation.params]} for i in c.data]
    for o in m["order"]:
        s=ts[o["template"]];small=QuantumCircuit(7,1,name=o["name"]);large=QuantumCircuit(156,1,name=o["name"])
        for c,ls in ((small,list(range(7))),(large,layout)):
            for op,a,*rest in s["gates"]:
                if op=="rz": c.rz(rest[0]*math.pi/8,ls[a])
                elif op=="cz": c.cz(ls[a],ls[rest[0]])
                else: getattr(c,op)(ls[a])
        sv=Statevector.from_instruction(small)
        p=sv.probabilities(qargs=[6]);z=float(p[0]-p[1])
        ck(abs(z-s["ideal"])<1e-10,o["name"]+" Qiskit ideal")
        if s["axis"]!="Z":
            ck(sum(float(abs(v)**2) for j,v in enumerate(sv.data) if j%64!=1)<1e-10,"coordinate support")
        large.measure(layout[6],0);circuits.append(large)
        native=ordered_native(large)
        canonical=json.dumps(native,sort_keys=True,separators=(",",":"),allow_nan=False).encode()
        rows.append({"name":o["name"],"template":o["template"],"ideal_mean":z,"native_counts":dict(large.count_ops()),"depth":large.depth(),"ordered_native":native,"ordered_native_sha256":hashlib.sha256(canonical).hexdigest()})
    with (out/"selected.qpy").open("xb") as f:qpy.dump(circuits,f)
    with (out/"selected.qpy").open("rb") as f: replay=qpy.load(f)
    ck(len(replay)==28 and all(c.name==r["name"] and ordered_native(c)==r["ordered_native"] for c,r in zip(replay,rows)),"QPY round trip")
    registry={"id":m["id"],"order":[o["name"] for o in m["order"]],"shots":256,"manifest_sha256":sha(HERE/"manifest.json"),"qpy_sha256":sha(out/"selected.qpy"),"rows":rows,"statevector_checks":28,"qpy_roundtrip_checks":28}
    write(out/"registry.json",registry);return {"statevector_checks":28,"qpy_roundtrip_checks":28,"qpy_sha256":registry["qpy_sha256"]}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("mode",choices=["preflight","build"]);p.add_argument("--out",type=Path);a=p.parse_args();m=load(HERE/"manifest.json")
    print(json.dumps({"templates":len(validate(m)),"pubs":len(m["order"]),"manifest_sha256":sha(HERE/"manifest.json")}))
    if a.mode=="build":
        ck(a.out is not None,"output required");print(json.dumps(build(m,a.out)))
