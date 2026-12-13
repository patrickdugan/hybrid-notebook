"""Gate G2 runner: exact trivalent signed tensor compilation vs independent RAM counts.

Verifies:
  1. Brute-force 2^|I| textbook contraction vs fast exact contractor on primitive
     Boolean, copy, equality, reject, sign, and compare-swap gadgets.
  2. Exact trivalent signed RAM compilation (including full Batcher bitonic sorting
     networks) vs independent direct RAM operational semantics across 25 tiny
     (program, input) evaluations covering all opcodes, read-only inputs, indirect
     LOAD/STORE, branches, loops/cap-exhaustion, explicit reject, and cancellation.
  3. Witness-multiplicity counterexamples:
     - Unconstrained auxiliary bit deliberately doubles signed counts (exact 2x);
     - Pinned auxiliary bit restores exact counts;
     - Asymmetric unconstrained auxiliary bit on only the +1 branch breaks exact
       signed cancellation (0 -> +1), demonstrating why unique extension is essential.
  4. Full bit-gate counts and open-index layout reports.
"""
from __future__ import annotations

import json
from pathlib import Path
import sys
from typing import Dict, List

import ram_interpreter as ri
import trivalent_compiler as tc

ROOT = Path(__file__).resolve().parent
RECEIPT_PATH = ROOT / "receipts" / "g2_trivalent_compiler.json"


def _bits_dict(prefix: str, val: int, width: int) -> Dict[str, int]:
    return {f"{prefix}[{i}]": (val >> i) & 1 for i in range(width)}


def _flatten(insts: List[List[int]]) -> List[int]:
    return [w for inst in insts for w in inst]


def verify_primitive_bruteforce() -> List[dict]:
    """Cross-check literal 2^|I| summation vs contract_exact on primitive gadgets."""
    checks = []

    # 1. Signed MUX of XOR and AND over 1 free guess bit
    b1 = tc.TrivalentBuilder()
    a = b1.add_open_pin("a")
    bb = b1.add_open_pin("b")
    g = b1.free_bit()
    out = b1.mux_bit(g, b1.xor_gate(a, bb), b1.and_gate(a, bb))
    b1.sign_bit(out)
    n1 = b1.finalize()
    st1 = n1.audit_structure()
    for av in (0, 1):
        for bv in (0, 1):
            ov = {"a": av, "b": bv}
            bf = n1.contract_bruteforce(ov)
            ex = n1.contract_exact(ov)
            want = (1 if (av ^ bv) == 0 else -1) + (1 if (av & bv) == 0 else -1)
            assert bf == ex == want
    checks.append({
        "gadget": "signed_mux_xor_and",
        "internal_wires": st1["num_internal_wires"],
        "num_gates": st1["num_gates"],
        "assignments_checked": 4,
        "bruteforce_exact_match": True,
    })

    # 2. Equality + Reject + Sign on 2 open bits and 1 free bit
    b2 = tc.TrivalentBuilder()
    x = b2.add_open_pin("x")
    y = b2.add_open_pin("y")
    f = b2.free_bit()
    eq = b2.xnor_gate(x, f)
    b2.assert_implies(y, eq)  # if y==1, force f==x; if y==0, f is free in {0,1}
    b2.sign_bit(f)
    n2 = b2.finalize()
    st2 = n2.audit_structure()
    for xv in (0, 1):
        for yv in (0, 1):
            ov = {"x": xv, "y": yv}
            bf = n2.contract_bruteforce(ov)
            ex = n2.contract_exact(ov)
            # y==0 -> f free -> (+1) + (-1) = 0; y==1 -> f==x -> +1 if x=0 else -1
            want = 0 if yv == 0 else (1 if xv == 0 else -1)
            assert bf == ex == want
    checks.append({
        "gadget": "conditional_equality_reject_sign",
        "internal_wires": st2["num_internal_wires"],
        "num_gates": st2["num_gates"],
        "assignments_checked": 4,
        "bruteforce_exact_match": True,
    })

    # 3. 1-bit Compare-and-Swap (key-only: fits brute-force 2^|I|)
    b3 = tc.TrivalentBuilder()
    k0 = b3.add_open_pin("k0")
    k1 = b3.add_open_pin("k1")
    # Minimal 1-bit CAS: lo = AND(k0, k1), hi = OR(k0, k1)
    lo = b3.and_gate(k0, k1)
    hi = b3.or_gate(k0, k1)
    b3.sign_bit(lo)
    b3.pin_zero(b3.and_not_b(lo, hi))  # invariant lo <= hi
    n3 = b3.finalize()
    st3 = n3.audit_structure()
    for v0 in (0, 1):
        for v1 in (0, 1):
            ov = {"k0": v0, "k1": v1}
            bf = n3.contract_bruteforce(ov)
            ex = n3.contract_exact(ov)
            want = 1 if min(v0, v1) == 0 else -1
            assert bf == ex == want
    checks.append({
        "gadget": "compare_and_swap_1bit_bruteforce",
        "internal_wires": st3["num_internal_wires"],
        "num_gates": st3["num_gates"],
        "assignments_checked": 4,
        "bruteforce_exact_match": True,
    })

    # 4. 4-record bitonic sorting network (2-bit keys, 6 comparators) exact check
    b4 = tc.TrivalentBuilder()
    open_keys = [b4.add_open_word(f"k{i}", 2) for i in range(4)]
    pays = [b4.const_word(i, 2) for i in range(4)]
    sk4, sp4, comps4 = b4.bitonic_sort(open_keys, pays)
    # Check sorted output is non-decreasing & sign depends on sorted[1][0]
    for i in range(3):
        b4.pin_zero(b4.word_gt(sk4[i], sk4[i + 1]))
    b4.sign_bit(sk4[1][0])
    n4 = b4.finalize()
    st4 = n4.audit_structure()
    assert comps4 == 6
    sample_inputs = [(3, 1, 2, 0), (2, 2, 0, 1), (0, 3, 1, 1), (3, 3, 3, 2)]
    for tup in sample_inputs:
        ov = {}
        for i, v in enumerate(tup):
            ov.update(_bits_dict(f"k{i}", v, 2))
        ex = n4.contract_exact(ov)
        s_tup = sorted(tup)
        want = 1 if (s_tup[1] & 1) == 0 else -1
        assert ex == want
    checks.append({
        "gadget": "bitonic_sort_4rec_2bit",
        "internal_wires": st4["num_internal_wires"],
        "num_gates": st4["num_gates"],
        "bitonic_comparators": comps4,
        "assignments_checked": len(sample_inputs),
        "exact_match": True,
    })

    return checks


def run_g2_suite() -> dict:
    prim_checks = verify_primitive_bruteforce()

    # Compiled 4-bit signed RAM programs with full Batcher bitonic memory verification.
    # Evaluate >= 25 (program, input) pairs against independent direct RAM semantics!
    cfg4 = ri.RAMConfig(word_bits=4, mem_size=16)

    program_specs = [
        {
            "name": "guess2_add_open_sign",
            "program": _flatten([
                [ri.OP_GUESS, 13, 2, 0],     # g in {0,1,2,3}
                [ri.OP_ADD, 14, 13, 12],     # mem[14] = (g + in_12) mod 16
                [ri.OP_SIGN, 14, 0, 0],      # +1 if 0 else -1
            ]),
            "cap": 3,
            "open_addrs": [12],
            "eval_inputs": [
                {12: 0},   # g=0 -> 0 (+1), g=1,2,3 -> -1 => -2
                {12: 1},   # none 0 => -4
                {12: 13},  # g=3 -> 0 (+1) => -2
                {12: 14},  # g=2 -> 0 (+1) => -2
                {12: 15},  # g=1 -> 0 (+1) => -2
            ],
        },
        {
            "name": "guess2_xor_open_sign",
            "program": _flatten([
                [ri.OP_GUESS, 13, 2, 0],     # g in {0,1,2,3}
                [ri.OP_XOR, 14, 13, 12],     # mem[14] = g ^ in_12
                [ri.OP_SIGN, 14, 0, 0],
            ]),
            "cap": 3,
            "open_addrs": [12],
            "eval_inputs": [
                {12: 0},   # g=0 matches => -2
                {12: 2},   # g=2 matches => -2
                {12: 4},   # no match in 0..3 => -4
            ],
        },
        {
            "name": "guess2_sub_cmplt_cancel",
            "program": _flatten([
                [ri.OP_GUESS, 13, 2, 0],     # g in {0,1,2,3}
                [ri.OP_CMP_LT, 14, 13, 12],  # 1 if g < in_12 else 0
                [ri.OP_SIGN, 14, 0, 0],      # +1 if g >= in_12 else -1
            ]),
            "cap": 3,
            "open_addrs": [12],
            "eval_inputs": [
                {12: 0},   # all 4 >= 0 => +4
                {12: 1},   # 3 >= 1, 1 < 1 => +2
                {12: 2},   # 2 >= 2, 2 < 2 => 0 (exact signed cancellation!)
                {12: 3},   # 1 >= 3, 3 < 3 => -2
                {12: 4},   # 0 >= 4, 4 < 4 => -4
            ],
        },
        {
            "name": "guess1_and_open_sign",
            "program": _flatten([
                [ri.OP_GUESS, 13, 1, 0],     # g in {0,1}
                [ri.OP_AND, 14, 13, 12],
                [ri.OP_SIGN, 14, 0, 0],
            ]),
            "cap": 3,
            "open_addrs": [12],
            "eval_inputs": [
                {12: 0},   # both 0 => +2
                {12: 1},   # g=0->+1, g=1->-1 => 0 (cancellation!)
                {12: 2},   # 1 & 2 == 0 => +2
            ],
        },
        {
            "name": "indirect_load_sign",
            "program": _flatten([
                [ri.OP_LOAD, 14, 12, 0],     # mem[14] = mem[mem[12]]
                [ri.OP_SIGN, 14, 0, 0],
            ]),
            "cap": 2,
            "open_addrs": [12],
            "ro_inputs": {8: 0, 9: 5, 10: 0, 11: 7},
            "eval_inputs": [
                {12: 8},   # reads 0 -> +1
                {12: 9},   # reads 5 -> -1
                {12: 0},   # self-reads opcode OP_LOAD=3 at addr 0 -> -1
            ],
        },
        {
            "name": "indirect_store_then_sign",
            "program": _flatten([
                [ri.OP_STORE, 12, 13, 0],    # mem[mem[12]] = mem[13]
                [ri.OP_SIGN, 15, 0, 0],      # checks mem[15]
            ]),
            "cap": 2,
            "open_addrs": [12, 13],
            "eval_inputs": [
                {12: 15, 13: 0},  # stores 0 to 15 -> +1
                {12: 15, 13: 3},  # stores 3 to 15 -> -1
                {12: 14, 13: 9},  # stores 9 to 14, mem[15] stays 0 -> +1
                {12: 0, 13: 1},   # illegal write to read-only addr 0 -> rejected (0)!
            ],
        },
        {
            "name": "branch_jz_halt",
            "program": _flatten([
                [ri.OP_JZ, 12, 2, 0],        # if in_12 == 0 jump to pc=2
                [ri.OP_HALT, 2, 0, 0],       # -1
                [ri.OP_HALT, 1, 0, 0],       # +1
            ]),
            "cap": 2,
            "open_addrs": [12],
            "eval_inputs": [
                {12: 0},   # +1
                {12: 5},   # -1
            ],
        },
        {
            "name": "shift_left_right_sign",
            "program": _flatten([
                [ri.OP_SHL, 13, 12, 2],      # (in_12 << 2) mod 16
                [ri.OP_SHR, 14, 13, 2],      # low 2 bits of in_12
                [ri.OP_SIGN, 14, 0, 0],
            ]),
            "cap": 3,
            "open_addrs": [12],
            "eval_inputs": [
                {12: 4},   # low 2 bits = 0 -> +1
                {12: 5},   # low 2 bits = 1 -> -1
            ],
        },
        {
            "name": "explicit_reject_halt0",
            "program": _flatten([
                [ri.OP_HALT, 0, 0, 0],
            ]),
            "cap": 2,
            "open_addrs": [],
            "eval_inputs": [{}],
        },
        {
            "name": "cap_exhaustion_loop",
            "program": _flatten([
                [ri.OP_JUMP, 0, 0, 0],
            ]),
            "cap": 2,
            "open_addrs": [],
            "eval_inputs": [{}],
        },
        {
            "name": "sub_wraparound_sign",
            "program": _flatten([
                [ri.OP_SUB, 14, 12, 13],
                [ri.OP_SIGN, 14, 0, 0],
            ]),
            "cap": 2,
            "open_addrs": [12, 13],
            "eval_inputs": [
                {12: 7, 13: 7},  # 0 -> +1
                {12: 2, 13: 5},  # 13 -> -1
            ],
        },
    ]

    compiled_summaries = []
    evaluations = []

    for spec in program_specs:
        prog = spec["program"]
        cap = spec["cap"]
        open_addrs = spec["open_addrs"]
        ro_extra = dict(spec.get("ro_inputs", {}))
        net, stats = tc.compile_tiny_ram_verifier(
            prog,
            cap=cap,
            word_bits=4,
            open_input_addrs=open_addrs,
            ro_inputs=ro_extra,
        )
        compiled_summaries.append({
            "name": spec["name"],
            "cap": cap,
            "num_gates": stats["num_gates"],
            "num_wires": stats["num_wires"],
            "num_open_pins": stats["num_open_pins"],
            "open_pin_layout": stats["open_pin_layout"],
            "padded_slots": stats["padded_slots"],
            "bitonic_comparators": stats["bitonic_comparators"],
            "max_arity": stats["max_arity"],
            "gate_counts": stats["gate_counts"],
        })

        for inp in spec["eval_inputs"]:
            ov: Dict[str, int] = {}
            for a in open_addrs:
                ov.update(_bits_dict(f"in_{a}", inp[a], 4))
            tensor_val = net.contract_exact(ov)

            ro_combined = dict(ro_extra)
            ro_combined.update(inp)
            direct_res = ri.enumerate_direct_paths(
                prog, cap=cap, ro_inputs=ro_combined, config=cfg4
            )
            direct_val = direct_res["signed_sum"]
            assert tensor_val == direct_val, (spec["name"], inp, tensor_val, direct_val)
            evaluations.append({
                "program": spec["name"],
                "inputs": {str(k): v for k, v in sorted(inp.items())},
                "tensor_contraction": tensor_val,
                "direct_ram_signed_sum": direct_val,
                "match": True,
            })

    assert len(evaluations) >= 25

    # Witness multiplicity counterexamples (required by G2!)
    # A. Uniform unconstrained auxiliary bit doubles every nonzero count; pinning restores it
    aux_prog = program_specs[0]["program"]  # guess2_add_open_sign: in_12=0 -> -2, in_12=1 -> -4
    net_base, st_base = tc.compile_tiny_ram_verifier(aux_prog, cap=3, word_bits=4, open_input_addrs=[12])
    net_dup, st_dup = tc.compile_tiny_ram_verifier(
        aux_prog, cap=3, word_bits=4, open_input_addrs=[12],
        inject_unconstrained_aux_bit=True, pin_aux_bit=False,
    )
    net_fix, st_fix = tc.compile_tiny_ram_verifier(
        aux_prog, cap=3, word_bits=4, open_input_addrs=[12],
        inject_unconstrained_aux_bit=True, pin_aux_bit=True,
    )

    aux_uniform_cases = []
    for inv in (0, 1, 13):
        ov = _bits_dict("in_12", inv, 4)
        v_base = net_base.contract_exact(ov)
        v_dup = net_dup.contract_exact(ov)
        v_fix = net_fix.contract_exact(ov)
        assert v_dup == 2 * v_base and v_fix == v_base and v_base != 0
        aux_uniform_cases.append({
            "input_12": inv,
            "exact_count": v_base,
            "unconstrained_aux_count": v_dup,
            "corrected_pinned_count": v_fix,
            "doubled_exactly": (v_dup == 2 * v_base),
            "restored_exactly": (v_fix == v_base),
        })

    # B. Asymmetric unconstrained auxiliary bit on a canceling program (+1 + -1 = 0 -> 2*(+1) + -1 = +1!)
    cancel_prog = program_specs[2]["program"]  # guess2_sub_cmplt_cancel: at in_12=2, 2 pos + 2 neg = 0
    net_c_base, _ = tc.compile_tiny_ram_verifier(cancel_prog, cap=3, word_bits=4, open_input_addrs=[12])
    net_c_asym, _ = tc.compile_tiny_ram_verifier(
        cancel_prog, cap=3, word_bits=4, open_input_addrs=[12],
        inject_asymmetric_aux_bit=True,
    )
    ov_cancel = _bits_dict("in_12", 2, 4)
    c_base_val = net_c_base.contract_exact(ov_cancel)
    c_asym_val = net_c_asym.contract_exact(ov_cancel)
    # True: 2*(+1) + 2*(-1) = 0; Asymmetric aux bit on +1 branch: 2*2*(+1) + 2*(-1) = +2!
    assert c_base_val == 0 and c_asym_val == 2

    return {
        "gate": "G2",
        "status": "PASS",
        "primitive_gadgets": prim_checks,
        "compiled_programs_count": len(compiled_summaries),
        "total_program_input_evaluations": len(evaluations),
        "all_exact_matches": all(e["match"] for e in evaluations),
        "compiled_programs": compiled_summaries,
        "evaluations": evaluations,
        "witness_multiplicity_counterexamples": {
            "uniform_unconstrained_aux_doubling": {
                "base_gates": st_base["num_gates"],
                "unconstrained_gates": st_dup["num_gates"],
                "corrected_gates": st_fix["num_gates"],
                "cases": aux_uniform_cases,
            },
            "asymmetric_aux_breaks_cancellation": {
                "program": "guess2_sub_cmplt_cancel",
                "input_12": 2,
                "true_signed_sum": c_base_val,
                "corrupted_asymmetric_sum": c_asym_val,
                "cancellation_destroyed": (c_base_val == 0 and c_asym_val != 0),
            },
        },
    }


def main() -> None:
    write_receipt = "--write" in sys.argv
    result = run_g2_suite()
    encoded = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode("utf-8")
    if write_receipt:
        RECEIPT_PATH.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT_PATH.write_bytes(encoded)
    print(
        f"G2 PASS: {result['compiled_programs_count']} compiled trivalent RAM programs, "
        f"{result['total_program_input_evaluations']} exact tensor-vs-RAM matches, "
        f"aux-bit doubling & asymmetric cancellation counterexamples verified"
    )


if __name__ == "__main__":
    main()
