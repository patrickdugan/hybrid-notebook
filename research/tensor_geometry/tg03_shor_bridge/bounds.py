"""Exact resource and Fourier-task ledgers for the TGB-03 Shor bridge.

The task frontier concerns the registered Fourier relation and ratio decoder.
It is conditional on arbitrary character-basis operations being available.
It supplies no lower bound on all algorithms for factoring or discrete logs.
"""
from __future__ import annotations

from collections import Counter
from fractions import Fraction as F
import itertools


def _positive(*values):
    if any(not isinstance(value, int) or value < 1 for value in values):
        raise ValueError("Parameters must be positive integers")


def flat_source_fidelity_upper(rank: int, dimension: int, outcomes: int) -> F:
    _positive(rank, dimension, outcomes)
    return min(F(1), F(dimension, rank), F(outcomes * dimension**2, rank**2))


def relation_retention_optimum(order: int, dimension: int, outcomes: int) -> F:
    """Character-state survival frontier with arbitrary encode/decode basis."""
    _positive(order, dimension, outcomes)
    return F(min(order, outcomes * dimension), order)


def registered_ratio_optimum(prime_order: int, dimension: int, outcomes: int) -> F:
    """Prime-order relation decoder, discarding the zero Fourier frequency."""
    _positive(prime_order, dimension, outcomes)
    return F(min(prime_order - 1, outcomes * dimension), prime_order)


def minimum_relation_outcomes(order: int, dimension: int) -> int:
    _positive(order, dimension)
    return (order + dimension - 1) // dimension


def minimum_flat_preservation_qubits(rank: int, target: F) -> int:
    """Necessary width from F_e <= k/rank, with unlimited actual outcomes."""
    _positive(rank)
    target = F(target)
    if not 0 < target <= 1:
        raise ValueError("Target fidelity must lie in (0,1]")
    required = rank * target
    dimension = (required.numerator + required.denominator - 1) // required.denominator
    return (dimension - 1).bit_length()


def character_partition_ledger(order: int, dimension: int) -> dict:
    _positive(order, dimension)
    full, tail = divmod(order, dimension)
    sizes = [dimension] * full + ([tail] if tail else [])
    return {"order": order, "dimension": dimension, "sizes": sizes,
            "outcomes": len(sizes), "relation_retention": F(1),
            "registered_ratio_success": F(order - 1, order),
            "entanglement_fidelity": F(sum(size**2 for size in sizes), order**2),
            "basis_cost_scope": "Character-basis synthesis and restored arithmetic width are charged separately"}


def hashed_oracle_success(labels) -> F:
    """Exact prime-order ratio success for a deterministic function of the point."""
    labels = tuple(labels)
    if not labels:
        raise ValueError("At least one source label is required")
    counts = Counter(labels)
    return F(1) - sum((F(size, len(labels))**2 for size in counts.values()), F(0))


def phase_hash_success(bits) -> F:
    bits = tuple(bits)
    if not bits or any(bit not in (0, 1) for bit in bits):
        raise ValueError("A nonempty binary hash is required")
    mean = F(sum(1 - 2 * bit for bit in bits), len(bits))
    return F(1) - mean**2


def shift_compatible_labels(labels) -> bool:
    """Whether the source-cycle shift induces a permutation on hash labels."""
    labels = tuple(labels)
    if not labels:
        raise ValueError("A nonempty cyclic labeling is required")
    transition = {}
    for i, value in enumerate(labels):
        following = labels[(i + 1) % len(labels)]
        if value in transition and transition[value] != following:
            return False
        transition[value] = following
    return len(set(transition.values())) == len(transition)


def order_finding_source_upper(control_dimension: int, order: int, dimension: int) -> F:
    """Schmidt-number bound from the exact finite exponent-window spectrum."""
    _positive(control_dimension, order, dimension)
    rank = min(control_dimension, order)
    dimension = min(dimension, rank)
    full, remainder = divmod(control_dimension, order)
    return F(dimension * full + min(dimension, remainder), control_dimension)


def rational(value: F):
    return [value.numerator, value.denominator]


def run_study() -> dict:
    checks = 0
    frontiers, partitions, hash_averages, source_windows = [], [], [], []
    for order in (3, 5, 7, 11, 13, 17):
        for dimension in range(1, min(4, order)):
            partition = character_partition_ledger(order, dimension)
            assert partition["outcomes"] == minimum_relation_outcomes(order, dimension)
            assert sum(partition["sizes"]) == order
            checks += 2
            partitions.append({key: rational(value) if isinstance(value, F) else value
                               for key, value in partition.items()})
            for outcomes in sorted({1, 2, minimum_relation_outcomes(order, dimension)}):
                source = flat_source_fidelity_upper(order, dimension, outcomes)
                relation = relation_retention_optimum(order, dimension, outcomes)
                ratio = registered_ratio_optimum(order, dimension, outcomes)
                assert source <= relation and ratio <= relation
                checks += 2
                frontiers.append({"order": order, "dimension": dimension, "outcomes": outcomes,
                                  "source_fidelity_upper": rational(source),
                                  "relation_retention_optimum": rational(relation),
                                  "registered_ratio_optimum": rational(ratio)})
        width = (order - 1).bit_length()
        computational = phase = F(0)
        for mask in range(1 << width):
            bits = [(mask & point).bit_count() % 2 for point in range(order)]
            comp_value, phase_value = hashed_oracle_success(bits), phase_hash_success(bits)
            assert phase_value == 2 * comp_value
            computational += comp_value / (1 << width)
            phase += phase_value / (1 << width)
            checks += 1
        assert phase == F(order - 1, order)
        assert computational == F(order - 1, 2 * order)
        checks += 2
        hash_averages.append({"order": order, "encoding_bits": width,
                              "masks_including_zero": 1 << width,
                              "computational_hash_success": rational(computational),
                              "phase_hash_success": rational(phase)})
    quotient_rows = []
    for prime in (3, 5, 7):
        compatible = []
        for bits in itertools.product(range(2), repeat=prime):
            if shift_compatible_labels(bits):
                assert len(set(bits)) in (1, prime)
                compatible.append(list(bits))
            checks += 1
        assert len(compatible) == 2
        checks += 1
        quotient_rows.append({"prime_order": prime, "binary_labelings": 2**prime,
                              "compatible_labelings": compatible})
    for order in (3, 5, 7, 11):
        for window in (8, 16, 32, 64):
            counts = sorted(Counter(x % order for x in range(window)).values(), reverse=True)
            for dimension in range(1, min(order, window) + 1):
                upper = order_finding_source_upper(window, order, dimension)
                assert upper == F(sum(counts[:dimension]), window)
                checks += 1
                source_windows.append({"control_dimension": window, "order": order,
                                       "quantum_dimension": dimension, "preservation_upper": rational(upper)})
    return {"study": "TGB-03 exact Shor cut and task ledgers", "qpu_seconds": 0,
            "arithmetic": "fractions.Fraction and exhaustive finite labelings",
            "checks": checks, "frontiers": frontiers, "character_partitions": partitions,
            "linear_hash_averages": hash_averages, "binary_shift_quotients": quotient_rows,
            "finite_order_finding_source_windows": source_windows,
            "scope": "Task frontiers assume character-basis operations; universal cryptanalytic qubit minima remain outside this contract"}
