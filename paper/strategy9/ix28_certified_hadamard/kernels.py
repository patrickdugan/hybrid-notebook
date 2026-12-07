"""Binary64 structured-kernel search with forward, adjoint and fallback charges."""
import cmath
import json
import math
import random
from collections import Counter

from certify import HERE


def walsh(v, counts):
    y = list(v)
    counts["vector_entries"] += len(v)
    stride = 1
    while stride < len(v):
        for block in range(0, len(v), 2*stride):
            for j in range(block, block+stride):
                a, b = y[j], y[j+stride]
                y[j], y[j+stride] = a+b, a-b
                counts["complex_additions"] += 2
        stride *= 2
    scale = 1/math.sqrt(len(v))
    counts["scalar_products"] += len(v)
    return [scale*x for x in y]


def walsh_tail(v, keep, counts):
    """Calculate only the final dyadic suffix of a normalized Walsh transform."""
    if keep == 0:
        return walsh(v, counts)
    width = len(v)//2
    if keep < width:
        raise ValueError("Walsh output must be a dyadic suffix")
    difference = [v[j]-v[j+width] for j in range(width)]
    counts["complex_additions"] += width
    counts["vector_entries"] += width
    out = walsh_tail(difference, keep-width, counts)
    counts["scalar_products"] += len(out)
    return [x/math.sqrt(2) for x in out]


def shell_coefficients(p, n, counts):
    size = [1] + [(p-1)*p**(j-1) for j in range(1, n+1)]
    weights = [math.sqrt(s) for s in size]
    normalized = [math.sqrt(s/p**n) for s in size]
    border = [p**(j-1)/weights[j] for j in range(1, n+1)]
    counts["kernel_coefficient_entries"] += len(weights)+len(normalized)+len(border)
    return weights, normalized, border


def shell(v, coefficients, counts, keep=0):
    weights, normalized, border = coefficients
    running = 0j
    prefix = []
    n = len(v)-1
    extent = n-keep+1
    for w, x in zip(weights[:extent], v[:extent], strict=True):
        running += w*x
        prefix.append(running)
    out = [] if keep else [normalized[0]*prefix[n]]
    out.extend(normalized[i]*(prefix[n-i]-border[n-i]*v[n-i+1]) for i in range(max(1, keep), n+1))
    counts["complex_additions"] += extent+n-max(1, keep)+1
    counts["scalar_products"] += 2*extent+n-max(1, keep)+1
    counts["vector_entries"] += 2*extent
    return out


def dense_reference(v, family, p):
    m = len(v)
    if family == "walsh":
        return [sum((-1)**((i & j).bit_count() % 2)*x for j, x in enumerate(v))/math.sqrt(m)
                for i in range(m)]
    n = m-1
    size = [1] + [(p-1)*p**(j-1) for j in range(1, m)]
    out = []
    for i in range(m):
        row = []
        for j in range(m):
            character_sum = size[j] if n-i >= j else -p**(j-1) if n-i == j-1 else 0
            row.append(character_sum*math.sqrt(size[i]/(p**n*size[j]))*v[j])
        out.append(sum(row))
    return out


def diagonal(v, phases, sign, counts):
    counts["complex_products"] += len(v)
    counts["vector_entries"] += len(v)
    if sign == 1:
        return [x*d for x, d in zip(v, phases, strict=True)]
    return [x*d.conjugate() for x, d in zip(v, phases, strict=True)]


def layer(v, phase, sign, transform, counts):
    return transform(diagonal(transform(v, counts), phase, sign, counts), counts)


def vector_norm(v, counts):
    counts["norm_entries"] += len(v)
    return math.sqrt(math.fsum(x.real*x.real+x.imag*x.imag for x in v))


def probability(v, accepted, counts):
    counts["event_coordinate_checks"] += len(v)
    return math.fsum(x.real*x.real+x.imag*x.imag for i, x in enumerate(v) if i in accepted)


def truncated(v, cap, counts):
    order = sorted(range(len(v)), key=lambda j: (-abs(v[j]), j))
    counts["ranked_entries"] += len(v)
    counts["sort_n_log2_n_charge"] += len(v)*math.ceil(math.log2(len(v)))
    keep = set(order[:cap])
    tail = vector_norm([v[j] for j in order[cap:]], counts)
    counts["vector_entries"] += len(v)
    return [x if j in keep else 0j for j, x in enumerate(v)], tail


def compute(family, p, m, manifest, strength):
    seed = manifest["kernel_seed"] + p*1000 + m
    rng = random.Random(seed)
    setup = Counter()
    if family == "walsh":
        transform = walsh
        transform_tail = walsh_tail
    else:
        coefficients = shell_coefficients(p, m-1, setup)

        def transform(v, counts):
            return shell(v, coefficients, counts)

        def transform_tail(v, keep, counts):
            return shell(v, coefficients, counts, keep)

    def layer_tail(v, phase, sign, keep, counts):
        return transform_tail(diagonal(transform(v, counts), phase, sign, counts), keep, counts)

    raw = [complex(rng.uniform(-1, 1), rng.uniform(-1, 1)) for _ in range(m)]
    norm = vector_norm(raw, setup)
    raw = [x/norm for x in raw]
    start = [1+0j] + [0j]*(m-1)
    phases = [[cmath.exp(1j*strength*((i+2*t) % 7-3)) for i in range(m)]
              for t in range(manifest["kernel_layers"])]
    setup["phase_entries_constructed"] += len(phases)*m
    accepted = set(range(m//2, m))
    keep = m - max(1, m//8)
    reference = dense_reference(raw, family, p)
    structured = transform(raw, Counter())
    matrix_error = max(abs(a-b) for a, b in zip(reference, structured, strict=True))
    if matrix_error > 2e-12:
        raise AssertionError("structured kernel differs from dense reference")
    dense_trajectory = start
    for phase in phases:
        dense_trajectory = dense_reference(
            diagonal(dense_reference(dense_trajectory, family, p), phase, 1, Counter()), family, p)
    direct = Counter()
    exact = start
    for phase in phases[:-1]:
        exact = layer(exact, phase, 1, transform, direct)
    tail = layer_tail(exact, phases[-1], 1, m//2, direct)
    trajectory_error = max(abs(a-b) for a, b in zip(tail, dense_trajectory[m//2:], strict=True))
    if trajectory_error > 2e-12:
        raise AssertionError("structured trajectory differs from dense reference")
    exact_mass = probability(tail, range(len(tail)), direct)

    forward, build = Counter(), Counter()
    deficits, phi = [], start
    for phase in phases:
        full = layer(phi, phase, 1, transform, forward)
        phi = full[:keep] + [0j]*(m-keep)
        deficit = full[keep:]
        forward["projection_entries"] += m
        deficits.append(deficit)
    S = math.fsum(vector_norm(d, build) for d in deficits)
    baseline = probability(phi, accepted, build) + 0.5*(1-vector_norm(phi, build)**2)
    g = [x*(0.5 if j in accepted else -0.5) for j, x in enumerate(phi)]
    build["centered_event_entries"] += m
    quadratic = 0.5*S*S
    options = []
    target = float(manifest["target_radius"])
    selection = None
    for name, cap in (("full", None), ("tail_only_final", None), ("cap_one", 1), ("cap_quarter", max(2, m//4))):
        work = Counter()
        backward, err = g, 0.0
        if cap is not None:
            backward, err = truncated(backward, cap, work)
        linear, linear_error = 0.0, 0.0
        for t in reversed(range(len(phases))):
            d = deficits[t]
            observed = backward if len(backward) == len(d) else backward[keep:]
            linear += 2*math.fsum((x.conjugate()*y).real for x, y in zip(observed, d, strict=True))
            linear_error += 2*err*vector_norm(d, work)
            work["defect_dot_entries"] += len(d)
            if t:
                if t == 1 and name == "tail_only_final":
                    backward = layer_tail(backward, phases[t], -1, keep, work)
                else:
                    backward = layer(backward, phases[t], -1, transform, work)
                if cap is not None:
                    backward, drop = truncated(backward, cap, work)
                    err += drop
        radius = linear_error+quadratic
        if abs(exact_mass-baseline-linear) > radius+2e-12:
            raise AssertionError("candidate interval disagrees with direct evolution")
        paid_work = (setup+forward+build+work).total()
        direct_work = (setup+direct).total()
        passes, cheaper = radius <= target, paid_work < direct_work
        fallback = direct if not (passes and cheaper) else Counter()
        if passes and cheaper:
            selection = name
        options.append({
            "variant": name, "adjoint_cap": cap, "linear": linear, "linear_error": linear_error, "radius": radius,
            "passes": passes, "cheaper_than_direct": cheaper,
            "adjoint_work": dict(work), "fallback_work_if_attempted": dict(fallback),
            "total_if_attempted": paid_work+fallback.total(),
        })
    if abs(options[0]["linear"]-options[1]["linear"]) > 2e-12:
        raise AssertionError("suffix-only adjoint differs from the full adjoint")
    return {"family": family, "p": p if family == "shell" else None, "cells": m, "seed": seed,
            "strength": strength, "layers": len(phases), "kept": keep,
            "kernel_error": matrix_error, "trajectory_error": trajectory_error,
            "exact_mass": exact_mass, "baseline_mass": baseline, "quadratic_bound": quadratic,
            "setup_work": dict(setup), "direct_work": dict(direct),
            "forward_candidate_work": dict(forward), "certificate_work": dict(build),
            "direct_total": (setup+direct).total(), "options": options,
            "selector": "direct" if selection is None else selection}


def run():
    manifest = json.loads((HERE / "fixtures.json").read_text(encoding="utf-8"))
    rows = [compute(family, p, cells, manifest, strength)
            for family, p, cells in ([("shell", p, n+1) for p, n in manifest["kernel_shells"]]
                                     + [("walsh", 2, m) for m in manifest["kernel_walsh"]])
            for strength in (0.002, 0.11)]
    return {"arithmetic": "binary64 kernel diagnostics and exact-arithmetic-form radius",
            "operation_score": "one unit per reported count; sort charge is n ceil(log2 n); no wall-clock claim",
            "cases": len(rows), "selected_direct": sum(row["selector"] == "direct" for row in rows),
            "largest_kernel_error": max(row["kernel_error"] for row in rows), "results": rows}


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
