"""Frozen Fez diagnostic, native logical circuits, embeddings and resource guards."""
import hashlib
import json
import math
from pathlib import Path
import random
import sys

from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister, qasm2
from qiskit.quantum_info import Statevector

HERE = Path(__file__).resolve().parent
STUDY = HERE.parent
sys.path.insert(0, str(STUDY))
from compiler import target
from models import Case, aligned_error
from run import require, dump

N = 1024
CAP = 75
MODES = ("solo near0 near1 quiet1 far0 far1 four waitX selfX nearX farX "
         "waitCZ czL czR copyL copyR spin").split()
SPIN = STUDY/"pilot/strong-4-2-X.qasm"
X_TICKS, CZ_TICKS = 6, 17
SEED = 73109


def schedule():
    pairs = [(m, b) for m in MODES for b in (0, 1)]
    rng = random.Random(SEED)
    rng.shuffle(pairs)
    block = [("wide", 0, 1)]
    for i, (m, b) in enumerate(pairs):
        for q in ((1, 7) if i%2 == 0 else (7, 1)):
            block.append((m, b, q))
    block.append(("wide", 1, 1))
    for r, rows in enumerate([block, block[::-1]]):
        for m, b, q in rows:
            yield f"{r}-{m}-{b}-{q}", m, b, q


def had(qc, i):
    qc.rz(math.pi/2, i)
    qc.sx(i)
    qc.rz(math.pi/2, i)


def make(m, b, q):
    """Return an active circuit, physical embedding and physical read list in bit order."""
    near = [q-1, q+1]
    far = [6, 8] if q == 1 else [0, 2]
    group = list(range(q-1, q+3))
    if m == "spin":
        src = qasm2.loads(SPIN.read_text(), custom_instructions=qasm2.LEGACY_CUSTOM_INSTRUCTIONS)
        qc = src.remove_final_measurements(inplace=False)
        if b:
            qc.barrier()
            qc.x(range(4))
        qc.measure_all()
        return qc, group, group
    sites = [q]
    if m in ("near0", "near1", "quiet1", "nearX", "waitCZ", "czL", "czR"):
        sites += near
    elif m.startswith("far"):
        sites += far
    elif m.startswith("copy"):
        sites += [near[0 if m == "copyL" else 1]]
    elif m == "four":
        sites = group
    elif m == "wide":
        sites = list(range(12))
    read = [q] if m in ("quiet1","nearX","farX","waitCZ","czL","czR") else sites
    qc = QuantumCircuit(QuantumRegister(len(sites),"q"), ClassicalRegister(len(read),"meas"))
    def prep(i, bit):
        if bit:
            qc.x(i)
        else:
            qc.delay(X_TICKS, i, unit="dt")
    prep(sites.index(q), b)
    for j, site in enumerate(sites):
        if site == q:
            continue
        bit = b if m in ("four","wide") else int(m in ("near1","quiet1","far1","waitCZ","czL","czR"))
        prep(j, bit)
    qc.barrier()
    if m in ("waitX","selfX","nearX","farX"):
        for j in range(len(sites)):
            if (j == 0 and m == "selfX") or j > 0:
                for _ in range(32):
                    qc.x(j)
            else:
                qc.delay(32*X_TICKS,j)
    if m in ("waitCZ","czL","czR"):
        had(qc,0)
        qc.barrier()
        if m == "waitCZ":
            qc.delay(8*CZ_TICKS,0)
        else:
            for _ in range(8):
                qc.cz(0,1 if m == "czL" else 2)
        qc.barrier()
        had(qc,0)
    if m.startswith("copy"):
        had(qc,1)
        qc.cz(0,1)
        had(qc,1)
    qc.barrier()
    for j, site in enumerate(read):
        qc.measure(sites.index(site),j)
    return qc, sites, read


def validate_ideal(small, sites, read, m, b, q):
    qc = small.remove_final_measurements(inplace=False)
    state = Statevector.from_instruction(qc)
    if m == "spin":
        model = Case("strong",4,2).circuit(basis="X").remove_final_measurements(inplace=False)
        if b:
            model.x(range(4))
        require(aligned_error(Statevector.from_instruction(model).data,state.data)<1e-10,"spin")
    else:
        for site in read:
            want = b if site == q or m in ("copyL","copyR","four","wide") else int(m.endswith("1"))
            require(abs(state.probabilities([sites.index(site)])[want]-1)<1e-10, "ideal bit")


def signature(qc):
    payload = [(i.operation.name, [qc.find_bit(x).index for x in i.qubits],
                [qc.find_bit(x).index for x in i.clbits], list(i.operation.params))
               for i in qc.data]
    return hashlib.sha256(json.dumps(payload,separators=(",",":")).encode()).hexdigest()


def build(backend, live=False):
    require(backend.num_qubits == 156 and math.isclose(backend.dt,4e-9,rel_tol=1e-9),"target")
    circuits, specs, checks = [], [], []
    for key, m, b, q in schedule():
        small, sites, read = make(m,b,q)
        validate_ideal(small,sites,read,m,b,q)
        full = QuantumCircuit(QuantumRegister(156,"q"),ClassicalRegister(len(read),"meas"))
        full.compose(small,qubits=sites,inplace=True)
        for item in full.data:
            gate = item.operation.name
            if gate == "barrier":
                continue
            wires = tuple(full.find_bit(x).index for x in item.qubits)
            require(backend.target.instruction_supported(gate,wires), "unsupported")
            if live and m != "spin" and gate in ("x","cz"):
                ticks = backend.target[gate][wires].duration/backend.dt
                require(abs(ticks-(X_TICKS if gate=="x" else CZ_TICKS))<1e-6,"gate timing drift")
        require([full.find_bit(op.qubits[0]).index for op in full.data
                 if op.operation.name=="measure"]==read, "wiring")
        specs.append(dict(key=key, mode=m, bit=b, target=q, active=sites, sites=read,
                          shots=N, isa_sha256=signature(full)))
        checks.append(dict(key=key, target_us=round(full.estimate_duration(backend.target,unit="s")*1e6,6)))
        circuits.append(full)
    return circuits,specs,checks


def plan(rows):
    return dict(backend="ibm_fez", plan="open", max_jobs=1, cap_s=CAP, seed=SEED,
                x_ticks=X_TICKS, cz_ticks=CZ_TICKS, dt_ns=4, shots=N*len(rows),
                quick_estimate_s=2+.00035*N*len(rows), schedule=rows,
                spin_sha256=hashlib.sha256(SPIN.read_bytes()).hexdigest())


if __name__ == "__main__":
    _, rows, _ = build(target())
    p = HERE/"plan.json"
    if sys.argv[1:]==["--freeze"]:
        require(not p.exists(),"already frozen")
        dump(p,plan(rows))
    require(plan(rows)==json.loads(p.read_bytes()),"plan changed")
    print(len(rows),plan(rows)["shots"],plan(rows)["quick_estimate_s"])
