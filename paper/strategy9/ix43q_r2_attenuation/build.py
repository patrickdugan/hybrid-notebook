"""Freeze the two R2 payloads from the exact, archived R1 QPY. CPU only."""
import argparse, gzip, hashlib, json, math
from pathlib import Path

HERE = Path(__file__).resolve().parent
R1 = HERE.parent / "ix43q_r1_replicated"
def ck(ok, msg):
    if not ok:
        raise ValueError(msg)
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def blob(p):
    raw = p.read_bytes()
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
def load(p):
    return json.loads(p.read_text())
def write(p, obj):
    with p.open("x") as f:
        json.dump(obj, f, indent=2, allow_nan=False)
        f.write("\n")
def build(out):
    from qiskit import QuantumCircuit, qpy, __version__
    from qiskit.quantum_info import Statevector
    ck(__version__ == "2.6.2", "Qiskit version")
    m=load(HERE/"manifest.json")
    old=load(R1/"manifest.json")
    ck(blob(R1/"manifest.json")==m["parent_manifest_git_blob"],"R1 manifest blob")
    ck(m["templates"]==old["templates"] and m["order"]==old["order"],"template or order changed")
    ck(m["layout"]==old["layout"]==[136,145,123,142,144,146,143],"layout")
    ck(m["processor_width"]==156 and m["shots_per_pub"]==1024 and m["total_shots"]==28672 and m["pubs"]==28,"budget")
    ck(m["max_jobs"]==2 and m["conditional_cost_cap_s_per_job"]==9 and m["conditional_cost_cap_s"]==18 and m["alpha"]==.05,"registered budget and family")
    ck(m["job_groups"]==[{"job":j,"order":[o["name"] for o in old["order"] if o["replicate"]==j]} for j in (1,2)],"group order")
    qp=R1/"results/frozen/selected.qpy"
    rp=R1/"results/frozen/registry.json.gz"
    ck(sha(qp)==m["parent_qpy_sha256"] and sha(rp)==m["parent_registry_gz_sha256"],"parent archive hash")
    reg=json.loads(gzip.decompress(rp.read_bytes()))
    ck(reg["qpy_sha256"]==sha(qp) and reg["order"]==[o["name"] for o in m["order"]],"parent registry")
    with qp.open("rb") as f:
        cs=qpy.load(f)
    ck(len(cs)==28,"parent circuit count")
    def native(c):
        return [{"op":i.operation.name,"q":[c.find_bit(q).index for q in i.qubits],
                 "c":[c.find_bit(b).index for b in i.clbits],
                 "params":[float(x) for x in i.operation.params]} for i in c.data]
    def native_hash(rows):
        raw=json.dumps(rows,sort_keys=True,separators=(",",":"),allow_nan=False).encode()
        return hashlib.sha256(raw).hexdigest()
    specs={t["name"]:t for t in m["templates"]}
    original={r["name"]:r for r in reg["rows"]}
    validated={}
    rows=[]
    for c,o in zip(cs,m["order"]):
        name=o["name"]
        t=specs[o["template"]]
        ck(c.name==name and c.num_qubits==156 and c.num_clbits==1,"circuit identity")
        actual=native(c)
        expected=[]
        for op,a,*rest in t["gates"]:
            expected.append({"op":op,"q":[m["layout"][a]]+([m["layout"][rest[0]]] if op=="cz" else []),
                             "c":[],"params":[rest[0]*math.pi/8] if op=="rz" else []})
        expected.append({"op":"measure","q":[143],"c":[0],"params":[]})
        ck(actual==expected==original[name]["ordered_native"],"ordered native sequence "+name)
        ck(native_hash(actual)==original[name]["ordered_native_sha256"],"native hash "+name)
        small=QuantumCircuit(7)
        for inst in c.data[:-1]:
            small.append(inst.operation,[m["layout"].index(c.find_bit(q).index) for q in inst.qubits])
        sv=Statevector.from_instruction(small)
        pr=sv.probabilities(qargs=[6])
        mean=float(pr[0]-pr[1])
        ck(abs(mean-t["ideal"])<1e-10,"statevector "+name)
        if t["axis"]!="Z":
            ck(sum(float(abs(v)**2) for j,v in enumerate(sv.data) if j%64!=1)<1e-10,"coordinate support")
        rows.append({"name":name,"job":o["replicate"],"template":o["template"],"ordered_native":actual,
                     "ordered_native_sha256":native_hash(actual),"native_counts":dict(c.count_ops()),
                     "depth":c.depth(),"ideal_mean":mean})
        validated[name]=c
    out.mkdir(parents=True,exist_ok=False)
    groups=[]
    for g in m["job_groups"]:
        order=g["order"];path=out/f'job{g["job"]}.qpy'
        with path.open("xb") as f:
            qpy.dump([validated[name] for name in order],f)
        with path.open("rb") as f:
            replay=qpy.load(f)
        ck(len(replay)==14 and [c.name for c in replay]==order,"group round-trip order")
        ck(all(native(c)==native(validated[c.name]) for c in replay),"group round-trip instructions")
        groups.append({**g,"filename":path.name,"sha256":sha(path),"pubs":14,"shots_per_pub":1024,
                       "total_shots":14336,"conditional_qpu_cap_s":9})
    result={"id":m["id"],"qiskit":__version__,"manifest_sha256":sha(HERE/"manifest.json"),
            "parent_qpy_sha256":sha(qp),"parent_registry_gz_sha256":sha(rp),
            "statevector_checks":28,"native_sequence_checks":28,"qpy_roundtrip_checks":28,
            "zero_angle_rz_count":sum(v["op"]=="rz" and v["params"]==[0.] for r in rows for v in r["ordered_native"]),
            "groups":groups,"rows":rows}
    ck(result["zero_angle_rz_count"]==304,"zero-angle instruction count")
    write(out/"registry.json",result)
    print(json.dumps({k:v for k,v in result.items() if k!="rows"},sort_keys=True))
if __name__=="__main__":
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("--out",type=Path,required=True)
    build(a.parse_args().out)
