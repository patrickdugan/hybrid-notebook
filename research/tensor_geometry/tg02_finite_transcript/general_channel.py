#!/usr/bin/env python3
"""Finite actual-transcript bounds for one-way quantum compression.

Every classical outcome owns a CP encoding map and a TP decoding map. Hidden
Kraus indices are retained separately from the transmitted outcome. The study
uses small CPU matrices, with no device or network client.

The protocol contract starts with independently prepared local ancillas. A
shared random seed can be fixed for fidelity optimization; it is excluded
from the resource ledger for averaged channels.
"""

from __future__ import annotations

from dataclasses import dataclass
import json
import math

import numpy as np


TOL = 2e-10


@dataclass
class Protocol:
    rank: int
    quantum_dimension: int
    encoders: list[list[np.ndarray]]
    decoders: list[list[np.ndarray]]
    label: str

    @property
    def actual_outcomes(self):
        return len(self.encoders)


def _sizes(rank, dimension, outcomes):
    for value in (rank, dimension, outcomes):
        if isinstance(value, (bool, np.bool_)) or not isinstance(value, (int, np.integer)):
            raise ValueError("resource dimensions must be integers")
    if rank < 1 or not 1 <= dimension <= rank or outcomes < 1:
        raise ValueError("require rank >= dimension >= 1 and outcomes >= 1")


def _embedding(rank, selected, dimension):
    selected = list(selected)
    if len(selected) > dimension or len(set(selected)) != len(selected):
        raise ValueError("invalid selected subspace")
    # Complete short final blocks to an isometry; the extra encoder rows
    # carry zero amplitude.
    completion = [i for i in range(rank) if i not in selected]
    columns = selected + completion[:dimension-len(selected)]
    return np.eye(rank, dtype=complex)[:, columns]


def disjoint_with_fallback(rank, dimension, outcomes):
    """Attain Z*k^2/R^2 whenever Z*k <= R, using Z actual outcomes.

    Leftover source labels are mapped into the first code block by hidden
    encoding Kraus operators. Their trace contributions vanish.
    """
    _sizes(rank, dimension, outcomes)
    if outcomes*dimension > rank:
        raise ValueError("the disjoint construction requires outcomes*dimension <= rank")
    encoders, decoders = [], []
    for z in range(outcomes):
        selected = range(z*dimension, (z+1)*dimension)
        v = _embedding(rank, selected, dimension)
        encoders.append([v.conj().T.copy()])
        decoders.append([v])
    for index in range(outcomes*dimension, rank):
        e = np.zeros((dimension, rank), dtype=complex)
        e[0, index] = 1
        encoders[0].append(e)
    return Protocol(rank, dimension, encoders, decoders, "disjoint_blocks_with_hidden_fallback")


def partition_protocol(rank, dimension):
    _sizes(rank, dimension, 1)
    encoders, decoders = [], []
    for first in range(0, rank, dimension):
        selected = list(range(first, min(first+dimension, rank)))
        v = _embedding(rank, selected, dimension)
        e = v.conj().T.copy()
        e[len(selected):] = 0
        encoders.append([e])
        decoders.append([v])
    return Protocol(rank, dimension, encoders, decoders, "hard_partition")


def soft_overlap_protocol(rank, dimension, outcomes):
    """Two blocks share s=Z*k-R labels with amplitude 1/sqrt(2).

    The remaining blocks are disjoint. This is a feasible lower bound in the
    first nondivisible regime 0 < Z*k-R < k.
    """
    _sizes(rank, dimension, outcomes)
    shared_count = outcomes*dimension-rank
    if outcomes < 2 or not 0 < shared_count < dimension:
        raise ValueError("require outcomes >= 2 and 0 < outcomes*dimension-rank < dimension")
    shared = list(range(shared_count))
    cursor = shared_count
    groups = []
    amplitudes = []
    for _ in range(2):
        unique = list(range(cursor, cursor+dimension-shared_count))
        cursor += dimension-shared_count
        groups.append(shared+unique)
        amplitudes.append([1/math.sqrt(2)]*shared_count+[1]*(dimension-shared_count))
    for _ in range(outcomes-2):
        groups.append(list(range(cursor, cursor+dimension)))
        cursor += dimension
        amplitudes.append([1]*dimension)
    if cursor != rank:
        raise ArithmeticError("overlap construction has the wrong source dimension")
    encoders, decoders = [], []
    for group, amplitudes_z in zip(groups, amplitudes):
        v = _embedding(rank, group, dimension)
        e = np.diag(amplitudes_z) @ v.conj().T
        encoders.append([e])
        decoders.append([v])
    return Protocol(rank, dimension, encoders, decoders, "two_blocks_with_soft_shared_labels")


def projector_resolution_protocol(projectors, weights):
    """Turn a weighted rank-k projector resolution into an attaining protocol."""
    projectors = [np.asarray(p, dtype=complex) for p in projectors]
    weights = np.asarray(weights, dtype=float)
    if not projectors or len(projectors) != len(weights):
        raise ValueError("one positive weight is required for each projector")
    rank = projectors[0].shape[0]
    if np.any(~np.isfinite(weights)) or np.any(weights <= 0):
        raise ValueError("weights must be finite and positive")
    dimension = int(round(float(np.trace(projectors[0]).real)))
    _sizes(rank, dimension, len(projectors))
    encoders, decoders = [], []
    for p, weight in zip(projectors, weights):
        if p.shape != (rank, rank):
            raise ValueError("projectors must share one square shape")
        if max(np.max(np.abs(p-p.conj().T)), np.max(np.abs(p@p-p))) > TOL:
            raise ValueError("a supplied matrix is not an orthogonal projector")
        values, vectors = np.linalg.eigh(p)
        if np.count_nonzero(values > 0.5) != dimension:
            raise ValueError("projectors must have equal ranks")
        v = vectors[:, -dimension:]
        encoders.append([math.sqrt(weight)*v.conj().T])
        decoders.append([v])
    if np.max(np.abs(sum(w*p for w,p in zip(weights,projectors))-np.eye(rank))) > TOL:
        raise ValueError("weighted projectors must resolve the identity")
    return Protocol(rank, dimension, encoders, decoders, "weighted_projector_resolution")


def _inverse_root(matrix):
    values, vectors = np.linalg.eigh(matrix)
    if values[0] <= 1e-13:
        raise ValueError("normalization matrix must be positive definite")
    return (vectors/np.sqrt(values)) @ vectors.conj().T


def random_mixed_protocol(rank, dimension, outcomes, rng,
                          encoder_kraus=2, decoder_kraus=2):
    """Draw genuine mixed branches with one transmitted label per branch."""
    _sizes(rank, dimension, outcomes)
    encoder_kraus = max(encoder_kraus, math.ceil(rank/(outcomes*dimension)))
    source = rng.normal(size=(outcomes, encoder_kraus, dimension, rank))
    source = source + 1j*rng.normal(size=source.shape)
    source_gram = sum(e.conj().T@e for branch in source for e in branch)
    normalization = _inverse_root(source_gram)
    encoders = [[e@normalization for e in branch] for branch in source]
    decoders = []
    for _ in range(outcomes):
        raw = rng.normal(size=(decoder_kraus, rank, dimension))
        raw = raw + 1j*rng.normal(size=raw.shape)
        normalization = _inverse_root(sum(d.conj().T@d for d in raw))
        decoders.append([d@normalization for d in raw])
    return Protocol(rank, dimension, encoders, decoders, "random_mixed_branches")


def validate_protocol(protocol, tolerance=TOL):
    r, k = protocol.rank, protocol.quantum_dimension
    _sizes(r, k, protocol.actual_outcomes)
    if len(protocol.decoders) != protocol.actual_outcomes:
        raise ValueError("each outcome needs a decoder")
    effects = []
    decoder_errors = []
    for encoder, decoder in zip(protocol.encoders, protocol.decoders):
        if not encoder or not decoder:
            raise ValueError("every included outcome must have encoding and decoding Kraus operators")
        if any(e.shape != (k,r) or not np.all(np.isfinite(e)) for e in encoder):
            raise ValueError("encoding Kraus shape or entries are invalid")
        if not any(np.any(e != 0) for e in encoder):
            raise ValueError("zero-probability labels do not count as actual outcomes")
        if any(d.shape != (r,k) or not np.all(np.isfinite(d)) for d in decoder):
            raise ValueError("decoding Kraus shape or entries are invalid")
        effects.append(sum(e.conj().T@e for e in encoder))
        decoder_errors.append(float(np.max(np.abs(sum(d.conj().T@d for d in decoder)-np.eye(k)))))
    error = float(np.max(np.abs(sum(effects)-np.eye(r))))
    if error > tolerance or max(decoder_errors) > tolerance:
        raise ValueError("the encoding instrument or decoder fails trace preservation")
    return dict(encoding_completeness_error=error,
                decoder_completeness_error=max(decoder_errors), effects=effects)


def audit_protocol(protocol, p=None, dense=False):
    """Evaluate the actual protocol and both flat-source upper bounds."""
    validation = validate_protocol(protocol)
    r, k, zcount = protocol.rank, protocol.quantum_dimension, protocol.actual_outcomes
    if p is None:
        p = np.ones(r)/r
    p = np.asarray(p, dtype=float)
    if p.shape != (r,) or not np.all(np.isfinite(p)) or np.min(p) <= 0 or abs(float(p.sum())-1)>TOL:
        raise ValueError("source probabilities must be positive and normalized")
    flat = bool(np.max(np.abs(p-1/r)) < 1e-14)
    contribution, deficits, branch_choi = [], [], []
    operators = []
    for encoder, decoder in zip(protocol.encoders, protocol.decoders):
        j = sum(np.outer(e.ravel(), e.ravel().conj()) for e in encoder)
        t = sum(np.outer(d.conj().T.ravel(), d.conj().T.ravel().conj()) for d in decoder)
        value = 0.0
        numerator = 0.0
        for d in decoder:
            for e in encoder:
                operator = d@e
                operators.append(operator)
                value += abs(np.sum(p*np.diag(operator)))**2
                numerator += abs(np.trace(operator))**2
                deficits.append(k*float(np.vdot(operator,operator).real)-abs(np.trace(operator))**2)
        contribution.append(float(value))
        branch_choi.append(dict(
            encoder_largest_choi_eigenvalue=float(np.linalg.eigvalsh(j)[-1]),
            decoder_choi_trace=float(np.trace(t).real),
            choi_overlap=float(np.trace(j@t).real),
            direct_trace_numerator=float(numerator),
        ))
    fidelity = float(sum(contribution))
    record = dict(
        label=protocol.label, rank=r, quantum_dimension=k, actual_outcomes=zcount,
        encoding_kraus_count=sum(map(len,protocol.encoders)),
        decoding_kraus_count=sum(map(len,protocol.decoders)),
        composite_kraus_count=len(operators),
        squared_entanglement_fidelity=fidelity,
        outcome_fidelity_contributions=contribution,
        outcome_probabilities=[float(np.sum(p*np.diag(e)).real) for e in validation["effects"]],
        encoding_completeness_error=validation["encoding_completeness_error"],
        decoder_completeness_error=validation["decoder_completeness_error"],
        branch_choi_controls=branch_choi,
        minimum_kraus_trace_deficit=float(min(deficits)),
        summed_kraus_trace_deficit=float(sum(deficits)),
        flat_source=flat,
    )
    if flat:
        record["upper_bound"] = min(k/r, zcount*k*k/(r*r))
        record["upper_slack"] = record["upper_bound"]-fidelity
    if dense:
        psi = np.zeros(r*r, dtype=complex)
        psi[np.arange(r)*(r+1)] = np.sqrt(p)
        rho = np.zeros((r*r,r*r), dtype=complex)
        for operator in operators:
            out = np.kron(np.eye(r),operator)@psi
            rho += np.outer(out,out.conj())
        marginal = np.trace(rho.reshape(r,r,r,r), axis1=1, axis2=3)
        record["dense_replay"] = dict(
            fidelity=float(np.vdot(psi,rho@psi).real),
            trace=float(np.trace(rho).real),
            minimum_eigenvalue=float(np.linalg.eigvalsh(rho)[0]),
            reference_marginal_error=float(np.max(np.abs(marginal-np.diag(p)))),
        )
    return record


def resolution_obstructions(rank, dimension, active_outcomes):
    """Necessary conditions for weighted equal-rank projectors summing to I.

    An empty list records that these elementary tests are silent. It is not
    an existence certificate.
    """
    _sizes(rank, dimension, active_outcomes)
    if dimension == rank:
        return []
    reasons = []
    for label, k in (("original", dimension), ("spatial_complement", rank-dimension)):
        excess = active_outcomes*k-rank
        if excess < 0:
            reasons.append(f"{label}: total subspace rank is below source rank")
        elif 0 < excess < k:
            reasons.append(f"{label}: Naimark complement rank {excess} is below block rank {k}")
    return reasons


def flat_resource_bounds(rank, dimension, outcomes):
    _sizes(rank, dimension, outcomes)
    upper = min(dimension/rank, outcomes*dimension**2/rank**2)
    obstructions = {str(z): resolution_obstructions(rank,dimension,z) for z in range(1,outcomes+1)}
    impossible = all(obstructions[str(z)] for z in range(1,outcomes+1))
    return dict(rank=rank, quantum_dimension=dimension, allowed_actual_outcomes=outcomes,
                upper_bound=upper, unrestricted_assisted_bound=dimension/rank,
                exact_disjoint_regime=outcomes*dimension<=rank,
                unrestricted_bound_unattainable=bool(impossible),
                strict_upper_bound=bool(impossible and upper==dimension/rank),
                active_outcome_obstructions=obstructions,
                interpretation="empty obstruction lists leave existence unresolved")


def run_study(seed=20261210):
    rng = np.random.default_rng(seed)
    disjoint, overlaps, mixed, checks = [], [], [], 0
    for r in range(2, 13):
        for k in range(1,r+1):
            for z in range(1,r//k+1):
                protocol = disjoint_with_fallback(r,k,z)
                record = audit_protocol(protocol, dense=(r<=5))
                exact = z*k*k/(r*r)
                assert abs(record["squared_entanglement_fidelity"]-exact)<TOL
                assert record["actual_outcomes"]==z
                assert max(record["outcome_fidelity_contributions"]) <= k*k/(r*r)+TOL
                checks += 3
                record["analytical_optimum"] = exact
                disjoint.append(record)
        for k in range(2,r):
            z = math.ceil(r/k)
            if z*k == r:
                continue
            record = audit_protocol(soft_overlap_protocol(r,k,z), dense=(r<=5))
            s = z*k-r
            formula = ((z-2)*k*k+2*(k-s+s/math.sqrt(2))**2)/(r*r)
            partition = audit_protocol(partition_protocol(r,k))["squared_entanglement_fidelity"]
            assert abs(record["squared_entanglement_fidelity"]-formula)<TOL
            assert record["squared_entanglement_fidelity"] >= partition-TOL
            assert flat_resource_bounds(r,k,z)["strict_upper_bound"]
            checks += 3
            record["analytical_lower_bound"] = formula
            record["partition_fidelity"] = partition
            record["resource_bounds"] = flat_resource_bounds(r,k,z)
            overlaps.append(record)
    for r,k,z in ((3,1,1),(3,2,2),(4,2,1),(5,2,3),(5,3,3),(7,3,4),(8,3,2)):
        for trial in range(8):
            protocol = random_mixed_protocol(r,k,z,rng)
            record = audit_protocol(protocol,dense=(trial==0 and r<=5))
            assert record["upper_slack"]>=-TOL
            assert record["minimum_kraus_trace_deficit"]>=-TOL
            for branch in record["branch_choi_controls"]:
                assert branch["encoder_largest_choi_eigenvalue"]<=k+TOL
                assert abs(branch["decoder_choi_trace"]-k)<TOL
                assert abs(branch["choi_overlap"]-branch["direct_trace_numerator"])<TOL
                assert branch["choi_overlap"]<=k*k+TOL
                checks+=4
            record["trial"] = trial
            mixed.append(record)
            checks+=2
    example = audit_protocol(soft_overlap_protocol(5,2,3),dense=True)
    example["analytical_lower_bound"] = (7+2*math.sqrt(2))/25
    example["strict_upper_bound"] = 2/5
    example["optimum_status"] = "general mixed-branch optimum remains between the displayed lower bound and strict upper bound"
    return dict(study="TGB-02 general one-way finite transcript", seed=seed,
                source_base="fe253a30bb8fcd2f459677a21938d5fb2306b41f",
                fidelity_convention="squared entanglement fidelity", qpu_seconds=0,
                tolerance=TOL,total_checks=checks,disjoint_cases=len(disjoint),
                soft_overlap_cases=len(overlaps),mixed_branch_cases=len(mixed),
                disjoint=disjoint,overlaps=overlaps,mixed=mixed,
                r5_k2_z3=example)


if __name__ == "__main__":
    print(json.dumps(run_study(),indent=2,sort_keys=True))
