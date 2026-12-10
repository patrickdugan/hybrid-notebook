"""CPU audit of quantum-memory cuts in small, public Shor order-finding tasks.

The oracle uses modular arithmetic from N and a. Continued-fraction recovery
receives no order. Dense state tables are simulation fixtures, with their size
charged separately from any claim about a scalable reversible implementation.
"""
from __future__ import annotations

import hashlib
import json
import math

import numpy as np


TOL = 3e-11
CASES = ((15, 2), (21, 2), (33, 2), (35, 2))


def ceil_log2(value: int) -> int:
    if value < 1:
        raise ValueError("Dimension must be positive")
    return (value - 1).bit_length()


def modular_permutation(modulus: int, multiplier: int, dimension: int) -> np.ndarray:
    """Reversible multiplication on valid residues; out-of-range labels fixed."""
    if dimension < modulus or math.gcd(multiplier, modulus) != 1:
        raise ValueError("Need an invertible multiplier and sufficient dimension")
    permutation = np.arange(dimension)
    permutation[:modulus] = [(multiplier * w) % modulus for w in range(modulus)]
    assert sorted(permutation.tolist()) == list(range(dimension))
    return permutation


def continued_fraction_denominators(numerator: int, denominator: int):
    """Convergent denominators, in order, using integer Euclid arithmetic."""
    if not 0 <= numerator < denominator:
        raise ValueError("Expected a measured Fourier bin in range")
    old_q, q = 1, 0
    while denominator:
        quotient, remainder = divmod(numerator, denominator)
        new_q = quotient * q + old_q
        yield new_q
        old_q, q = q, new_q
        numerator, denominator = denominator, remainder


def recover_factor(bin_index: int, precision: int, modulus: int, base: int):
    """Fixed CF postprocessor; verifies each period candidate and output factor.

    Candidates are convergent denominators only. No order input, guessed
    multiples, or search through all candidate periods is used.
    """
    bin_index = int(bin_index)
    if bin_index == 0:
        return None
    for candidate in continued_fraction_denominators(bin_index, precision):
        if candidate > modulus:
            break
        if candidate <= 1 or candidate % 2 or pow(base, candidate, modulus) != 1:
            continue
        half = pow(base, candidate // 2, modulus)
        for value in (half - 1, half + 1):
            factor = math.gcd(value, modulus)
            if 1 < factor < modulus and modulus % factor == 0:
                return [factor, modulus // factor]
    return None


def success_mask(precision: int, modulus: int, base: int) -> np.ndarray:
    return np.array([recover_factor(y, precision, modulus, base) is not None
                     for y in range(precision)], dtype=bool)


def direct_oracle_distribution(values, output_dimension: int) -> np.ndarray:
    """Exact finite-state simulation of |x>|f(x)>, followed by the control QFT."""
    values = np.asarray(values, dtype=int)
    precision = len(values)
    amplitudes = np.zeros((precision, output_dimension), dtype=complex)
    amplitudes[np.arange(precision), values] = 1 / math.sqrt(precision)
    transformed = np.fft.fft(amplitudes, axis=0, norm="ortho")
    return np.sum(np.abs(transformed) ** 2, axis=1)


def phase_oracle_distribution(signs) -> np.ndarray:
    """Clean scalar phase-oracle output; workspace for evaluation is uncharged."""
    amplitudes = np.asarray(signs, dtype=float) / math.sqrt(len(signs))
    return np.abs(np.fft.fft(amplitudes, norm="ortho")) ** 2


def coordinate_blocks(dimension: int, capacity: int):
    if dimension % capacity or capacity < 1:
        raise ValueError("Use an integral coordinate partition")
    rows = []
    for start in range(0, dimension, capacity):
        operator = np.zeros((dimension, dimension), dtype=complex)
        ids = np.arange(start, start + capacity)
        operator[ids, ids] = 1
        rows.append(operator)
    return rows


def prefix_codec(dimension: int, prefix_values):
    """One-outcome codec synthesized from the public prefix table.

    Extra source basis vectors use hidden encoding Kraus operators into the
    first code level. The decoder restores a full-dimensional residue system.
    """
    support = sorted(set(map(int, prefix_values)))
    capacity = 1 << ceil_log2(len(support))
    code_support = support + [i for i in range(dimension) if i not in support][:capacity - len(support)]
    main = np.zeros((dimension, dimension), dtype=complex)
    main[code_support, code_support] = 1
    operators = [main]
    for label in range(dimension):
        if label not in code_support:
            operator = np.zeros_like(main)
            operator[code_support[0], label] = 1
            operators.append(operator)
    return operators, capacity, code_support


def reset_channel(dimension: int, target: int = 1):
    rows = []
    for label in range(dimension):
        operator = np.zeros((dimension, dimension), dtype=complex)
        operator[target, label] = 1
        rows.append(operator)
    return rows


def channel_checks(operators, source_probabilities):
    dimension = len(source_probabilities)
    complete = sum((k.conj().T @ k for k in operators),
                   start=np.zeros((dimension, dimension), dtype=complex))
    residual = float(np.max(np.abs(complete - np.eye(dimension))))
    assert residual < TOL
    fidelity = sum(abs(np.dot(source_probabilities, np.diag(k))) ** 2 for k in operators)
    return float(fidelity), residual


def mid_cut_distribution(modulus: int, base: int, precision: int,
                         prefix_size: int, operators) -> np.ndarray:
    """Compute a^u, channel the residue, then multiply by a^(L v), x=u+L v."""
    if precision % prefix_size:
        raise ValueError("Prefix size must divide the phase precision")
    dimension = operators[0].shape[0]
    prefix_values = np.array([pow(base, u, modulus) for u in range(prefix_size)])
    suffix_size = precision // prefix_size
    permutations = np.array([modular_permutation(
        modulus, pow(base, prefix_size * v, modulus), dimension)
        for v in range(suffix_size)])
    inverse = np.argsort(permutations, axis=1)
    result = np.zeros(precision)
    for operator in operators:
        initial = operator[:, prefix_values].T
        if not np.any(initial):
            continue
        amplitudes = initial[:, inverse].transpose(1, 0, 2).reshape(precision, dimension)
        transformed = np.fft.fft(amplitudes / math.sqrt(precision), axis=0, norm="ortho")
        result += np.sum(np.abs(transformed) ** 2, axis=1)
    assert abs(float(result.sum()) - 1) < TOL
    return result


def terminal_cut_distribution(values, dimension: int, operators):
    """Apply a local channel after modular exponentiation, before control QFT."""
    precision = len(values)
    amplitudes = np.zeros((precision, dimension), dtype=complex)
    amplitudes[np.arange(precision), values] = 1 / math.sqrt(precision)
    # Work operations commute with the control Fourier transform. This order
    # executes the same channel and avoids repeating the FFT per hidden index.
    transformed = np.fft.fft(amplitudes, axis=0, norm="ortho")
    result = np.zeros(precision)
    for operator in operators:
        changed = transformed @ operator.T
        result += np.sum(np.abs(changed) ** 2, axis=1)
    assert abs(float(result.sum()) - 1) < TOL
    return result


def channel_record(name, operators, capacity, outcomes, probabilities,
                   observed, baseline, accepted, *, hidden_indices=None):
    fidelity, tp_residual = channel_checks(operators, probabilities)
    return {
        "name": name, "boundary_quantum_dimension": int(capacity),
        "boundary_qubits": ceil_log2(capacity), "declared_actual_outcomes": int(outcomes),
        "fixed_classical_bits": ceil_log2(outcomes),
        "hidden_composite_kraus_indices": len(operators) if hidden_indices is None else hidden_indices,
        "squared_entanglement_fidelity_at_cut": fidelity,
        "factor_recovery_probability": float(observed @ accepted),
        "total_variation_from_full_oracle": float(np.abs(observed - baseline).sum() / 2),
        "trace_preservation_residual": tp_residual,
        "distribution_sum": float(observed.sum()),
        "classical_outcome_use": "decoder selection only; factor postprocessing receives the Fourier bin and public parameters",
    }


def hash_oracle_audit(values, dimension, accepted, baseline):
    """Exhaust all public linear hash masks; retain the uniform-mask average."""
    precision = len(values)
    bit_average, phase_average = np.zeros(precision), np.zeros(precision)
    bit_scores, phase_scores, rows = [], [], []
    for mask in range(dimension):
        bits = np.array([(int(value) & mask).bit_count() % 2 for value in values])
        bit_probability = direct_oracle_distribution(bits, 2)
        phase_probability = phase_oracle_distribution(1 - 2 * bits)
        bit_average += bit_probability / dimension
        phase_average += phase_probability / dimension
        bit_score, phase_score = float(bit_probability @ accepted), float(phase_probability @ accepted)
        bit_scores.append(bit_score); phase_scores.append(phase_score)
        rows.append({"mask": mask, "bit_hash_factor_probability": bit_score,
                     "phase_hash_factor_probability": phase_score})
    spike = np.zeros(precision); spike[0] = 1
    bit_error = float(np.max(np.abs(bit_average - (baseline + spike) / 2)))
    phase_error = float(np.max(np.abs(phase_average - baseline)))
    assert bit_error < TOL and phase_error < TOL
    assert not accepted[0]
    assert abs(float(bit_average @ accepted) - float(baseline @ accepted) / 2) < TOL
    assert abs(float(phase_average @ accepted) - float(baseline @ accepted)) < TOL
    return {"public_hash_family": "h_s(w)=parity(s & w)", "masks": dimension,
            "classical_random_seed_bits": ceil_log2(dimension),
            "mask_policy": "uniform over every mask, including zero; no selection using successful factors",
            "bit_hash_output_qubits": 1, "phase_hash_logical_output_dimension": 1,
            "phase_kickback_target_qubits_if_used": 1,
            "bit_hash_average_factor_probability": float(bit_average @ accepted),
            "phase_hash_average_factor_probability": float(phase_average @ accepted),
            "bit_hash_factor_probability_range": [min(bit_scores), max(bit_scores)],
            "phase_hash_factor_probability_range": [min(phase_scores), max(phase_scores)],
            "bit_hash_distribution_identity_max_error": bit_error,
            "phase_hash_distribution_identity_max_error": phase_error,
            "per_mask": rows,
            "workspace_status": "Clean hashed modular exponentiation is assumed by this output-state audit; total reversible workspace and oracle synthesis cost remain unestablished",
            "dense_simulator_oracle_table_entries": precision,
            "identities": ["E_s p_bit(y)=(p_full(y)+1[y=0])/2", "E_s p_phase(y)=p_full(y)"]}


def run_study(seed=20261210):
    cases, assertions = [], 0
    for modulus, base in CASES:
        n = ceil_log2(modulus); dimension = 1 << n; precision = 1 << (2 * n)
        values = np.array([pow(base, x, modulus) for x in range(precision)])
        accepted = success_mask(precision, modulus, base)
        baseline = direct_oracle_distribution(values, dimension)
        assert abs(float(baseline.sum()) - 1) < TOL
        assert all(modulus % recover_factor(y, precision, modulus, base)[0] == 0
                   for y in np.flatnonzero(accepted))
        assertions += 2
        cuts = []
        for prefix_size in (2, 4, 8):
            prefix_values = [pow(base, u, modulus) for u in range(prefix_size)]
            counts = np.bincount(prefix_values, minlength=dimension)
            probabilities = counts / prefix_size
            identity = mid_cut_distribution(modulus, base, precision, prefix_size, [np.eye(dimension)])
            assert float(np.max(np.abs(identity-baseline))) < TOL
            codec, capacity, code_support = prefix_codec(dimension, prefix_values)
            coded = mid_cut_distribution(modulus, base, precision, prefix_size, codec)
            assert float(np.max(np.abs(coded-baseline))) < TOL
            codec_row = channel_record("public_prefix_lossless_codec", codec, capacity, 1,
                                       probabilities, coded, baseline, accepted)
            assert abs(codec_row["squared_entanglement_fidelity_at_cut"] - 1) < TOL
            codec_row.update({"public_prefix_table_entries": prefix_size,
                              "code_support": code_support,
                              "synthesis_inputs": ["modulus", "base", "prefix_size"],
                              "prefix_table_has_repeated_residue": len(set(prefix_values)) < prefix_size,
                              "first_return_to_one_visible_in_prefix_table": next(
                                  (u for u in range(1, prefix_size) if prefix_values[u] == 1), None),
                              "order_supplied_to_encoder": False})
            arms = [codec_row]
            for capacity in (dimension // 2, dimension // 4, 1):
                operators = coordinate_blocks(dimension, capacity)
                observed = mid_cut_distribution(modulus, base, precision, prefix_size, operators)
                row = channel_record("coordinate_blocks", operators, capacity, len(operators),
                                     probabilities, observed, baseline, accepted)
                row["active_outcomes_at_this_source"] = sum(bool(np.any(counts[start:start+capacity]))
                                                            for start in range(0, dimension, capacity))
                arms.append(row)
            cuts.append({"prefix_size": prefix_size, "prefix_control_bits": ceil_log2(prefix_size),
                         "source_rank": int(np.count_nonzero(counts)),
                         "source_spectrum": [[int(c), prefix_size] for c in sorted(counts, reverse=True) if c],
                         "full_residue_qubits": n, "decoded_residue_qubits_before_continuation": n,
                         "retained_control_qubits_in_this_bulk_simulation": 2*n,
                         "bulk_peak_qubits_excluding_arithmetic_ancillas": 3*n,
                         "peak_qubit_reduction_certified": 0,
                         "scope": "Boundary codecs are followed by a full-width decoder before the remaining controlled arithmetic",
                         "arms": arms})
            assertions += 3 + 2 * len(arms)
        final_counts = np.bincount(values, minlength=dimension)
        terminal = reset_channel(dimension)
        terminal_probability = terminal_cut_distribution(values, dimension, terminal)
        assert float(np.max(np.abs(terminal_probability - baseline))) < TOL
        terminal_row = channel_record("terminal_discard_and_prepare_one", terminal, 1, 1,
                                      final_counts/precision, terminal_probability, baseline, accepted)
        terminal_row["work_qubits_after_final_oracle"] = 0
        terminal_row["peak_qubit_reduction_certified"] = 0
        hashes = hash_oracle_audit(values, dimension, accepted, baseline)
        assertions += 7
        oracle_digest = hashlib.sha256(json.dumps(values.tolist(), separators=(",", ":")).encode()).hexdigest()
        cases.append({"modulus": modulus, "base": base, "modulus_bits": n,
                      "phase_precision": precision, "control_bits": 2*n,
                      "work_basis_dimension": dimension,
                      "modular_oracle_table_sha256": oracle_digest,
                      "baseline_factor_probability": float(baseline @ accepted),
                      "uniform_bin_factor_probability": float(accepted.mean()),
                      "accepted_bins": np.flatnonzero(accepted).tolist(),
                      "postprocessor": "CF convergent denominators; modular period check; gcd verification; no secret order input",
                      "cuts": cuts, "terminal_channel": terminal_row, "hash_oracles": hashes})
    return {"study": "TGB-03 factoring boundary and hash-oracle CPU audit", "seed": seed,
            "random_sampling_used": False, "qpu_seconds": 0,
            "precision": "float64 exact finite-state model; integer modular arithmetic and verified postprocessing",
            "cases": cases, "recorded_assertions": assertions,
            "case_count": len(cases), "mid_oracle_cuts": sum(len(c["cuts"]) for c in cases),
            "mid_oracle_channel_arms": sum(len(cut["arms"]) for c in cases for cut in c["cuts"]),
            "hash_masks_evaluated": sum(c["hash_oracles"]["masks"] for c in cases),
            "gates_or_total_workspace_savings_claimed": False}


if __name__ == "__main__":
    print(json.dumps(run_study(), indent=2, sort_keys=True))
