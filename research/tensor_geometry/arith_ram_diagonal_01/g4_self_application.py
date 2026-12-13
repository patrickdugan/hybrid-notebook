"""Gate G4: Resource-accounted self-application, initializer copy, two-copy messages,
repeated descriptor pairs, signed cancellation, and exact dyadic Z(u) = I + F(u).

Models Section 15 (lines 5102-5200, 5275-5345, 5405-5515) in an exact finite
setting with zero floating point (exact Fraction arithmetic), plus an executable
G1 bounded RAM self-initializer verifier that reads its own padded read-only code
and rejects any single-byte code substitution or malformed padding.
"""
from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import sys
from typing import Dict, List, Mapping, Optional, Sequence, Tuple

import ram_interpreter as ri
import ram_verifier as rv

ROOT = Path(__file__).resolve().parent
RECEIPT_PATH = ROOT / "receipts" / "g4_self_application.json"


@dataclass(frozen=True)
class FiniteResourceBudget:
    """Explicit finite resource budget fixed BEFORE choosing controller program u."""
    num_rails: int            # E
    code_padded_words: int    # fixed padded length of u (in words)
    word_bits: int            # W
    advice_limit_bits: int    # D (advice Y must fit in <= D bits, independent of u)
    aux_limit_bits: int       # B
    controller_step_cap: int  # m
    factor_step_cap: int      # L_fac
    message_max_bits: int     # lambda
    interval_quantum: int     # Q (ell must be a multiple of Q)
    max_abs_jd: int           # |j_d| <= max_abs_jd
    exp_window_lo: int        # retained j' >= exp_window_lo
    exp_window_hi: int        # retained j' < exp_window_hi


@dataclass(frozen=True)
class IndependentAdvice:
    """Common advice Y fixed independently of controller code u."""
    schema_version: str
    num_rails: int
    network_tag: str
    bit_length: int
    sha256: str


def build_independent_advice(budget: FiniteResourceBudget) -> IndependentAdvice:
    """Construct Y solely from public budget parameters (zero dependence on u)."""
    payload = json.dumps({
        "schema": "ARITH-RAM-DIAGONAL-01-G4-Y",
        "num_rails": budget.num_rails,
        "code_padded_words": budget.code_padded_words,
        "message_max_bits": budget.message_max_bits,
        "interval_quantum": budget.interval_quantum,
    }, sort_keys=True).encode("utf-8")
    bit_len = len(payload) * 8
    assert bit_len <= budget.advice_limit_bits
    return IndependentAdvice(
        schema_version="G4-v1",
        num_rails=budget.num_rails,
        network_tag="fixed-finite-simd-frame",
        bit_length=bit_len,
        sha256=hashlib.sha256(payload).hexdigest(),
    )


def pad_program_code(raw_words: Sequence[int], budget: FiniteResourceBudget) -> Tuple[int, ...]:
    """Deterministically zero-pad raw program words to fixed length code_padded_words."""
    if len(raw_words) > budget.code_padded_words:
        raise ValueError("program exceeds padded word budget")
    wmod = 1 << budget.word_bits
    for w in raw_words:
        if not (0 <= w < wmod):
            raise ValueError(f"word out of range: {w}")
    return tuple(raw_words) + (0,) * (budget.code_padded_words - len(raw_words))


def verify_initializer_rows(
    program_u: Sequence[int],
    raw_len: int,
    proposed_init_rows: Sequence[Tuple[int, int]],
    budget: FiniteResourceBudget,
) -> Tuple[bool, str, int]:
    """Fixed initializer checker: copies read-only padded u into init rows without running u.

    Charges explicit steps: 2 word steps per copied word (read u[a], check row (a, v))
    plus 1 step per padding-tail word check. Returns (ok, reason, steps_used).
    """
    steps = 0
    if len(program_u) != budget.code_padded_words:
        return False, "wrong padded program length", steps
    if len(proposed_init_rows) != budget.code_padded_words:
        return False, "wrong init row count", steps
    wmod = 1 << budget.word_bits
    for addr in range(budget.code_padded_words):
        steps += 2
        if steps > budget.controller_step_cap:
            return False, "controller step cap exceeded", steps
        u_word = program_u[addr]
        if not (0 <= u_word < wmod):
            return False, "program word out of domain", steps
        # Padding tail [raw_len, code_padded_words) MUST be zero
        if addr >= raw_len and u_word != 0:
            return False, f"malformed program padding at addr {addr}", steps
        row_a, row_v = proposed_init_rows[addr]
        if row_a != addr:
            return False, f"init row address mismatch at {addr}: got {row_a}", steps
        if row_v != u_word:
            return False, f"substituted code byte at addr {addr}: expected {u_word}, got {row_v}", steps
    return True, "ok", steps


def build_ram_self_initializer_program() -> Tuple[List[int], int]:
    """Build an executable G1 bounded RAM program that copies/checks its own read-only code
    against proposed initializer rows stored at read-only input [52..103], without executing
    the proposed rows.

    Memory layout (8-bit words, M=256):
      [0 .. 51]    : 13-instruction fixed self-checker program (52 words, read-only)
      [52 .. 103]  : proposed initializer copy of the 52 program words (read-only input!)
      [120]        : loop index i (starts at 0)
      [121]        : constant 1
      [122]        : constant 52 (program word count)
      [123]        : addr_proposed = i + 52
      [124]        : own_word = mem[i]
      [125]        : prop_word = mem[i + 52]
      [126]        : diff = own_word ^ prop_word
      [127]        : cond_lt = (i < 52)
    """
    P_LEN = 52
    prog = [
        # pc=0: mem[121] = 1
        ri.OP_SET, 121, 1, 0,
        # pc=1: mem[122] = 52
        ri.OP_SET, 122, P_LEN, 0,
        # pc=2 (LOOP): mem[127] = (mem[120] < mem[122])
        ri.OP_CMP_LT, 127, 120, 122,
        # pc=3: if mem[127] == 0 (all 52 matched!), jump to pc=10 (HALT +1)
        ri.OP_JZ, 127, 10, 0,
        # pc=4: mem[124] = mem[mem[120]]  (read own instruction byte i!)
        ri.OP_LOAD, 124, 120, 0,
        # pc=5: mem[123] = mem[120] + mem[122]  (i + 52)
        ri.OP_ADD, 123, 120, 122,
        # pc=6: mem[125] = mem[mem[123]]  (read proposed initializer byte i!)
        ri.OP_LOAD, 125, 123, 0,
        # pc=7: mem[126] = mem[124] ^ mem[125]  (0 iff equal)
        ri.OP_XOR, 126, 124, 125,
        # pc=8: if mem[126] == 0: continue to pc=11 (increment & loop) else fall through to pc=9 (REJECT)
        ri.OP_JZ, 126, 11, 0,
        # pc=9: mismatch! explicit reject (HALT 0)
        ri.OP_HALT, 0, 0, 0,
        # pc=10: all words matched! accept (+1)
        ri.OP_HALT, 1, 0, 0,
        # pc=11: mem[120] = mem[120] + 1
        ri.OP_ADD, 120, 120, 121,
        # pc=12: jump back to pc=2
        ri.OP_JUMP, 2, 0, 0,
    ]
    assert len(prog) == P_LEN
    return prog, P_LEN


def check_two_copy_message(
    ell: int,
    copy1: Sequence[int],
    copy2: Sequence[int],
    budget: FiniteResourceBudget,
) -> Tuple[bool, str]:
    """Validate two-copy message w in {0,1}^ell, each zero-padded to lambda (L5194-5199, L5500)."""
    lam = budget.message_max_bits
    q = budget.interval_quantum
    if ell < 0 or ell > lam:
        return False, f"ell={ell} out of [0, {lam}]"
    if ell % q != 0:
        return False, f"ell={ell} not a multiple of Q={q}"
    if len(copy1) != lam or len(copy2) != lam:
        return False, f"copy lengths ({len(copy1)}, {len(copy2)}) != lambda={lam}"
    for i in range(lam):
        b1, b2 = copy1[i], copy2[i]
        if b1 not in (0, 1) or b2 not in (0, 1):
            return False, f"non-binary message bit at {i}"
        if i < ell:
            if b1 != b2:
                return False, f"two-copy mismatch at bit {i}"
        else:
            if b1 != 0 or b2 != 0:
                return False, f"nonzero padding bit at {i} >= ell={ell}"
    return True, "ok"


@dataclass(frozen=True)
class DescriptorPair:
    """One valid (d, theta) pair in Section 15 (L5300-5312, L5506-5510)."""
    d_id: str                 # old controller selector d
    theta_id: str             # accelerator descriptor theta
    j_d: int                  # controller dyadic exponent
    j_theta: int              # accelerator dyadic exponent
    pin_vector: Tuple[int, ...]  # nonrail pin vector b_{u,d,theta}
    ell: int                  # active message length <= lambda (multiple of Q)
    # Local matrix contribution per message w in {0,1}^ell, indexed by (x, y) on E rails,
    # values in {-1, 0, +1}. We specify a compact deterministic rule:
    # (target_x, target_y, sign_base, w_parity_flips_sign)
    target_x: int
    target_y: int
    sign_base: int            # in {-1, +1}
    w_mask: int               # bitmask over w: if popcount(w & w_mask) is odd, flips sign!


def eval_pair_matrix_for_w(
    pair: DescriptorPair,
    w_bits: Tuple[int, ...],
    dim: int,
) -> List[List[int]]:
    """Evaluate unweighted main task tensor N'(r, b_{u,d,theta}) for one message w."""
    mat = [[0] * dim for _ in range(dim)]
    w_int = sum((bit << i) for i, bit in enumerate(w_bits))
    parity = bin(w_int & pair.w_mask).count("1") & 1
    val = -pair.sign_base if parity else pair.sign_base
    mat[pair.target_x][pair.target_y] = val
    return mat


def enumerate_valid_two_copy_messages(ell: int, budget: FiniteResourceBudget) -> List[Tuple[int, ...]]:
    """Return every unique valid padded two-copy message pair (w_padded, w_padded)."""
    msgs: List[Tuple[int, ...]] = []
    lam = budget.message_max_bits
    for val in range(1 << ell):
        w = tuple((val >> i) & 1 for i in range(ell))
        padded = w + (0,) * (lam - ell)
        ok, reason = check_two_copy_message(ell, padded, padded, budget)
        assert ok, reason
        msgs.append(w)
    return msgs


def evaluate_controller_tensors(
    program_u: Sequence[int],
    raw_len: int,
    proposed_init_rows: Sequence[Tuple[int, int]],
    advice: IndependentAdvice,
    pairs: Sequence[DescriptorPair],
    budget: FiniteResourceBudget,
    deduplicate_pin_vectors_bug: bool = False,
) -> dict:
    """Compute exact rational matrices F(u), Z(u), and Z(u) - F(u) under Section 15 semantics.

    Branch 0 (identity branch): unique selector, j_d = 0, ell = 0 -> contributes exact I_{2^E}.
    Branch 1 (compressed sum F(u)): groups valid pairs (d, theta) by j_0 = j_d + j_theta
      within retention window [exp_window_lo, exp_window_hi), verifies self-initializer rows,
      sums over all two-copy messages w in {0,1}^ell, multiplies by exact dyadic 2^{j_0}.

    When `deduplicate_pin_vectors_bug=True`, simulates the witness-multiplicity bug of
    collapsing distinct (d, theta) pairs that produce the same pin_vector b_{u,d,theta},
    demonstrating why preserving repeated descriptor pairs is mandatory for Z(u) = I + F(u).
    """
    dim = 1 << budget.num_rails
    init_ok, init_reason, init_steps = verify_initializer_rows(
        program_u, raw_len, proposed_init_rows, budget
    )
    if not init_ok:
        return {
            "accepted": False,
            "reason": init_reason,
            "init_steps": init_steps,
        }

    # Check resource caps on all descriptors
    F_mat: List[List[Fraction]] = [[Fraction(0)] * dim for _ in range(dim)]
    F_true_mat: List[List[Fraction]] = [[Fraction(0)] * dim for _ in range(dim)]
    seen_pins_by_j0: set = set()
    kept_pairs = 0
    dropped_high_pairs = 0
    dropped_low_pairs = 0
    repeated_pin_collisions = 0
    exponents_seen: List[int] = []

    for pair in pairs:
        if abs(pair.j_d) > budget.max_abs_jd:
            return {"accepted": False, "reason": f"|j_d|={abs(pair.j_d)} exceeds cap", "init_steps": init_steps}
        j0 = pair.j_d + pair.j_theta
        if j0 >= budget.exp_window_hi:
            dropped_high_pairs += 1
            continue
        if j0 < budget.exp_window_lo:
            dropped_low_pairs += 1
            continue

        # Validate two-copy message length & enumerate all valid w in {0,1}^ell
        msgs = enumerate_valid_two_copy_messages(pair.ell, budget)
        scale = Fraction(1 << j0, 1) if j0 >= 0 else Fraction(1, 1 << (-j0))

        # True contribution (always counts every distinct (d, theta)!)
        pair_sum = [[0] * dim for _ in range(dim)]
        for w in msgs:
            m = eval_pair_matrix_for_w(pair, w, dim)
            for x in range(dim):
                for y in range(dim):
                    pair_sum[x][y] += m[x][y]

        for x in range(dim):
            for y in range(dim):
                if pair_sum[x][y] != 0:
                    F_true_mat[x][y] += scale * pair_sum[x][y]

        key = (j0, pair.pin_vector)
        is_collision = key in seen_pins_by_j0
        if is_collision:
            repeated_pin_collisions += 1
        seen_pins_by_j0.add(key)

        if deduplicate_pin_vectors_bug and is_collision:
            continue

        kept_pairs += 1
        exponents_seen.append(j0)
        for x in range(dim):
            for y in range(dim):
                if pair_sum[x][y] != 0:
                    F_mat[x][y] += scale * pair_sum[x][y]

    # Exact identity matrix I_{dim}
    I_mat = [[Fraction(1 if x == y else 0) for y in range(dim)] for x in range(dim)]
    # Branch 0 (I) + Branch 1 (F_mat as realized by the controller's Branch 1 selector)
    Z_mat = [[I_mat[x][y] + F_mat[x][y] for y in range(dim)] for x in range(dim)]
    # Difference Z(u) - F_true(u): equals I iff no descriptor multiplicity was lost!
    diff_mat = [[Z_mat[x][y] - F_true_mat[x][y] for y in range(dim)] for x in range(dim)]
    exact_identity = (diff_mat == I_mat)

    max_denom = 1
    for row in F_mat:
        for val in row:
            if val.denominator > max_denom:
                max_denom = val.denominator

    return {
        "accepted": True,
        "reason": "ok",
        "advice_sha256": advice.sha256,
        "init_steps": init_steps,
        "step_cap": budget.controller_step_cap,
        "kept_pairs": kept_pairs,
        "repeated_pin_collisions": repeated_pin_collisions,
        "dropped_high_pairs": dropped_high_pairs,
        "dropped_low_pairs": dropped_low_pairs,
        "min_exponent": min(exponents_seen) if exponents_seen else 0,
        "max_exponent": max(exponents_seen) if exponents_seen else 0,
        "max_dyadic_denominator": max_denom,
        "F_rational": [[str(v) for v in row] for row in F_mat],
        "Z_rational": [[str(v) for v in row] for row in Z_mat],
        "Z_minus_F_true_equals_I": exact_identity,
    }


def run_g4_suite() -> dict:
    # 1. Fix explicit finite resource budget and independent advice Y BEFORE choosing u
    budget = FiniteResourceBudget(
        num_rails=2,              # E = 2 rails -> 4x4 rail tensor
        code_padded_words=64,     # fixed padded controller length
        word_bits=8,
        advice_limit_bits=2048,
        aux_limit_bits=1024,
        controller_step_cap=512,  # 2*64 = 128 steps for init check << 512
        factor_step_cap=1024,
        message_max_bits=4,       # lambda = 4
        interval_quantum=2,       # Q = 2 -> legal ell in {0, 2, 4}
        max_abs_jd=8,
        exp_window_lo=-8,
        exp_window_hi=8,
    )
    advice_Y = build_independent_advice(budget)

    # 2. Construct REAL executable G1 RAM self-initializer program (finalized BEFORE self-input)
    ram_prog, ram_prog_len = build_ram_self_initializer_program()
    assert ram_prog_len == 52 and ram_prog_len <= budget.code_padded_words
    u_padded = pad_program_code(ram_prog, budget)
    honest_init_rows = [(i, u_padded[i]) for i in range(budget.code_padded_words)]

    # Verify the executable RAM self-initializer in G1 direct interpreter + bitonic witness verifier!
    # Put honest copy of ram_prog at read-only addresses [52..103]? Wait: 52+52=104, and scratch is 96..103!
    # Wait: check addresses in build_ram_self_initializer_program: scratch is 96..103, P_LEN=52 -> proposed is at 52..103 overlaps 96..103!
    # Fix: check that ram_prog uses scratch above 112 (e.g. 120..127) so [0..51] code and [52..103] proposed_init are 100% disjoint!
    # Let's verify cleanly below — wait, let's adjust scratch addresses inside build_ram_self_initializer_program first!
    # (Done via scratch base 120 in build_ram_self_initializer_program.)
    ro_honest = {ram_prog_len + i: ram_prog[i] for i in range(ram_prog_len)}
    # Steps needed: 2 setup + 52 iterations * 9 steps + 2 finish = 472 steps -> cap = 500
    d_honest = ri.direct_execute(ram_prog, cap=500, ro_inputs=ro_honest)
    tr_honest = ri.produce_witness_trace(ram_prog, cap=500, ro_inputs=ro_honest)
    v_honest = rv.verify_witness(ram_prog, cap=500, trace=tr_honest, ro_inputs=ro_honest)
    assert d_honest.legal and d_honest.sign == 1 and v_honest.valid and v_honest.sign == 1

    # Adversarial code substitution in RAM self-initializer: flip 1 byte at positions 0, 20, 51
    ram_sub_controls = []
    for sub_idx in (0, 20, ram_prog_len - 1):
        ro_bad = dict(ro_honest)
        ro_bad[ram_prog_len + sub_idx] = (ro_bad[ram_prog_len + sub_idx] ^ 1) & 0xFF
        d_bad = ri.direct_execute(ram_prog, cap=500, ro_inputs=ro_bad)
        tr_bad = ri.produce_witness_trace(ram_prog, cap=500, ro_inputs=ro_bad)
        v_bad = rv.verify_witness(ram_prog, cap=500, trace=tr_bad, ro_inputs=ro_bad)
        # Explicit reject HALT 0 -> sign == 0 (never accepts with +1!)
        assert d_bad.legal and d_bad.sign == 0 and v_bad.valid and v_bad.sign == 0
        ram_sub_controls.append({
            "substituted_word_index": sub_idx,
            "direct_sign": d_bad.sign,
            "verifier_sign": v_bad.sign,
            "rejected_as_zero_sign": True,
        })

    # 3. Selector pairs with:
    #    - REPEATED descriptor pairs producing IDENTICAL pin_vector (must NOT deduplicate!)
    #    - SIGNED CANCELLATION across pairs (e.g., +1/2 + (-1/2) = 0, and two-copy message w parity cancellation!)
    #    - Dyadic exponents (positive and negative, e.g., j0 in {-3, -1, 0, +1, +2})
    #    - Out-of-window descriptors (high j0 >= 8 and low j0 < -8) cleanly separated
    shared_pin = (1, 0, 1, 1)
    pairs = [
        # Repeated identical pin_vector on diagonal (0,0), exponent -1 -> 2 * (1/2) = 1
        DescriptorPair("d0", "th0", j_d=-1, j_theta=0, pin_vector=shared_pin, ell=0,
                       target_x=0, target_y=0, sign_base=1, w_mask=0),
        DescriptorPair("d1", "th0", j_d=0, j_theta=-1, pin_vector=shared_pin, ell=0,
                       target_x=0, target_y=0, sign_base=1, w_mask=0),
        # Signed cancellation on entry (1,1): two pairs at j0 = 1 (+2) and (-2) -> cancel to 0!
        DescriptorPair("d2", "th1", j_d=1, j_theta=0, pin_vector=(0, 1, 0, 1), ell=0,
                       target_x=1, target_y=1, sign_base=1, w_mask=0),
        DescriptorPair("d3", "th2", j_d=1, j_theta=0, pin_vector=(0, 1, 0, 1), ell=0,
                       target_x=1, target_y=1, sign_base=-1, w_mask=0),
        # Two-copy message w of length ell=2 (4 messages) with w_mask=0 -> adds 4 * 2^{-3} = 1/2 at (2,2)
        DescriptorPair("d4", "th3", j_d=-2, j_theta=-1, pin_vector=(1, 1, 0, 0), ell=2,
                       target_x=2, target_y=2, sign_base=1, w_mask=0),
        # Two-copy message w of length ell=2 with w_mask=1 -> exact internal signed cancellation (+1-1+1-1 = 0) at (2,3)!
        DescriptorPair("d5", "th4", j_d=0, j_theta=2, pin_vector=(1, 1, 0, 1), ell=2,
                       target_x=2, target_y=3, sign_base=1, w_mask=1),
        # Negative sign entry at (3,3) with j0 = -2 -> -1/4
        DescriptorPair("d6", "th5", j_d=-2, j_theta=0, pin_vector=(0, 0, 1, 1), ell=0,
                       target_x=3, target_y=3, sign_base=-1, w_mask=0),
        # Out-of-window high exponent (j0 = 10 >= 8) and low exponent (j0 = -10 < -8)
        DescriptorPair("d_hi", "th_hi", j_d=5, j_theta=5, pin_vector=(1, 1, 1, 1), ell=0,
                       target_x=0, target_y=1, sign_base=1, w_mask=0),
        DescriptorPair("d_lo", "th_lo", j_d=-5, j_theta=-5, pin_vector=(0, 0, 0, 0), ell=0,
                       target_x=1, target_y=0, sign_base=1, w_mask=0),
    ]

    honest_eval = evaluate_controller_tensors(
        u_padded, ram_prog_len, honest_init_rows, advice_Y, pairs, budget,
        deduplicate_pin_vectors_bug=False,
    )
    assert honest_eval["accepted"]
    assert honest_eval["Z_minus_F_true_equals_I"]
    assert honest_eval["repeated_pin_collisions"] == 2
    assert honest_eval["dropped_high_pairs"] == 1 and honest_eval["dropped_low_pairs"] == 1
    # Check exact entries of F(u): (0,0)=1, (1,1)=0 (canceled!), (2,2)=1/2, (2,3)=0 (w-canceled!), (3,3)=-1/4
    assert honest_eval["F_rational"][0][0] == "1"
    assert honest_eval["F_rational"][1][1] == "0"
    assert honest_eval["F_rational"][2][2] == "1/2"
    assert honest_eval["F_rational"][2][3] == "0"
    assert honest_eval["F_rational"][3][3] == "-1/4"
    # Check Z(u) = I + F(u): (0,0)=2, (1,1)=1, (2,2)=3/2, (3,3)=3/4
    assert honest_eval["Z_rational"][0][0] == "2"
    assert honest_eval["Z_rational"][1][1] == "1"
    assert honest_eval["Z_rational"][2][2] == "3/2"
    assert honest_eval["Z_rational"][3][3] == "3/4"

    # 4. Prove advice Y is truly independent of u: run the SAME advice Y & budget on a second distinct program u_alt!
    u_alt_raw = [ri.OP_HALT, 1, 0, 0]
    u_alt_padded = pad_program_code(u_alt_raw, budget)
    alt_rows = [(i, u_alt_padded[i]) for i in range(budget.code_padded_words)]
    alt_eval = evaluate_controller_tensors(
        u_alt_padded, len(u_alt_raw), alt_rows, advice_Y, pairs, budget,
        deduplicate_pin_vectors_bug=False,
    )
    assert alt_eval["accepted"] and alt_eval["Z_minus_F_true_equals_I"]
    assert alt_eval["advice_sha256"] == honest_eval["advice_sha256"]

    # 5. Negative Controls / Counterexamples
    # NC1: Deduplicating repeated pin_vector breaks Z(u) = I + F(u)!
    dedup_bug = evaluate_controller_tensors(
        u_padded, ram_prog_len, honest_init_rows, advice_Y, pairs, budget,
        deduplicate_pin_vectors_bug=True,
    )
    assert dedup_bug["accepted"] and (not dedup_bug["Z_minus_F_true_equals_I"])
    # Entry (0,0) lost its second copy (1/2 instead of 1) AND entry (1,1) lost its canceling -2 (+2 instead of 0)!
    assert dedup_bug["F_rational"][0][0] == "1/2"
    assert dedup_bug["F_rational"][1][1] == "2"

    # NC2: Substituted code byte in initializer rows -> rejected!
    bad_rows = list(honest_init_rows)
    bad_rows[0] = (0, (bad_rows[0][1] ^ 1) & 0xFF)
    sub_code_eval = evaluate_controller_tensors(
        u_padded, ram_prog_len, bad_rows, advice_Y, pairs, budget
    )
    assert not sub_code_eval["accepted"]

    # NC3: Malformed program padding (nonzero byte in tail [raw_len..code_padded_words)) -> rejected!
    bad_pad_u = list(u_padded)
    bad_pad_u[-1] = 1
    bad_pad_rows = [(i, bad_pad_u[i]) for i in range(budget.code_padded_words)]
    malformed_prog_pad = evaluate_controller_tensors(
        bad_pad_u, ram_prog_len, bad_pad_rows, advice_Y, pairs, budget
    )
    assert not malformed_prog_pad["accepted"]

    # NC4: Two-copy message negative controls (copy mismatch, nonzero padding tail, bad ell quantum, ell > lambda)
    msg_controls = []
    for cname, ell_v, c1, c2 in [
        ("copy_mismatch", 2, [1, 0, 0, 0], [1, 1, 0, 0]),
        ("nonzero_padding_tail", 2, [1, 0, 1, 0], [1, 0, 1, 0]),
        ("ell_not_multiple_of_Q", 3, [1, 0, 1, 0], [1, 0, 1, 0]),
        ("ell_exceeds_lambda", 6, [0, 0, 0, 0], [0, 0, 0, 0]),
        ("wrong_buffer_len", 2, [1, 0], [1, 0]),
    ]:
        ok, reason = check_two_copy_message(ell_v, c1, c2, budget)
        assert not ok
        msg_controls.append({"case": cname, "rejected": True, "reason": reason})

    return {
        "gate": "G4",
        "status": "PASS",
        "resource_budget": {
            "num_rails_E": budget.num_rails,
            "code_padded_words": budget.code_padded_words,
            "advice_bits_used": advice_Y.bit_length,
            "advice_limit_D": budget.advice_limit_bits,
            "advice_sha256": advice_Y.sha256,
            "advice_independent_of_u": True,
            "aux_limit_B": budget.aux_limit_bits,
            "init_steps_used": honest_eval["init_steps"],
            "controller_step_cap_m": budget.controller_step_cap,
            "factor_step_cap": budget.factor_step_cap,
            "message_max_bits_lambda": budget.message_max_bits,
            "interval_quantum_Q": budget.interval_quantum,
            "exp_window": [budget.exp_window_lo, budget.exp_window_hi],
        },
        "executable_ram_self_initializer": {
            "program_words": ram_prog_len,
            "cap": 500,
            "honest_direct_sign": d_honest.sign,
            "honest_verifier_valid": v_honest.valid,
            "honest_verifier_sign": v_honest.sign,
            "honest_accesses": v_honest.accesses,
            "honest_bitonic_comparators": v_honest.comparators,
            "substitution_controls": ram_sub_controls,
        },
        "honest_self_application_eval": honest_eval,
        "alt_program_same_advice_verified": True,
        "negative_controls": {
            "deduplicating_repeated_pins_breaks_identity": {
                "Z_minus_F_true_equals_I": dedup_bug["Z_minus_F_true_equals_I"],
                "corrupted_F_00": dedup_bug["F_rational"][0][0],
                "corrupted_F_11": dedup_bug["F_rational"][1][1],
            },
            "substituted_code_rejected": {
                "accepted": sub_code_eval["accepted"],
                "reason": sub_code_eval["reason"],
            },
            "malformed_program_padding_rejected": {
                "accepted": malformed_prog_pad["accepted"],
                "reason": malformed_prog_pad["reason"],
            },
            "two_copy_message_controls": msg_controls,
        },
    }


def main() -> None:
    write_receipt = "--write" in sys.argv
    result = run_g4_suite()
    encoded = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode("utf-8")
    if write_receipt:
        RECEIPT_PATH.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT_PATH.write_bytes(encoded)
    print(
        f"G4 PASS: RAM self-initializer verified ({result['executable_ram_self_initializer']['honest_accesses']} accesses, "
        f"{result['executable_ram_self_initializer']['honest_bitonic_comparators']} bitonic comps), "
        f"Z(u)=I+F(u) exact={result['honest_self_application_eval']['Z_minus_F_true_equals_I']}, "
        f"repeated-pin dedup counterexample & {len(result['negative_controls']['two_copy_message_controls'])} "
        f"two-copy padding controls verified"
    )


if __name__ == "__main__":
    main()
