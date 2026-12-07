"""CPU verification of a two-qubit IX-24 normalized-defect preparation.

This fixture has an exact classical solution. Its logical gate recipe verifies
preparation and interference conventions; native routing and hardware execution
are separate work.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import numpy as np


HERE = Path(__file__).resolve().parent
TOL = 1e-11
IDENTITY = np.eye(2, dtype=complex)
H = np.array([[1, 1], [1, -1]], dtype=complex) / math.sqrt(2)
Y = np.array([[0, -1j], [1j, 0]], dtype=complex)
ZERO = np.array([1, 0, 0, 0], dtype=complex)
UNIFORM = np.ones(4, dtype=complex) / 2
ETA = np.array([-1, -1, -1, 3], dtype=complex) / (2 * math.sqrt(3))


def ry(angle):
    return np.array([[math.cos(angle / 2), -math.sin(angle / 2)],
                     [math.sin(angle / 2), math.cos(angle / 2)]], dtype=complex)


def one_qubit(gate, qubit):
    return np.kron(IDENTITY, gate) if qubit == 0 else np.kron(gate, IDENTITY)


def controlled(gate):
    """Control q1, target q0, in little-endian basis 00,01,10,11."""
    matrix = np.zeros((4, 4), dtype=complex)
    matrix[:2, :2] = IDENTITY
    matrix[2:, 2:] = gate
    return matrix


def recipe():
    alpha = 2 * math.asin(math.sqrt(5 / 6))
    delta = 2 * math.atan(-3) - math.pi / 2
    return {
        "schema": "ix24-normalized-defect-preparations-v1",
        "qubits": 2,
        "basis_order": ["00", "01", "10", "11"],
        "little_endian": "q0 is the least significant bit",
        "initial_basis_state": "00",
        "target_amplitudes": ["-1/(2*sqrt(3))", "-1/(2*sqrt(3))", "-1/(2*sqrt(3))", "3/(2*sqrt(3))"],
        "angle_definitions": {"alpha": "2*asin(sqrt(5/6))", "delta": "2*atan(-3)-pi/2"},
        "angle_values": {"alpha": alpha, "delta": delta},
        "global_phase": math.pi,
        "gates_in_execution_order": [
            {"gate": "ry", "qubit": 1, "angle": alpha, "formula": "alpha"},
            {"gate": "ry", "qubit": 0, "angle": math.pi / 2, "formula": "pi/2"},
            {"gate": "ry", "qubit": 0, "angle": delta / 2, "formula": "delta/2"},
            {"gate": "cx", "control": 1, "target": 0},
            {"gate": "ry", "qubit": 0, "angle": -delta / 2, "formula": "-delta/2"},
            {"gate": "cx", "control": 1, "target": 0},
        ],
        "logical_preparation_counts": {"ry": 4, "cx": 2, "clean_work_ancillas": 0},
        "controlled_use": {
            "global_phase_is_relative": True,
            "required_phase": "retain the preparation global phase pi on its controlling branch; also retain arg(exp(i*theta)-1) for the normalized defect",
            "compiled_controlled_gate_counts": None,
        },
        "cost_scope": "counts describe the unconditioned logical preparation; controlled selection, native synthesis and routing remain separately charged",
        "qpu_seconds": 0,
    }


def defect_unitary(preparations):
    matrix = np.eye(4, dtype=complex)
    x = np.array([[0, 1], [1, 0]], dtype=complex)
    for gate in preparations["gates_in_execution_order"]:
        operation = one_qubit(ry(gate["angle"]), gate["qubit"]) if gate["gate"] == "ry" else controlled(x)
        matrix = operation @ matrix
    return np.exp(1j * preparations["global_phase"]) * matrix


class Checks:
    def __init__(self):
        self.count = 0
        self.maximum_error = 0.0

    def close(self, actual, expected, label):
        error = float(np.linalg.norm(np.asarray(actual) - np.asarray(expected)))
        self.count += 1
        self.maximum_error = max(self.maximum_error, error)
        if not math.isfinite(error) or error > TOL:
            raise AssertionError(f"{label}: error {error}")


def interferometer(left, right, observable, checks):
    """Execute H, controlled preparations, controlled W, H on 3 qubits.

    The tag is q2. Block-diagonal preparation matrices retain both branches'
    complex phases. This is a matrix-level logical verification.
    """
    zero = np.zeros(8, dtype=complex)
    zero[0] = 1
    tag_h = np.kron(H, np.eye(4))
    multiplex = np.zeros((8, 8), dtype=complex)
    multiplex[:4, :4] = left
    multiplex[4:, 4:] = right
    control_w = np.eye(8, dtype=complex)
    control_w[4:, 4:] = observable
    full = tag_h @ control_w @ multiplex @ tag_h
    checks.close(full.conj().T @ full, np.eye(8), "full interferometer unitary")
    output = full @ zero
    success = float(np.vdot(output[:4], output[:4]).real)
    u, v = left @ ZERO, right @ ZERO
    checks.close(success, (1 + np.vdot(u, observable @ v).real) / 2, "Hadamard flag probability")
    return success


def run_pilot():
    checks = Checks()
    preparations = recipe()
    eta_prep = defect_unitary(preparations)
    alpha = preparations["angle_values"]["alpha"]
    delta = preparations["angle_values"]["delta"]
    expected_unitary = -controlled(ry(delta)) @ one_qubit(ry(math.pi / 2), 0) @ one_qubit(ry(alpha), 1)
    checks.close(eta_prep, expected_unitary, "full logical preparation identity")
    checks.close(eta_prep.conj().T @ eta_prep, np.eye(4), "defect preparation unitary")
    checks.close(eta_prep @ ZERO, ETA, "normalized defect prepared")
    checks.close(np.vdot(UNIFORM, ETA), 0, "defect orthogonal to uniform state")
    checks.close(np.vdot(ETA, ETA), 1, "defect normalized")
    uniform_prep = np.kron(H, H)
    observable = np.kron(IDENTITY, Y)
    effect = (np.eye(4) + observable) / 2
    checks.close(effect @ effect, effect, "Y-positive event is a projector")
    checks.close(observable.conj().T @ observable, np.eye(4), "event reflection is unitary")
    cases = []
    for label, angle in (("zero", 0.0), ("plus_pi_over_8", math.pi / 8),
                         ("minus_pi_over_8", -math.pi / 8), ("pi_over_2", math.pi / 2),
                         ("pi", math.pi)):
        omega = np.exp(1j * angle) - 1
        z = (3 + np.exp(1j * angle)) / 4
        unitary = np.diag([1, 1, 1, np.exp(1j * angle)])
        psi_prep = unitary @ uniform_prep
        psi = psi_prep @ ZERO
        proxy = z * UNIFORM
        defect = psi - proxy
        norm_defect = abs(omega) * math.sqrt(3) / 4
        r = abs(z)
        baseline = float(np.vdot(proxy, effect @ proxy).real)
        centered = baseline + (1 - r * r) / 2
        envelope = (1 + r) * norm_defect / 2
        probability = float(np.vdot(psi, effect @ psi).real)
        closed_form = 0.5 + math.sin(angle) / 4
        checks.close(defect, omega * math.sqrt(3) / 4 * ETA, "exact normalized defect formula")
        checks.close(np.linalg.norm(defect), norm_defect, "analytic defect norm")
        checks.close(r * r + norm_defect * norm_defect, 1, "orthogonal proxy and defect norm ledger")
        checks.close(probability, closed_form, "direct event classical formula")
        checks.close(centered, 0.5, "centered proxy baseline")
        row = {
            "name": label,
            "theta": angle,
            "proxy_norm": r,
            "defect_norm": norm_defect,
            "residual_envelope": envelope,
            "centered_baseline": centered,
            "direct_probability": probability,
            "closed_form_probability": closed_form,
        }
        if norm_defect > 1e-14:
            normalized_proxy_prep = (z / r) * uniform_prep
            normalized_defect_prep = (omega / abs(omega)) * eta_prep
            h_exact = interferometer(psi_prep, normalized_defect_prep, observable, checks)
            h_proxy = interferometer(normalized_proxy_prep, normalized_defect_prep, observable, checks)
            weights = [1 / (1 + r), r / (1 + r)]
            h = weights[0] * h_exact + weights[1] * h_proxy
            reconstructed = centered + envelope * (2 * h - 1)
            checks.close(reconstructed, probability, "signed residual reconstruction")
            # Remove exactly the global pi phase from the defect preparation.
            # It becomes a relative sign inside the tagged interferometer.
            wrong_defect_prep = -normalized_defect_prep
            wrong_exact = interferometer(psi_prep, wrong_defect_prep, observable, checks)
            wrong_proxy = interferometer(normalized_proxy_prep, wrong_defect_prep, observable, checks)
            wrong_h = weights[0] * wrong_exact + weights[1] * wrong_proxy
            wrong_probability = centered + envelope * (2 * wrong_h - 1)
            checks.close(wrong_h, 1 - h, "dropped global phase reverses signed mean")
            checks.close(wrong_probability, 0.5 - math.sin(angle) / 4,
                         "dropped relative phase produces wrong event correction")
            row.update({
                "tag_flag_probability_exact_branch": h_exact,
                "tag_flag_probability_proxy_branch": h_proxy,
                "index_weights": weights,
                "combined_flag_probability": h,
                "reconstructed_probability": reconstructed,
                "dropped_global_phase_probability": wrong_probability,
                "dropped_global_phase_absolute_error": abs(wrong_probability - probability),
            })
        else:
            checks.close(probability, centered, "zero residual needs no flag estimation")
            row.update({"combined_flag_probability": None, "reconstructed_probability": centered})
        cases.append(row)
    receipt = {
        "schema": "ix24-two-qubit-defect-pilot-v1",
        "qpu_seconds": 0,
        "arithmetic": "binary64 finite matrix verification",
        "numerical_checks": checks.count,
        "maximum_equality_error": float(f"{checks.maximum_error:.6g}"),
        "logical_defect_preparation": preparations["logical_preparation_counts"],
        "interferometer_qubits": 3,
        "event": "positive-Y outcome on q0; W=I tensor Y in little-endian data order",
        "cases": cases,
        "classical_baseline": "p(theta)=1/2+sin(theta)/4, available without sampling",
        "scope": "explicit normalized-defect access and coherent phase verification on a classically solved fixture; controlled native synthesis and routing are unmeasured",
    }
    return receipt, preparations


def compare(actual, expected, location="receipt"):
    if isinstance(actual, dict):
        if not isinstance(expected, dict) or actual.keys() != expected.keys():
            raise AssertionError(f"{location}: fields changed")
        for key in actual:
            compare(actual[key], expected[key], f"{location}.{key}")
    elif isinstance(actual, list):
        if not isinstance(expected, list) or len(actual) != len(expected):
            raise AssertionError(f"{location}: length changed")
        for i, (left, right) in enumerate(zip(actual, expected, strict=True)):
            compare(left, right, f"{location}[{i}]")
    elif isinstance(actual, float):
        if not isinstance(expected, (int, float)) or not math.isclose(actual, expected, rel_tol=1e-10, abs_tol=1e-11):
            raise AssertionError(f"{location}: {actual} differs from {expected}")
    elif actual != expected:
        raise AssertionError(f"{location}: {actual!r} differs from {expected!r}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--write", action="store_true")
    actions.add_argument("--check", action="store_true")
    args = parser.parse_args()
    receipt, preparations = run_pilot()
    for name, result in (("pilot.json", receipt), ("PREPARATIONS.json", preparations)):
        path = HERE / name
        if args.write:
            path.write_text(json.dumps(result, indent=2) + "\n")
        elif args.check:
            compare(result, json.loads(path.read_text()))
    print(json.dumps({"schema": receipt["schema"], "cases": len(receipt["cases"]),
                      "checks": receipt["numerical_checks"],
                      "maximum_equality_error": receipt["maximum_equality_error"],
                      "logical_defect_preparation": receipt["logical_defect_preparation"],
                      "qpu_seconds": 0}, indent=2))
