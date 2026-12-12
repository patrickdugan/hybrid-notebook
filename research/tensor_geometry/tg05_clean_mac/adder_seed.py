"""TGB-05 seed: checked modular adder and a conditional Q_peak projection.

This file implements the adder ingredient only. The proposed fused modular
multiply-add, reduced CFS macro and 124-qubit native oracle remain unimplemented.
The scheduler calculation changes an assumed scratch bound and is labelled as
a counterfactual. It performs no QPU work.

Reproduce: python research/tensor_geometry/tg05_clean_mac/adder_seed.py --verify
Generate:  python research/tensor_geometry/tg05_clean_mac/adder_seed.py --write
"""

from __future__ import annotations

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import random
import sys


ROOT = Path(__file__).resolve().parent
TGB04 = ROOT.parent / "tg04_qpeak"
sys.path.insert(0, str(TGB04))

from arithmetic import (Builder, apply_gates_batch, read_register, ripple_add,
                        with_control, write_register)
from scheduler import PathProblem, audit_schedule, optimize


BASE_COMMIT = "ec2013c1d8e8026cc686412d3e676856b0e8e820"


def compile_modular_adder(p: int) -> dict:
    """Emit |a,t,0^s> -> |a,(a+t) mod p,0^s> for canonical a,t.

    Registers a and t are distinct. Reversing the complete gate sequence
    subtracts a from the canonical target. All emitted gates are permutations
    on arbitrary binary inputs; the clean arithmetic promise is for a,t<p.
    """
    if p < 3 or p % 2 == 0:
        raise ValueError("This seed declares odd moduli p >= 3")
    n = p.bit_length()
    builder = Builder()
    a = builder.register("a", n)
    target = builder.register("target", n)
    high = builder.register("target high", 1)
    padding = builder.register("shared top padding", 1)
    constant = builder.register("public modulus", n)
    carry = builder.register("carry", 1)[0]
    flag = builder.register("reduction decision", 1)[0]
    control_scratch = builder.register("controlled CCX scratch", 1)[0]
    aa = (*a, *padding)
    tt = (*target, *high)
    pp = (*constant, *padding)

    for i, wire in enumerate(constant):
        if p >> i & 1:
            builder.x(wire)
    # S=a+t fits in n+1 bits because 0<=a,t<p<2**n.
    builder.append(ripple_add(aa, tt, carry))
    # Reverse add-with-carry followed by add-without-carry XORs [S<p]
    # into flag while restoring S. Its complement is [S>=p].
    builder.append(ripple_add(pp, tt, carry, flag), inverse=True)
    builder.append(ripple_add(pp, tt, carry))
    builder.x(flag)
    # Subtract p exactly when S>=p. The remainder R is canonical.
    builder.append(with_control(ripple_add(pp, tt, carry),
                                flag, control_scratch), inverse=True)
    # For 0<=t<p, [S>=p]=[R<a]. This second borrow comparison clears flag.
    builder.append(ripple_add(aa, tt, carry, flag), inverse=True)
    builder.append(ripple_add(aa, tt, carry))
    for i, wire in enumerate(constant):
        if p >> i & 1:
            builder.x(wire)
    return {"p": p, "n": n, "a": a, "target": target,
            "scratch": tuple(range(2*n, len(builder.labels))),
            "labels": tuple(builder.labels), "gates": tuple(builder.gates)}


def check_adders() -> dict:
    rows = []
    exhaustive = (3, 5, 7, 11, 19, 31)
    sampled = (61, 127, 251)
    for p in (*exhaustive, *sampled):
        oracle = compile_modular_adder(p)
        n = oracle["n"]
        a, target = oracle["a"], oracle["target"]
        gates = oracle["gates"]
        rng = random.Random(20261212+p)
        cases = ([(x, t) for x in range(p) for t in range(p)] if p in exhaustive
                 else [(rng.randrange(p), rng.randrange(p)) for _ in range(256)])
        states = [write_register(write_register(0, a, x), target, t) for x, t in cases]
        final = apply_gates_batch(states, gates, len(oracle["labels"]))
        for (x, t), state in zip(cases, final):
            if read_register(state, a) != x:
                raise AssertionError((p, x, t, "input changed"))
            if read_register(state, target) != (x+t) % p:
                raise AssertionError((p, x, t, "incorrect modular sum"))
            if any(state >> w & 1 for w in oracle["scratch"]):
                raise AssertionError((p, x, t, "scratch remained"))
        if apply_gates_batch(final, reversed(gates), len(oracle["labels"])) != states:
            raise AssertionError((p, "explicit inverse failed"))
        counts = dict(Counter(g.name for g in gates))
        expected_counts = {"CCX": 20*(n+1), "CX": 20*(n+1)+2,
                           "X": 2*p.bit_count()+1}
        if counts != expected_counts or len(oracle["scratch"]) != n+5:
            raise AssertionError((p, "resource formula mismatch", counts))
        rows.append({"p": p, "n": n, "cases": len(cases),
                     "domain": "all canonical pairs" if p in exhaustive else "256 fixed-seed canonical pairs",
                     "rng_seed": None if p in exhaustive else 20261212+p,
                     "scratch_qubits": n+5, "total_qubits": 3*n+5,
                     "gates": counts, "gate_count": len(gates),
                     "inputs_preserved": True, "scratch_zero": True,
                     "inverse_verified": True})
    return {"status": "PASS", "native_basis_cases": sum(r["cases"] for r in rows),
            "rows": rows, "gate_set": ["X", "CX", "CCX"],
            "scope": "Verified adder ingredient; canonical, disjoint input/target registers",
            "scratch_formula": "n+5", "qubit_layout": {
                "public_modulus_bits": "n", "target_high_bit": 1,
                "shared_zero_top_padding": 1, "carry": 1,
                "reduction_flag": 1, "controlled_gate_scratch": 1},
            "flag_identity": "S=a+t, R=S-p*[S>=p], 0<=a,t<p implies [S>=p]=[R<a]",
            "inverse": "Reverse the complete X/CX/CCX sequence"}


def counterfactual_q17() -> dict:
    native = json.loads((TGB04 / "results/native.json").read_text())
    fixture = next(e for e in native["examples"] if e["curve"]["q"] == 17)
    if fixture["curve"]["p"] != 11 or fixture["fixture_scalar_for_audit_only"] != 3:
        raise AssertionError("Pinned representative fixture changed")
    n, ns = fixture["field_bits"], fixture["scalar_bits"]
    rows = []
    for kind in ("legendre_product", "legendre_split"):
        row = fixture["optimized_readouts"][kind]["schedule"]
        expected_scratch = [0] + [17*n+2] * (2*ns-1)
        if row["step_extra_qubits"] != expected_scratch:
            raise AssertionError("Pinned point-step scratch differs")
        assumed = tuple([0] + [16*n+2] * (2*ns-1))
        # Unit costs are used only to choose a path at minimum width.
        # No gate-count prediction is attributed to the unbuilt kernels.
        problem = PathProblem(steps=2*ns, point_bits=3*n, fixed_bits=2*ns,
                              scratch=assumed, gate_cost=tuple([1]*(2*ns)),
                              readout_extra=row["readout_extra_qubits"], output_bits=0,
                              node_bits=tuple([3*n]*(2*ns-1) + [2*n]))
        audit = audit_schedule(problem, row["forward"], row["cleanup"], row["apex_mask"])
        optimum = optimize(problem, frontier=False)["minimum_peak"]["peak_qubits"]
        if row["peak_qubits"] != 128 or audit["peak_qubits"] != 124 or optimum != 124:
            raise AssertionError("Counterfactual width calculation changed")
        rows.append({"kind": kind, "baseline_native_peak": 128,
                     "assumed_step_extra": 66, "old_step_extra": 70,
                     "unchanged_recorded_schedule_peak": audit["peak_qubits"],
                     "counterfactual_path_optimum": optimum,
                     "readout_peak_on_recorded_apex": problem.readout_peak(row["apex_mask"]),
                     "forward_toggles": len(row["forward"]),
                     "cleanup_toggles": len(row["cleanup"]),
                     "projected_gate_count": None})
    return {"status": "CONDITIONAL_SCHEDULER_PROJECTION", "curve": fixture["curve"],
            "public_key": fixture["public_key"], "field_bits": n, "scalar_bits": ns,
            "rows": rows, "peak_decomposition": {
                "fixed_scalar_bits": 10, "live_point_checkpoint_bits_at_peak": 48,
                "assumed_step_extra": 66, "projected_total": 124},
            "assumption": "Native fused multiply-add and public scale-add attain <=5n+3 scratch; every CFS update remains under that bound",
            "scope": "Existing finite path graph and recorded schedules; native124 oracle remains unimplemented"}


def run() -> dict:
    source_files = ("arithmetic.py", "scheduler.py", "results/native.json")
    return {"study": "TGB-05 clean MAC goal seed", "base_commit": BASE_COMMIT,
            "adder": check_adders(), "q17_projection": counterfactual_q17(),
            "source_sha256": {name: hashlib.sha256((TGB04 / name).read_bytes()).hexdigest()
                              for name in source_files},
            "implemented": {"native_modular_adder": True, "fused_modular_mac": False,
                            "reduced_cfs_macro": False, "native_124_qubit_oracle": False},
            "qpu_seconds": 0}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--verify", action="store_true")
    group.add_argument("--write", action="store_true")
    args = parser.parse_args()
    result = run()
    receipt = ROOT / "results" / "adder_seed.json"
    if args.verify:
        if json.loads(receipt.read_text()) != result:
            raise AssertionError("Committed seed receipt differs from deterministic replay")
        print("PASS: 2294 native adder cases; conditional q17 scheduler projection124; fused MAC unimplemented")
    elif args.write:
        receipt.parent.mkdir(parents=True, exist_ok=True)
        receipt.write_text(json.dumps(result, indent=2, sort_keys=True)+"\n")
        print(f"Wrote {receipt}")
    else:
        print(json.dumps(result, indent=2, sort_keys=True))
