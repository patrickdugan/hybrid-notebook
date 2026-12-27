"""D2 native Ramsey sequences on the four Fez D1 edges. No submission code."""
import hashlib
import json
import math
import random
import sys
from pathlib import Path

from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister
from qiskit.quantum_info import Statevector

HERE = Path(__file__).resolve().parent
STUDY = HERE.parent
sys.path.insert(0,str(STUDY))
from compiler import target
from run import dump, require

N, CAP, SEED = 384, 135, 73110
DEPTHS = (2,4,6,8,12,16,24,32)
EXTRA = (4,8,16,32)
TICKS = 17


def schedule():
    groups = []
    for q in (1,7):
        groups.append((q, "plain", 0))
        for mode, depths in (("plain",DEPTHS),("echo",EXTRA),("ground",EXTRA)):
            groups.extend((q,mode,d) for d in depths)
    rng = random.Random(SEED)
    rng.shuffle(groups)
    block = []
    for q,mode,d in groups:
        group = [(q,mode,d,arm,axis,sign) for arm in ("WLR" if d else "W")
                 for axis in "XY" for sign in (1,-1)]
        rng.shuffle(group)
        block.extend(group)
    for b, rows in enumerate((block, block[::-1])):
        for q,mode,d,arm,axis,sign in rows:
            yield f"{b}.{q}.{mode}.{d}.{arm}.{axis}.{sign}", b,q,mode,d,arm,axis,sign


def had(qc):
    qc.rz(math.pi/2,0)
    qc.sx(0)
    qc.rz(math.pi/2,0)


def make(mode,d,arm,axis,sign):
    qc=QuantumCircuit(QuantumRegister(3,"q"),ClassicalRegister(1,"meas"))
    qc.delay(6,0)
    for j in (1,2):
        if mode == "ground":
            qc.delay(6,j)
        else:
            qc.x(j)
    qc.barrier()
    had(qc)
    if sign == -1:
        qc.rz(math.pi,0)
    qc.barrier()
    parts = 2 if mode == "echo" else 1
    for _ in range(parts):
        if arm == "W":
            if d:
                qc.delay(TICKS*(d//parts),0)
        else:
            for _ in range(d//parts):
                qc.cz(0,1 if arm=="L" else 2)
        if parts == 2:
            qc.x(0)
    qc.barrier()
    if axis == "Y":
        qc.rz(-math.pi/2,0)
    had(qc)
    qc.measure(0,0)
    return qc


def signature(qc):
    payload = [(i.operation.name,[qc.find_bit(x).index for x in i.qubits],
                [qc.find_bit(x).index for x in i.clbits],list(i.operation.params))
               for i in qc.data]
    return hashlib.sha256(json.dumps(payload,separators=(",",":")).encode()).hexdigest()


def build(backend, live=False):
    require(backend.num_qubits==156 and math.isclose(backend.dt,4e-9,rel_tol=1e-9),"backend")
    circuits, rows, checks = [], [], []
    durations = {}
    for key,block,q,mode,d,arm,axis,sign in schedule():
        qc=make(mode,d,arm,axis,sign)
        v=Statevector.from_instruction(qc.remove_final_measurements(inplace=False))
        ideal=sign if axis=="X" else 0
        require(abs(v.probabilities([0])[0]-(1+ideal)/2)<1e-10,"ideal")
        full=QuantumCircuit(QuantumRegister(156,"q"),ClassicalRegister(1,"meas"))
        full.compose(qc,qubits=[q,q-1,q+1],inplace=True)
        for op in full.data:
            gate=op.operation.name
            if gate=="barrier":
                continue
            wires=tuple(full.find_bit(x).index for x in op.qubits)
            require(backend.target.instruction_supported(gate,wires),"unsupported")
            if gate=="cz":
                require(wires==(q,q-1 if arm=="L" else q+1),"edge")
            if gate=="measure":
                require(wires==(q,),"readout")
            if live and gate in ("x","cz"):
                ticks=backend.target[gate][wires].duration/backend.dt
                require(abs(ticks-(6 if gate=="x" else TICKS))<1e-6,"duration drift")
        require(full.count_ops().get("cz",0)==(0 if arm=="W" else d),"depth")
        rows.append(dict(key=key,block=block,target=q,mode=mode,depth=d,arm=arm,axis=axis,
                         sign=sign,sites=[q],shots=N,isa_sha256=signature(full)))
        us=round(full.estimate_duration(backend.target,unit="s")*1e6,6)
        if live:
            require(durations.setdefault((q,mode,d),us)==us, "unmatched time")
        checks.append(dict(key=key,target_us=us))
        circuits.append(full)
    return circuits,rows,checks


def plan(rows):
    return dict(backend="ibm_fez",plan="open",max_jobs=1,cap_s=CAP,seed=SEED,cz_ns=68,
                x_ns=24,shots=N*len(rows),quick_estimate_s=2+.00035*N*len(rows),schedule=rows)


if __name__=="__main__":
    _,rows,_=build(target())
    f=HERE/"plan.json"
    if sys.argv[1:]==["--freeze"]:
        require(not f.exists(),"already frozen")
        dump(f,plan(rows))
    require(json.loads(f.read_bytes())==plan(rows),"plan changed")
    print("Verified",len(rows),"circuits,",N*len(rows),"shots,",plan(rows)["quick_estimate_s"],"s")
