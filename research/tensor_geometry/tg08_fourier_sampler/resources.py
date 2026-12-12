"""Whole-program bounds on a longest successful classical control path."""
from fractions import Fraction
from math import isqrt
from gates import EMPTY
from sampler import axis, quadrant, refine


def ceiling_root(x, bits):
    scaled = (x.numerator << (2*bits)) // x.denominator
    return Fraction(isqrt(scaled)+1, 1 << bits)


def certificate(plan):
    # Integer upper bounds even when the input tolerance is far below double precision.
    bits = plan.epsilon.denominator.bit_length() + plan.m.bit_length() + 24
    errors = [ceiling_root(v**r, bits) for v, r in
              zip([Fraction(3, 4)]*3 + [Fraction(1, 2)]*(plan.m-2), plan.reps, strict=True)]
    per_label = sum(errors)
    tv = min(plan.epsilon, plan.abort + 2*per_label)
    ideal = 1-Fraction(1, plan.q**2)
    return {"epsilon": str(plan.epsilon), "ideal": str(ideal),
            "preparation_abort": str(plan.abort), "per_label_upper": str(per_label),
            "joint_TV_upper": str(tv), "compiled_recovery_lower": str(max(Fraction(0), ideal-tv)),
            "padding_error": 0, "synthesis_error": 0}


def preparation(plan):
    total = EMPTY
    for side in (0, 1):
        attempt = plan.attempt(side).cost + plan.reset((3*plan.m+1,)).cost
        total += attempt.times(plan.tries) + plan.reset(plan.port(side)).cost.times(plan.tries-1)
    return total


def longest_axes(plan):
    # Start at 5/8, take lower and upper preimages alternately.
    y = quadrant(1, 1)
    result = [0, 2]
    for i in range(plan.m-1):
        k = axis(y)
        if k not in (1, 3):
            raise AssertionError("Expected a T or Tdg slot")
        result.append(k)
        y = refine(y, i % 2)
    return result


def sampling(plan):
    total = EMPTY
    reset = plan.reset((2*plan.m,)).cost
    for side in (0, 1):
        for j, k, r in zip(plan.powers, longest_axes(plan), plan.reps, strict=True):
            total += (plan.probe(side, j, k).cost + reset).times(r)
        total += plan.reset(plan.port(side)).cost
    return total


def report(plan, tape):
    if tape.q != plan.q or tape.live != set(range(2*plan.m)):
        raise ValueError("Unclean phase interface")
    prep = preparation(plan)
    phase = sum((block.cost for block, _ in tape.calls), EMPTY)
    sample = sampling(plan)
    peak = max(plan.preparation_width, tape.peak, plan.sampling_width)
    return {
        "q": plan.q, "m": plan.m, "bound": certificate(plan),
        "max_attempts_each": plan.tries, "acceptance_per_attempt": str(1-plan.miss),
        "expected_attempts_if_started": str((1-plan.miss**plan.tries)/(1-plan.miss)),
        "probes_per_label": sum(plan.reps), "repetitions": list(plan.reps),
        "longest_axes": longest_axes(plan), "arithmetic_native": dict(tape.gates),
        "phase_block_calls": len(tape.calls),
        "width": {"preparation": plan.preparation_width, "arithmetic": tape.peak,
                  "sampling": plan.sampling_width, "whole": peak},
        "preparation": prep.report(), "arithmetic": phase.report(),
        "sampling": sample.report(), "whole": (prep + phase + sample).report()}
