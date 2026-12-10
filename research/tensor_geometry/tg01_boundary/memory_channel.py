#!/usr/bin/env python3
"""CPU reproduction of source compression with a classical branch record.

The fidelity convention is squared fidelity to a purified source. The optimal
formula and its Kraus-rank converse are Farber--Gour (2026), Lemma 6/Theorem 7,
arXiv:2610.14785. This module supplies a deterministic attaining instrument,
independent numerical controls, and small dense channel replays. It uses no
device client or hardware service.
"""

from __future__ import annotations

import itertools
import json
import math
import bisect
from decimal import Decimal, localcontext
from fractions import Fraction

import numpy as np
from scipy.optimize import minimize


TOLERANCE = 2e-9
SOLVER_TOLERANCE = 2e-7


def _probabilities(p):
    p = np.asarray(p, dtype=float)
    if p.ndim != 1 or p.size == 0:
        raise ValueError("p must be a nonempty vector")
    if not np.all(np.isfinite(p)) or np.any(p <= 0):
        raise ValueError("restrict p to its strictly positive finite support")
    if abs(float(p.sum()) - 1.0) > 1e-10:
        raise ValueError("probabilities must sum to one")
    return p / p.sum()


def _dimension(k, r):
    if isinstance(k, (bool, np.bool_)) or not isinstance(k, (int, np.integer)):
        raise ValueError("k must be an integer")
    if not 1 <= k <= r:
        raise ValueError("quantum dimension must be between one and support rank")


def optimal_assisted_fidelity(p, k):
    """Return the spectral optimum and an attaining positive dual witness.

    ``dual_y`` obeys sum(top-k(p**2 / dual_y)) = 1. Hence its trace bounds
    squared entanglement fidelity for any channel with rank-at-most-k Kraus
    operators. ``root_fidelity`` follows the convention in the source paper.
    """
    p = _probabilities(p)
    r = len(p)
    _dimension(k, r)
    order = np.argsort(-p, kind="stable")
    ps = p[order]
    if k == r:
        return dict(
            p=p, order=order, head_count=r, threshold=0.0,
            root_fidelity=1.0, fidelity=1.0, dual_y=p.copy(),
            effect=np.ones(r), tail_inclusion=np.empty(0),
        )
    for m in range(k):
        b = math.sqrt(float(ps[m:] @ ps[m:]) / (k - m))
        # Equality may be assigned to either side of the threshold. A tail
        # inclusion probability of one is permitted by the construction.
        if ps[m] <= b or m == k - 1:
            break
    c = float(ps[:m].sum()) + (k - m) * b
    ys = np.empty(r)
    ys[:m] = c * ps[:m]
    ys[m:] = c * ps[m:] ** 2 / b
    y = np.empty(r)
    y[order] = ys
    effect = np.minimum(1.0, p / b)
    inclusion = ps[m:] ** 2 / b**2
    return dict(
        p=p, order=order, head_count=m, threshold=b,
        root_fidelity=c, fidelity=c*c, dual_y=y, effect=effect,
        tail_inclusion=inclusion,
    )


def systematic_subset_distribution(inclusion, cardinality):
    """Decompose a hypersimplex point using a single uniform offset.

    Lay intervals of lengths ``inclusion`` along [0, cardinality]. At offset
    u in [0,1), select the intervals containing u,u+1,...,u+cardinality-1.
    Fractional cumulative endpoints partition [0,1) into constant subsets.
    The returned weights give the required inclusion marginals, with at most
    len(inclusion) outcomes apart from floating point endpoint coincidences.
    """
    pi = np.asarray(inclusion, dtype=float)
    if pi.ndim != 1 or len(pi) == 0:
        raise ValueError("inclusion must be a nonempty vector")
    if not isinstance(cardinality, (int, np.integer)):
        raise ValueError("cardinality must be an integer")
    if not 0 <= cardinality <= len(pi):
        raise ValueError("invalid subset size")
    if np.any(~np.isfinite(pi)) or np.any(pi < -1e-12) or np.any(pi > 1+1e-12):
        raise ValueError("inclusion probabilities must be in [0,1]")
    if abs(float(pi.sum())-cardinality) > 2e-10:
        raise ValueError("inclusion probabilities must sum to cardinality")
    pi = np.clip(pi, 0, 1)
    # Tiny tail probabilities can make differences of binary64 cumulative
    # sums inaccurate in relative terms. Compute the interval geometry in
    # Decimal, repair sum rounding on a coordinate with ample slack, and
    # convert each final interval length to binary64 only once.
    with localcontext() as ctx:
        ctx.prec = 80
        pd = [Decimal(float(x)) for x in pi]
        correction = Decimal(cardinality)-sum(pd)
        if correction:
            slack = [min(x, 1-x) for x in pd]
            index = max(range(len(pd)), key=lambda i: slack[i])
            pd[index] += correction
            if not 0 <= pd[index] <= 1:
                raise ArithmeticError("rounding correction exceeds inclusion slack")
        cumulative = list(itertools.accumulate(pd))
        boundaries = sorted({Decimal(0), Decimal(1)} | {x % 1 for x in cumulative[:-1]})
        exact_distribution = {}
        for left, right in zip(boundaries[:-1], boundaries[1:]):
            u = (left+right)/2
            subset = tuple(bisect.bisect_right(cumulative, u+j) for j in range(cardinality))
            if len(set(subset)) != cardinality or any(i >= len(pi) for i in subset):
                raise ArithmeticError("systematic sampling produced an invalid subset")
            exact_distribution[subset] = exact_distribution.get(subset, Decimal(0)) + right-left
        distribution = {subset: float(weight) for subset, weight in exact_distribution.items()}
    reconstruction = np.zeros_like(pi)
    for subset, weight in distribution.items():
        reconstruction[list(subset)] += weight
    if np.max(np.abs(reconstruction-pi), initial=0) > 3e-11:
        raise ArithmeticError("hypersimplex inclusion replay failed")
    return sorted(distribution.items())


def optimal_assisted_channel(p, k):
    """Build diagonal Kraus operators for the optimal assisted channel.

    Rows in ``kraus_diagonals`` specify K_z. Each K_z has rank at most k,
    and sum_z K_z^* K_z = I. The constructor weights differ from actual
    branch probabilities on the source; both are returned separately.
    """
    solution = optimal_assisted_fidelity(p, k)
    p, order = solution["p"], solution["order"]
    r, m, b = len(p), solution["head_count"], solution["threshold"]
    if k == r:
        diagonals = np.ones((1, r))
        weights = np.ones(1)
    else:
        ps = p[order]
        distribution = systematic_subset_distribution(solution["tail_inclusion"], k-m)
        rows, weights = [], []
        for tail_subset, weight in distribution:
            ds = np.zeros(r)
            ds[:m] = math.sqrt(weight)
            selected = m + np.asarray(tail_subset, dtype=int)
            ds[selected] = math.sqrt(weight) * b / ps[selected]
            d = np.empty(r)
            d[order] = ds
            rows.append(d)
            weights.append(weight)
        diagonals = np.asarray(rows)
        weights = np.asarray(weights)
    correlation = diagonals.T @ diagonals
    branch_probabilities = (diagonals**2) @ p
    return dict(
        **solution, kraus_diagonals=diagonals,
        constructor_weights=weights, branch_probabilities=branch_probabilities,
        correlation=correlation,
    )


def encode_decode_replay(p, k, diagonals):
    """Independently factor each branch through C^k and form the full state."""
    p = _probabilities(p)
    r = len(p)
    psi = np.zeros(r*r, dtype=complex)
    psi[np.arange(r)*(r+1)] = np.sqrt(p)
    rho = np.zeros((r*r, r*r), dtype=complex)
    completeness = np.zeros((r, r), dtype=complex)
    factor_error = 0.0
    for d in diagonals:
        selected = np.flatnonzero(d)
        if len(selected) > k:
            raise ValueError("a branch exceeds the quantum dimension")
        encoder = np.zeros((k, r), dtype=complex)
        decoder = np.zeros((r, k), dtype=complex)
        for j, i in enumerate(selected):
            encoder[j, i] = d[i]
            decoder[i, j] = 1
        # Unused decoder columns can be completed to an isometry. They see
        # zero encoded amplitude, so the displayed factor is sufficient.
        operator = decoder @ encoder
        factor_error = max(factor_error, float(np.max(np.abs(operator-np.diag(d)))))
        completeness += encoder.conj().T @ encoder
        out = np.kron(np.eye(r), operator) @ psi
        rho += np.outer(out, out.conj())
    reduced_reference = np.trace(rho.reshape(r, r, r, r), axis1=1, axis2=3)
    return dict(
        fidelity=float(np.vdot(psi, rho @ psi).real),
        trace=float(np.trace(rho).real),
        minimum_eigenvalue=float(np.linalg.eigvalsh(rho)[0]),
        factor_error=factor_error,
        completeness_error=float(np.max(np.abs(completeness-np.eye(r)))),
        reference_marginal_error=float(np.max(np.abs(reduced_reference-np.diag(p)))),
    )


def uniform_subset_channel(r, k):
    """The all-k-subset instrument, useful as a full-support rank witness."""
    _dimension(k, r)
    count_per_label = math.comb(r-1, k-1)
    rows = []
    for subset in itertools.combinations(range(r), k):
        d = np.zeros(r)
        d[list(subset)] = 1/math.sqrt(count_per_label)
        rows.append(d)
    diagonals = np.asarray(rows)
    correlation = diagonals.T @ diagonals
    return diagonals, correlation


def _effect_optimizer(p, k):
    """Independent convex-form numerical control; not a proof certificate."""
    r = len(p)
    if k == r:
        return dict(squared_fidelity=1.0, raw_constraint_violation=0.0,
                    feasible_rescale=1.0, success=True, message="identity boundary")
    result = minimize(
        lambda x: -float(p @ x),
        np.full(r, 0.9*math.sqrt(k/r)),
        jac=lambda x: -p,
        bounds=[(0.0, 1.0)]*r,
        constraints=[dict(type="ineq", fun=lambda x: k-float(x@x), jac=lambda x: -2*x)],
        method="SLSQP", options=dict(ftol=1e-8, maxiter=250),
    )
    violation = max(0.0, float(result.x @ result.x)-k)
    if violation > SOLVER_TOLERANCE or not result.success:
        raise ArithmeticError(f"effect solver did not converge for r={r}, k={k}: {result.message}")
    # SLSQP may stop just outside the quadratic constraint. Radial rescaling
    # makes the independently found effect feasible; both the original
    # violation and correction are retained in the receipt.
    rescale = min(1.0, math.sqrt(k/float(result.x @ result.x)))
    feasible = result.x*rescale
    return dict(squared_fidelity=float(p @ feasible)**2,
                raw_constraint_violation=violation, feasible_rescale=rescale,
                success=bool(result.success), message=str(result.message))


def _random_rank_limited_channel(r, k, rng):
    count = math.ceil(r/k)+2
    encoders = rng.normal(size=(count, k, r)) + 1j*rng.normal(size=(count, k, r))
    gram = sum(a.conj().T @ a for a in encoders)
    values, vectors = np.linalg.eigh(gram)
    inverse_root = (vectors / np.sqrt(values)) @ vectors.conj().T
    operators = []
    for encoder in encoders:
        q, _ = np.linalg.qr(rng.normal(size=(r,k)) + 1j*rng.normal(size=(r,k)))
        operators.append(q @ encoder @ inverse_root)
    return operators


def _partition_fidelity(p, k):
    ps = np.sort(p)[::-1]
    return float(sum(ps[i:i+k].sum()**2 for i in range(0, len(ps), k)))


def run_study(seed=20261210):
    rng = np.random.default_rng(seed)
    cases = []
    checks = 0
    maximum_error = 0.0
    solver_count = dense_count = 0
    for r in (2, 3, 4, 5, 8, 16, 32):
        spectra = {
            "flat": np.ones(r)/r,
            "spike_0.7": np.r_[0.7, np.full(r-1, 0.3/(r-1))],
            "geometric_0.7": 0.7**np.arange(r),
            "dirichlet": rng.dirichlet(np.full(r, 0.7)),
        }
        for name, p in spectra.items():
            p = p / p.sum()
            for k in sorted({1, 2, min(3,r), max(1,r//2), r-1, r}):
                channel = optimal_assisted_channel(p, k)
                d = channel["kraus_diagonals"]
                f = float(np.sum((d @ p)**2))
                y = channel["dual_y"]
                dual_constraint = float(np.sort(p*p/y)[-k:].sum())
                primal_error = abs(f-channel["fidelity"])
                completeness_error = float(np.max(np.abs(np.sum(d*d, axis=0)-1)))
                dual_error = max(abs(float(y.sum())-f), abs(dual_constraint-1))
                error = max(primal_error, completeness_error, dual_error)
                assert error < TOLERANCE
                assert np.max(np.count_nonzero(d, axis=1)) <= k
                assert len(d) <= r
                assert abs(float(channel["branch_probabilities"].sum())-1) < TOLERANCE
                unassisted = float(np.sort(p)[-k:].sum())**2
                pure_approximation = float(np.sort(p)[-k:].sum())
                partition = _partition_fidelity(p, k)
                assert unassisted <= f + TOLERANCE
                assert partition <= f + TOLERANCE
                assert f <= pure_approximation + TOLERANCE
                checks += 7
                osr = int(np.count_nonzero(channel["correlation"]))
                assert osr <= len(d)*k*k
                assert osr-r <= len(d)*k*(k-1)
                checks += 2
                if name == "flat":
                    assert abs(f-k/r) < TOLERANCE
                    checks += 1
                if k == 1:
                    assert abs(f-float(p@p)) < TOLERANCE
                    checks += 1
                record = dict(
                    spectrum=name, rank=r, dimension=k, p=p.tolist(),
                    optimum_squared_fidelity=f,
                    root_fidelity=channel["root_fidelity"],
                    threshold=channel["threshold"], head_count=channel["head_count"],
                    branch_count=len(d),
                    operator_schmidt_rank=osr,
                    classical_fixed_length_bits=int(math.ceil(math.log2(len(d)))),
                    unassisted_squared_fidelity=unassisted,
                    pure_rank_approximation_squared_fidelity=pure_approximation,
                    best_sorted_partition_fidelity=partition,
                    maximum_primal_dual_residual=error,
                )
                if r <= 8:
                    replay = encode_decode_replay(p, k, d)
                    assert abs(replay["fidelity"]-f) < TOLERANCE
                    assert replay["minimum_eigenvalue"] > -TOLERANCE
                    assert max(replay["completeness_error"], replay["reference_marginal_error"]) < TOLERANCE
                    record["dense_encode_decode_replay"] = replay
                    dense_count += 1
                    checks += 3
                    numerical = _effect_optimizer(p, k)
                    assert abs(numerical["squared_fidelity"]-f) < SOLVER_TOLERANCE
                    record["independent_effect_solver"] = numerical
                    solver_count += 1
                    checks += 1
                maximum_error = max(maximum_error, error)
                cases.append(record)

    random_channels = []
    for r in (2, 3, 5, 8):
        for k in sorted({1, min(2,r), r-1, r}):
            for trial in range(5):
                p = rng.dirichlet(np.ones(r))
                solution = optimal_assisted_fidelity(p, k)
                operators = _random_rank_limited_channel(r, k, rng)
                total = sum(a.conj().T @ a for a in operators)
                error = float(np.max(np.abs(total-np.eye(r))))
                f = float(sum(abs(np.trace(np.diag(p) @ a))**2 for a in operators))
                slacks = [float(np.trace(np.diag(solution["dual_y"]) @ a.conj().T @ a).real)
                          - abs(np.trace(np.diag(p) @ a))**2 for a in operators]
                assert error < TOLERANCE
                assert min(slacks) >= -TOLERANCE
                assert f <= solution["fidelity"] + TOLERANCE
                checks += 3
                random_channels.append(dict(
                    rank=r, dimension=k, trial=trial, squared_fidelity=f,
                    optimum=solution["fidelity"], minimum_branch_dual_slack=min(slacks),
                    completeness_error=error,
                ))

    subset_controls = []
    for r in range(2, 9):
        for k in range(1, r+1):
            d, c = uniform_subset_channel(r, k)
            expected = np.eye(r)+(np.ones((r,r))-np.eye(r))*(k-1)/(r-1)
            p = np.ones(r)/r
            assert np.max(np.abs(c-expected)) < TOLERANCE
            assert abs(float(p @ c @ p)-k/r) < TOLERANCE
            osr = int(np.count_nonzero(c))
            assert osr == (r if k == 1 else r*r)
            checks += 3
            subset_controls.append(dict(
                rank=r, dimension=k, branches=len(d), squared_fidelity=float(p@c@p),
                operator_schmidt_rank=osr, dephasing_coefficient=(k-1)/(r-1),
            ))

    # This exact rational family is Corollary 9's mechanism in Farber--Gour.
    # These are algebraic parameter checks, not dense state simulations.
    separation = []
    epsilon = Fraction(1,100)
    for n in (4, 8, 16, 32, 64):
        tail = epsilon / (n*(n-1))
        head = 1-n*n*tail
        target_root = 1-epsilon
        assert head+n*tail == target_root
        assert head+(n-1)*tail < target_root
        assert head*head+n*n*tail*tail < target_root*target_root
        assert head >= n*tail
        checks += 4
        separation.append(dict(
            n=n, source_rank=n*n+1, head_probability=str(head),
            each_tail_probability=str(tail),
            target_squared_fidelity=str(target_root*target_root),
            assisted_dimension=2, unassisted_dimension=n+1,
            assisted_qubits=1, unassisted_fixed_register_qubits=math.ceil(math.log2(n+1)),
            validation="exact rational spectral calculation; no dense replay",
        ))

    example = optimal_assisted_channel([0.5, 0.25, 0.25], 2)
    return dict(
        study="tg01-memory-channel", seed=seed, device="CPU", qpu_seconds=0,
        fidelity_convention="squared overlap with the purified source",
        mathematical_status="reproduction of Farber--Gour 2026 Lemma 6 and Theorem 7",
        source="https://arxiv.org/abs/2610.14785",
        tolerance=TOLERANCE, independent_solver_tolerance=SOLVER_TOLERANCE,
        total_checks=checks,
        case_count=len(cases), dense_replay_count=dense_count,
        independent_effect_solver_count=solver_count,
        random_channel_count=len(random_channels), subset_control_count=len(subset_controls),
        maximum_primal_dual_residual=maximum_error,
        cases=cases, random_channels=random_channels, uniform_subset_controls=subset_controls,
        fixed_error_separation=separation,
        worked_example=dict(
            p=example["p"].tolist(), dimension=2,
            kraus_diagonals=example["kraus_diagonals"].tolist(),
            branch_probabilities=example["branch_probabilities"].tolist(),
            constructor_weights=example["constructor_weights"].tolist(),
            squared_fidelity=example["fidelity"], dual_y=example["dual_y"].tolist(),
        ),
    )


if __name__ == "__main__":
    print(json.dumps(run_study(), indent=2, sort_keys=True))
