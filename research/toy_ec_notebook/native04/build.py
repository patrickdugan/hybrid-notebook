"""Build and verify the frozen compact synthetic-only circuit roster on CPU.
No IBM client, live physical mapping or submission.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import numpy as np
from qiskit import QuantumCircuit,qpy,__version__
from qiskit.circuit import Clbit,ClassicalRegister
import analyze as A

HERE=Path(__file__).resolve().parent
P=A.P
src=HERE.parent/"native03/study.py"
A.ck(A.blob(src)==P["parent"]["studyBlob"],"native03 source identity")
spec=importlib.util.spec_from_file_location("native03",src)
M=importlib.util.module_from_spec(spec);spec.loader.exec_module(M)
S=M.S

def signature(c):
    def walk(block,qs,cs):
        out=[]
        for inst in block.data:
            op=inst.operation
            q=[qs[block.find_bit(i).index] for i in inst.qubits]
            b=[cs[block.find_bit(i).index] for i in inst.clbits]
            r={"op":op.name,"q":q,"c":b}
            if op.name=="if_else":
                bit,value=op.condition
                if isinstance(bit,Clbit):idx=[cs[block.find_bit(bit).index]]
                elif isinstance(bit,ClassicalRegister):idx=[cs[block.find_bit(x).index] for x in bit]
                else:raise ValueError("unsupported condition")
                r.update({"condition":{"bits":idx,"value":int(value)},
                          "blocks":[{"phase":float(z.global_phase),"ops":walk(z,q,b)} for z in op.blocks]})
            else:r["params"]=[float(x) for x in op.params]
            out.append(r)
        return out
    return {"name":c.name,"width":c.num_qubits,"classicalBits":c.num_clbits,
            "globalPhase":float(c.global_phase),"registers":[[r.name,r.size] for r in c.cregs],
            "ops":walk(c,list(range(c.num_qubits)),list(range(c.num_clbits)))}
def fingerprint(c):
    return hashlib.sha256(json.dumps(signature(c),sort_keys=True,separators=(",",":")).encode()).hexdigest()
def control(bit):
    c=QuantumCircuit(4,10)
    bits=[0,1,2,3,5,6,7,8]
    for j,b in enumerate(bits):
        q=j%4;c.reset(q)
        if j==0:
            if bit:c.x(q)
        else:
            with c.if_test((c.clbits[bits[j-1]],1)):c.x(q)
        c.measure(q,b)
    return M.N.compile4(c,P["graph"],431220)
def run(out):
    A.ck(__version__==P["qiskit"] and np.__version__==P["numpy"],"versions")
    out.mkdir(parents=True,exist_ok=False)
    S.BITS=4;S.SIZE=16
    oracles,_=M.N.graph_priced(P["graph"])
    refs=M.N.references(4)
    selected={x["syntheticScalar"]:x for x in M.V["selectedCircuitResources"]}
    ideal_model=next(m for m in M.P["noise"] if m["name"]=="ideal")
    circuits=[];registry=[]
    for row in P["roster"]:
        name=row["name"]
        if row["kind"]=="control":
            c=control(int(name.endswith("one")))
            target=np.zeros((16,16))
            x,y=A.bins(row["expected"]);target[x,y]=1
        else:
            d=row["d"];public=S.mul(d,S.G);s=selected[d]
            c=M.build(public,row["arm"],oracles,s["seed"])
            target=refs[d] if row["arm"]=="retained" else np.outer(refs[d].sum(axis=1),refs[d].sum(axis=0))
        c.name=name
        metrics=M.N.metrics(c,P["graph"])
        if row["kind"]=="synthetic" and row["arm"]=="retained":
            A.ck(metrics["cz"]==s["cz"] and metrics["depth"]==s["depth"],"selected resource identity")
        got=M.replay(c,ideal_model)
        tv=float(np.sum(abs(got-target))/2)
        A.ck(tv<1e-9,"frozen ideal replay")
        entry={**row,"metrics":metrics,"maxIdealTV":tv,"fingerprint":fingerprint(c),"signature":signature(c)}
        if row["kind"]=="synthetic":
            p,u=M.score(got,public)
            independent=sum(got[x,y] for x in range(16) for y in range(16) if A.accepted(d,x,y))
            A.ck(abs(p-independent)<1e-12 and abs(u-A.uniform(d))<1e-12,"independent scorer")
            entry.update({"idealRecovery":p,"uniform":u})
        else:entry["idealExact"]=float(got[x,y])
        circuits.append(c);registry.append(entry)
    A.ck(len(circuits)==14,"frozen roster")
    path=out/"compact.qpy"
    with path.open("wb") as f:qpy.dump(circuits,f)
    with path.open("rb") as f:replay=qpy.load(f)
    A.ck(len(replay)==14 and all(signature(x)==signature(y) for x,y in zip(circuits,replay,strict=True)),"QPY identity")
    # Re-evaluate every deserialized dynamic circuit, including feedforward controls.
    for c,row in zip(replay,registry,strict=True):
        got=M.replay(c,ideal_model)
        if row["kind"]=="synthetic":
            val=sum(got[x,y] for x in range(16) for y in range(16) if A.accepted(row["d"],x,y))
            A.ck(abs(val-row["idealRecovery"])<1e-12,"serialized recovery")
        else:
            x,y=A.bins(row["expected"]);A.ck(abs(got[x,y]-1)<1e-12,"serialized control")
    receipt={"schema":"toy-ec-native04-cpu-v1","protocolSha256":A.sha(HERE/"protocol.json"),
             "compactQpySha256":A.sha(path),"registry":registry,"shotsPerPub":P["shotsPerPub"],
             "totalShots":P["totalShots"],"hardwareReady":False,"executionAuthorized":False,"qpuSeconds":0}
    compact={**receipt,"registry":[{k:v for k,v in r.items() if k!="signature"} for r in registry]}
    for name,value in (("receipt",receipt),("summary",compact),("power",A.power())):
        (out/(name+".json")).write_text(json.dumps(value,indent=2,allow_nan=False)+"\n")
    print(json.dumps({"circuits":len(registry),"maxIdealTV":max(x["maxIdealTV"] for x in registry),
                      "maxCZ":max(x["metrics"]["cz"] for x in registry),
                      "maxDepth":max(x["metrics"]["depth"] for x in registry),
                      "compactQpySha256":receipt["compactQpySha256"],"power":A.power()["selected"],
                      "hardwareReady":False,"qpuSeconds":0}),flush=True)
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    run(p.parse_args().out)
