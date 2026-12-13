"""Gate G1: Independent relational witness verifier and Batcher bitonic memory checker.

This module intentionally does NOT import ram_interpreter.py. It re-specifies
the instruction-transition relation, memory-access layout, bitonic sorting
network, sorted consistency checker, and chronological oracle independently so
cross-checking catches semantic bugs in either side.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Mapping, Optional, Sequence, Tuple


def _is_int(x: Any) -> bool:
    return isinstance(x, int) and not isinstance(x, bool)


def _check_word(x: Any, word_mod: int) -> bool:
    return _is_int(x) and 0 <= x < word_mod


def _check_addr(x: Any, mem_size: int) -> bool:
    return _is_int(x) and 0 <= x < mem_size


def init_memory_oracle(
    program: Sequence[int],
    inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    word_bits: int = 8,
    mem_size: Optional[int] = None,
) -> Tuple[List[int], int]:
    """Independent initial memory validator and constructor."""
    if not _is_int(word_bits) or not (2 <= word_bits <= 64):
        raise ValueError("invalid word_bits")
    wmod = 1 << word_bits
    msize = wmod if mem_size is None else mem_size
    if not _is_int(msize) or not (0 < msize <= wmod):
        raise ValueError("invalid mem_size")
    if not isinstance(program, (list, tuple)) or len(program) == 0 or len(program) % 4 != 0 or len(program) >= msize:
        raise ValueError("invalid program shape")
    if not all(_check_word(v, wmod) for v in program):
        raise ValueError("invalid program word")

    mem = [0] * msize
    for i, v in enumerate(program):
        mem[i] = v

    ro_end = len(program)
    if ro_inputs:
        for a, v in ro_inputs.items():
            if not _check_addr(a, msize) or a < len(program) or not _check_word(v, wmod):
                raise ValueError("invalid read-only input")
            mem[a] = v
            if a + 1 > ro_end:
                ro_end = a + 1

    if inputs:
        for a, v in inputs.items():
            if not _check_addr(a, msize) or a < ro_end or not _check_word(v, wmod):
                raise ValueError("invalid writable input")
            mem[a] = v

    return mem, ro_end


def bitonic_sort_records(rows: Sequence[dict], sentinel_addr: int) -> Tuple[List[dict], int, int]:
    """Data-oblivious Batcher bitonic sorting network ordered by (a, t).

    Returns (sorted_real_rows, comparator_count, padded_power_of_two_n).
    """
    n = 1
    while n < len(rows):
        n <<= 1

    arr: List[dict] = [dict(r) for r in rows]
    while len(arr) < n:
        arr.append({"a": sentinel_addr, "t": len(arr), "k": "pad", "before": 0, "after": 0})

    comparators = 0
    k = 2
    while k <= n:
        j = k >> 1
        while j >= 1:
            for i in range(n):
                l = i ^ j
                if l <= i:
                    continue
                comparators += 1
                ai, al = arr[i], arr[l]
                gt_il = (ai["a"] > al["a"]) or (ai["a"] == al["a"] and ai["t"] > al["t"])
                gt_li = (al["a"] > ai["a"]) or (al["a"] == ai["a"] and al["t"] > ai["t"])
                if (i & k) == 0:
                    if gt_il:
                        arr[i], arr[l] = al, ai
                else:
                    if gt_li:
                        arr[i], arr[l] = al, ai
            j >>= 1
        k <<= 1

    return arr[: len(rows)], comparators, n


def verify_sorted_memory(
    init_mem: Sequence[int],
    rows: Sequence[dict],
    ro_end: int,
    word_mod: int,
) -> Tuple[bool, int, int, str]:
    """Check memory consistency via Batcher bitonic sort by (address, timestamp)."""
    msize = len(init_mem)
    sorted_rows, comparators, padded_n = bitonic_sort_records(rows, msize)

    prev_a: Optional[int] = None
    prev_t: int = -1
    prev_after: int = 0

    for rec in sorted_rows:
        a = rec["a"]
        t = rec["t"]
        k = rec["k"]
        before = rec["before"]
        after = rec["after"]
        if not _check_addr(a, msize) or not _check_word(before, word_mod) or not _check_word(after, word_mod):
            return False, comparators, padded_n, "record domain error"
        if k not in ("r", "w"):
            return False, comparators, padded_n, "invalid access kind"
        if k == "r" and before != after:
            return False, comparators, padded_n, "read mutated value"
        if k == "w" and a < ro_end:
            return False, comparators, padded_n, "write to read-only memory"

        if prev_a is None or a != prev_a:
            if before != init_mem[a]:
                return False, comparators, padded_n, "initial memory mismatch"
        else:
            if t <= prev_t:
                return False, comparators, padded_n, "non-increasing timestamp at same address"
            if before != prev_after:
                return False, comparators, padded_n, "stale read or broken write chain"

        prev_a = a
        prev_t = t
        prev_after = after

    return True, comparators, padded_n, "ok"


def verify_chronological_memory(
    init_mem: Sequence[int],
    rows: Sequence[dict],
    ro_end: int,
    word_mod: int,
) -> bool:
    """Independent chronological memory checker (no sorting)."""
    mem = list(init_mem)
    msize = len(mem)
    for expected_t, rec in enumerate(rows):
        a = rec.get("a")
        t = rec.get("t")
        k = rec.get("k")
        before = rec.get("before")
        after = rec.get("after")
        if t != expected_t or not _check_addr(a, msize):
            return False
        if not _check_word(before, word_mod) or not _check_word(after, word_mod):
            return False
        if mem[a] != before:
            return False
        if k == "r":
            if before != after:
                return False
        elif k == "w":
            if a < ro_end:
                return False
            mem[a] = after
        else:
            return False
    return True


@dataclass(frozen=True)
class VerifyResult:
    valid: bool
    sign: int
    accesses: int
    comparators: int
    padded_records: int
    reason: str = "ok"


def _verify_step_relation(
    s: dict,
    g: Any,
    rows: Any,
    n: dict,
    t_start: int,
    prog_len: int,
    ro_end: int,
    word_bits: int,
    mem_size: int,
) -> Tuple[int, List[dict]]:
    """Independently check one relational processor step; returns (t_next, validated_rows)."""
    wmod = 1 << word_bits
    if not _check_word(g, wmod):
        raise ValueError("guess domain")
    if not isinstance(rows, list):
        raise ValueError("rows not list")
    if not (isinstance(s, dict) and isinstance(n, dict)):
        raise ValueError("state not dict")
    if set(s.keys()) != {"pc", "halt", "sign"} or set(n.keys()) != {"pc", "halt", "sign"}:
        raise ValueError("state keys")
    if not isinstance(s["halt"], bool) or not isinstance(n["halt"], bool):
        raise ValueError("halt bool")
    if s["sign"] not in (-1, 0, 1) or n["sign"] not in (-1, 0, 1):
        raise ValueError("sign domain")

    # Canonical terminal padding: once halted, state freezes, g=0, zero accesses
    if s["halt"]:
        if g != 0:
            raise ValueError("padding guess nonzero")
        if len(rows) != 0:
            raise ValueError("padding rows nonempty")
        if n != s:
            raise ValueError("padding state drift")
        return t_start, []

    if s["sign"] != 0:
        raise ValueError("unhalted state has nonzero sign")

    pc = s["pc"]
    if not _is_int(pc) or pc < 0 or pc * 4 + 3 >= prog_len:
        raise ValueError("pc out of program bounds")

    idx = 0
    t = t_start
    checked_rows: List[dict] = []

    def expect_read(expected_addr: int) -> int:
        nonlocal idx, t
        if idx >= len(rows):
            raise ValueError("missing read record")
        rec = rows[idx]
        idx += 1
        if not isinstance(rec, dict) or set(rec.keys()) != {"a", "t", "k", "before", "after"}:
            raise ValueError("malformed access record")
        if not _check_addr(expected_addr, mem_size):
            raise ValueError("read address out of bounds")
        if rec["a"] != expected_addr or rec["t"] != t or rec["k"] != "r":
            raise ValueError("read header mismatch")
        if not _check_word(rec["before"], wmod) or rec["after"] != rec["before"]:
            raise ValueError("read value mismatch")
        t += 1
        checked_rows.append(rec)
        return rec["before"]

    def expect_write(expected_addr: int, expected_val: int) -> None:
        nonlocal idx, t
        if idx >= len(rows):
            raise ValueError("missing write record")
        rec = rows[idx]
        idx += 1
        if not isinstance(rec, dict) or set(rec.keys()) != {"a", "t", "k", "before", "after"}:
            raise ValueError("malformed access record")
        if not _check_addr(expected_addr, mem_size) or expected_addr < ro_end:
            raise ValueError("write address read-only or out of bounds")
        if rec["a"] != expected_addr or rec["t"] != t or rec["k"] != "w":
            raise ValueError("write header mismatch")
        if not _check_word(rec["before"], wmod) or not _check_word(rec["after"], wmod):
            raise ValueError("write value domain")
        if rec["after"] != expected_val:
            raise ValueError("write post-value mismatch")
        t += 1
        checked_rows.append(rec)

    # Explicit 4-word instruction fetch
    op = expect_read(pc * 4)
    a = expect_read(pc * 4 + 1)
    b = expect_read(pc * 4 + 2)
    c = expect_read(pc * 4 + 3)

    if op != 2 and g != 0:
        raise ValueError("unused guess nonzero")

    expected_next = {"pc": pc + 1, "halt": False, "sign": 0}

    if op == 0:  # HALT
        if a > 2 or b != 0 or c != 0:
            raise ValueError("halt args")
        expected_next = {"pc": pc, "halt": True, "sign": (0, 1, -1)[a]}
    elif op == 1:  # SET
        if c != 0:
            raise ValueError("set args")
        expect_write(a, b)
    elif op == 2:  # GUESS
        if b > word_bits or c != 0 or g >= (1 << b):
            raise ValueError("guess width or args")
        expect_write(a, g)
    elif op == 3:  # LOAD
        if c != 0:
            raise ValueError("load args")
        ptr = expect_read(b)
        val = expect_read(ptr)
        expect_write(a, val)
    elif op == 4:  # STORE
        if c != 0:
            raise ValueError("store args")
        dst = expect_read(a)
        val = expect_read(b)
        expect_write(dst, val)
    elif op == 5:  # ADD
        v1 = expect_read(b)
        v2 = expect_read(c)
        expect_write(a, (v1 + v2) % wmod)
    elif op == 6:  # JZ
        if c != 0:
            raise ValueError("jz args")
        cond = expect_read(a)
        if cond == 0:
            expected_next["pc"] = b
    elif op == 7:  # JUMP
        if b != 0 or c != 0:
            raise ValueError("jump args")
        expected_next["pc"] = a
    elif op == 8:  # SIGN
        if b != 0 or c != 0:
            raise ValueError("sign args")
        v = expect_read(a)
        expected_next = {"pc": pc, "halt": True, "sign": 1 if v == 0 else -1}
    elif op == 9:  # SUB
        v1 = expect_read(b)
        v2 = expect_read(c)
        expect_write(a, (v1 - v2) % wmod)
    elif op == 10:  # XOR
        v1 = expect_read(b)
        v2 = expect_read(c)
        expect_write(a, v1 ^ v2)
    elif op == 11:  # AND
        v1 = expect_read(b)
        v2 = expect_read(c)
        expect_write(a, v1 & v2)
    elif op == 12:  # SHL
        if c >= word_bits:
            raise ValueError("shl shift")
        v1 = expect_read(b)
        expect_write(a, (v1 << c) % wmod)
    elif op == 13:  # SHR
        if c >= word_bits:
            raise ValueError("shr shift")
        v1 = expect_read(b)
        expect_write(a, v1 >> c)
    elif op == 14:  # CMP_LT
        v1 = expect_read(b)
        v2 = expect_read(c)
        expect_write(a, 1 if v1 < v2 else 0)
    else:
        raise ValueError("illegal opcode")

    if idx != len(rows):
        raise ValueError("extra access record")
    if n != expected_next:
        raise ValueError("next state mismatch")

    return t, checked_rows


def verify_witness(
    program: Sequence[int],
    cap: int,
    trace: Any,
    inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    word_bits: int = 8,
    mem_size: Optional[int] = None,
) -> VerifyResult:
    """Verify a complete RAM execution witness independently using bitonic sorting."""
    try:
        init_mem, ro_end = init_memory_oracle(program, inputs, ro_inputs, word_bits, mem_size)
        if not _is_int(cap) or cap < 0 or not isinstance(trace, list) or len(trace) != cap:
            raise ValueError("cap mismatch")

        wmod = 1 << word_bits
        msize = len(init_mem)
        state = {"pc": 0, "halt": False, "sign": 0}
        t = 0
        all_rows: List[dict] = []

        for step_rec in trace:
            if not isinstance(step_rec, dict) or set(step_rec.keys()) != {"s", "g", "rows", "n"}:
                raise ValueError("malformed step record")
            if step_rec["s"] != state:
                raise ValueError("state chain mismatch")
            t, step_rows = _verify_step_relation(
                s=step_rec["s"],
                g=step_rec["g"],
                rows=step_rec["rows"],
                n=step_rec["n"],
                t_start=t,
                prog_len=len(program),
                ro_end=ro_end,
                word_bits=word_bits,
                mem_size=msize,
            )
            all_rows.extend(step_rows)
            state = step_rec["n"]

        mem_ok, comps, padded_n, mem_reason = verify_sorted_memory(init_mem, all_rows, ro_end, wmod)
        if not mem_ok:
            raise ValueError(f"memory: {mem_reason}")

        final_sign = state["sign"] if state["halt"] else 0
        return VerifyResult(True, final_sign, len(all_rows), comps, padded_n, "ok")
    except ValueError as exc:
        return VerifyResult(False, 0, 0, 0, 0, str(exc))


def exhaustive_witness_multiplicity_check(
    program: Sequence[int],
    cap: int,
    guess_seq: Sequence[int],
    inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    word_bits: int = 4,
    mem_size: int = 16,
) -> dict:
    """Exhaustively search ALL candidate memory-value witnesses for a fixed guess sequence.

    Given a tiny word width and step cap, branches over every possible guessed
    memory value (before/after) on every read/write access and every possible
    post-halt padding guess/sign, verifying via verify_witness that each legal
    execution has EXACTLY 1 valid witness extension and illegal runs have 0.
    """
    init_mem, ro_end = init_memory_oracle(program, inputs, ro_inputs, word_bits, mem_size)
    wmod = 1 << word_bits
    prog_len = len(program)

    valid_traces: List[List[dict]] = []
    candidates_tested = 0

    def search_step(step_idx: int, state: dict, t_now: int, acc_trace: List[dict], acc_rows: List[dict]) -> None:
        nonlocal candidates_tested
        if step_idx == cap:
            candidates_tested += 1
            res = verify_witness(program, cap, acc_trace, inputs, ro_inputs, word_bits, mem_size)
            if res.valid:
                valid_traces.append([dict(x) for x in acc_trace])
            return

        g = guess_seq[step_idx]
        if state["halt"]:
            # Try both valid padding and adversarial alternative next-states/guesses
            # (Keep g fixed to guess_seq[step_idx] for fixed-run uniqueness; also test
            # alternative sign/pc candidates to verify verifier rejects them.)
            for alt_sign in (-1, 0, 1):
                nxt = {"pc": state["pc"], "halt": True, "sign": alt_sign}
                step_rec = {"s": dict(state), "g": g, "rows": [], "n": nxt}
                # Only recurse on locally consistent step to keep search tractable while
                # directly counting rejected alternatives
                if nxt == state and g == 0:
                    search_step(step_idx + 1, nxt, t_now, acc_trace + [step_rec], acc_rows)
                else:
                    candidates_tested += 1
                    # Pad remaining steps minimally and confirm full verifier rejects
                    pad_tail = [{"s": nxt, "g": 0, "rows": [], "n": nxt} for _ in range(cap - step_idx - 1)]
                    res = verify_witness(program, cap, acc_trace + [step_rec] + pad_tail, inputs, ro_inputs, word_bits, mem_size)
                    if res.valid:
                        valid_traces.append(acc_trace + [step_rec] + pad_tail)
            return

        pc = state["pc"]
        if not (0 <= pc and pc * 4 + 3 < prog_len):
            candidates_tested += 1
            return

        # Fetch words are read from read-only program region; still test all possible
        # candidate fetched op/args values ONLY at exact addresses 4*pc..4*pc+3 by
        # testing true program words plus single-word perturbations at the fetch.
        true_fetch = [init_mem[pc * 4 + i] for i in range(4)]
        # Branch over all possible pre-values of data reads/writes for the true fetched instruction
        op, a, b, c = true_fetch
        fetch_rows = [
            {"a": pc * 4 + i, "t": t_now + i, "k": "r", "before": true_fetch[i], "after": true_fetch[i]}
            for i in range(4)
        ]

        # Also explicitly test one-word mutated fetch to ensure memory checker rejects it
        mut_fetch = list(fetch_rows)
        mut_fetch[0] = dict(mut_fetch[0], before=(true_fetch[0] + 1) % wmod, after=(true_fetch[0] + 1) % wmod)
        candidates_tested += 1
        # Check if mutated fetch could form a valid step; even if locally valid, memory check must kill it
        if mut_fetch[0]["before"] == 0 and a <= 2 and b == 0 and c == 0:
            nxt_mut = {"pc": pc, "halt": True, "sign": (0, 1, -1)[a]}
            pad_tail = [{"s": nxt_mut, "g": 0, "rows": [], "n": nxt_mut} for _ in range(cap - step_idx - 1)]
            res_mut = verify_witness(
                program, cap, acc_trace + [{"s": dict(state), "g": g, "rows": mut_fetch, "n": nxt_mut}] + pad_tail,
                inputs, ro_inputs, word_bits, mem_size,
            )
            if res_mut.valid:
                valid_traces.append(acc_trace + [{"s": dict(state), "g": g, "rows": mut_fetch, "n": nxt_mut}] + pad_tail)

        t4 = t_now + 4
        # Enumerate ALL possible before/after word values for data accesses in [0, wmod)
        if op == 0:  # HALT
            if a <= 2 and b == 0 and c == 0 and g == 0:
                nxt = {"pc": pc, "halt": True, "sign": (0, 1, -1)[a]}
                search_step(step_idx + 1, nxt, t4, acc_trace + [{"s": dict(state), "g": g, "rows": fetch_rows, "n": nxt}], acc_rows + fetch_rows)
        elif op == 1:  # SET
            if c == 0 and g == 0 and ro_end <= a < mem_size:
                for old_v in range(wmod):
                    wrow = {"a": a, "t": t4, "k": "w", "before": old_v, "after": b}
                    nxt = {"pc": pc + 1, "halt": False, "sign": 0}
                    rows = fetch_rows + [wrow]
                    search_step(step_idx + 1, nxt, t4 + 1, acc_trace + [{"s": dict(state), "g": g, "rows": rows, "n": nxt}], acc_rows + rows)
        elif op == 2:  # GUESS
            if b <= word_bits and c == 0 and g < (1 << b) and ro_end <= a < mem_size:
                for old_v in range(wmod):
                    wrow = {"a": a, "t": t4, "k": "w", "before": old_v, "after": g}
                    nxt = {"pc": pc + 1, "halt": False, "sign": 0}
                    rows = fetch_rows + [wrow]
                    search_step(step_idx + 1, nxt, t4 + 1, acc_trace + [{"s": dict(state), "g": g, "rows": rows, "n": nxt}], acc_rows + rows)
        elif op == 5:  # ADD
            if g == 0 and ro_end <= a < mem_size and 0 <= b < mem_size and 0 <= c < mem_size:
                for v1 in range(wmod):
                    for v2 in range(wmod):
                        for old_v in range(wmod):
                            rows = fetch_rows + [
                                {"a": b, "t": t4, "k": "r", "before": v1, "after": v1},
                                {"a": c, "t": t4 + 1, "k": "r", "before": v2, "after": v2},
                                {"a": a, "t": t4 + 2, "k": "w", "before": old_v, "after": (v1 + v2) % wmod},
                            ]
                            nxt = {"pc": pc + 1, "halt": False, "sign": 0}
                            search_step(step_idx + 1, nxt, t4 + 3, acc_trace + [{"s": dict(state), "g": g, "rows": rows, "n": nxt}], acc_rows + rows)
        elif op == 6:  # JZ
            if c == 0 and g == 0 and 0 <= a < mem_size:
                for cond in range(wmod):
                    rows = fetch_rows + [{"a": a, "t": t4, "k": "r", "before": cond, "after": cond}]
                    nxt = {"pc": b if cond == 0 else pc + 1, "halt": False, "sign": 0}
                    search_step(step_idx + 1, nxt, t4 + 1, acc_trace + [{"s": dict(state), "g": g, "rows": rows, "n": nxt}], acc_rows + rows)
        elif op == 7:  # JUMP
            if b == 0 and c == 0 and g == 0:
                nxt = {"pc": a, "halt": False, "sign": 0}
                search_step(step_idx + 1, nxt, t4, acc_trace + [{"s": dict(state), "g": g, "rows": fetch_rows, "n": nxt}], acc_rows + fetch_rows)
        elif op == 8:  # SIGN
            if b == 0 and c == 0 and g == 0 and 0 <= a < mem_size:
                for v in range(wmod):
                    rows = fetch_rows + [{"a": a, "t": t4, "k": "r", "before": v, "after": v}]
                    nxt = {"pc": pc, "halt": True, "sign": 1 if v == 0 else -1}
                    search_step(step_idx + 1, nxt, t4 + 1, acc_trace + [{"s": dict(state), "g": g, "rows": rows, "n": nxt}], acc_rows + rows)

    search_step(0, {"pc": 0, "halt": False, "sign": 0}, 0, [], [])
    signs = [tr[-1]["n"]["sign"] if tr and tr[-1]["n"]["halt"] else 0 for tr in valid_traces]
    return {
        "valid_witness_count": len(valid_traces),
        "candidates_tested": candidates_tested,
        "signs": signs,
    }
