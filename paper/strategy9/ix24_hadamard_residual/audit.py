"""Finite CPU audit for the IX-24 Hadamard residual bridge.

The dense arrays are independent small-instance checks, not implementations of
an efficient simulator or of a hardware state-preparation algorithm.
"""

from __future__ import annotations

import argparse
from fractions import Fraction
import json
import math
from pathlib import Path
import random

import numpy as np


HERE = Path(__file__).resolve().parent
SEED = 2405
TOL = 3e-10


def real(value):
    if abs(complex(value).imag) > TOL:
        raise AssertionError(f"Expected real scalar, got {value}")
    return float(complex(value).real)


def norm(vector):
    return float(np.linalg.norm(vector))


def outer(vector):
    return np.outer(vector, vector.conj())


def expectation(vector, operator):
    return real(np.vdot(vector, operator @ vector))


def rounded(value):
    return round(float(value), 12)


class Checks:
    def __init__(self):
        self.count = 0
        self.maximum_error = 0.0

    def close(self, actual, expected, label, tolerance=TOL):
        error = norm(np.asarray(actual) - np.asarray(expected))
        self.count += 1
        self.maximum_error = max(self.maximum_error, error)
        if not math.isfinite(error) or error > tolerance:
            raise AssertionError(f"{label}: error {error} exceeds {tolerance}")

    def bound(self, actual, upper, label):
        self.count += 1
        if not math.isfinite(actual) or not math.isfinite(upper) or actual > upper + TOL:
            raise AssertionError(f"{label}: {actual} exceeds {upper}")

    def receipt(self):
        return {"checks": self.count, "maximum_equality_error": float(f"{self.maximum_error:.6g}")}


def normalized_random(width, rng):
    values = np.array([complex(rng.randint(-8, 8), rng.randint(-8, 8)) for _ in range(width)])
    if norm(values) == 0:
        values[0] = 1
    return values / norm(values)


def shell_embedding(prime, exponent):
    size = prime ** exponent
    shells = [[0]]
    for j in range(1, exponent + 1):
        shells.append([prime ** (exponent - j) * a for a in range(1, prime ** j) if a % prime])
    embedding = np.zeros((size, exponent + 1), dtype=complex)
    for j, shell in enumerate(shells):
        embedding[shell, j] = 1 / math.sqrt(len(shell))
    return shells, embedding


def dft(size):
    labels = np.arange(size)
    return np.exp(2j * math.pi * np.outer(labels, labels) / size) / math.sqrt(size)


def projector_for(size, family, rng):
    if family == "diagonal":
        return np.diag([int((x % 3) != 1) for x in range(size)]).astype(complex)
    return outer(normalized_random(size, rng))


def tagged_overlap(u, v, projector, checks):
    """Execute a tagged two-branch Hadamard transform in an explicit vector."""
    before = np.concatenate((u, v)) / math.sqrt(2)
    after = np.concatenate((before[:len(u)] + before[len(u):],
                            before[:len(u)] - before[len(u):])) / math.sqrt(2)
    plus, minus = after[:len(u)], after[len(u):]
    mean = expectation(plus, projector) - expectation(minus, projector)
    second = expectation(plus, projector) + expectation(minus, projector)
    checks.close(mean, np.vdot(u, projector @ v).real, "tagged projected overlap")
    checks.close(second, (expectation(u, projector) + expectation(v, projector)) / 2,
                 "tagged outcome second moment")
    reflection = 2 * projector - np.eye(len(u))
    branch_v = reflection @ v
    flag_zero = (u + branch_v) / 2
    success = float(np.vdot(flag_zero, flag_zero).real)
    checks.close(success, (1 + np.vdot(u, branch_v).real) / 2, "centered Hadamard flag")
    return success


def audit_orbit_leakage(rng):
    checks = Checks()
    rows = []
    state_checks = 0
    specifications = [(2, n) for n in range(1, 6)] + [(3, n) for n in range(1, 4)] + [(5, n) for n in range(1, 3)]
    for prime, exponent in specifications:
        shells, embedding = shell_embedding(prime, exponent)
        size = prime ** exponent
        projection = embedding @ embedding.conj().T
        fourier = dft(size)
        checks.close(embedding.conj().T @ embedding, np.eye(exponent + 1), "orbit isometry")
        checks.close(projection @ fourier, fourier @ projection, "Fourier invariant subspace")
        checks.close(fourier.conj().T @ fourier, np.eye(size), "Fourier unitarity")
        largest_leakage = 0.0
        for strength in (0.0, 0.03, 0.4, 1.3):
            angles = np.array([strength * rng.randint(-5, 5) / 3 for _ in range(size)])
            phases = np.exp(1j * angles)
            means = np.array([phases[shell].mean() for shell in shells])
            unitary = np.diag(phases)
            leakage_map = (np.eye(size) - projection) @ unitary @ embedding
            checks.close(embedding.conj().T @ unitary @ embedding, np.diag(means), "orbit phase means")
            squared = np.maximum(0, 1 - np.abs(means) ** 2)
            checks.close(leakage_map.conj().T @ leakage_map, np.diag(squared), "orthogonal leakage columns")
            operator_norm = float(np.linalg.svd(leakage_map, compute_uv=False)[0])
            checks.close(operator_norm ** 2, float(squared.max()), "phase leakage operator norm squared")
            largest_leakage = max(largest_leakage, operator_norm)
            for _ in range(5):
                coefficients = normalized_random(exponent + 1, rng)
                actual = leakage_map @ coefficients
                predicted = float(np.dot(np.abs(coefficients) ** 2, squared))
                checks.close(norm(actual) ** 2, predicted, "state-specific phase leakage")
                state_checks += 1
        rows.append({"prime": prime, "exponent": exponent, "ambient_dimension": size,
                     "compressed_dimension": exponent + 1, "largest_tested_leakage_norm": rounded(largest_leakage)})
    return {**checks.receipt(), "phase_cases": 4 * len(specifications), "state_cases": state_checks, "families": rows}


def audit_trajectories(rng):
    checks = Checks()
    interferometers = Checks()
    rows = []
    for prime, exponent in ((2, 2), (2, 3), (2, 4), (2, 5), (3, 2), (3, 3), (5, 2)):
        shells, embedding = shell_embedding(prime, exponent)
        size = prime ** exponent
        projection = embedding @ embedding.conj().T
        fourier = dft(size)
        coefficients = normalized_random(exponent + 1, rng)
        initial = embedding @ coefficients
        for strength in (0.0, 0.02, 0.2, 1.2):
            layers = []
            for k in range(3):
                # Depths two and three split binary unit orbits as well as
                # odd-prime orbits; depth-one binary masks are radial.
                modulus = prime ** min(exponent, k % 2 + 2)
                residue = (k + 1) % modulus
                phase = np.array([np.exp(1j * strength * (k + 1) * int(x % modulus == residue))
                                  for x in range(size)])
                layers.extend((np.diag(phase), fourier if k % 2 == 0 else fourier.conj().T))
            exact = initial.copy()
            proxy = initial.copy()
            defects = []
            for layer in layers:
                exact = layer @ exact
                before_projection = layer @ proxy
                next_proxy = projection @ before_projection
                defect = before_projection - next_proxy
                checks.close(np.vdot(next_proxy, defect), 0, "orthogonal local defect")
                defects.append(defect)
                proxy = next_proxy
            propagated = []
            suffix = np.eye(size, dtype=complex)
            for index in range(len(layers) - 1, -1, -1):
                propagated.append(suffix @ defects[index])
                suffix = suffix @ layers[index]
            propagated.reverse()
            residual = sum(propagated, np.zeros(size, dtype=complex))
            weights = np.array([norm(d) for d in defects])
            total_weight = float(weights.sum())
            proxy_norm = norm(proxy)
            proxy_square_loss = max(0.0, 1 - proxy_norm ** 2)
            checks.close(exact, proxy + residual, "propagated defect telescoping")
            checks.close(norm(exact), 1, "exact trajectory norm")
            checks.close(float(weights @ weights), proxy_square_loss, "projected norm loss")
            checks.bound(total_weight ** 2, len(layers) * proxy_square_loss,
                         "Cauchy bound on total local defect norm")
            checks.bound(norm(exact - proxy), total_weight, "global error bounded by defect norm sum")
            effects = []
            for effect_family in ("diagonal", "rank_one"):
                effect = projector_for(size, effect_family, rng)
                reflection = 2 * effect - np.eye(size)
                checks.close(reflection.conj().T @ reflection, np.eye(size), "event reflection unitary")
                probability = expectation(exact, effect)
                baseline = expectation(proxy, effect)
                cross = 2 * np.vdot(proxy, effect @ residual).real
                quadratic = expectation(residual, effect)
                checks.close(probability, baseline + cross + quadratic, "quadratic event correction")
                centered_baseline = baseline + (1 - proxy_norm ** 2) / 2
                centered_linear = sum(np.vdot(exact + proxy, reflection @ term).real / 2 for term in propagated)
                centered_quadratic = np.vdot(proxy, reflection @ residual).real + expectation(residual, reflection) / 2
                expanded_quadratic = sum(np.vdot(proxy, reflection @ term).real for term in propagated)
                expanded_quadratic += sum(np.vdot(left, reflection @ right).real / 2
                                          for left in propagated for right in propagated)
                checks.close(probability, centered_baseline + centered_linear, "centered linear correction")
                checks.close(probability, centered_baseline + centered_quadratic, "centered quadratic correction")
                checks.close(centered_quadratic, expanded_quadratic, "expanded pair-index residual")
                linear_envelope = (1 + proxy_norm) * total_weight / 2
                quadratic_envelope = proxy_norm * total_weight + total_weight ** 2 / 2
                checks.bound(abs(probability - centered_baseline), linear_envelope, "centered linear envelope")
                checks.bound(abs(probability - centered_baseline), quadratic_envelope, "centered quadratic envelope")
                # The vector below is a finite verification of weighted coherent
                # branches. Its dense construction is not a cheap-preparation claim.
                flag_probability = None
                if total_weight > 1e-10 and proxy_norm > 1e-10:
                    normalized_proxy = proxy / proxy_norm
                    branch_probabilities = []
                    branch_weights = []
                    for weight, term in zip(weights, propagated, strict=True):
                        if weight > 0:
                            normalized_term = term / weight
                            for vector, outer_weight in ((exact, 1.0), (normalized_proxy, proxy_norm)):
                                branch_probabilities.append(tagged_overlap(vector, normalized_term, effect, interferometers))
                                branch_weights.append(outer_weight * weight / ((1 + proxy_norm) * total_weight))
                    flag_probability = sum(w * p for w, p in zip(branch_weights, branch_probabilities, strict=True))
                    checks.close(sum(branch_weights), 1, "coherent branch distribution")
                    checks.close(probability, centered_baseline + linear_envelope * (2 * flag_probability - 1),
                                 "centered residual flag reconstruction")
                effects.append({"effect": effect_family, "exact_probability": rounded(probability),
                                "unnormalized_proxy_probability": rounded(baseline),
                                "centered_baseline": rounded(centered_baseline),
                                "linear_residual_envelope": rounded(linear_envelope),
                                "quadratic_residual_envelope": rounded(quadratic_envelope),
                                "signed_correction": rounded(probability - centered_baseline),
                                "flag_probability": None if flag_probability is None else rounded(flag_probability)})
            rows.append({"prime": prime, "exponent": exponent, "strength": strength,
                         "layers": len(layers), "proxy_norm_squared": rounded(proxy_norm ** 2),
                         "local_squared_norm_sum": rounded(float(weights @ weights)),
                         "local_norm_sum": rounded(total_weight), "actual_vector_error": rounded(norm(exact - proxy)),
                         "effects": effects})
    return {**checks.receipt(), "trajectories": len(rows), "event_checks": 2 * len(rows),
            "interferometer_checks": interferometers.receipt(), "cases": rows}


def audit_projected_states(rng):
    checks = Checks()
    rows = []
    for size in (2, 4, 8):
        first = normalized_random(size, rng)
        second = normalized_random(size, rng)
        second -= first * np.vdot(first, second)
        second /= norm(second)
        for epsilon in (0.0, 1 / 4096, 1 / 64, 1 / 4, 1 / 2, 1.0):
            t = math.sqrt(epsilon)
            psi = math.sqrt(1 - epsilon) * first + t * second
            chi_plus = math.sqrt((1 - t) / 2) * first + math.sqrt((1 + t) / 2) * second
            chi_minus = math.sqrt((1 + t) / 2) * first - math.sqrt((1 - t) / 2) * second
            density_difference = outer(psi) - outer(first)
            checks.close(np.vdot(chi_plus, chi_minus), 0, "residual eigenstates orthogonal")
            checks.close(density_difference, t * (outer(chi_plus) - outer(chi_minus)), "rank-two density residual")
            checks.close(density_difference @ chi_plus, t * chi_plus, "positive residual eigenstate")
            checks.close(density_difference @ chi_minus, -t * chi_minus, "negative residual eigenstate")
            witness = outer(chi_plus)
            witness_gap = expectation(psi, witness) - expectation(first, witness)
            checks.close(witness_gap, t, "sharp general-effect residual envelope")
            max_commuting_gap = 0.0
            for a, b in ((0, 0), (0, 1), (1, 0), (1, 1)):
                effect = a * outer(first) + b * outer(second)
                gap = expectation(psi, effect) - expectation(first, effect)
                checks.close(gap, epsilon * (b - a), "commuting event sector correction")
                centered = (1 - epsilon) * a + epsilon / 2
                checks.close(expectation(psi, effect), centered + (epsilon / 2) * (2 * b - 1),
                             "centered positive-sector residual flag")
                checks.bound(abs(expectation(psi, effect) - centered), epsilon / 2,
                             "centered positive-sector envelope")
                max_commuting_gap = max(max_commuting_gap, abs(gap))
            for _ in range(4):
                effect = outer(normalized_random(size, rng))
                probability = expectation(psi, effect)
                baseline = expectation(first, effect)
                off_diagonal = 2 * math.sqrt(epsilon * (1 - epsilon)) * np.vdot(first, effect @ second).real
                diagonal = (1 - epsilon) * baseline + epsilon * expectation(second, effect)
                checks.close(probability, diagonal + off_diagonal, "coherence term retained")
                b_plus, b_minus = expectation(chi_plus, effect), expectation(chi_minus, effect)
                # A coherent label selects chi_plus with the event flag and
                # chi_minus with its complement. These are orthogonal labels.
                flag_branch_plus = effect @ chi_plus / math.sqrt(2)
                flag_branch_minus = (np.eye(size) - effect) @ chi_minus / math.sqrt(2)
                flag = norm(np.concatenate((flag_branch_plus, flag_branch_minus))) ** 2
                checks.close(flag, (b_plus + 1 - b_minus) / 2, "complemented-branch flag")
                checks.close(probability, baseline + t * (2 * flag - 1), "optimal envelope flag reconstruction")
                checks.bound(abs(probability - baseline), t, "general event trace-distance bound")
            rows.append({"dimension": size, "epsilon": epsilon,
                         "largest_commuting_gap": rounded(max_commuting_gap),
                         "commuting_centered_envelope": epsilon / 2,
                         "sharp_general_gap": rounded(witness_gap)})
    return {**checks.receipt(), "projected_state_cases": len(rows), "cases": rows,
            "scope": "epsilon is the leakage of the final exact state, not accumulated loss of a projected trajectory"}


def audit_partial_phases():
    checks = Checks()
    cases = 0
    directions = []
    for size in (2, 4, 8, 16, 32):
        uniform = np.ones(size, dtype=complex) / math.sqrt(size)
        for inside_count in sorted({1, size // 2, size - 1}):
            inside = np.zeros(size, dtype=complex)
            outside = np.zeros(size, dtype=complex)
            inside[:inside_count] = 1 / math.sqrt(inside_count)
            outside[inside_count:] = 1 / math.sqrt(size - inside_count)
            fraction = inside_count / size
            direction = math.sqrt(1 - fraction) * inside - math.sqrt(fraction) * outside
            checks.close(norm(direction), 1, "partial-phase defect direction normalized")
            checks.close(np.vdot(uniform, direction), 0, "partial-phase defect direction orthogonal")
            for angle in (0.01, 0.2, -0.7, math.pi):
                phases = np.ones(size, dtype=complex)
                phases[:inside_count] = np.exp(1j * angle)
                mean_phase = (1 - fraction) + fraction * np.exp(1j * angle)
                defect = phases * uniform - mean_phase * uniform
                factor = (np.exp(1j * angle) - 1) * math.sqrt(fraction * (1 - fraction))
                checks.close(defect, factor * direction, "closed partial-phase defect")
                checks.close(norm(defect) ** 2, 1 - abs(mean_phase) ** 2, "partial-phase norm loss")
                checks.close(norm(defect), abs(factor), "small-angle defect magnitude")
                cases += 1
            directions.append({"ambient_dimension": size, "inside_count": inside_count,
                               "inside_fraction": fraction, "direction_independent_of_phase_angle": True})
    return {**checks.receipt(), "phase_cases": cases, "directions": directions,
            "preparation_contract": "preparing normalized inside and outside states, and their weighted superposition, remains a charged operation"}


def audit_repeated_projection():
    checks = Checks()
    plus = np.array([1, 1], dtype=complex) / math.sqrt(2)
    minus = np.array([1, -1], dtype=complex) / math.sqrt(2)
    projection = outer(plus)
    effect = outer(minus)
    rows = []
    for repetitions in (4, 16, 64, 256):
        angle = math.pi / (2 * repetitions)
        unitary = np.diag([np.exp(1j * angle), np.exp(-1j * angle)])
        exact, proxy = plus.copy(), plus.copy()
        weights = []
        for _ in range(repetitions):
            exact = unitary @ exact
            intermediate = unitary @ proxy
            next_proxy = projection @ intermediate
            weights.append(norm(intermediate - next_proxy))
            proxy = next_proxy
        loss = 1 - norm(proxy) ** 2
        checks.close(exact, 1j * minus, "coherent accumulation exact endpoint")
        checks.close(proxy, math.cos(angle) ** repetitions * plus, "projected contraction endpoint")
        checks.close(sum(w * w for w in weights), loss, "repeated projection squared norm ledger")
        checks.close(expectation(exact, effect), 1, "commuting event exact probability")
        checks.close(expectation(proxy, effect), 0, "commuting event projected probability")
        checks.bound(norm(exact - proxy), sum(weights), "repeated projection valid norm-sum bound")
        checks.close(projection @ effect, effect @ projection, "counterexample event commutes")
        if not expectation(exact, effect) - expectation(proxy, effect) > loss:
            raise AssertionError("Counterexample failed to reject proxy loss as exact-state leakage")
        rows.append({"repetitions": repetitions, "angle": rounded(angle),
                     "projected_norm_loss": rounded(loss), "sum_local_defect_norms": rounded(sum(weights)),
                     "exact_final_leakage": rounded(1 - expectation(exact, projection)),
                     "exact_event_probability": rounded(expectation(exact, effect)),
                     "unnormalized_proxy_event_probability": rounded(expectation(proxy, effect)),
                     "actual_vector_error": rounded(norm(exact - proxy))})
    # Renormalizing the projected vector erases even its norm-loss receipt.
    renormalized = proxy / norm(proxy)
    checks.close(norm(renormalized), 1, "renormalized proxy norm")
    checks.close(expectation(renormalized, effect), 0, "renormalization does not restore event")
    return {**checks.receipt(), "cases": rows,
            "rejected_substitution": "using projected norm loss as the leakage epsilon of the final exact state"}


def fraction_text(value):
    return f"{value.numerator}/{value.denominator}"


def audit_general_proxy_and_merging():
    checks = Checks()
    exact = np.array([1, 0], dtype=complex)
    effect = outer(exact)
    reflection = 2 * effect - np.eye(2)
    rows = []
    for scale in (0.0, 0.8, 1.2):
        proxy = scale * exact
        defect = exact - proxy
        r, total_weight = norm(proxy), norm(defect)
        baseline = expectation(proxy, effect)
        centered = baseline + (1 - r * r) / 2
        correction = np.vdot(exact + proxy, reflection @ defect).real / 2
        envelope = (1 + r) * total_weight / 2
        checks.close(expectation(exact, effect), centered + correction, "general proxy centered identity")
        checks.bound(abs(correction), envelope, "general proxy centered bound")
        rows.append({"proxy_scale": scale, "proxy_norm": r,
                     "norm_sum": rounded(total_weight), "centered_offset": rounded(centered),
                     "centered_envelope": rounded(envelope),
                     "envelope_at_most_norm_sum": envelope <= total_weight + 1e-12})
    if rows[-1]["envelope_at_most_norm_sum"]:
        raise AssertionError("Norm-increasing control failed to detect the contraction hypothesis")
    # Repeated contributions to one canonical atom must first be added as
    # complex coefficients. Taking magnitudes first spends a false residual.
    coefficients = [complex(3, 4), complex(-3, -4)]
    merged = sum(coefficients)
    premerge_l1 = sum(abs(c) for c in coefficients)
    checks.close(merged * exact, np.zeros(2), "identical-label coherent cancellation")
    checks.close(abs(merged), 0, "coherent merged coefficient norm")
    # A zero vector can also have a nonzero canonical coefficient L1 norm in
    # an overcomplete dictionary. Merging identical labels does not resolve
    # dependencies among different atoms.
    second = np.array([0, 1], dtype=complex)
    diagonal = (exact + second) / math.sqrt(2)
    dependent_vector = exact + second - math.sqrt(2) * diagonal
    checks.close(dependent_vector, np.zeros(2), "overcomplete dictionary cancellation")
    return {**checks.receipt(), "proxy_controls": rows,
            "identical_label_cancellation": {"l1_before_merging": premerge_l1, "l1_after_merging": abs(merged)},
            "distinct_label_dependency": {"state_norm": rounded(norm(dependent_vector)),
                                          "coefficient_l1": rounded(2 + math.sqrt(2))},
            "scope": "the centered identity permits noncontractive proxies; R <= S requires proxy norm <= 1"}


def audit_ix17_and_sign():
    checks = Checks()
    original = []
    proxy = []
    residual = []
    conditional = []
    for j in range(8):
        b = int(bool(j & 4) and (j & 3) != 3)
        for selector in range(8):
            f = b ^ int(selector == 7)
            original.append(f)
            proxy.append(b)
            residual.append(f - b)
            if selector == 7:
                conditional.append(f - b)
    average = lambda values: Fraction(sum(values), len(values))
    variance = lambda values: average([v * v for v in values]) - average(values) ** 2
    p0, probability, gamma = average(proxy), average(original), Fraction(1, 8)
    mean = average(conditional)
    flag = (1 + mean) / 2
    assert (p0, probability, mean, flag) == (Fraction(3, 8), Fraction(13, 32), Fraction(1, 4), Fraction(5, 8))
    assert p0 + gamma * (2 * flag - 1) == probability
    direct_variance = variance(original)
    raw_residual_variance = variance(residual)
    conditional_variance = gamma ** 2 * variance(conditional)
    assert (direct_variance, raw_residual_variance, conditional_variance) == (
        Fraction(247, 1024), Fraction(127, 1024), Fraction(15, 1024))
    # Equal magnitudes of opposite signed means give identical bare return
    # probabilities, while the ancilla retains the sign.
    sign_rows = []
    walsh = np.array([[1]], dtype=float)
    for _ in range(3):
        walsh = np.block([[walsh, walsh], [walsh, -walsh]]) / math.sqrt(2)
    for negative_count in (3, 5):
        signs = np.array([-1] * negative_count + [1] * (8 - negative_count))
        initial = np.ones(8, dtype=complex) / math.sqrt(8)
        phase_state = signs * initial
        signed_mean = float(signs.mean())
        bare = abs((walsh @ phase_state)[0]) ** 2
        flag_zero = norm((initial + phase_state) / 2) ** 2
        checks.close(bare, signed_mean ** 2, "bare Walsh return loses sign")
        checks.close(flag_zero, (1 + signed_mean) / 2, "Hadamard ancilla retains sign")
        sign_rows.append({"signed_mean": signed_mean, "bare_return_probability": rounded(bare),
                          "ancilla_zero_probability": rounded(flag_zero)})
    checks.close(sign_rows[0]["bare_return_probability"], sign_rows[1]["bare_return_probability"],
                 "opposite signs have the same return probability")
    assert sign_rows[0]["ancilla_zero_probability"] != sign_rows[1]["ancilla_zero_probability"]
    return {**checks.receipt(), "enumerated_joint_inputs": len(original),
            "enumerated_disagreement_inputs": len(conditional),
            "classical_proxy": fraction_text(p0), "exact_probability": fraction_text(probability),
            "disagreement_probability": fraction_text(gamma), "conditional_signed_mean": fraction_text(mean),
            "flag_probability": fraction_text(flag),
            "variance_per_sample": {"direct": fraction_text(direct_variance),
                                    "unconditional_coupled_residual": fraction_text(raw_residual_variance),
                                    "directly_prepared_conditional_residual": fraction_text(conditional_variance)},
            "equal_cost_variance_ratio_direct_over_conditional": fraction_text(direct_variance / conditional_variance),
            "conditional_sample_cost_break_even_vs_unit_direct_cost": fraction_text(direct_variance / conditional_variance),
            "rejection_expected_raw_trials_per_conditional_sample": fraction_text(1 / gamma),
            "rejection_cost_times_conditional_variance": fraction_text(conditional_variance / gamma),
            "strongest_classical_baseline": "exact symbolic evaluation gives 13/32 without sampling",
            "cost_scope": "per-sample variances are exact; gate costs and coherent preparation costs are not inferred",
            "sign_controls": sign_rows}


def run_audit():
    rng = random.Random(SEED)
    return {
        "schema": "ix24-hadamard-residual-v1",
        "seed": SEED,
        "qpu_seconds": 0,
        "arithmetic": "binary64 dense finite checks; exact Fraction arithmetic for the IX17 fixture",
        "orbit_leakage": audit_orbit_leakage(rng),
        "projected_trajectories": audit_trajectories(rng),
        "final_state_projection": audit_projected_states(rng),
        "partial_phase_defects": audit_partial_phases(),
        "repeated_projection_counterexample": audit_repeated_projection(),
        "general_proxy_and_merging": audit_general_proxy_and_merging(),
        "ix17_estimator_and_sign": audit_ix17_and_sign(),
    }


def compare(actual, expected, location="receipt"):
    if isinstance(actual, dict):
        if not isinstance(expected, dict) or actual.keys() != expected.keys():
            raise AssertionError(f"{location}: dictionary fields changed")
        for key in actual:
            compare(actual[key], expected[key], f"{location}.{key}")
    elif isinstance(actual, list):
        if not isinstance(expected, list) or len(actual) != len(expected):
            raise AssertionError(f"{location}: list length changed")
        for i, (left, right) in enumerate(zip(actual, expected, strict=True)):
            compare(left, right, f"{location}[{i}]")
    elif isinstance(actual, float):
        if not isinstance(expected, (float, int)) or not math.isclose(actual, expected, rel_tol=1e-10, abs_tol=1e-10):
            raise AssertionError(f"{location}: {actual} differs from {expected}")
    elif actual != expected:
        raise AssertionError(f"{location}: {actual!r} differs from {expected!r}")


def summary(result):
    return {
        "schema": result["schema"],
        "phase_leakage_cases": result["orbit_leakage"]["phase_cases"],
        "state_specific_leakage_cases": result["orbit_leakage"]["state_cases"],
        "projected_trajectories": result["projected_trajectories"]["trajectories"],
        "trajectory_events": result["projected_trajectories"]["event_checks"],
        "projected_state_cases": result["final_state_projection"]["projected_state_cases"],
        "partial_phase_cases": result["partial_phase_defects"]["phase_cases"],
        "projection_counterexamples": len(result["repeated_projection_counterexample"]["cases"]),
        "qpu_seconds": result["qpu_seconds"],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--check", action="store_true", help="compare with the frozen receipt")
    actions.add_argument("--write", action="store_true", help="write a new receipt after all checks pass")
    args = parser.parse_args()
    computed = run_audit()
    path = HERE / "results.json"
    if args.check:
        compare(computed, json.loads(path.read_text()))
    elif args.write:
        path.write_text(json.dumps(computed, indent=2) + "\n")
    print(json.dumps(summary(computed), indent=2))
