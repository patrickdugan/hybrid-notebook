"""Offline logical circuits, independent SDK statevector check, QPY export."""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
import qiskit
from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister, qpy
from qiskit.quantum_info import Statevector
HERE=Path(__file__).resolve().parent
def load(name): return json.loads((HERE/name).read_text())
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def swaps(n,s):
    seen=set(); out=[]
    for j in range(n):
        if j in seen: continue
        cy=[]; k=j
        while k not in seen:
            seen.add(k); cy.append(k); k=(k+s)%n
        out.extend((cy[0],k) for k in cy[1:])
    return out
def circuit(plan,arm):
    n=plan["work_qubits"]; N=plan["modulus"]; t=arm["t"]; band=arm["band"]
    phase=QuantumRegister(t,"phase"); work=QuantumRegister(n,"work"); out=ClassicalRegister(t,"out")
    qc=QuantumCircuit(phase,work,out,name=arm["id"])
    qc.x(work[0]); qc.h(phase)
    b=plan["base"]; shift=1
    for j in range(t):
        assert b==pow(2,shift,N)
        for k,l in swaps(n,shift): qc.cswap(phase[t-1-j],work[k],work[l])
        b=b*b%N; shift=2*shift%n
    for j in range(t):
        for k in range(max(0,j-band),j): qc.cp(-math.pi/2**(j-k),phase[j],phase[k])
        qc.h(phase[j])
    qc.measure(phase,out)
    return qc
def measured_probabilities(c):
    active=sorted({c.find_bit(q).index for i in c.data if i.operation.name!="barrier" for q in i.qubits})
    assert len(active)<=17
    mapping={q:i for i,q in enumerate(active)}
    small=QuantumCircuit(len(active),global_phase=c.global_phase); measured={}
    for inst in c.data:
        op=inst.operation
        if op.name=="barrier": continue
        ids=[mapping[c.find_bit(q).index] for q in inst.qubits]
        if op.name=="measure":
            k=c.find_bit(inst.clbits[0]).index
            assert k not in measured
            measured[k]=ids[0]
        else:
            assert not inst.clbits and not set(ids).intersection(measured.values())
            small.append(op,ids)
    assert sorted(measured)==list(range(c.num_clbits))
    return Statevector.from_instruction(small).probabilities(qargs=[measured[j] for j in range(c.num_clbits)])
def build(out):
    assert qiskit.__version__=="2.6.2"
    plan=load("plan.json"); ref=load("cpu-receipt.json"); dist=load("ideal-distributions.json")
    out.mkdir(parents=True,exist_ok=False); cs=[]; rows=[]
    for arm,row in zip(plan["arms"],ref["rows"]):
        c=circuit(plan,arm); ops=c.count_ops()
        assert c.num_qubits==row["width"] and ops.get("cswap",0)==row["controlled_swaps"] and ops.get("cp",0)==row["controlled_phases"]
        error=float(np.max(np.abs(measured_probabilities(c)-np.asarray(dist[c.name]))))
        assert error<1e-9,(c.name,error)
        rows.append({"arm":c.name,"width":c.num_qubits,"logical_ops":dict(ops),"max_distribution_error":error});cs.append(c)
    path=out/"logical.qpy"
    with path.open("xb") as f:qpy.dump(cs,f)
    with path.open("rb") as f:replay=qpy.load(f)
    assert len(replay)==len(cs) and all(a==b for a,b in zip(cs,replay))
    report={"qiskit":qiskit.__version__,"plan_sha256":sha(HERE/"plan.json"),"logical_qpy_sha256":sha(path),"rows":rows,"qpy_roundtrip":True,"qpu_seconds":0}
    (out/"logical-receipt.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))
if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument("--out",type=Path,required=True);build(ap.parse_args().out)
