"""Independent CPU validation for the finite spin-lab grid.

Qiskit evaluates every declared Pauli expectation in floating point.
SciPy computes small-chain ground references, independently of the circuits.
No hardware service or credentials are used.
"""
import argparse
import json
import math
import platform
from pathlib import Path
from time import perf_counter

import numpy as np
import scipy
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import eigsh
from qiskit import QuantumCircuit, __version__ as qiskit_version
from qiskit.circuit.library import PauliEvolutionGate
from qiskit.quantum_info import Pauli, SparsePauliOp, Statevector


def statevector(circuit):
    n = circuit["qubits"]
    qc = QuantumCircuit(n)
    for g in circuit["gates"]:
        qc.append(PauliEvolutionGate(
            SparsePauliOp.from_list([(g["pauli"], 1.0)]),
            time=math.atan2(g["s"], g["c"]) / 2,
        ), range(n))
    return Statevector.from_instruction(qc)


def floating_grid(report):
    values = {}
    maximum = 0.0
    checks = 0
    t = perf_counter()
    for c in report["candidates"]:
        e, ref = c["experiment"], c["reference"]
        st = statevector(e["circuit"])
        nums = ref["numerators"]
        if len(nums) != len(e["observables"]):
            raise ValueError("expectation roster mismatch")
        v = {}
        for i, o in enumerate(e["observables"]):
            got = complex(st.expectation_value(Pauli(o["pauli"])))
            want = int(nums[i]) / int(ref["denominator"])
            error = abs(got - want)
            maximum = max(maximum, error)
            if error > 1e-10:
                raise ValueError(f"{c['id']} {o['id']}: {error}")
            v[o["id"]] = got.real
            checks += 1
        values[c["id"]] = v
    ms = (perf_counter() - t) * 1000
    return values, maximum, checks, ms


def reference(report, values):
    n = report["options"]["n"]
    size = 1 << n
    i = np.arange(size, dtype=np.int64)
    bonds = report["bonds"]
    expected_bonds = [[j, j + 1] for j in range(n - 1)]
    if report["options"]["boundary"] == "ring":
        expected_bonds.append([0, n - 1])
    if bonds != expected_bonds:
        raise ValueError("lattice mismatch")
    diag = -sum(1 - 2 * (((i >> a) ^ (i >> b)) & 1) for a, b in bonds)
    flip = coo_matrix(
        (np.ones(size * n),
         (np.tile(i, n), np.concatenate([i ^ (1 << q) for q in range(n)]))),
        shape=(size, size),
    ).tocsr()
    zmean = (n - 2 * np.array([int(x).bit_count() for x in i])) / n
    out = []
    max_energy_error = 0.0
    count = 0
    for f in report["fields"]:
        h = f["fieldMilli"] / 1000
        H = diags(diag.astype(float)) - h * flip
        if h == 0:
            # Choose the all-zero representative of the degenerate ground space.
            ground, v = -float(len(bonds)), np.eye(1, size)[0]
        else:
            es, vs = eigsh(H, k=1, which="SA", v0=np.ones(size) / np.sqrt(size), tol=1e-12)
            ground, v = float(es[0]), vs[:, 0]
        residual = float(np.linalg.norm(H @ v - ground * v))
        if residual > 1e-8:
            raise ValueError(f"ground eigensolver residual: {residual}")
        energies = {
            key: -sum(row[f"ZZ {a}-{b}"] for a, b in bonds) -
            h * sum(row[f"X {q}"] for q in range(n))
            for key, row in values.items()
        }
        e = int(f["best"]["energy"]["num"]) / int(f["best"]["energy"]["den"])
        selected = energies[f["best"]["candidate"]]
        error = max(abs(e - selected), abs(e - min(energies.values())))
        max_energy_error = max(error, max_energy_error)
        if error > 1e-9 or min(energies.values()) < ground - 1e-8:
            raise ValueError(f"field ranking or variational bound failed: {h}")
        uniform = int(f["uniformProductEnergy"]["num"]) / int(f["uniformProductEnergy"]["den"])
        x = min(1.0, h*n/(2*len(bonds)))
        if abs(uniform - (-len(bonds)*(1-x*x)-h*n*x)) > 1e-10 or uniform < ground - 1e-8:
            raise ValueError("uniform product reference failed")
        count += len(energies)
        out.append({
            "fieldMilli": f["fieldMilli"], "groundEnergy": ground,
            "residualNorm": residual, "candidateEnergy": e,
            "gap": e - ground,
            "groundMx": float(np.vdot(v, flip @ v).real / n),
            "groundMz2": float(np.dot(abs(v) ** 2, zmean ** 2)),
        })
    return out, count, max_energy_error


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--sweep", required=True, type=Path)
    p.add_argument("--out", required=True, type=Path)
    p.add_argument("--repetitions", type=int, default=3)
    a = p.parse_args()
    if not 1 <= a.repetitions <= 10:
        raise ValueError("repetitions must be 1..10")
    report = json.loads(a.sweep.read_text())
    if report["schema"] != "hybrid-spin-lab-v1" or not 3 <= report["options"]["n"] <= 12:
        raise ValueError("unsupported sweep")
    floating_grid(report)  # one warmup
    times = []
    max_error = 0.0
    for _ in range(a.repetitions):
        values, error, checks, ms = floating_grid(report)
        times.append(ms)
        max_error = max(max_error, error)
    fields, evaluations, energy_error = reference(report, values)
    result = {
        "schema": "spin-lab-independent-v1", "n": report["options"]["n"],
        "boundary": report["options"]["boundary"], "qiskit": qiskit_version,
        "numpy": np.__version__, "scipy": scipy.__version__,
        "platform": platform.platform(),
        "method": "Qiskit Statevector full observable roster; SciPy sparse Hermitian smallest-eigenvalue solve",
        "expectationChecks": checks, "energyEvaluations": evaluations,
        "maxAbsExpectationError": max_error, "maxAbsEnergyError": energy_error,
        "qiskitSamplesMs": times, "qiskitMedianMs": float(np.median(times)),
        "fields": fields,
    }
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result))


if __name__ == "__main__":
    main()
