"""Local Qiskit circuit builder for explicit synthetic mark-list controls.
No runtime-service imports, account access, network calls, or hardware submission.
Requires Qiskit. Run --check to compare ideal Statevector probabilities.
Little-endian bit order: integer bit i corresponds to qubit i.
"""
import argparse
import json
from pathlib import Path
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

def mark(qc, wires, value):
    for i, wire in enumerate(wires):
        if not (value >> i) & 1:
            qc.x(wire)
    if len(wires) == 1:
        qc.z(wires[0])
    else:
        target = wires[-1]
        qc.h(target)
        qc.mcx(wires[:-1], target)
        qc.h(target)
    for i, wire in enumerate(wires):
        if not (value >> i) & 1:
            qc.x(wire)

def diffuser(qc, wires):
    for i in wires:
        qc.h(i)
    mark(qc, wires, 0)
    for i in wires:
        qc.h(i)
    # mark(0) gives I - 2|0><0|; up to global sign this is Grover diffusion.

def encoder(f):
    qc = QuantumCircuit(f["n"], name="affine")
    for row in f["rref"]:
        if row["rhs"]:
            qc.x(row["pivot"])
        for i in f["free"]:
            if (row["mask"] >> i) & 1:
                qc.cx(i, row["pivot"])
    return qc.to_gate()

def build(f, arm):
    if arm not in ("full", "lifted", "reduced"):
        raise ValueError("arm")
    n = f["d"] if arm == "reduced" else f["n"]
    qc = QuantumCircuit(n, name=f["name"] + "_" + arm)
    wires = list(range(n))
    free = f["free"] if arm == "lifted" else wires
    enc = encoder(f) if arm == "lifted" else None
    for i in free:
        qc.h(i)
    if enc is not None:
        qc.append(enc, wires)
    marks = f["markedLabels"] if arm == "reduced" else f["markedFull"]
    for _ in range(f[arm]["iterations"]):
        for x in marks:
            mark(qc, wires, x)
        if enc is not None:
            qc.append(enc.inverse(), wires)
        diffuser(qc, free)
        if enc is not None:
            qc.append(enc, wires)
    return qc, marks

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    fixtures = json.loads((Path(__file__).parent / "results.json").read_text())["hardwareFixtures"]
    for f in fixtures:
        for arm in ("full", "lifted", "reduced"):
            qc, marks = build(f, arm)
            result = {"fixture": f["name"], "arm": arm, "qubits": qc.num_qubits,
                      "logical_depth": qc.depth(), "logical_ops": dict(qc.count_ops())}
            if args.check:
                probs = Statevector.from_instruction(qc).probabilities()
                mass = sum(float(probs[x]) for x in marks)
                assert abs(mass - f[arm]["idealSuccess"]) < 1e-10
                result["ideal_success"] = mass
            print(json.dumps(result, sort_keys=True))
if __name__ == "__main__":
    main()
