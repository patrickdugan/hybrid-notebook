"""Optional Qiskit bridge: CPU parity, shot simulation and circuit export.
No cloud credentials, network calls or QPU submission.
"""
import argparse
import json
import math
from pathlib import Path

from qiskit import QuantumCircuit, qasm3, transpile, __version__
from qiskit.circuit.library import PauliEvolutionGate
from qiskit.quantum_info import Pauli, SparsePauliOp, Statevector


def build_circuit(circuit):
    n = circuit["qubits"]
    qc = QuantumCircuit(n)
    for g in circuit["gates"]:
        theta = math.atan2(g["s"], g["c"])
        qc.append(PauliEvolutionGate(
            SparsePauliOp.from_list([(g["pauli"], 1.0)]),
            time=theta / 2,
        ), range(n))
    return qc


def measurement_circuit(circuit, basis, measure=True):
    if len(basis) != circuit["qubits"] or any(a not in "XYZ" for a in basis):
        raise ValueError("invalid measurement basis")
    qc = build_circuit(circuit)
    for q, axis in enumerate(reversed(basis)):
        if axis == "Y":
            qc.sdg(q)
        if axis in ("X", "Y"):
            qc.h(q)
    if measure:
        qc.measure_all()
    return qc


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--plan", required=True, type=Path)
    p.add_argument("--reference", type=Path)
    p.add_argument("--qasm-dir", type=Path)
    p.add_argument("--counts-out", type=Path)
    p.add_argument("--shots", type=int, default=2048)
    args = p.parse_args()
    plan = json.loads(args.plan.read_text())
    if plan["schema"] != "hybrid-debugger-counts-v1":
        raise ValueError("unsupported plan")
    circuit = plan["circuit"]
    summary = {"qiskit": __version__}
    if args.reference:
        report = json.loads(args.reference.read_text())
        if circuit != report["circuit"]:
            raise ValueError("reference circuit mismatch")
        st = Statevector.from_instruction(build_circuit(circuit))
        errors = []
        for term in report["observables"]:
            v = complex(st.expectation_value(Pauli(term["pauli"])))
            errors.append(abs(v - int(term["numerator"]) / int(term["denominator"])))
        summary.update(terms=len(errors), max_abs_error=max(errors))
        if max(errors) > 1e-10:
            raise ValueError(f"Qiskit parity failed: {max(errors)}")
    if args.qasm_dir:
        args.qasm_dir.mkdir(parents=True, exist_ok=True)
        for i, group in enumerate(plan["groups"], start=1):
            qc = transpile(measurement_circuit(circuit, group["basis"]),
                           basis_gates=["rz", "sx", "x", "cx"], optimization_level=0)
            (args.qasm_dir / f"basis-{i}.qasm").write_text(qasm3.dumps(qc))
        summary["qasm_files"] = len(plan["groups"])
    if args.counts_out:
        if not 1 <= args.shots <= 1_000_000:
            raise ValueError("invalid shot count")
        for i, group in enumerate(plan["groups"]):
            st = Statevector.from_instruction(measurement_circuit(circuit, group["basis"], False))
            st.seed(72123 + i)
            group["counts"] = {str(k): int(v) for k, v in st.sample_counts(args.shots).items()}
        plan["source"] = {"kind": "synthetic", "label": "Ideal Qiskit statevector samples; no QPU"}
        args.counts_out.parent.mkdir(parents=True, exist_ok=True)
        args.counts_out.write_text(json.dumps(plan, indent=2) + "\n")
        summary["simulated_shots"] = args.shots * len(plan["groups"])
    print(json.dumps(summary))


if __name__ == "__main__":
    main()
