"""Gate G1: Independent bounded signed RAM interpreter and trace producer.

Implements direct operational semantics (DirectRAM) completely independently from
the relational witness verifier in ram_verifier.py. Supports configurable word
width, explicit read-only code and input regions, fixed 4-word instruction
encoding, explicit instruction fetches, restricted-width nondeterministic
guesses, signed terminals (+1, -1, 0), cap exhaustion, and canonical post-halt
padding.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Mapping, Optional, Sequence, Tuple

# Fixed 4-word instruction opcodes: [op, a, b, c]
OP_HALT = 0     # a in {0: reject(0), 1: +1, 2: -1}; b=c=0
OP_SET = 1      # mem[a] = b; c=0
OP_GUESS = 2    # mem[a] = g where 0 <= b <= W and 0 <= g < 2^b; c=0
OP_LOAD = 3     # mem[a] = mem[mem[b]]; c=0
OP_STORE = 4    # mem[mem[a]] = mem[b]; c=0
OP_ADD = 5      # mem[a] = (mem[b] + mem[c]) mod 2^W
OP_JZ = 6       # if mem[a] == 0: pc = b else pc + 1; c=0
OP_JUMP = 7     # pc = a; b=c=0
OP_SIGN = 8     # halt with sign = +1 if mem[a] == 0 else -1; b=c=0
OP_SUB = 9      # mem[a] = (mem[b] - mem[c]) mod 2^W
OP_XOR = 10     # mem[a] = mem[b] ^ mem[c]
OP_AND = 11     # mem[a] = mem[b] & mem[c]
OP_SHL = 12     # mem[a] = (mem[b] << c) mod 2^W (0 <= c < W)
OP_SHR = 13     # mem[a] = mem[b] >> c (0 <= c < W)
OP_CMP_LT = 14  # mem[a] = 1 if mem[b] < mem[c] else 0


@dataclass(frozen=True)
class RAMConfig:
    word_bits: int = 8
    mem_size: Optional[int] = None

    def __post_init__(self) -> None:
        if self.word_bits < 2 or self.word_bits > 64:
            raise ValueError(f"Unsupported word_bits: {self.word_bits}")
        ms = (1 << self.word_bits) if self.mem_size is None else self.mem_size
        if ms <= 0 or ms > (1 << self.word_bits):
            raise ValueError(f"Invalid mem_size {ms} for word_bits {self.word_bits}")
        object.__setattr__(self, "mem_size", ms)

    @property
    def word_mod(self) -> int:
        return 1 << self.word_bits


def build_initial_memory(
    program: Sequence[int],
    inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    config: RAMConfig = RAMConfig(),
) -> Tuple[List[int], int]:
    """Validate program & inputs and return (initial_memory, ro_end).

    Memory layout:
      [0, len(program))               : read-only program instructions (4 words each)
      [len(program), ro_end)          : read-only input words (if ro_inputs provided)
      [ro_end, config.mem_size)       : writable scratch/input memory (zero-initialized
                                        outside supplied inputs)
    """
    M = config.mem_size
    Wmod = config.word_mod
    if len(program) == 0 or len(program) % 4 != 0 or len(program) >= M:
        raise ValueError("Invalid program length")
    for w in program:
        if not isinstance(w, int) or isinstance(w, bool) or not (0 <= w < Wmod):
            raise ValueError(f"Invalid program word: {w!r}")

    mem = [0] * M
    for idx, val in enumerate(program):
        mem[idx] = val

    ro_end = len(program)
    if ro_inputs:
        for addr, val in ro_inputs.items():
            if not isinstance(addr, int) or not (len(program) <= addr < M):
                raise ValueError(f"Invalid read-only input address: {addr!r}")
            if not isinstance(val, int) or isinstance(val, bool) or not (0 <= val < Wmod):
                raise ValueError(f"Invalid read-only input value: {val!r}")
            mem[addr] = val
            if addr + 1 > ro_end:
                ro_end = addr + 1

    if inputs:
        for addr, val in inputs.items():
            if not isinstance(addr, int) or not (ro_end <= addr < M):
                raise ValueError(f"Invalid writable input address {addr!r} (ro_end={ro_end})")
            if not isinstance(val, int) or isinstance(val, bool) or not (0 <= val < Wmod):
                raise ValueError(f"Invalid writable input value: {val!r}")
            mem[addr] = val

    return mem, ro_end


@dataclass(frozen=True)
class DirectOutcome:
    legal: bool
    halted: bool
    sign: int
    final_pc: int
    steps_executed: int
    reason: str = "ok"


def direct_execute(
    program: Sequence[int],
    cap: int,
    guesses: Optional[Mapping[int, int]] = None,
    inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    config: RAMConfig = RAMConfig(),
) -> DirectOutcome:
    """Direct operational semantics without trace recording or sorting."""
    if not isinstance(cap, int) or cap < 0:
        return DirectOutcome(False, False, 0, 0, 0, "invalid cap")
    try:
        mem, ro_end = build_initial_memory(program, inputs, ro_inputs, config)
    except ValueError as exc:
        return DirectOutcome(False, False, 0, 0, 0, str(exc))

    M = config.mem_size
    W = config.word_bits
    Wmod = config.word_mod
    prog_len = len(program)
    gmap = dict(guesses or {})
    for k in gmap:
        if not isinstance(k, int) or not (0 <= k < cap):
            return DirectOutcome(False, False, 0, 0, 0, "guess step out of range")

    pc = 0
    halted = False
    sign = 0

    def rd(addr: int) -> int:
        if not (0 <= addr < M):
            raise ValueError("read address out of bounds")
        return mem[addr]

    def wr(addr: int, val: int) -> None:
        if not (ro_end <= addr < M):
            raise ValueError("write to read-only or out-of-bounds address")
        if not (0 <= val < Wmod):
            raise ValueError("write value out of word range")
        mem[addr] = val

    for step_idx in range(cap):
        g = gmap.get(step_idx, 0)
        if not isinstance(g, int) or isinstance(g, bool) or not (0 <= g < Wmod):
            return DirectOutcome(False, halted, 0, pc, step_idx, "guess out of word range")
        if halted:
            if g != 0:
                return DirectOutcome(False, halted, 0, pc, step_idx, "nonzero padding guess")
            continue

        if not (0 <= pc and pc * 4 + 3 < prog_len):
            return DirectOutcome(False, False, 0, pc, step_idx, "pc out of program bounds")

        op = rd(pc * 4)
        a = rd(pc * 4 + 1)
        b = rd(pc * 4 + 2)
        c = rd(pc * 4 + 3)

        if op != OP_GUESS and g != 0:
            return DirectOutcome(False, False, 0, pc, step_idx, "nonzero unused guess")

        try:
            if op == OP_HALT:
                if a > 2 or b != 0 or c != 0:
                    raise ValueError("bad halt args")
                halted = True
                sign = (0, 1, -1)[a]
            elif op == OP_SET:
                if c != 0:
                    raise ValueError("bad set args")
                wr(a, b)
                pc += 1
            elif op == OP_GUESS:
                if b > W or c != 0 or g >= (1 << b):
                    raise ValueError("bad guess args or width")
                wr(a, g)
                pc += 1
            elif op == OP_LOAD:
                if c != 0:
                    raise ValueError("bad load args")
                ptr = rd(b)
                val = rd(ptr)
                wr(a, val)
                pc += 1
            elif op == OP_STORE:
                if c != 0:
                    raise ValueError("bad store args")
                dst = rd(a)
                val = rd(b)
                wr(dst, val)
                pc += 1
            elif op == OP_ADD:
                v1 = rd(b)
                v2 = rd(c)
                wr(a, (v1 + v2) % Wmod)
                pc += 1
            elif op == OP_JZ:
                if c != 0:
                    raise ValueError("bad jz args")
                cond = rd(a)
                pc = b if cond == 0 else pc + 1
            elif op == OP_JUMP:
                if b != 0 or c != 0:
                    raise ValueError("bad jump args")
                pc = a
            elif op == OP_SIGN:
                if b != 0 or c != 0:
                    raise ValueError("bad sign args")
                val = rd(a)
                halted = True
                sign = 1 if val == 0 else -1
            elif op == OP_SUB:
                v1 = rd(b)
                v2 = rd(c)
                wr(a, (v1 - v2) % Wmod)
                pc += 1
            elif op == OP_XOR:
                v1 = rd(b)
                v2 = rd(c)
                wr(a, v1 ^ v2)
                pc += 1
            elif op == OP_AND:
                v1 = rd(b)
                v2 = rd(c)
                wr(a, v1 & v2)
                pc += 1
            elif op == OP_SHL:
                if c >= W:
                    raise ValueError("bad shl shift")
                v1 = rd(b)
                wr(a, (v1 << c) % Wmod)
                pc += 1
            elif op == OP_SHR:
                if c >= W:
                    raise ValueError("bad shr shift")
                v1 = rd(b)
                wr(a, v1 >> c)
                pc += 1
            elif op == OP_CMP_LT:
                v1 = rd(b)
                v2 = rd(c)
                wr(a, 1 if v1 < v2 else 0)
                pc += 1
            else:
                raise ValueError(f"illegal opcode {op}")
        except ValueError as exc:
            return DirectOutcome(False, False, 0, pc, step_idx, str(exc))

    return DirectOutcome(True, halted, sign if halted else 0, pc, cap, "ok")


def enumerate_direct_paths(
    program: Sequence[int],
    cap: int,
    inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    config: RAMConfig = RAMConfig(),
) -> dict:
    """Exhaustively enumerate all legal guess trajectories under direct semantics."""
    try:
        init_mem, ro_end = build_initial_memory(program, inputs, ro_inputs, config)
    except ValueError as exc:
        return {
            "program_valid": False,
            "reason": str(exc),
            "signed_sum": 0,
            "legal_paths": 0,
            "accepting_pos": 0,
            "accepting_neg": 0,
            "zero_sign_legal": 0,
            "illegal_branches": 1,
            "paths": [],
        }

    M = config.mem_size
    W = config.word_bits
    Wmod = config.word_mod
    prog_len = len(program)

    paths: List[dict] = []
    illegal_branches = 0

    def dfs(step_idx: int, pc: int, halted: bool, sign: int, mem: List[int], chosen: List[int]) -> None:
        nonlocal illegal_branches
        if step_idx == cap:
            eff_sign = sign if halted else 0
            paths.append({
                "guesses": list(chosen),
                "halted": halted,
                "sign": eff_sign,
                "final_pc": pc,
            })
            return

        if halted:
            chosen.append(0)
            dfs(step_idx + 1, pc, True, sign, mem, chosen)
            chosen.pop()
            return

        if not (0 <= pc and pc * 4 + 3 < prog_len):
            illegal_branches += 1
            return

        op, a, b, c = mem[pc * 4], mem[pc * 4 + 1], mem[pc * 4 + 2], mem[pc * 4 + 3]

        if op == OP_GUESS:
            if b > W or c != 0 or not (ro_end <= a < M):
                illegal_branches += 1
                return
            for g in range(1 << b):
                old = mem[a]
                mem[a] = g
                chosen.append(g)
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                chosen.pop()
                mem[a] = old
            return

        # Deterministic step: g must be 0
        chosen.append(0)
        try:
            if op == OP_HALT:
                if a > 2 or b != 0 or c != 0:
                    raise ValueError("bad halt")
                dfs(step_idx + 1, pc, True, (0, 1, -1)[a], mem, chosen)
            elif op == OP_SET:
                if c != 0 or not (ro_end <= a < M):
                    raise ValueError("bad set")
                old = mem[a]
                mem[a] = b
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_LOAD:
                if c != 0 or not (0 <= b < M):
                    raise ValueError("bad load")
                ptr = mem[b]
                if not (0 <= ptr < M) or not (ro_end <= a < M):
                    raise ValueError("bad load target")
                old = mem[a]
                mem[a] = mem[ptr]
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_STORE:
                if c != 0 or not (0 <= a < M) or not (0 <= b < M):
                    raise ValueError("bad store")
                dst = mem[a]
                if not (ro_end <= dst < M):
                    raise ValueError("bad store dst")
                old = mem[dst]
                mem[dst] = mem[b]
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[dst] = old
            elif op == OP_ADD:
                if not (0 <= b < M and 0 <= c < M and ro_end <= a < M):
                    raise ValueError("bad add")
                old = mem[a]
                mem[a] = (mem[b] + mem[c]) % Wmod
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_JZ:
                if c != 0 or not (0 <= a < M):
                    raise ValueError("bad jz")
                npc = b if mem[a] == 0 else pc + 1
                dfs(step_idx + 1, npc, False, 0, mem, chosen)
            elif op == OP_JUMP:
                if b != 0 or c != 0:
                    raise ValueError("bad jump")
                dfs(step_idx + 1, a, False, 0, mem, chosen)
            elif op == OP_SIGN:
                if b != 0 or c != 0 or not (0 <= a < M):
                    raise ValueError("bad sign")
                s = 1 if mem[a] == 0 else -1
                dfs(step_idx + 1, pc, True, s, mem, chosen)
            elif op == OP_SUB:
                if not (0 <= b < M and 0 <= c < M and ro_end <= a < M):
                    raise ValueError("bad sub")
                old = mem[a]
                mem[a] = (mem[b] - mem[c]) % Wmod
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_XOR:
                if not (0 <= b < M and 0 <= c < M and ro_end <= a < M):
                    raise ValueError("bad xor")
                old = mem[a]
                mem[a] = mem[b] ^ mem[c]
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_AND:
                if not (0 <= b < M and 0 <= c < M and ro_end <= a < M):
                    raise ValueError("bad and")
                old = mem[a]
                mem[a] = mem[b] & mem[c]
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_SHL:
                if c >= W or not (0 <= b < M and ro_end <= a < M):
                    raise ValueError("bad shl")
                old = mem[a]
                mem[a] = (mem[b] << c) % Wmod
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_SHR:
                if c >= W or not (0 <= b < M and ro_end <= a < M):
                    raise ValueError("bad shr")
                old = mem[a]
                mem[a] = mem[b] >> c
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            elif op == OP_CMP_LT:
                if not (0 <= b < M and 0 <= c < M and ro_end <= a < M):
                    raise ValueError("bad cmp_lt")
                old = mem[a]
                mem[a] = 1 if mem[b] < mem[c] else 0
                dfs(step_idx + 1, pc + 1, False, 0, mem, chosen)
                mem[a] = old
            else:
                raise ValueError("bad opcode")
        except ValueError:
            illegal_branches += 1
        finally:
            chosen.pop()

    dfs(0, 0, False, 0, list(init_mem), [])
    pos = sum(1 for p in paths if p["sign"] == 1)
    neg = sum(1 for p in paths if p["sign"] == -1)
    zero = sum(1 for p in paths if p["sign"] == 0)
    return {
        "program_valid": True,
        "signed_sum": pos - neg,
        "legal_paths": len(paths),
        "accepting_pos": pos,
        "accepting_neg": neg,
        "zero_sign_legal": zero,
        "illegal_branches": illegal_branches,
        "paths": paths,
    }


def produce_witness_trace(
    program: Sequence[int],
    cap: int,
    guesses: Optional[Mapping[int, int]] = None,
    inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    config: RAMConfig = RAMConfig(),
) -> List[dict]:
    """Generate a canonical chronological witness trace for a legal execution."""
    mem, ro_end = build_initial_memory(program, inputs, ro_inputs, config)
    M = config.mem_size
    W = config.word_bits
    Wmod = config.word_mod
    prog_len = len(program)
    gmap = dict(guesses or {})

    trace: List[dict] = []
    t = 0
    state = {"pc": 0, "halt": False, "sign": 0}

    for step_idx in range(cap):
        g = gmap.get(step_idx, 0)
        if not isinstance(g, int) or isinstance(g, bool) or not (0 <= g < Wmod):
            raise ValueError("guess out of word range")

        rows: List[dict] = []

        def rd(addr: int) -> int:
            nonlocal t
            if not (0 <= addr < M):
                raise ValueError("read out of bounds")
            v = mem[addr]
            rows.append({"a": addr, "t": t, "k": "r", "before": v, "after": v})
            t += 1
            return v

        def wr(addr: int, val: int) -> None:
            nonlocal t
            if not (ro_end <= addr < M) or not (0 <= val < Wmod):
                raise ValueError("write out of bounds or read-only")
            old = mem[addr]
            rows.append({"a": addr, "t": t, "k": "w", "before": old, "after": val})
            t += 1
            mem[addr] = val

        if state["halt"]:
            if g != 0:
                raise ValueError("nonzero padding guess")
            nxt = dict(state)
            trace.append({"s": dict(state), "g": g, "rows": rows, "n": nxt})
            state = nxt
            continue

        pc = state["pc"]
        if not (0 <= pc and pc * 4 + 3 < prog_len):
            raise ValueError("pc out of program bounds")

        op = rd(pc * 4)
        a = rd(pc * 4 + 1)
        b = rd(pc * 4 + 2)
        c = rd(pc * 4 + 3)
        if op != OP_GUESS and g != 0:
            raise ValueError("nonzero unused guess")

        nxt = {"pc": pc + 1, "halt": False, "sign": 0}
        if op == OP_HALT:
            if a > 2 or b != 0 or c != 0:
                raise ValueError("halt args")
            nxt = {"pc": pc, "halt": True, "sign": (0, 1, -1)[a]}
        elif op == OP_SET:
            if c != 0:
                raise ValueError("set args")
            wr(a, b)
        elif op == OP_GUESS:
            if b > W or c != 0 or g >= (1 << b):
                raise ValueError("guess width")
            wr(a, g)
        elif op == OP_LOAD:
            if c != 0:
                raise ValueError("load args")
            wr(a, rd(rd(b)))
        elif op == OP_STORE:
            if c != 0:
                raise ValueError("store args")
            dst = rd(a)
            val = rd(b)
            wr(dst, val)
        elif op == OP_ADD:
            wr(a, (rd(b) + rd(c)) % Wmod)
        elif op == OP_JZ:
            if c != 0:
                raise ValueError("jz args")
            if rd(a) == 0:
                nxt["pc"] = b
        elif op == OP_JUMP:
            if b != 0 or c != 0:
                raise ValueError("jump args")
            nxt["pc"] = a
        elif op == OP_SIGN:
            if b != 0 or c != 0:
                raise ValueError("sign args")
            nxt = {"pc": pc, "halt": True, "sign": 1 if rd(a) == 0 else -1}
        elif op == OP_SUB:
            wr(a, (rd(b) - rd(c)) % Wmod)
        elif op == OP_XOR:
            wr(a, rd(b) ^ rd(c))
        elif op == OP_AND:
            wr(a, rd(b) & rd(c))
        elif op == OP_SHL:
            if c >= W:
                raise ValueError("shl args")
            wr(a, (rd(b) << c) % Wmod)
        elif op == OP_SHR:
            if c >= W:
                raise ValueError("shr args")
            wr(a, rd(b) >> c)
        elif op == OP_CMP_LT:
            wr(a, 1 if rd(b) < rd(c) else 0)
        else:
            raise ValueError(f"illegal opcode {op}")

        trace.append({"s": dict(state), "g": g, "rows": rows, "n": nxt})
        state = nxt

    return trace
