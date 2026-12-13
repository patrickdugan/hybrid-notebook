"""Gate G1 runner: cross-check independent RAM semantics, witness uniqueness, and mutations."""
from __future__ import annotations

import copy
import json
from pathlib import Path
import sys
from typing import Dict, List, Tuple

import ram_interpreter as ri
import ram_verifier as rv

ROOT = Path(__file__).resolve().parent
RECEIPT_PATH = ROOT / "receipts" / "g1_ram_verifier.json"


def _flatten(insts: List[List[int]]) -> List[int]:
    return [w for inst in insts for w in inst]


def run_g1_suite() -> dict:
    # 1. Cross-check exact preflight.js program & PREFLIGHT.json
    preflight_prog = _flatten([
        [ri.OP_GUESS, 64, 2, 0],
        [ri.OP_SET, 65, 80, 0],
        [ri.OP_STORE, 65, 64, 0],
        [ri.OP_SET, 64, 0, 0],
        [ri.OP_LOAD, 66, 65, 0],
        [ri.OP_SIGN, 66, 0, 0],
    ])
    preflight_cap = 8
    direct_pf = ri.enumerate_direct_paths(preflight_prog, preflight_cap)
    pf_ref = json.loads((ROOT / "PREFLIGHT.json").read_text("utf-8"))
    assert direct_pf["signed_sum"] == pf_ref["signed_count"] == -2
    assert direct_pf["legal_paths"] == 4

    pf_verified = []
    pf_traces = []
    for path in direct_pf["paths"]:
        gmap = {i: g for i, g in enumerate(path["guesses"]) if g != 0}
        tr = ri.produce_witness_trace(preflight_prog, preflight_cap, gmap)
        pf_traces.append(tr)
        res = rv.verify_witness(preflight_prog, preflight_cap, tr)
        assert res.valid and res.sign == path["sign"]
        assert res.accesses == 34 and res.comparators == 672
        init_mem, ro_end = rv.init_memory_oracle(preflight_prog)
        flat_rows = [r for step in tr for r in step["rows"]]
        assert rv.verify_chronological_memory(init_mem, flat_rows, ro_end, 256)
        pf_verified.append({
            "valid": res.valid,
            "sign": res.sign,
            "accesses": res.accesses,
            "comparators": res.comparators,
        })
    assert pf_verified == pf_ref["paths"]

    # 2. Corpus of diverse programs: cancellation, read-only inputs, extended ALU, invalid/reject/cap
    corpus_results = []
    corpus_specs = [
        {
            "name": "cancellation_pair_zero",
            "program": _flatten([
                [ri.OP_GUESS, 32, 1, 0],
                [ri.OP_SIGN, 32, 0, 0],
            ]),
            "cap": 4,
            "inputs": {},
            "ro_inputs": {},
            "expected_signed_sum": 0,
            "expected_pos": 1,
            "expected_neg": 1,
            "expected_zero": 0,
            "expected_illegal": 0,
        },
        {
            "name": "read_only_input_and_xor_sub_cmp",
            "program": _flatten([
                [ri.OP_GUESS, 40, 2, 0],          # g in {0,1,2,3}
                [ri.OP_XOR, 41, 40, 28],          # mem[41] = g ^ ro_input[28] (ro=2)
                [ri.OP_SUB, 42, 41, 29],          # mem[42] = mem[41] - ro_input[29] (ro=1)
                [ri.OP_CMP_LT, 43, 42, 28],       # mem[43] = 1 if mem[42] < 2 else 0
                [ri.OP_SIGN, 43, 0, 0],           # +1 if mem[43]==0 else -1
            ]),
            "cap": 7,
            "inputs": {},
            "ro_inputs": {28: 2, 29: 1},
            # g=0: (0^2)-1=1 (<2 ->1 -> -1); g=1: (1^2)-1=2 (<2 ->0 -> +1);
            # g=2: (2^2)-1=255 (<2 ->0 -> +1); g=3: (3^2)-1=0 (<2 ->1 -> -1) => sum = 0!
            "expected_signed_sum": 0,
            "expected_pos": 2,
            "expected_neg": 2,
            "expected_zero": 0,
            "expected_illegal": 0,
        },
        {
            "name": "read_only_input_write_rejected",
            "program": _flatten([
                [ri.OP_GUESS, 32, 1, 0],
                [ri.OP_JZ, 32, 3, 0],
                [ri.OP_SET, 20, 7, 0],            # illegal write into ro_input addr 20 when g=1
                [ri.OP_HALT, 1, 0, 0],            # g=0 jumps here -> +1
            ]),
            "cap": 5,
            "inputs": {},
            "ro_inputs": {20: 9},
            "expected_signed_sum": 1,
            "expected_pos": 1,
            "expected_neg": 0,
            "expected_zero": 0,
            "expected_illegal": 1,
        },
        {
            "name": "shifts_and_mask",
            "program": _flatten([
                [ri.OP_GUESS, 40, 3, 0],          # g in 0..7
                [ri.OP_SHL, 41, 40, 1],           # 2g
                [ri.OP_SHR, 42, 41, 1],           # g
                [ri.OP_AND, 43, 42, 32],          # g & 1 (mem[32]=1)
                [ri.OP_SIGN, 43, 0, 0],           # even -> +1, odd -> -1
            ]),
            "cap": 6,
            "inputs": {32: 1},
            "ro_inputs": {},
            "expected_signed_sum": 0,
            "expected_pos": 4,
            "expected_neg": 4,
            "expected_zero": 0,
            "expected_illegal": 0,
        },
        {
            "name": "explicit_reject_and_branch",
            "program": _flatten([
                [ri.OP_GUESS, 32, 2, 0],          # g in 0,1,2,3
                [ri.OP_JZ, 32, 4, 0],             # g=0 -> HALT 0 (explicit reject)
                [ri.OP_AND, 33, 32, 34],          # mem[34]=1: g=1,3 -> 1, g=2 -> 0
                [ri.OP_SIGN, 33, 0, 0],           # g=2 -> +1; g=1,3 -> -1
                [ri.OP_HALT, 0, 0, 0],            # explicit reject sign=0
            ]),
            "cap": 6,
            "inputs": {34: 1},
            "ro_inputs": {},
            "expected_signed_sum": -1,
            "expected_pos": 1,
            "expected_neg": 2,
            "expected_zero": 1,
            "expected_illegal": 0,
        },
        {
            "name": "cap_exhaustion_loop",
            "program": _flatten([
                [ri.OP_JUMP, 0, 0, 0],
            ]),
            "cap": 5,
            "inputs": {},
            "ro_inputs": {},
            "expected_signed_sum": 0,
            "expected_pos": 0,
            "expected_neg": 0,
            "expected_zero": 1,
            "expected_illegal": 0,
        },
        {
            "name": "invalid_opcode_branch",
            "program": _flatten([
                [ri.OP_GUESS, 32, 1, 0],
                [ri.OP_JZ, 32, 3, 0],
                [99, 0, 0, 0],                    # illegal opcode on g=1
                [ri.OP_HALT, 2, 0, 0],            # -1 on g=0
            ]),
            "cap": 4,
            "inputs": {},
            "ro_inputs": {},
            "expected_signed_sum": -1,
            "expected_pos": 0,
            "expected_neg": 1,
            "expected_zero": 0,
            "expected_illegal": 1,
        },
        {
            "name": "oob_pc_fallthrough",
            "program": _flatten([
                [ri.OP_SET, 32, 5, 0],            # pc becomes 1, which is out of bounds!
            ]),
            "cap": 3,
            "inputs": {},
            "ro_inputs": {},
            "expected_signed_sum": 0,
            "expected_pos": 0,
            "expected_neg": 0,
            "expected_zero": 0,
            "expected_illegal": 1,
        },
        {
            "name": "self_read_instruction",
            "program": _flatten([
                [ri.OP_SET, 64, 0, 0],
                [ri.OP_LOAD, 65, 64, 0],          # reads opcode 1 at addr 0
                [ri.OP_SIGN, 65, 0, 0],           # nonzero -> -1
            ]),
            "cap": 5,
            "inputs": {},
            "ro_inputs": {},
            "expected_signed_sum": -1,
            "expected_pos": 0,
            "expected_neg": 1,
            "expected_zero": 0,
            "expected_illegal": 0,
        },
    ]

    for spec in corpus_specs:
        dres = ri.enumerate_direct_paths(
            spec["program"], spec["cap"], spec["inputs"], spec["ro_inputs"]
        )
        assert dres["signed_sum"] == spec["expected_signed_sum"], spec["name"]
        assert dres["accepting_pos"] == spec["expected_pos"], spec["name"]
        assert dres["accepting_neg"] == spec["expected_neg"], spec["name"]
        assert dres["zero_sign_legal"] == spec["expected_zero"], spec["name"]
        assert dres["illegal_branches"] == spec["expected_illegal"], spec["name"]

        # Cross-check every legal path through independent trace producer + independent verifier + direct_execute
        verified_signed_sum = 0
        for p in dres["paths"]:
            gmap = {i: g for i, g in enumerate(p["guesses"]) if g != 0}
            single = ri.direct_execute(spec["program"], spec["cap"], gmap, spec["inputs"], spec["ro_inputs"])
            assert single.legal and single.sign == p["sign"]
            tr = ri.produce_witness_trace(spec["program"], spec["cap"], gmap, spec["inputs"], spec["ro_inputs"])
            vres = rv.verify_witness(spec["program"], spec["cap"], tr, spec["inputs"], spec["ro_inputs"])
            assert vres.valid and vres.sign == p["sign"], (spec["name"], vres)
            init_mem, ro_end = rv.init_memory_oracle(spec["program"], spec["inputs"], spec["ro_inputs"])
            flat_rows = [r for st in tr for r in st["rows"]]
            assert rv.verify_chronological_memory(init_mem, flat_rows, ro_end, 256)
            verified_signed_sum += vres.sign

        assert verified_signed_sum == dres["signed_sum"]
        corpus_results.append({
            "name": spec["name"],
            "signed_sum": dres["signed_sum"],
            "legal_paths": dres["legal_paths"],
            "accepting_pos": dres["accepting_pos"],
            "accepting_neg": dres["accepting_neg"],
            "zero_sign_legal": dres["zero_sign_legal"],
            "illegal_branches": dres["illegal_branches"],
            "cross_check_match": True,
        })

    # 3. Exhaustive witness multiplicity enumeration on tiny 3-bit / 4-bit cases
    # Ensures EXACTLY 1 valid witness per legal run and 0 per illegal run across all candidate memory values
    multiplicity_cases = []
    # Use word_bits=4, mem_size=16 so 4-word instructions fit cleanly
    tiny_cfg = ri.RAMConfig(word_bits=4, mem_size=16)

    # Case A: GUESS 1 bit at addr 12, ADD 12 <- 12 + 13 (ro_input 13=0), SIGN 12, cap=4 -> cancellation (+1, -1)
    prog_cancel = _flatten([
        [ri.OP_GUESS, 12, 1, 0],
        [ri.OP_SIGN, 12, 0, 0],
    ])
    for g0 in (0, 1):
        mres = rv.exhaustive_witness_multiplicity_check(
            prog_cancel, cap=4, guess_seq=[g0, 0, 0, 0], word_bits=4, mem_size=16
        )
        expected_sign = 1 if g0 == 0 else -1
        assert mres["valid_witness_count"] == 1 and mres["signs"] == [expected_sign]
        multiplicity_cases.append({
            "case": f"cancel_g{g0}",
            "valid_witnesses": mres["valid_witness_count"],
            "candidates_tested": mres["candidates_tested"],
            "sign": expected_sign,
        })

    # Case B: SET 12=3, ADD 14=12+13 (input 13=5 -> 8), SIGN 14 (nonzero -> -1), cap=4
    prog_arith = _flatten([
        [ri.OP_SET, 12, 3, 0],
        [ri.OP_ADD, 14, 12, 13],
        [ri.OP_SIGN, 14, 0, 0],
    ])
    # Notice ADD tests 16^3 = 4096 candidate value triples * 16 (SET old_v) * 16 (SIGN) -> too huge for 4-bit!
    # Use word_bits=3? With word_bits=3, mem_size=8, prog_len=4 (only 1 instruction).
    # Instead use a 2-step program for 4-bit ADD (prog_len=8, cap=2): 16^3 = 4096 candidates — fast & exhaustive!
    prog_add_cap2 = _flatten([
        [ri.OP_ADD, 10, 8, 9],
        [ri.OP_SIGN, 10, 0, 0],
    ])
    mres_add = rv.exhaustive_witness_multiplicity_check(
        prog_add_cap2, cap=3, guess_seq=[0, 0, 0],
        ro_inputs={8: 3, 9: 5}, word_bits=4, mem_size=16,
    )
    assert mres_add["valid_witness_count"] == 1 and mres_add["signs"] == [-1]
    multiplicity_cases.append({
        "case": "add_sign_4bit_exhaustive",
        "valid_witnesses": mres_add["valid_witness_count"],
        "candidates_tested": mres_add["candidates_tested"],
        "sign": -1,
    })

    # Case C: Explicit HALT 0 (rejected/zero-sign) -> 1 canonical trace with sign=0, 0 accepting nonzero-sign traces
    prog_rej = _flatten([[ri.OP_HALT, 0, 0, 0]])
    mres_rej = rv.exhaustive_witness_multiplicity_check(
        prog_rej, cap=3, guess_seq=[0, 0, 0], word_bits=4, mem_size=16
    )
    assert mres_rej["valid_witness_count"] == 1 and mres_rej["signs"] == [0]
    multiplicity_cases.append({
        "case": "explicit_reject_halt0",
        "valid_witnesses": mres_rej["valid_witness_count"],
        "candidates_tested": mres_rej["candidates_tested"],
        "sign": 0,
    })

    # Case D: Cap exhaustion (JUMP 0, cap=3) -> 1 canonical trace with sign=0
    prog_loop = _flatten([[ri.OP_JUMP, 0, 0, 0]])
    mres_loop = rv.exhaustive_witness_multiplicity_check(
        prog_loop, cap=3, guess_seq=[0, 0, 0], word_bits=4, mem_size=16
    )
    assert mres_loop["valid_witness_count"] == 1 and mres_loop["signs"] == [0]
    multiplicity_cases.append({
        "case": "cap_exhaustion_loop",
        "valid_witnesses": mres_loop["valid_witness_count"],
        "candidates_tested": mres_loop["candidates_tested"],
        "sign": 0,
    })

    # Case E: Illegal write to read-only memory -> 0 valid witnesses
    prog_illegal = _flatten([[ri.OP_SET, 0, 1, 0]])
    mres_ill = rv.exhaustive_witness_multiplicity_check(
        prog_illegal, cap=2, guess_seq=[0, 0], word_bits=4, mem_size=16
    )
    assert mres_ill["valid_witness_count"] == 0
    multiplicity_cases.append({
        "case": "illegal_ro_write",
        "valid_witnesses": mres_ill["valid_witness_count"],
        "candidates_tested": mres_ill["candidates_tested"],
        "sign": 0,
    })

    # 4. Comprehensive Fail-Closed Mutation Suite
    base_trace = copy.deepcopy(pf_traces[1])  # g=1 path
    mutations = [
        ("stale_read", lambda tr: tr[4]["rows"][5].update({"before": 0, "after": 0})),
        ("initializer_code_sub", lambda tr: tr[0]["rows"][0].update({"before": 1, "after": 1})),
        ("write_after_sub", lambda tr: next(r for r in tr[2]["rows"] if r["k"] == "w").update({"after": 0})),
        ("write_before_sub", lambda tr: next(r for r in tr[2]["rows"] if r["k"] == "w").update({"before": 99})),
        ("timestamp_gap", lambda tr: tr[2]["rows"][0].update({"t": tr[2]["rows"][0]["t"] + 1})),
        ("timestamp_duplicate", lambda tr: tr[2]["rows"][1].update({"t": tr[2]["rows"][0]["t"]})),
        ("extra_access", lambda tr: tr[2]["rows"].append(dict(tr[2]["rows"][0]))),
        ("missing_access", lambda tr: tr[2]["rows"].pop()),
        ("swap_kind_r_to_w", lambda tr: tr[0]["rows"][0].update({"k": "w"})),
        ("read_mutates_val", lambda tr: tr[0]["rows"][0].update({"after": 99})),
        ("unused_guess_nonzero", lambda tr: tr[1].update({"g": 1})),
        ("padding_guess_nonzero", lambda tr: tr[7].update({"g": 1})),
        ("padding_access_added", lambda tr: tr[7]["rows"].append(dict(tr[0]["rows"][0]))),
        ("padding_pc_drift", lambda tr: tr[7]["n"].update({"pc": 0})),
        ("padding_sign_drift", lambda tr: tr[7]["n"].update({"sign": 1})),
        ("terminal_sign_flip", lambda tr: tr[5]["n"].update({"sign": 1})),
        ("guess_exceeds_width", lambda tr: tr[0].update({"g": 4})),
        ("guess_negative", lambda tr: tr[0].update({"g": -1})),
        ("state_chain_break", lambda tr: tr[2]["s"].update({"pc": 99})),
        ("cap_truncated", lambda tr: tr.pop()),
        ("cap_extended", lambda tr: tr.append(copy.deepcopy(tr[-1]))),
        ("unhalted_nonzero_sign", lambda tr: tr[1]["s"].update({"sign": 1})),
    ]

    mutation_results = []
    for name, fn in mutations:
        mut = copy.deepcopy(base_trace)
        fn(mut)
        vres = rv.verify_witness(preflight_prog, preflight_cap, mut)
        assert not vres.valid, f"Mutation {name} unexpectedly passed!"
        mutation_results.append({"mutation": name, "rejected": True, "reason": vres.reason})

    # Also test single-record before-value perturbation agreement between sorted & chronological checkers
    flat_base = [r for st in base_trace for r in st["rows"]]
    init_mem, ro_end = rv.init_memory_oracle(preflight_prog)
    single_record_controls = 0
    for idx in range(len(flat_base)):
        perturbed = copy.deepcopy(flat_base)
        perturbed[idx]["before"] = (perturbed[idx]["before"] + 1) % 256
        s_ok, _, _, _ = rv.verify_sorted_memory(init_mem, perturbed, ro_end, 256)
        c_ok = rv.verify_chronological_memory(init_mem, perturbed, ro_end, 256)
        assert (not s_ok) and (not c_ok)
        single_record_controls += 1

    # Also test invalid program shapes fail closed in both interpreter and verifier
    invalid_programs = [
        ("empty_program", []),
        ("unaligned_program", [0, 0, 0]),
        ("oversized_program", [0] * 256),
        ("word_out_of_range", [0, 300, 0, 0]),
    ]
    invalid_prog_checks = []
    for pname, badp in invalid_programs:
        d_out = ri.direct_execute(badp, 2)
        v_out = rv.verify_witness(badp, 2, [])
        assert (not d_out.legal) and (not v_out.valid)
        invalid_prog_checks.append({"case": pname, "direct_rejected": True, "verifier_rejected": True})

    return {
        "gate": "G1",
        "status": "PASS",
        "preflight_cross_check": {
            "signed_sum": direct_pf["signed_sum"],
            "matches_preflight_json": True,
            "paths": pf_verified,
        },
        "corpus_programs_verified": len(corpus_results),
        "corpus": corpus_results,
        "exhaustive_multiplicity_cases": multiplicity_cases,
        "mutation_controls_rejected": len(mutation_results),
        "mutations": mutation_results,
        "single_record_sorted_vs_chronological_controls": single_record_controls,
        "invalid_program_checks": invalid_prog_checks,
    }


def main() -> None:
    write_receipt = "--write" in sys.argv
    result = run_g1_suite()
    encoded = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode("utf-8")
    if write_receipt:
        RECEIPT_PATH.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT_PATH.write_bytes(encoded)
    print(
        f"G1 PASS: {result['corpus_programs_verified']} corpus programs cross-checked, "
        f"{len(result['exhaustive_multiplicity_cases'])} exhaustive multiplicity checks, "
        f"{result['mutation_controls_rejected']} mutation controls + "
        f"{result['single_record_sorted_vs_chronological_controls']} single-record controls rejected"
    )


if __name__ == "__main__":
    main()
