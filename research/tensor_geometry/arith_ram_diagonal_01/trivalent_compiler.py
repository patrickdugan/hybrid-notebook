"""Gate G2: Exact trivalent signed tensor network compiler and generic contractor.

Compiles Boolean gates, fan-out copies, equality, rejection, signed terminals,
bounded RAM step checks, fixed-bit memory records, and Batcher bitonic
compare-and-swap networks strictly into <=3-leg binary tensor tables with
entries in {-1, 0, +1} and strict degree-2 internal wires (explicit COPY3 trees).

Includes a completely RAM-agnostic exact signed tensor contractor using
algebraic unit propagation, connected-component factorization, and exact
backtracking, cross-checked against literal 2^|I| brute-force summation on
primitive and composite gadgets.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import dataclass
from typing import Dict, Iterable, List, Mapping, Optional, Sequence, Tuple

import ram_interpreter as ri

# Canonical primitive tables over binary indices {0, 1}, entries in {-1, 0, 1}.
# Representation: tuple of length 2^arity indexed by bitmask sum(b_i << i).
# Bit 0 is wire[0], bit 1 is wire[1], bit 2 is wire[2].
PRIM_TABLES: Dict[str, Tuple[int, Tuple[int, ...]]] = {
    "CONST0": (1, (1, 0)),
    "CONST1": (1, (0, 1)),
    "ONE": (1, (1, 1)),                       # free summed bit: weight 1 for 0 and 1
    "SIGN_BIT": (1, (1, -1)),                 # +1 if 0, -1 if 1
    "EQ2": (2, (1, 0, 0, 1)),                 # a == b
    "NOT": (2, (0, 1, 1, 0)),                 # b == ~a
    "SIGN_HALT": (2, (0, 0, 1, -1)),          # (halted, is_neg): halted=0 -> 0; (1,0)->+1; (1,1)->-1
    "SIGN_2BIT": (2, (0, 1, -1, 0)),          # (code0, code1): 00->0, 01->+1, 10->-1, 11->0
    "COPY3": (3, (1, 0, 0, 0, 0, 0, 0, 1)),   # a == b == c
    "AND": (3, (1, 1, 1, 0, 0, 0, 0, 1)),     # c == (a & b)
    "OR": (3, (1, 0, 0, 0, 0, 1, 1, 1)),      # c == (a | b)
    "XOR": (3, (1, 0, 0, 1, 0, 1, 1, 0)),     # c == (a ^ b)
    "XNOR": (3, (0, 1, 1, 0, 1, 0, 0, 1)),    # c == (a == b)
    "AND_NOT_B": (3, (1, 0, 1, 1, 0, 1, 0, 0)),  # c == (a & ~b)
    "IMPLIES": (2, (1, 0, 1, 1)),             # a => b (rejects a=1, b=0)
    "NAND_ASSERT": (2, (1, 1, 1, 0)),         # not (a & b)
}


@dataclass(frozen=True)
class GateNode:
    kind: str
    wires: Tuple[int, ...]
    table: Tuple[int, ...]


class TrivalentBuilder:
    """Builds a strict trivalent signed tensor network with degree-2 internal wires.

    Logical signals can be read multiple times via fan-out; finalize() compiles
    every multi-endpoint signal into an explicit binary tree of COPY3 vertices so
    that every internal wire in the finalized network has exact incidence 2 and
    every open pin has exact incidence 1.
    """

    def __init__(self) -> None:
        self._next_sig = 0
        self._raw_gates: List[Tuple[str, Tuple[int, ...], Tuple[int, ...]]] = []
        self._open_pins: Dict[str, int] = {}
        self._open_pin_order: List[str] = []
        self._const0_sig: Optional[int] = None
        self._const1_sig: Optional[int] = None

    def new_sig(self) -> int:
        s = self._next_sig
        self._next_sig += 1
        return s

    def new_word(self, width: int) -> List[int]:
        return [self.new_sig() for _ in range(width)]

    def add_open_pin(self, name: str) -> int:
        if name in self._open_pins:
            raise ValueError(f"Duplicate open pin: {name}")
        s = self.new_sig()
        self._open_pins[name] = s
        self._open_pin_order.append(name)
        return s

    def add_open_word(self, prefix: str, width: int) -> List[int]:
        return [self.add_open_pin(f"{prefix}[{i}]") for i in range(width)]

    def _emit(self, kind: str, wires: Tuple[int, ...], table: Optional[Tuple[int, ...]] = None) -> None:
        if table is None:
            arity, table = PRIM_TABLES[kind]
            assert len(wires) == arity
        else:
            assert 1 <= len(wires) <= 3
            assert len(table) == (1 << len(wires))
            assert all(v in (-1, 0, 1) for v in table)
        self._raw_gates.append((kind, wires, table))

    def const(self, bit: int) -> int:
        if bit == 0:
            if self._const0_sig is None:
                self._const0_sig = self.new_sig()
                self._emit("CONST0", (self._const0_sig,))
            return self._const0_sig
        if bit == 1:
            if self._const1_sig is None:
                self._const1_sig = self.new_sig()
                self._emit("CONST1", (self._const1_sig,))
            return self._const1_sig
        raise ValueError(f"Invalid bit {bit}")

    def const_word(self, value: int, width: int) -> List[int]:
        return [self.const((value >> i) & 1) for i in range(width)]

    def pin_zero(self, s: int) -> None:
        self._emit("CONST0", (s,))

    def pin_one(self, s: int) -> None:
        self._emit("CONST1", (s,))

    def free_bit(self) -> int:
        s = self.new_sig()
        self._emit("ONE", (s,))
        return s

    def free_word(self, width: int) -> List[int]:
        return [self.free_bit() for _ in range(width)]

    def assert_eq(self, a: int, b: int) -> None:
        self._emit("EQ2", (a, b))

    def assert_word_eq(self, a: Sequence[int], b: Sequence[int]) -> None:
        assert len(a) == len(b)
        for x, y in zip(a, b):
            self.assert_eq(x, y)

    def assert_implies(self, cond: int, prop: int) -> None:
        self._emit("IMPLIES", (cond, prop))

    def not_gate(self, a: int) -> int:
        out = self.new_sig()
        self._emit("NOT", (a, out))
        return out

    def and_gate(self, a: int, b: int) -> int:
        out = self.new_sig()
        self._emit("AND", (a, b, out))
        return out

    def or_gate(self, a: int, b: int) -> int:
        out = self.new_sig()
        self._emit("OR", (a, b, out))
        return out

    def xor_gate(self, a: int, b: int) -> int:
        out = self.new_sig()
        self._emit("XOR", (a, b, out))
        return out

    def xnor_gate(self, a: int, b: int) -> int:
        out = self.new_sig()
        self._emit("XNOR", (a, b, out))
        return out

    def and_not_b(self, a: int, b: int) -> int:
        out = self.new_sig()
        self._emit("AND_NOT_B", (a, b, out))
        return out

    def sign_bit(self, s: int) -> None:
        self._emit("SIGN_BIT", (s,))

    def sign_2bit(self, c0: int, c1: int) -> None:
        self._emit("SIGN_2BIT", (c0, c1))

    def mux_bit(self, sel: int, if0: int, if1: int) -> int:
        nsel = self.not_gate(sel)
        t0 = self.and_gate(nsel, if0)
        t1 = self.and_gate(sel, if1)
        return self.or_gate(t0, t1)

    def mux_word(self, sel: int, w0: Sequence[int], w1: Sequence[int]) -> List[int]:
        assert len(w0) == len(w1)
        nsel = self.not_gate(sel)
        out = []
        for b0, b1 in zip(w0, w1):
            t0 = self.and_gate(nsel, b0)
            t1 = self.and_gate(sel, b1)
            out.append(self.or_gate(t0, t1))
        return out

    def word_eq(self, w0: Sequence[int], w1: Sequence[int]) -> int:
        assert len(w0) == len(w1) and len(w0) > 0
        acc = self.xnor_gate(w0[0], w1[0])
        for b0, b1 in zip(w0[1:], w1[1:]):
            acc = self.and_gate(acc, self.xnor_gate(b0, b1))
        return acc

    def word_eq_const(self, w: Sequence[int], val: int) -> int:
        bits = [w[i] if ((val >> i) & 1) else self.not_gate(w[i]) for i in range(len(w))]
        acc = bits[0]
        for b in bits[1:]:
            acc = self.and_gate(acc, b)
        return acc

    def word_is_zero(self, w: Sequence[int]) -> int:
        return self.word_eq_const(w, 0)

    def word_gt(self, a: Sequence[int], b: Sequence[int]) -> int:
        """Unsigned a > b (LSB first)."""
        assert len(a) == len(b) and len(a) > 0
        gt = self.and_not_b(a[0], b[0])
        for i in range(1, len(a)):
            bi_gt = self.and_not_b(a[i], b[i])
            bi_eq = self.xnor_gate(a[i], b[i])
            gt = self.or_gate(bi_gt, self.and_gate(bi_eq, gt))
        return gt

    def word_lt(self, a: Sequence[int], b: Sequence[int]) -> int:
        return self.word_gt(b, a)

    def word_add(self, a: Sequence[int], b: Sequence[int]) -> List[int]:
        """Unsigned modular addition (a + b) mod 2^W."""
        assert len(a) == len(b)
        out: List[int] = []
        carry = self.const(0)
        for i in range(len(a)):
            s1 = self.xor_gate(a[i], b[i])
            s = self.xor_gate(s1, carry)
            out.append(s)
            if i + 1 < len(a):
                c1 = self.and_gate(a[i], b[i])
                c2 = self.and_gate(s1, carry)
                carry = self.or_gate(c1, c2)
        return out

    def word_sub(self, a: Sequence[int], b: Sequence[int]) -> List[int]:
        """Unsigned modular subtraction (a - b) mod 2^W = a + (~b) + 1."""
        assert len(a) == len(b)
        out: List[int] = []
        carry = self.const(1)
        for i in range(len(a)):
            nb = self.not_gate(b[i])
            s1 = self.xor_gate(a[i], nb)
            s = self.xor_gate(s1, carry)
            out.append(s)
            if i + 1 < len(a):
                c1 = self.and_gate(a[i], nb)
                c2 = self.and_gate(s1, carry)
                carry = self.or_gate(c1, c2)
        return out

    def word_xor(self, a: Sequence[int], b: Sequence[int]) -> List[int]:
        return [self.xor_gate(x, y) for x, y in zip(a, b)]

    def word_and(self, a: Sequence[int], b: Sequence[int]) -> List[int]:
        return [self.and_gate(x, y) for x, y in zip(a, b)]

    def word_mux_table(self, idx_bits: Sequence[int], entries: Sequence[Sequence[int]]) -> List[int]:
        """Binary MUX tree selecting entries[idx] (len(entries) == 2^len(idx_bits))."""
        k = len(idx_bits)
        assert len(entries) == (1 << k)
        cur = [list(e) for e in entries]
        for bit_i in range(k):
            sel = idx_bits[bit_i]
            nxt = []
            for j in range(0, len(cur), 2):
                nxt.append(self.mux_word(sel, cur[j], cur[j + 1]))
            cur = nxt
        return cur[0]

    def compare_and_swap(
        self,
        key_a: Sequence[int],
        pay_a: Sequence[int],
        key_b: Sequence[int],
        pay_b: Sequence[int],
        ascending: bool,
    ) -> Tuple[List[int], List[int], List[int], List[int]]:
        """Fixed trivalent compare-and-swap gadget."""
        swap = self.word_gt(key_a, key_b) if ascending else self.word_gt(key_b, key_a)
        rec_a = list(key_a) + list(pay_a)
        rec_b = list(key_b) + list(pay_b)
        out_a = self.mux_word(swap, rec_a, rec_b)
        out_b = self.mux_word(swap, rec_b, rec_a)
        klen = len(key_a)
        return out_a[:klen], out_a[klen:], out_b[:klen], out_b[klen:]

    def bitonic_sort(
        self,
        keys: Sequence[Sequence[int]],
        payloads: Sequence[Sequence[int]],
    ) -> Tuple[List[List[int]], List[List[int]], int]:
        """Compile a full Batcher bitonic sorting network into trivalent gates."""
        n = len(keys)
        assert n > 0 and (n & (n - 1)) == 0, "bitonic_sort requires power-of-two length"
        cur_k = [list(k) for k in keys]
        cur_p = [list(p) for p in payloads]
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
                    asc = (i & k) == 0
                    ki, pi, kl, pl = self.compare_and_swap(cur_k[i], cur_p[i], cur_k[l], cur_p[l], asc)
                    cur_k[i], cur_p[i], cur_k[l], cur_p[l] = ki, pi, kl, pl
                j >>= 1
            k <<= 1
        return cur_k, cur_p, comparators

    def finalize(self) -> "TrivalentNetwork":
        """Compile all signal fan-outs into explicit COPY3 trees (strict degree-2 edges)."""
        # Count every incidence per logical signal (gate endpoints + open pin external stub)
        open_sig_set = set(self._open_pins.values())
        occurrences: Dict[int, List[Tuple[int, int]]] = defaultdict(list)
        for g_idx, (_, wires, _) in enumerate(self._raw_gates):
            for pos, sig in enumerate(wires):
                occurrences[sig].append((g_idx, pos))

        # Every logical signal with d total endpoints (counting open pin as 1 external endpoint)
        # gets rewritten to fresh physical degree-2 wires (or degree-1 for open pins).
        gate_wires: List[List[int]] = [list(w) for _, w, _ in self._raw_gates]
        final_gates: List[GateNode] = []
        next_wire = 0

        def alloc_wire() -> int:
            nonlocal next_wire
            w = next_wire
            next_wire += 1
            return w

        open_pin_wires: Dict[str, int] = {}
        sig_to_pin_name = {sig: name for name, sig in self._open_pins.items()}

        # Build COPY3 fan-out tree for any signal used > 2 times (or > 1 time if open pin)
        extra_copy_gates: List[GateNode] = []
        extra_one_gates: List[GateNode] = []

        for sig in range(self._next_sig):
            occ = occurrences.get(sig, [])
            is_open = sig in open_sig_set
            total_deg = len(occ) + (1 if is_open else 0)
            if total_deg == 0:
                continue
            if total_deg == 1:
                # Dangling internal signal (1 gate endpoint) -> attach ONE(w) so it's degree 2;
                # or open pin with 0 gate endpoints -> attach ONE(w) so open pin has degree 1.
                w = alloc_wire()
                if is_open:
                    open_pin_wires[sig_to_pin_name[sig]] = w
                    extra_one_gates.append(GateNode("ONE", (w,), PRIM_TABLES["ONE"][1]))
                else:
                    g_idx, pos = occ[0]
                    gate_wires[g_idx][pos] = w
                    extra_one_gates.append(GateNode("ONE", (w,), PRIM_TABLES["ONE"][1]))
                continue
            if total_deg == 2:
                w = alloc_wire()
                if is_open:
                    open_pin_wires[sig_to_pin_name[sig]] = w
                    g_idx, pos = occ[0]
                    gate_wires[g_idx][pos] = w
                else:
                    g0, p0 = occ[0]
                    g1, p1 = occ[1]
                    gate_wires[g0][p0] = w
                    gate_wires[g1][p1] = w
                continue

            # total_deg >= 3: create one wire per endpoint and link them with a COPY3 tree!
            # A tree of (total_deg - 2) COPY3 vertices has total_deg external leaves!
            leaf_wires = [alloc_wire() for _ in range(total_deg)]
            idx_ptr = 0
            if is_open:
                open_pin_wires[sig_to_pin_name[sig]] = leaf_wires[0]
                idx_ptr = 1
            for g_idx, pos in occ:
                gate_wires[g_idx][pos] = leaf_wires[idx_ptr]
                idx_ptr += 1

            # Combine leaf_wires into a binary tree of COPY3 nodes:
            # Take queue; while len(queue) > 3: pop two leaves, make COPY3(a, b, parent), push parent.
            # Final 3 wires connect into one COPY3(x, y, z).
            queue = list(leaf_wires)
            while len(queue) > 3:
                a = queue.pop(0)
                b = queue.pop(0)
                p = alloc_wire()
                extra_copy_gates.append(GateNode("COPY3", (a, b, p), PRIM_TABLES["COPY3"][1]))
                queue.append(p)
            assert len(queue) == 3
            extra_copy_gates.append(GateNode("COPY3", (queue[0], queue[1], queue[2]), PRIM_TABLES["COPY3"][1]))

        for (kind, _, table), wires in zip(self._raw_gates, gate_wires):
            final_gates.append(GateNode(kind, tuple(wires), table))
        final_gates.extend(extra_copy_gates)
        final_gates.extend(extra_one_gates)

        net = TrivalentNetwork(
            num_wires=next_wire,
            gates=final_gates,
            open_pins=open_pin_wires,
            open_pin_order=list(self._open_pin_order),
        )
        net.audit_structure()
        return net


@dataclass
class TrivalentNetwork:
    num_wires: int
    gates: List[GateNode]
    open_pins: Dict[str, int]
    open_pin_order: List[str]

    def audit_structure(self) -> dict:
        """Strictly verify trivalent arity <= 3, entries in {-1,0,1}, and exact wire degrees."""
        deg = [0] * self.num_wires
        max_arity = 0
        for g in self.gates:
            ar = len(g.wires)
            if not (1 <= ar <= 3):
                raise ValueError(f"Non-trivalent gate {g.kind} arity {ar}")
            if ar > max_arity:
                max_arity = ar
            if len(g.table) != (1 << ar):
                raise ValueError(f"Bad table length for {g.kind}")
            if any(v not in (-1, 0, 1) for v in g.table):
                raise ValueError(f"Non-ternary table entry in {g.kind}")
            for w in g.wires:
                if not (0 <= w < self.num_wires):
                    raise ValueError(f"Wire id out of range: {w}")
                deg[w] += 1

        open_set = set(self.open_pins.values())
        if len(open_set) != len(self.open_pins):
            raise ValueError("Duplicate wire assigned to open pins")

        for w in range(self.num_wires):
            expected = 1 if w in open_set else 2
            if deg[w] != expected:
                raise ValueError(f"Wire {w} has degree {deg[w]}, expected {expected}")

        gate_counts = dict(sorted(Counter(g.kind for g in self.gates).items()))
        return {
            "num_wires": self.num_wires,
            "num_internal_wires": self.num_wires - len(open_set),
            "num_open_pins": len(open_set),
            "num_gates": len(self.gates),
            "total_incidences": sum(len(g.wires) for g in self.gates),
            "max_arity": max_arity,
            "gate_counts": gate_counts,
            "open_pin_layout": list(self.open_pin_order),
        }

    def contract_bruteforce(self, open_values: Mapping[str, int]) -> int:
        """Literal textbook 2^|I| signed sum over all internal binary assignments."""
        open_map = {self.open_pins[k]: int(v) for k, v in open_values.items()}
        if len(open_map) != len(self.open_pins):
            raise ValueError("Must assign every open pin")
        internal = [w for w in range(self.num_wires) if w not in open_map]
        if len(internal) > 20:
            raise ValueError(f"Brute force too large: {len(internal)} internal wires")

        assign = [0] * self.num_wires
        for w, v in open_map.items():
            assign[w] = v

        total = 0
        for mask in range(1 << len(internal)):
            for idx, w in enumerate(internal):
                assign[w] = (mask >> idx) & 1
            prod = 1
            for g in self.gates:
                ws = g.wires
                if len(ws) == 1:
                    entry = g.table[assign[ws[0]]]
                elif len(ws) == 2:
                    entry = g.table[assign[ws[0]] | (assign[ws[1]] << 1)]
                else:
                    entry = g.table[assign[ws[0]] | (assign[ws[1]] << 1) | (assign[ws[2]] << 2)]
                if entry == 0:
                    prod = 0
                    break
                prod *= entry
            total += prod
        return total

    def contract_exact(self, open_values: Mapping[str, int]) -> int:
        """RAM-agnostic exact signed tensor contraction via algebraic propagation + branching.

        Operates strictly on (wires, table) entries in {-1, 0, +1}:
          1. Forces any wire whose value is unique across all surviving nonzero
             entries of any incident trivalent table.
          2. Prunes immediately whenever any table has 0 surviving nonzero entries.
          3. Multiplies exact signed contractions across remaining disconnected
             unassigned components (and resolves isolated ONE-like free bits in O(1)).
          4. Branches on the highest-activity unassigned wire among remaining tables.
        """
        if set(open_values.keys()) != set(self.open_pins.keys()):
            raise ValueError("open_values keys must match network open_pins")

        # Build fast incidence list: wire -> list of gate indices
        wire_to_gates: List[List[int]] = [[] for _ in range(self.num_wires)]
        g_wires: List[Tuple[int, ...]] = []
        g_tables: List[Tuple[int, ...]] = []
        for gi, g in enumerate(self.gates):
            g_wires.append(g.wires)
            g_tables.append(g.table)
            for w in g.wires:
                wire_to_gates[w].append(gi)

        # State: assign[w] in {-1 (unassigned), 0, 1}
        assign = [-1] * self.num_wires
        trail: List[int] = []
        in_q = [0] * len(g_wires)

        def propagate(initial_gates: Iterable[int]) -> bool:
            q: List[int] = []
            for gi in initial_gates:
                if not in_q[gi]:
                    in_q[gi] = 1
                    q.append(gi)
            q_head = 0
            while q_head < len(q):
                gi = q[q_head]
                q_head += 1
                in_q[gi] = 0
                ws = g_wires[gi]
                tab = g_tables[gi]
                ar = len(ws)

                if ar == 1:
                    w0 = ws[0]
                    v0 = assign[w0]
                    if v0 != -1:
                        if tab[v0] == 0:
                            for rem in q[q_head:]:
                                in_q[rem] = 0
                            return False
                    else:
                        t0, t1 = tab[0], tab[1]
                        if t0 == 0 and t1 == 0:
                            for rem in q[q_head:]:
                                in_q[rem] = 0
                            return False
                        if t0 != 0 and t1 == 0:
                            assign[w0] = 0
                            trail.append(w0)
                            for ng in wire_to_gates[w0]:
                                if not in_q[ng]:
                                    in_q[ng] = 1
                                    q.append(ng)
                        elif t0 == 0 and t1 != 0:
                            assign[w0] = 1
                            trail.append(w0)
                            for ng in wire_to_gates[w0]:
                                if not in_q[ng]:
                                    in_q[ng] = 1
                                    q.append(ng)
                elif ar == 2:
                    w0, w1 = ws
                    v0, v1 = assign[w0], assign[w1]
                    if v0 != -1 and v1 != -1:
                        if tab[v0 | (v1 << 1)] == 0:
                            for rem in q[q_head:]:
                                in_q[rem] = 0
                            return False
                        continue
                    p0 = 0
                    p1 = 0
                    r0 = (v0,) if v0 != -1 else (0, 1)
                    r1 = (v1,) if v1 != -1 else (0, 1)
                    for b0 in r0:
                        for b1 in r1:
                            if tab[b0 | (b1 << 1)] != 0:
                                p0 |= (1 << b0)
                                p1 |= (1 << b1)
                    if p0 == 0:
                        for rem in q[q_head:]:
                            in_q[rem] = 0
                        return False
                    if v0 == -1 and p0 != 3:
                        assign[w0] = 0 if p0 == 1 else 1
                        trail.append(w0)
                        for ng in wire_to_gates[w0]:
                            if not in_q[ng]:
                                in_q[ng] = 1
                                q.append(ng)
                    if v1 == -1 and p1 != 3:
                        assign[w1] = 0 if p1 == 1 else 1
                        trail.append(w1)
                        for ng in wire_to_gates[w1]:
                            if not in_q[ng]:
                                in_q[ng] = 1
                                q.append(ng)
                else:
                    w0, w1, w2 = ws
                    v0, v1, v2 = assign[w0], assign[w1], assign[w2]
                    if v0 != -1 and v1 != -1 and v2 != -1:
                        if tab[v0 | (v1 << 1) | (v2 << 2)] == 0:
                            for rem in q[q_head:]:
                                in_q[rem] = 0
                            return False
                        continue
                    p0 = 0
                    p1 = 0
                    p2 = 0
                    r0 = (v0,) if v0 != -1 else (0, 1)
                    r1 = (v1,) if v1 != -1 else (0, 1)
                    r2 = (v2,) if v2 != -1 else (0, 1)
                    for b0 in r0:
                        for b1 in r1:
                            b01 = b0 | (b1 << 1)
                            for b2 in r2:
                                if tab[b01 | (b2 << 2)] != 0:
                                    p0 |= (1 << b0)
                                    p1 |= (1 << b1)
                                    p2 |= (1 << b2)
                    if p0 == 0:
                        for rem in q[q_head:]:
                            in_q[rem] = 0
                        return False
                    if v0 == -1 and p0 != 3:
                        assign[w0] = 0 if p0 == 1 else 1
                        trail.append(w0)
                        for ng in wire_to_gates[w0]:
                            if not in_q[ng]:
                                in_q[ng] = 1
                                q.append(ng)
                    if v1 == -1 and p1 != 3:
                        assign[w1] = 0 if p1 == 1 else 1
                        trail.append(w1)
                        for ng in wire_to_gates[w1]:
                            if not in_q[ng]:
                                in_q[ng] = 1
                                q.append(ng)
                    if v2 == -1 and p2 != 3:
                        assign[w2] = 0 if p2 == 1 else 1
                        trail.append(w2)
                        for ng in wire_to_gates[w2]:
                            if not in_q[ng]:
                                in_q[ng] = 1
                                q.append(ng)
            return True

        # Assign open pins
        for name, val in open_values.items():
            w = self.open_pins[name]
            assign[w] = int(val)
            trail.append(w)

        # Initial full propagation across all gates
        if not propagate(range(len(g_wires))):
            return 0

        # Identify free-index wires (incident to a 1-leg [1, 1] table) for generic
        # source-first branching order (100% RAM-agnostic tensor-network property).
        free_source_wires = set()
        for gi, (ws, tab) in enumerate(zip(g_wires, g_tables)):
            if len(ws) == 1 and tab == (1, 1):
                free_source_wires.add(ws[0])
        # Also propagate source-ness across pure COPY3 trees starting from ONE gates
        src_queue = list(free_source_wires)
        while src_queue:
            sw = src_queue.pop()
            for gi in wire_to_gates[sw]:
                if len(g_wires[gi]) == 3 and g_tables[gi] == (1, 0, 0, 0, 0, 0, 0, 1):
                    for nw in g_wires[gi]:
                        if nw not in free_source_wires:
                            free_source_wires.add(nw)
                            src_queue.append(nw)

        def eval_assigned_gates(gate_indices: Iterable[int]) -> int:
            prod = 1
            for gi in gate_indices:
                ws = g_wires[gi]
                tab = g_tables[gi]
                if len(ws) == 1:
                    e = tab[assign[ws[0]]]
                elif len(ws) == 2:
                    e = tab[assign[ws[0]] | (assign[ws[1]] << 1)]
                else:
                    e = tab[assign[ws[0]] | (assign[ws[1]] << 1) | (assign[ws[2]] << 2)]
                if e == 0:
                    return 0
                prod *= e
            return prod

        def solve_component(comp_wires: List[int], comp_gates: List[int]) -> int:
            # Find unassigned wires in this component
            unassigned = [w for w in comp_wires if assign[w] == -1]
            if not unassigned:
                return eval_assigned_gates(comp_gates)

            # Fast path for a single isolated wire (e.g., unconstrained aux bit!):
            if len(unassigned) == 1:
                w = unassigned[0]
                total = 0
                for bit in (0, 1):
                    assign[w] = bit
                    total += eval_assigned_gates(comp_gates)
                assign[w] = -1
                return total

            # Generic branching heuristic:
            # 1. Prefer unassigned free-source wires (attached to ONE=[1,1]), choosing
            #    the earliest wire id so causal inputs collapse downstream gates immediately.
            # 2. Otherwise pick the highest-constraint-score unassigned wire.
            best_w = -1
            for w in unassigned:
                if w in free_source_wires:
                    if best_w == -1 or w < best_w:
                        best_w = w
            if best_w == -1:
                best_w = unassigned[0]
                best_score = -1
                for w in unassigned:
                    score = 0
                    for gi in wire_to_gates[w]:
                        ws = g_wires[gi]
                        un_cnt = sum(1 for u in ws if assign[u] == -1)
                        if un_cnt == 2:
                            score += 10
                        elif len(ws) == 3:
                            score += 3
                        else:
                            score += 1
                    if score > best_score:
                        best_score = score
                        best_w = w

            total = 0
            for bit in (0, 1):
                mark = len(trail)
                assign[best_w] = bit
                trail.append(best_w)
                if propagate(wire_to_gates[best_w]):
                    total += solve_component(comp_wires, comp_gates)
                while len(trail) > mark:
                    assign[trail.pop()] = -1
            return total

        # Decompose remaining unassigned wires and their incident gates into connected components!
        # Fully assigned gates contribute a single global scalar factor right away.
        assigned_gate_factor = 1
        unassigned_gates: List[int] = []
        for gi, ws in enumerate(g_wires):
            if all(assign[w] != -1 for w in ws):
                if len(ws) == 1:
                    e = g_tables[gi][assign[ws[0]]]
                elif len(ws) == 2:
                    e = g_tables[gi][assign[ws[0]] | (assign[ws[1]] << 1)]
                else:
                    e = g_tables[gi][assign[ws[0]] | (assign[ws[1]] << 1) | (assign[ws[2]] << 2)]
                if e == 0:
                    return 0
                assigned_gate_factor *= e
            else:
                unassigned_gates.append(gi)

        if not unassigned_gates:
            return assigned_gate_factor

        # BFS connected components over unassigned wires
        visited_w = set()
        visited_g = set()
        total_prod = assigned_gate_factor
        for gi in unassigned_gates:
            if gi in visited_g:
                continue
            comp_w: List[int] = []
            comp_g: List[int] = []
            stack_g = [gi]
            visited_g.add(gi)
            while stack_g:
                cur_g = stack_g.pop()
                comp_g.append(cur_g)
                for w in g_wires[cur_g]:
                    if assign[w] == -1 and w not in visited_w:
                        visited_w.add(w)
                        comp_w.append(w)
                        for ng in wire_to_gates[w]:
                            if ng not in visited_g:
                                visited_g.add(ng)
                                stack_g.append(ng)
            cval = solve_component(comp_w, comp_g)
            if cval == 0:
                return 0
            total_prod *= cval
        return total_prod


def compile_tiny_ram_verifier(
    program: Sequence[int],
    cap: int,
    word_bits: int = 4,
    open_input_addrs: Sequence[int] = (),
    fixed_inputs: Optional[Mapping[int, int]] = None,
    ro_inputs: Optional[Mapping[int, int]] = None,
    inject_unconstrained_aux_bit: bool = False,
    pin_aux_bit: bool = False,
    inject_asymmetric_aux_bit: bool = False,
) -> Tuple[TrivalentNetwork, dict]:
    """Compile a bounded signed RAM verifier (with full bitonic memory sort) into trivalent tables.

    Every instruction fetch (4 words) and up to 3 data accesses per step are encoded
    into fixed-width memory records and verified by a compiled Batcher bitonic sorting
    network of strictly <=3-leg {-1, 0, +1} tables.

    Open pins: `in_<addr>[0..W-1]` for each address in `open_input_addrs` (read-only
    input words). Remaining memory starts at fixed_inputs / ro_inputs / 0.
    """
    W = word_bits
    M = 1 << W
    prog_len = len(program)
    assert prog_len > 0 and prog_len % 4 == 0 and prog_len < M
    n_insts = prog_len // 4

    # Determine read-only boundary ro_end
    ro_end = prog_len
    ro_map = dict(ro_inputs or {})
    for a in ro_map:
        assert prog_len <= a < M
        if a + 1 > ro_end:
            ro_end = a + 1
    for a in open_input_addrs:
        assert prog_len <= a < M
        if a + 1 > ro_end:
            ro_end = a + 1

    fix_map = dict(fixed_inputs or {})
    for a in fix_map:
        assert ro_end <= a < M

    b = TrivalentBuilder()

    # Open pins for declared open input addresses
    open_word_sigs: Dict[int, List[int]] = {}
    for a in open_input_addrs:
        open_word_sigs[a] = b.add_open_word(f"in_{a}", W)

    # Initial memory table as W-bit signals for every address 0..M-1
    init_mem_sigs: List[List[int]] = []
    for addr in range(M):
        if addr < prog_len:
            init_mem_sigs.append(b.const_word(program[addr], W))
        elif addr in open_word_sigs:
            init_mem_sigs.append(open_word_sigs[addr])
        elif addr in ro_map:
            init_mem_sigs.append(b.const_word(ro_map[addr], W))
        elif addr in fix_map:
            init_mem_sigs.append(b.const_word(fix_map[addr], W))
        else:
            init_mem_sigs.append(b.const_word(0, W))

    # Fixed 7 memory record slots per step: 4 fetch reads + 3 data accesses (r1, r2, w1)
    SLOTS_PER_STEP = 7
    raw_slots = cap * SLOTS_PER_STEP
    n_pad = 1
    while n_pad < raw_slots:
        n_pad <<= 1
    t_bits = (n_pad - 1).bit_length() if n_pad > 1 else 1

    # State registers: pc (W bits), halt (1 bit), sign_code (2 bits: 00=0, 01=+1, 10=-1)
    pc = b.const_word(0, W)
    halted = b.const(0)
    sign_c0 = b.const(0)  # bit 0 (+1 when c0=1, c1=0)
    sign_c1 = b.const(0)  # bit 1 (-1 when c0=0, c1=1)

    rec_keys: List[List[int]] = []
    rec_pays: List[List[int]] = []

    zero_w = b.const_word(0, W)
    one_w = b.const_word(1, W)
    two_w = b.const_word(2, W)
    three_w = b.const_word(3, W)

    slot_counter = 0

    def push_record(is_pad: int, addr: List[int], is_write: int, before: List[int], after: List[int]) -> None:
        nonlocal slot_counter
        # Enforce canonical padding whenever is_pad == 1: addr=0, is_write=0, before=0, after=0
        c_addr = b.mux_word(is_pad, addr, zero_w)
        c_w = b.and_not_b(is_write, is_pad)
        c_bef = b.mux_word(is_pad, before, zero_w)
        c_aft = b.mux_word(is_pad, after, zero_w)
        # Key (LSB first): [time (t_bits), addr (W bits), is_pad (1 bit)]
        # So most significant bit is is_pad -> pads sort strictly to the end!
        t_word = b.const_word(slot_counter, t_bits)
        key = t_word + c_addr + [is_pad]
        pay = [c_w] + c_bef + c_aft
        rec_keys.append(key)
        rec_pays.append(pay)
        slot_counter += 1

    for _step in range(cap):
        active = b.not_gate(halted)

        # Free guess word g (W bits)
        g_word = b.free_word(W)

        # Check pc < n_insts when active
        pc_ok = b.word_lt(pc, b.const_word(n_insts, W))
        b.assert_implies(active, pc_ok)

        # Fetch addresses: base = pc << 2 (mod 2^W)
        base_addr = [b.const(0), b.const(0)] + pc[: W - 2]
        f_addrs = [
            base_addr,
            b.word_add(base_addr, one_w),
            b.word_add(base_addr, two_w),
            b.word_add(base_addr, three_w),
        ]

        # Fetch words: free words constrained both by read-only ROM lookup (no extra
        # multiplicity, enables immediate propagation) AND routed through the bitonic sort!
        fetched: List[List[int]] = []
        for fa in f_addrs:
            fw = b.free_word(W)
            rom_val = b.word_mux_table(fa, init_mem_sigs)
            # When active, fw == rom_val; when halted (pad), fw == 0 (canonical!)
            expected_fw = b.mux_word(halted, rom_val, zero_w)
            b.assert_word_eq(fw, expected_fw)
            push_record(halted, fa, b.const(0), fw, fw)
            fetched.append(fw)

        op_w, a_w, b_w, c_w = fetched

        # Decode opcodes (one-hot flags, zeroed when halted)
        is_halt = b.and_gate(active, b.word_eq_const(op_w, ri.OP_HALT))
        is_set = b.and_gate(active, b.word_eq_const(op_w, ri.OP_SET))
        is_guess = b.and_gate(active, b.word_eq_const(op_w, ri.OP_GUESS))
        is_load = b.and_gate(active, b.word_eq_const(op_w, ri.OP_LOAD))
        is_store = b.and_gate(active, b.word_eq_const(op_w, ri.OP_STORE))
        is_add = b.and_gate(active, b.word_eq_const(op_w, ri.OP_ADD))
        is_jz = b.and_gate(active, b.word_eq_const(op_w, ri.OP_JZ))
        is_jump = b.and_gate(active, b.word_eq_const(op_w, ri.OP_JUMP))
        is_sign = b.and_gate(active, b.word_eq_const(op_w, ri.OP_SIGN))
        is_sub = b.and_gate(active, b.word_eq_const(op_w, ri.OP_SUB))
        is_xor = b.and_gate(active, b.word_eq_const(op_w, ri.OP_XOR))
        is_and = b.and_gate(active, b.word_eq_const(op_w, ri.OP_AND))
        is_shl = b.and_gate(active, b.word_eq_const(op_w, ri.OP_SHL))
        is_shr = b.and_gate(active, b.word_eq_const(op_w, ri.OP_SHR))
        is_cmplt = b.and_gate(active, b.word_eq_const(op_w, ri.OP_CMP_LT))

        # Legal opcode check (reject opcode 15)
        any_valid_op = b.const(0)
        for fl in (
            is_halt, is_set, is_guess, is_load, is_store, is_add, is_jz,
            is_jump, is_sign, is_sub, is_xor, is_and, is_shl, is_shr, is_cmplt,
        ):
            any_valid_op = b.or_gate(any_valid_op, fl)
        b.assert_implies(active, any_valid_op)

        # Argument validity checks
        b_is_0 = b.word_is_zero(b_w)
        c_is_0 = b.word_is_zero(c_w)
        # HALT: a <= 2, b=0, c=0
        a_le_2 = b.word_lt(a_w, three_w)
        b.assert_implies(is_halt, b.and_gate(a_le_2, b.and_gate(b_is_0, c_is_0)))
        # SET/LOAD/STORE/JZ: c=0
        for fl in (is_set, is_load, is_store, is_jz):
            b.assert_implies(fl, c_is_0)
        # JUMP/SIGN: b=0, c=0
        for fl in (is_jump, is_sign):
            b.assert_implies(fl, b.and_gate(b_is_0, c_is_0))
        # GUESS: b <= W, c=0, and g_word[k] == 0 for k >= b
        b_le_W = b.word_lt(b_w, b.const_word(W + 1, W)) if W + 1 < M else b.const(1)
        b.assert_implies(is_guess, b.and_gate(b_le_W, c_is_0))
        # Enforce unused guess bits == 0:
        #   if not is_guess: all bits of g_word must be 0
        #   if is_guess: bit k must be 0 unless k < b_w
        for kbit in range(W):
            k_lt_b = b.word_lt(b.const_word(kbit, W), b_w)
            bit_allowed = b.and_gate(is_guess, k_lt_b)
            b.assert_implies(b.not_gate(bit_allowed), b.not_gate(g_word[kbit]))
        # SHL/SHR: c < W
        c_lt_W = b.word_lt(c_w, b.const_word(W, W))
        b.assert_implies(is_shl, c_lt_W)
        b.assert_implies(is_shr, c_lt_W)

        # Data Slot 1 (Read 1):
        #   LOAD: read(b); STORE: read(a); ADD/SUB/XOR/AND/SHL/SHR/CMPLT: read(b);
        #   JZ/SIGN: read(a)
        use_r1_from_a = b.or_gate(is_store, b.or_gate(is_jz, is_sign))
        use_r1_from_b = b.const(0)
        for fl in (is_load, is_add, is_sub, is_xor, is_and, is_shl, is_shr, is_cmplt):
            use_r1_from_b = b.or_gate(use_r1_from_b, fl)
        use_r1 = b.or_gate(use_r1_from_a, use_r1_from_b)
        r1_addr = b.mux_word(use_r1_from_a, b_w, a_w)
        r1_val = b.free_word(W)
        # Canonical zero when slot unused
        r1_pad = b.not_gate(use_r1)
        for bit in r1_val:
            b.assert_implies(r1_pad, b.not_gate(bit))
        push_record(r1_pad, r1_addr, b.const(0), r1_val, r1_val)

        # Data Slot 2 (Read 2):
        #   LOAD: read(r1_val); STORE: read(b); ADD/SUB/XOR/AND/CMPLT: read(c)
        use_r2_from_r1 = is_load
        use_r2_from_b = is_store
        use_r2_from_c = b.const(0)
        for fl in (is_add, is_sub, is_xor, is_and, is_cmplt):
            use_r2_from_c = b.or_gate(use_r2_from_c, fl)
        use_r2 = b.or_gate(use_r2_from_r1, b.or_gate(use_r2_from_b, use_r2_from_c))
        r2_addr = b.mux_word(use_r2_from_r1, b.mux_word(use_r2_from_b, c_w, b_w), r1_val)
        r2_val = b.free_word(W)
        r2_pad = b.not_gate(use_r2)
        for bit in r2_val:
            b.assert_implies(r2_pad, b.not_gate(bit))
        push_record(r2_pad, r2_addr, b.const(0), r2_val, r2_val)

        # ALU results for Write Slot
        res_add = b.word_add(r1_val, r2_val)
        res_sub = b.word_sub(r1_val, r2_val)
        res_xor = b.word_xor(r1_val, r2_val)
        res_and = b.word_and(r1_val, r2_val)
        # Shifts by c_w (0..W-1)
        shl_entries = [
            ([b.const(0)] * sh + r1_val[: W - sh]) if sh < W else zero_w
            for sh in range(M)
        ]
        shr_entries = [
            (r1_val[sh:] + [b.const(0)] * sh) if sh < W else zero_w
            for sh in range(M)
        ]
        res_shl = b.word_mux_table(c_w, shl_entries)
        res_shr = b.word_mux_table(c_w, shr_entries)
        lt_bit = b.word_lt(r1_val, r2_val)
        res_cmplt = [lt_bit] + [b.const(0)] * (W - 1)

        # Data Slot 3 (Write 1):
        #   SET(a, b), GUESS(a, g), LOAD(a, r2_val), STORE(r1_val, r2_val),
        #   ADD/SUB/XOR/AND/SHL/SHR/CMPLT(a, res)
        use_w = b.const(0)
        for fl in (is_set, is_guess, is_load, is_store, is_add, is_sub, is_xor, is_and, is_shl, is_shr, is_cmplt):
            use_w = b.or_gate(use_w, fl)
        w_addr = b.mux_word(is_store, a_w, r1_val)

        # Select write value
        w_val = zero_w
        for fl, val in (
            (is_set, b_w),
            (is_guess, g_word),
            (is_load, r2_val),
            (is_store, r2_val),
            (is_add, res_add),
            (is_sub, res_sub),
            (is_xor, res_xor),
            (is_and, res_and),
            (is_shl, res_shl),
            (is_shr, res_shr),
            (is_cmplt, res_cmplt),
        ):
            w_val = b.mux_word(fl, w_val, val)

        w_bef = b.free_word(W)
        w_pad = b.not_gate(use_w)
        for bit in w_bef:
            b.assert_implies(w_pad, b.not_gate(bit))
        push_record(w_pad, w_addr, b.const(1), w_bef, w_val)

        # Next state transition
        pc_inc = b.word_add(pc, one_w)
        r1_zero = b.word_is_zero(r1_val)
        take_jz = b.and_gate(is_jz, r1_zero)
        stay_pc = b.or_gate(halted, b.or_gate(is_halt, is_sign))

        next_pc = b.mux_word(stay_pc, pc_inc, pc)
        next_pc = b.mux_word(take_jz, next_pc, b_w)
        next_pc = b.mux_word(is_jump, next_pc, a_w)

        next_halted = b.or_gate(halted, b.or_gate(is_halt, is_sign))

        # Terminal sign update:
        #   HALT: a==1 -> +1 (c0=1,c1=0); a==2 -> -1 (c0=0,c1=1); a==0 -> 0 (0,0)
        #   SIGN: r1_zero==1 -> +1; r1_zero==0 -> -1
        halt_pos = b.and_gate(is_halt, b.word_eq_const(a_w, 1))
        halt_neg = b.and_gate(is_halt, b.word_eq_const(a_w, 2))
        sign_pos = b.and_gate(is_sign, r1_zero)
        sign_neg = b.and_gate(is_sign, b.not_gate(r1_zero))

        next_c0 = b.or_gate(sign_c0, b.or_gate(halt_pos, sign_pos))
        next_c1 = b.or_gate(sign_c1, b.or_gate(halt_neg, sign_neg))

        pc, halted, sign_c0, sign_c1 = next_pc, next_halted, next_c0, next_c1

    # Pad remaining slots up to power-of-two n_pad with canonical pad records
    while slot_counter < n_pad:
        push_record(b.const(1), zero_w, b.const(0), zero_w, zero_w)

    # Compile full Batcher bitonic sorting network on all n_pad memory records!
    sorted_keys, sorted_pays, comparators = b.bitonic_sort(rec_keys, rec_pays)

    # Compiled sorted memory consistency checker
    ro_end_w = b.const_word(ro_end, W)
    for i in range(n_pad):
        ki = sorted_keys[i]
        pi = sorted_pays[i]
        # Key layout: [time (t_bits), addr (W), is_pad (1)]
        ai = ki[t_bits : t_bits + W]
        pad_i = ki[t_bits + W]
        real_i = b.not_gate(pad_i)

        # Payload layout: [is_write (1), before (W), after (W)]
        wi = pi[0]
        bef_i = pi[1 : 1 + W]
        aft_i = pi[1 + W : 1 + 2 * W]

        # 1. Read-only protection: real_i & wi => ai >= ro_end (i.e. not (ai < ro_end))
        addr_lt_ro = b.word_lt(ai, ro_end_w)
        b.assert_implies(b.and_gate(real_i, wi), b.not_gate(addr_lt_ro))

        # 2. Read invariance: real_i & ~wi => bef_i == aft_i
        bef_eq_aft = b.word_eq(bef_i, aft_i)
        b.assert_implies(b.and_gate(real_i, b.not_gate(wi)), bef_eq_aft)

        # 3. Initial value or chained value from previous sorted record
        init_val_i = b.word_mux_table(ai, init_mem_sigs)
        if i == 0:
            b.assert_implies(real_i, b.word_eq(bef_i, init_val_i))
        else:
            prev_a = sorted_keys[i - 1][t_bits : t_bits + W]
            prev_aft = sorted_pays[i - 1][1 + W : 1 + 2 * W]
            same_a = b.word_eq(ai, prev_a)
            expected_bef = b.mux_word(same_a, init_val_i, prev_aft)
            b.assert_implies(real_i, b.word_eq(bef_i, expected_bef))

    # Emit terminal signed factor via SIGN_2BIT(sign_c0, sign_c1)
    # Note: if not halted, sign_c0=0 and sign_c1=0 -> SIGN_2BIT(0,0) = 0 (cap exhaustion contributes 0!)
    b.sign_2bit(sign_c0, sign_c1)

    # Deliberate G2 witness-multiplicity controls
    if inject_unconstrained_aux_bit:
        aux = b.free_bit()
        if pin_aux_bit:
            b.pin_zero(aux)

    if inject_asymmetric_aux_bit:
        # Unconstrained auxiliary bit active ONLY when sign_c0 == 1 (+1 branch):
        # when sign_c0 == 0, force aux == 0; when sign_c0 == 1, aux is free in {0,1}!
        # Multiplies ONLY +1 paths by 2, breaking exact signed cancellation!
        aux_asym = b.free_bit()
        b.assert_implies(b.not_gate(sign_c0), b.not_gate(aux_asym))

    net = b.finalize()
    stats = net.audit_structure()
    stats.update({
        "word_bits": W,
        "mem_size": M,
        "cap": cap,
        "raw_slots": raw_slots,
        "padded_slots": n_pad,
        "bitonic_comparators": comparators,
        "ro_end": ro_end,
        "inject_unconstrained_aux_bit": inject_unconstrained_aux_bit,
        "pin_aux_bit": pin_aux_bit,
        "inject_asymmetric_aux_bit": inject_asymmetric_aux_bit,
    })
    return net, stats
