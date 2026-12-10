"""Exact rational Hilbert-space certificates for finite-transcript compression.

Spatial and Naimark complements are standard fusion-frame constructions. A
rational positive-definite metric avoids choosing a numerical eigenspace basis
while constructing their exact projector identities. The final channel is
also replayed in ordinary Euclidean coordinates on CPU.
"""
from __future__ import annotations

from itertools import combinations
import json
import math

import numpy as np
import sympy as sp


def column_basis(matrix: sp.Matrix) -> sp.Matrix:
    columns = matrix.columnspace()
    if not columns:
        raise ValueError("A nonzero subspace is required")
    return sp.Matrix.hstack(*columns)


def projector(basis: sp.Matrix, metric: sp.Matrix) -> sp.Matrix:
    gram = basis.T * metric * basis
    return basis * gram.inv() * basis.T * metric


def simplex_frame(order: int = 4) -> dict:
    if order != 4:
        raise ValueError("This study uses the explicit four-vertex tetrahedron")
    metric = sp.eye(3)
    vectors = [sp.Matrix(v) for v in ((1, 1, 1), (1, -1, -1),
                                     (-1, 1, -1), (-1, -1, 1))]
    return {"name": "tetrahedral_lines", "metric": metric,
            "projectors": [projector(v, metric) for v in vectors],
            "weights": [sp.Rational(3, 4)] * 4}


def spatial_complement(frame: dict, name: str) -> dict:
    metric, projections, weights = frame["metric"], frame["projectors"], frame["weights"]
    rank = metric.rows
    total = sum(weights)
    if total <= 1:
        raise ValueError("Spatial complement needs a positive residual weight")
    return {"name": name, "metric": metric,
            "projectors": [sp.eye(rank) - p for p in projections],
            "weights": [c / (total - 1) for c in weights]}


def naimark_complement(frame: dict, name: str) -> dict:
    metric, projections, weights = frame["metric"], frame["projectors"], frame["weights"]
    if any(c <= 0 or c >= 1 for c in weights):
        raise ValueError("The equal-rank complement requires weights strictly inside (0,1)")
    bases = [column_basis(p) for p in projections]
    grams = [b.T * metric * b for b in bases]
    direct_metric = sp.diag(*[c * g for c, g in zip(weights, grams)])
    analysis = sp.Matrix.vstack(*[g.inv() * b.T * metric for b, g in zip(bases, grams)])
    range_projection = analysis * metric.inv() * analysis.T * direct_metric
    complement = sp.eye(direct_metric.rows) - range_projection
    basis = column_basis(complement)
    new_metric = basis.T * direct_metric * basis
    coordinates = new_metric.inv() * basis.T * direct_metric
    transformed, offset = [], 0
    for b in bases:
        block = coordinates * complement[:, offset:offset + b.cols]
        transformed.append(projector(block, new_metric))
        offset += b.cols
    return {"name": name, "metric": new_metric, "projectors": transformed,
            "weights": [1 - c for c in weights]}


def construction_chain(maximum_dimension: int = 4) -> list[dict]:
    if not isinstance(maximum_dimension, int) or not 1 <= maximum_dimension <= 16:
        raise ValueError("Choose an integer construction dimension from 1 through 16")
    chain = [simplex_frame()]
    for k in range(2, maximum_dimension + 1):
        planes = spatial_complement(chain[-1], f"four_subspaces_R{2*k-1}_k{k}")
        next_frame = naimark_complement(planes, f"four_subspaces_R{2*k+1}_k{k}")
        chain.extend([planes, next_frame])
    return chain


def diagonal_determinant_lower_bound(rank: int, dimension: int) -> dict:
    """Necessary number of diagonal outcomes at maximal flat-source fidelity.

    A minimal positive incidence representation has independent columns. Its
    reduced weight-sum denominator divides a nonzero binary determinant.
    The augmented +/-1 matrix gives the exact squared Hadamard inequality.
    This is a necessary bound; no sufficiency claim is made.
    """
    if not isinstance(rank, int) or not isinstance(dimension, int) or not 1 <= dimension <= rank:
        raise ValueError("Require integer 1 <= quantum dimension <= rank")
    denominator = dimension // math.gcd(rank, dimension)
    outcomes = 1
    while denominator**2 * 4**outcomes > (outcomes + 1)**(outcomes + 1):
        outcomes += 1
    capacity = (rank + dimension - 1) // dimension
    naimark = capacity + int(rank % dimension != 0)
    spatial = 1
    if dimension < rank:
        complement = rank - dimension
        spatial = (rank + complement - 1) // complement + int(rank % complement != 0)
    bound = max(outcomes, naimark, spatial)
    return {"rank": rank, "quantum_dimension": dimension,
            "reduced_denominator": denominator, "determinant_outcome_lower_bound": outcomes,
            "dimension_cover_lower_bound": capacity, "combined_outcome_lower_bound": bound,
            "naimark_lower_bound": naimark, "spatial_naimark_lower_bound": spatial,
            "fixed_classical_bits_lower_bound": (bound - 1).bit_length(),
            "comparison_uses_exact_integers": True}


def exact_audit(frame: dict) -> dict:
    metric, projections, weights = frame["metric"], frame["projectors"], frame["weights"]
    r = metric.rows
    checks = 0

    def zero(matrix):
        nonlocal checks
        for entry in matrix:
            assert entry == 0, entry
            checks += 1

    zero(metric - metric.T)
    # Sylvester's criterion supplies an exact positive-definiteness certificate.
    minors = [metric[:i, :i].det() for i in range(1, r + 1)]
    assert all(d > 0 for d in minors)
    checks += r
    dimensions = []
    for p, c in zip(projections, weights):
        zero(p * p - p)
        zero(p.T * metric - metric * p)
        assert 0 < c <= 1
        dimensions.append(int(sp.trace(p)))
        assert p.to_DM().rank() == dimensions[-1]
        checks += 2
    assert len(set(dimensions)) == 1
    checks += 1
    total = sp.zeros(r)
    for c, p in zip(weights, projections):
        total += c * p
    zero(total - sp.eye(r))
    commutators = [a * b - b * a for a, b in combinations(projections, 2)]
    noncommuting = sum(c != sp.zeros(r) for c in commutators)
    superoperator = sp.zeros(r * r)
    for c, p in zip(weights, projections):
        superoperator += c * sp.kronecker_product(p, p)
    osr = superoperator.to_DM().rank()
    k, z = dimensions[0], len(projections)
    assert osr <= z * k * k
    checks += 1
    fidelity = sum(c * sp.trace(p) ** 2 for c, p in zip(weights, projections)) / r**2
    assert fidelity == sp.Rational(k, r)
    checks += 1
    return {"rank": r, "quantum_dimension": k, "outcomes": z,
            "weights": [str(c) for c in weights], "squared_fidelity": str(fidelity),
            "outcome_probabilities": [str(c * k / r) for c in weights],
            "operator_schmidt_rank": int(osr),
            "noncommuting_projector_pairs": noncommuting,
            "leading_metric_minors": [str(d) for d in minors], "checks": checks}


def euclidean_channel(frame: dict) -> dict:
    h = np.array(frame["metric"], dtype=float)
    transform = np.linalg.cholesky(h).T
    encoders, decoders, kraus = [], [], []
    for p, weight in zip(frame["projectors"], frame["weights"]):
        b = np.array(column_basis(p), dtype=float)
        gram = b.T @ h @ b
        upper = np.linalg.cholesky(gram).T
        v = np.linalg.solve(upper.T, (transform @ b).T).T
        encoder = float(sp.sqrt(weight)) * v.T
        decoders.append(v)
        encoders.append(encoder)
        kraus.append(v @ encoder)
    return {"encoders": encoders, "decoders": decoders, "kraus": kraus,
            "metric_condition": float(np.linalg.cond(h))}


def dense_replay(frame: dict) -> dict:
    channel = euclidean_channel(frame)
    r = frame["metric"].rows
    k = int(sp.trace(frame["projectors"][0]))
    target = np.eye(r).reshape(-1) / np.sqrt(r)
    source = np.outer(target, target)
    rho = np.zeros_like(source)
    completeness = np.zeros((r, r))
    decoder_error = 0.0
    branches = []
    for e, v, operator in zip(channel["encoders"], channel["decoders"], channel["kraus"]):
        encoded = np.kron(np.eye(r), e) @ target
        decoded = np.kron(np.eye(r), v) @ encoded
        rho += np.outer(decoded, decoded)
        completeness += e.T @ e
        decoder_error = max(decoder_error, float(np.max(np.abs(v.T @ v - np.eye(k)))))
        branches.append(float(encoded @ encoded))
        assert np.max(np.abs(decoded - np.kron(np.eye(r), operator) @ target)) < 2e-10
    reference = np.trace(rho.reshape(r, r, r, r), axis1=1, axis2=3)
    residual = max(float(np.max(np.abs(completeness - np.eye(r)))), decoder_error,
                   float(np.max(np.abs(reference - np.eye(r) / r))))
    fidelity = float(target @ rho @ target)
    assert residual < 2e-9 and abs(fidelity - k / r) < 2e-9
    realigned = rho.reshape(r, r, r, r).transpose(0, 2, 1, 3).reshape(r*r, r*r)
    singular_values = np.linalg.svd(realigned, compute_uv=False)
    numerical_osr = int(np.count_nonzero(singular_values > 1e-10))
    return {"fidelity": fidelity, "maximum_residual": residual,
            "outcome_probabilities": branches, "numerical_operator_schmidt_rank": numerical_osr,
            "singular_values": singular_values.tolist(),
            "metric_condition": channel["metric_condition"], "checks": len(branches) + 2}


def serialize_matrix(matrix: sp.Matrix) -> list[list[str]]:
    return [[str(matrix[i, j]) for j in range(matrix.cols)] for i in range(matrix.rows)]


def high_fidelity_lift(frame: dict, epsilon=sp.Rational(1, 100)) -> dict:
    """Attach a distinguished source level to the flat-tail frame.

    This realizes the strict-head equality class of the optimal spectral dual.
    The tail resolution and its classical outcome count are preserved.
    """
    epsilon = sp.Rational(epsilon)
    n = frame["metric"].rows
    k = int(sp.trace(frame["projectors"][0]))
    if len(frame["weights"]) != 4 or any(c != sp.Rational(n, 4*k) for c in frame["weights"]):
        raise ValueError("The lift requires four equal-weight frame outcomes")
    if not 0 < epsilon < 1:
        raise ValueError("Tail probability must lie strictly between zero and one")
    head, tail = 1-epsilon, epsilon/n
    ratio = sp.sqrt(sp.Rational(n, k))
    if not head**2 > tail**2 * n/k:
        raise ValueError("The head must be strictly above the compression threshold")
    root_fidelity = head + epsilon/ratio
    optimum = sp.simplify(root_fidelity**2)
    dual_head, dual_tail = root_fidelity*head, root_fidelity*tail/ratio
    assert sp.simplify(dual_head+n*dual_tail-optimum) == 0
    assert sp.simplify((head+k*tail*ratio)/root_fidelity-1) == 0
    assert head/4 + ratio**2*tail*k/4 == sp.Rational(1, 4)
    checks = 3

    channel = euclidean_channel(frame)
    rank, dimension = n+1, k+1
    probabilities = np.array([float(head)]+[float(tail)]*n)
    target = np.diag(np.sqrt(probabilities)).reshape(-1)
    rho = np.zeros((rank*rank, rank*rank))
    completeness = np.zeros((rank, rank))
    decoder_error, branch_probabilities, ranks = 0.0, [], []
    for v, old_encoder in zip(channel["decoders"], channel["encoders"]):
        decoder = np.zeros((rank, dimension)); decoder[0, 0] = 1; decoder[1:, 1:] = v
        encoder = np.zeros((dimension, rank)); encoder[0, 0] = 0.5; encoder[1:, 1:] = old_encoder
        encoded = np.kron(np.eye(rank), encoder) @ target
        decoded = np.kron(np.eye(rank), decoder) @ encoded
        rho += np.outer(decoded, decoded)
        completeness += encoder.T @ encoder
        decoder_error = max(decoder_error, float(np.max(np.abs(decoder.T @ decoder - np.eye(dimension)))))
        branch_probabilities.append(float(encoded @ encoded))
        ranks.append(int(np.linalg.matrix_rank(decoder @ encoder, tol=1e-10)))
        assert ranks[-1] == dimension and abs(branch_probabilities[-1]-0.25) < 2e-10
        checks += 2
    reference = np.trace(rho.reshape(rank, rank, rank, rank), axis1=1, axis2=3)
    residual = max(float(np.max(np.abs(completeness-np.eye(rank)))), decoder_error,
                   float(np.max(np.abs(reference-np.diag(probabilities)))))
    observed = float(target @ rho @ target)
    assert residual < 2e-9 and abs(observed-float(optimum)) < 2e-9
    checks += 2
    return {"source_rank": rank, "tail_rank": n, "tail_quantum_dimension": k,
            "quantum_dimension": dimension, "quantum_qubits": (dimension-1).bit_length(),
            "head_probability": str(head), "each_tail_probability": str(tail),
            "actual_outcomes": 4, "fixed_classical_bits": 2,
            "optimal_squared_fidelity_exact": str(optimum), "optimal_squared_fidelity": float(optimum),
            "unassisted_squared_fidelity": float((head+k*tail)**2),
            "classical_only_unlimited_outcomes_fidelity": float(head**2+n*tail**2),
            "dense_fidelity": observed, "maximum_residual": residual,
            "outcome_probabilities": branch_probabilities, "kraus_ranks": ranks,
            "diagonal_transcript_lower_bounds": diagonal_determinant_lower_bound(n, k),
            "scope": "family outcome lower bounds concern attaining the exact optimum; no dimension-independent additive-error separation is claimed",
            "checks": checks}


def run_study() -> dict:
    rows, certificates, lifts, checks = [], [], [], 0
    for frame in construction_chain():
        exact = exact_audit(frame)
        replay = dense_replay(frame)
        assert replay["numerical_operator_schmidt_rank"] == exact["operator_schmidt_rank"]
        checks += exact["checks"] + replay["checks"] + 1
        rows.append({"name": frame["name"], **exact, "dense_replay": replay})
        certificates.append({"name": frame["name"], "metric": serialize_matrix(frame["metric"]),
                             "projectors": [serialize_matrix(p) for p in frame["projectors"]],
                             "weights": [str(c) for c in frame["weights"]]})
        if exact["rank"] == 2*exact["quantum_dimension"]+1:
            lift = high_fidelity_lift(frame)
            checks += lift["checks"]
            lifts.append(lift)
    family = []
    for k in (1, 2, 3, 4, 8, 16, 32, 64, 128, 256, 1024, 2**16, 2**32):
        bound = diagonal_determinant_lower_bound(2*k+1, k)
        assert sp.Rational(2*k-1, 4*k) + sp.Rational(2*k+1, 4*k) == 1
        checks += 1
        family.append({**bound, "general_outcomes": 4, "general_fixed_classical_bits": 2,
                       "general_minimum_outcomes": 3 if k == 1 else 4,
                       "general_quantum_qubits": (k-1).bit_length(),
                       "exact_optimal_squared_fidelity": str(sp.Rational(k, 2*k+1)),
                       "validation": "analytical induction and exact integer lower-bound evaluation; dense replay only for the separately listed small frames"})
    return {"study": "TGB-02 exact noncommuting fusion-frame instruments", "qpu_seconds": 0,
            "exact_arithmetic": "SymPy rational matrix arithmetic; positive metric certified by leading principal minors",
            "numeric_scope": "float64 Euclidean encode/decode replay; exact operator rank independently certified",
            "checks": checks, "rows": rows, "certificates": certificates,
            "high_fidelity_lifts": lifts,
            "infinite_family_resource_bounds": family}


if __name__ == "__main__":
    print(json.dumps(run_study(), indent=2, sort_keys=True))
