"""Synthetic ANF phase-oracle builder, CPU-only. No IBM imports or submission."""
import argparse
import json
from pathlib import Path
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

HERE = Path(__file__).resolve().parent

def wires_of(m):
    m = int(m)
    return [i for i in range(m.bit_length()) if (m >> i) & 1]

def phase(qc, monomial, wires):
    ws = [wires[i] for i in wires_of(monomial)]
    if not ws:
        qc.global_phase += 3.141592653589793
    elif len(ws) == 1:
        qc.z(ws[0])
    else:
        qc.h(ws[-1])
        qc.mcx(ws[:-1], ws[-1])
        qc.h(ws[-1])

def oracle(qc, anf, wires):
    for m in anf:
        phase(qc, m, wires)

def reflect(qc, wires):
    for w in wires:
        qc.h(w)
        qc.x(w)
    phase(qc, (1 << len(wires)) - 1, wires)
    for w in wires:
        qc.x(w)
        qc.h(w)

def encoder(f):
    p = f["n"] - f["d"]
    qc = QuantumCircuit(f["n"], name="graph")
    for i, anf in enumerate(f["graph"]):
        for m in anf:
            ws = [p+j for j in wires_of(m)]
            if not ws:
                qc.x(i)
            else:
                qc.mcx(ws, i)
    return qc.to_gate()

def build(f, arm):
    n, d = f["n"], f["d"]
    p = n-d
    qc = QuantumCircuit(d if arm == "reduced" else n)
    wires = list(range(qc.num_qubits))
    free = list(range(p,n)) if arm == "lifted" else wires
    enc = encoder(f) if arm == "lifted" else None
    for w in free:
        qc.h(w)
    if enc is not None:
        qc.append(enc, wires)
    anf = f["compiler"][{"full":"full","lifted":"residual","reduced":"reduced"}[arm]]
    for _ in range(f[arm]["iterations"]):
        oracle(qc, anf, wires)
        if enc is not None:
            qc.append(enc.inverse(), wires)
        reflect(qc, free)
        if enc is not None:
            qc.append(enc, wires)
    return qc

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    for f in json.loads((HERE/"results.json").read_text())["hardwareFixtures"]:
        ps = {}
        for arm in ("full","lifted","reduced"):
            qc = build(f, arm)
            rec = {"fixture":f["name"],"arm":arm,"qubits":qc.num_qubits,"logical_depth":qc.depth(),"logical_ops":dict(qc.count_ops())}
            if args.check:
                probs = Statevector.from_instruction(qc).probabilities()
                ps[arm] = probs
                marks = f["marks"] if arm == "reduced" else [f["encoded"][t] for t in f["marks"]]
                mass = sum(probs[i] for i in marks)
                assert abs(mass-f[arm]["success"]) < 1e-10
                rec["ideal_success"] = float(mass)
            print(json.dumps(rec,sort_keys=True))
        if args.check:
            assert max(abs(ps["lifted"][x]-ps["reduced"][i]) for i,x in enumerate(f["encoded"])) < 1e-10
            assert sum(ps["lifted"][x] for x in range(2**f["n"]) if x not in f["encoded"]) < 1e-10

if __name__ == "__main__":
    main()
