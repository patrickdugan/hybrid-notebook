"""Exact public toy phase-oracle compilation into Boolean phase monomials.

Classical preparation exhausts the padded binary domain. A monomial of degree
d denotes Z for d=1, CZ for d=2, or a d-qubit controlled phase for d>2.
Native decomposition costs and circuit state preparation are separate.
"""
from __future__ import annotations

from collections import Counter
from fractions import Fraction
import hashlib
import json

import numpy as np

from elliptic_cpu import CURVES, basis_for, compressed_point_label, public_tables, oracle_distribution, scores


def anf_monomials(truth):
    """Mobius transform on the subset lattice, with exact GF(2) arithmetic."""
    size = len(truth)
    if size == 0 or size & (size - 1):
        raise ValueError("Truth-table length must be a positive power of two")
    if any(value not in (0, 1) for value in truth):
        raise ValueError("Truth-table entries must be bits")
    coefficients = list(truth)
    for bit in range((size - 1).bit_length()):
        for mask in range(size):
            if mask & (1 << bit):
                coefficients[mask] ^= coefficients[mask ^ (1 << bit)]
    return [mask for mask, coefficient in enumerate(coefficients) if coefficient]


def evaluate_anf(monomials, assignment):
    value = 0
    for mask in monomials:
        value ^= int(assignment & mask == mask)
    return value


def public_phase_bit(curve, public_key, a, b):
    """Direct group arithmetic; this evaluator receives public P,Q,q only."""
    if a >= curve.q or b >= curve.q:
        return 0
    point = curve.add(curve.multiply(a, curve.generator), curve.multiply(b, public_key))
    return compressed_point_label(point) & 1


def compile_public_phase(curve, public_key):
    if not curve.on_curve(public_key) or curve.multiply(curve.q, public_key) is not None:
        raise ValueError("Public key must be a point in the declared subgroup")
    n = (curve.q - 1).bit_length()
    width = 1 << n
    table, _, _, _ = public_tables(curve, public_key)
    basis, _, _, _ = basis_for(curve)
    labels = [compressed_point_label(point) for point in basis]
    truth = [0] * (width * width)
    for b in range(curve.q):
        for a in range(curve.q):
            truth[a + width * b] = labels[int(table[a, b])] & 1
    monomials = anf_monomials(truth)
    return {"input_bits_per_scalar": n, "binary_width": width, "truth": truth,
            "monomials": monomials, "group_table": table, "point_labels": labels}


def apply_phase_monomials(state, monomials):
    """Apply the explicit diagonal phase gates to a binary state vector."""
    output = np.array(state, dtype=complex, copy=True)
    assignments = np.arange(len(output))
    for mask in monomials:
        output[(assignments & mask) == mask] *= -1
    return output


def run_study():
    cases = []
    checks = 0
    worst = 0.0
    for curve in (curve for curve in CURVES if curve.q in (7, 11, 19)):
        # The scalar creates a public test fixture. The compiler and the
        # independent oracle evaluator accept public points only.
        fixture_scalar = 2
        public_key = curve.multiply(fixture_scalar, curve.generator)
        compiled = compile_public_phase(curve, public_key)
        width, n, q = compiled["binary_width"], compiled["input_bits_per_scalar"], curve.q
        truth, monomials = compiled["truth"], compiled["monomials"]
        for assignment in range(width * width):
            a, b = assignment % width, assignment // width
            observed = evaluate_anf(monomials, assignment)
            expected = public_phase_bit(curve, public_key, a, b)
            assert observed == expected == truth[assignment]
            checks += 1
        initial = np.zeros(width * width, complex)
        target = np.zeros_like(initial)
        for b in range(q):
            for a in range(q):
                index = a + width * b
                initial[index] = 1 / q
                target[index] = (-1) ** public_phase_bit(curve, public_key, a, b) / q
        output = apply_phase_monomials(initial, monomials)
        residual = float(np.max(np.abs(output - target)))
        assert residual == 0.0
        assert abs(np.vdot(output, output).real - 1) < 2e-12
        checks += 2
        valid = output.reshape(width, width).T[:q, :q]
        observed = np.abs(np.fft.fft2(valid, norm="ortho")) ** 2
        labels = np.array(compiled["point_labels"]) & 1
        expected = oracle_distribution(compiled["group_table"], labels, phase=True)
        fourier_residual = float(np.max(np.abs(observed - expected)))
        assert fourier_residual < 2e-12
        metric = scores(observed, curve, public_key)
        count0 = int(np.count_nonzero(labels == 0))
        count1 = q - count0
        recovery = Fraction(1) - Fraction((count0 - count1) ** 2, q * q)
        assert abs(metric["verified_ratio_recovery"] - float(recovery)) < 2e-12
        assert abs(metric["fourier_relation_probability"] - 1) < 2e-12
        checks += 3
        worst = max(worst, residual, fourier_residual)
        degrees = Counter(mask.bit_count() for mask in monomials)
        point_bits = max(compiled["point_labels"]).bit_length()
        cases.append({
            "curve": {"field_prime": curve.p, "a": curve.a, "b": curve.b,
                      "generator": list(curve.generator), "group_order": q},
            "public_key": list(public_key), "fixture_scalar_for_audit_only": fixture_scalar,
            "compiler_inputs": "public curve, generator P, public Q, subgroup order q",
            "input_layout": "a occupies the low n bits; b occupies the high n bits",
            "input_bits_per_scalar": n, "abstract_oracle_live_input_qubits": 2 * n,
            "abstract_phase_output_ancillas": 0,
            "classical_truth_table_entries": width * width,
            "valid_scalar_pairs": q * q,
            "padding_scalar_pairs": width * width - q * q,
            "padding_rule": "phase +1 whenever a>=q or b>=q",
            "public_point_table_entries": q * q,
            "preprocessing_is_per_public_key": True,
            "distinct_subgroup_elements_enumerated_per_public_key": q,
            "setup_contains_classical_discrete_log_lookup": True,
            "classical_key_recovery_from_setup": "The enumerated list [a]P contains Q at index d; scanning it reveals d after O(q) group additions",
            "hash": "compressed_point_label(aP+bQ) & 1",
            "truth_table_sha256": hashlib.sha256(bytes(truth)).hexdigest(),
            "anf_monomials": monomials,
            "anf_degree_histogram": {str(degree): count for degree, count in sorted(degrees.items())},
            "anf_total_terms": len(monomials),
            "global_phase_terms": degrees.get(0, 0),
            "nonconstant_phase_operations": len(monomials) - degrees.get(0, 0),
            "maximum_phase_gate_degree": max(degrees, default=0),
            "phase_gate_incidence_count": sum(mask.bit_count() for mask in monomials),
            "explicit_point_label_bits": point_bits,
            "value_output_oracle_input_plus_label_qubits": 2 * n + point_bits,
            "subgroup_index_bits_with_table_encoding": n,
            "exact_truth_inputs_checked": width * width,
            "phase_state_residual": residual, "fourier_residual": fourier_residual,
            "fixed_hash_fiber_sizes": [count0, count1],
            "phase_recovery_exact": [recovery.numerator, recovery.denominator],
            **metric,
            "classical_synthesis_scaling": "Per-public-key truth table has 4^n entries; Mobius transform costs O(n*4^n) bit operations; full subgroup enumeration also exposes a classical solution lookup",
            "circuit_scope": "Exact abstract diagonal phase oracle; arbitrary-degree controlled phase operations are primitive in this receipt",
            "native_gate_decomposition": "uncompiled",
            "state_preparation_and_qft": "ideal valid-input preparation and Z_q Fourier transforms used for validation; their gate synthesis is separate",
            "semiclassical_recycling_composed": False,
            "polynomial_scale_construction_established": False,
        })
    return {"study": "TGB-03 exact toy public phase-oracle compiler", "qpu_seconds": 0,
            "checks": checks, "compiled_public_oracles": len(cases),
            "maximum_numeric_residual": worst, "cases": cases}


if __name__ == "__main__":
    print(json.dumps(run_study(), indent=2, sort_keys=True))
