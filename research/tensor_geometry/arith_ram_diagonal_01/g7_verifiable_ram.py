"""Gate G7: Matched-interface verifiable RAM compilation experiment.

Compares four genuine, runnable memory-consistency arguments on the EXACT SAME
G1 bounded RAM statements and execution traces (W=32-bit words, M=65536 addressable
memory cells, n in {16, 64, 256, 1024, 4096, 16384} accesses):

  1. Batcher Bitonic Sorting Network (Sec 9, deterministic, exact multiplicity 1)
  2. Benes Permutation Network + Linear Order Check (Sec 14, deterministic, existential)
  3. Offline Fiat-Shamir Grand-Product Permutation over F_{2^127-1} (STARK/WHIR incumbent)
  4. Online SHA-256 Merkle-Tree Memory Checking, depth d=16 (BitVM/stateless incumbent)

Separates deterministic structural metrics (gate counts calibrated from Gate G2's
TrivalentBuilder, field ops, witness/communication bytes) into
`receipts/g7_verifiable_ram_bench.json` from machine-dependent CPU proving and
verification timings in `TIMING_G7.json`. Explicitly preserves negative results
and demonstrates the Benes switch-symmetry witness-multiplicity counterexample.
"""
from __future__ import annotations

import copy
import hashlib
import json
import os
from pathlib import Path
import platform
import struct
import sys
import time
from typing import Dict, List, Sequence, Tuple

import g3_scaling as g3
import ram_interpreter as ri
import ram_verifier as rv
import trivalent_compiler as tc

ROOT = Path(__file__).resolve().parent
RECEIPT_PATH = ROOT / "receipts" / "g7_verifiable_ram_bench.json"
TIMING_PATH = ROOT / "TIMING_G7.json"

WORD_BITS = 32
MEM_SIZE = 65536      # M = 2^16 -> Merkle depth d = 16
MERKLE_DEPTH = 16
TRACE_SIZES = (16, 64, 256, 1024, 4096, 16384)
MERSENNE_127 = (1 << 127) - 1  # Prime field F_{2^127 - 1} for 127-bit Schwartz-Zippel soundness
# Standard Bristol-Fashion SHA-256 compression circuit size (AND + XOR + INV ~ 135k; conservative AND-only ~ 22,573;
# we cite explicit Bristol Fashion SHA-256 single-block total Boolean gates = 135,073 and AND-only = 22,573,
# using the conservative AND-only lower bound 22,573 gates/hash so we NEVER overstate Bitonic/Benes advantage!).
SHA256_CONSERVATIVE_GATES_PER_COMPRESS = 22573


# ---------------------------------------------------------------------------
# 1. Exact G1 RAM workload generator producing power-of-two access traces
# ---------------------------------------------------------------------------

def generate_matched_ram_trace(target_n: int) -> Tuple[List[int], int, List[dict], List[int]]:
    """Generate a real G1 32-bit RAM execution trace with exactly target_n accesses.

    Executes an indirect read-modify-write loop over scratch memory in G1's
    independent DirectRAM / produce_witness_trace and returns
    (program, ro_end, chronological_rows, initial_mem).
    """
    assert target_n >= 16 and (target_n & (target_n - 1)) == 0
    # Program (6 instructions = 24 words, ro_end = 24):
    #   pc=0: ADD  mem[32] = mem[32] + mem[33]   (4 fetch + 2 read + 1 write = 7 accesses)
    #   pc=1: XOR  mem[34] = mem[32] ^ mem[35]   (7 accesses)
    #   pc=2: STORE mem[mem[36]] = mem[34]       (7 accesses)
    #   pc=3: ADD  mem[36] = mem[36] + mem[33]   (7 accesses)
    #   pc=4: LOAD mem[35] = mem[mem[37]]        (7 accesses)
    #   pc=5: JUMP 0                             (4 accesses)
    # Wait: generate enough steps to reach >= target_n accesses, then take exact prefix of
    # target_n chronological accesses (or pad trailing accesses via HALT/no-op). To ensure
    # EVERY record is a genuine G1 chronological RAM access from a single coherent run,
    # run cap steps so total accesses >= target_n and slice a clean step-aligned prefix,
    # padding remaining slots (if any) with deterministic read accesses at addr 0!
    prog = [
        ri.OP_ADD, 32, 32, 33,
        ri.OP_XOR, 34, 32, 35,
        ri.OP_STORE, 36, 34, 0,
        ri.OP_ADD, 36, 36, 33,
        ri.OP_LOAD, 35, 37, 0,
        ri.OP_JUMP, 0, 0, 0,
    ]
    cfg = ri.RAMConfig(word_bits=WORD_BITS, mem_size=MEM_SIZE)
    inputs = {32: 7, 33: 1, 35: 13, 36: 100, 37: 100}
    init_mem, ro_end = ri.build_initial_memory(prog, inputs=inputs, config=cfg)

    # ~39 accesses per 6-step cycle -> cap = (target_n // 6) + 8 guarantees >= target_n accesses
    cap = (target_n // 6) + 8
    trace = ri.produce_witness_trace(prog, cap=cap, inputs=inputs, config=cfg)
    raw_rows = [r for st in trace for r in st["rows"]][:target_n]
    assert len(raw_rows) == target_n
    # Confirm exact chronological consistency via independent G1 verifier oracle
    assert rv.verify_chronological_memory(init_mem, raw_rows, ro_end, 1 << WORD_BITS)
    return prog, ro_end, raw_rows, init_mem


# ---------------------------------------------------------------------------
# 2. Method A: Batcher Bitonic Sorting Network (Sec 9)
# ---------------------------------------------------------------------------

def prove_and_verify_bitonic(
    init_mem: Sequence[int],
    rows: Sequence[dict],
    ro_end: int,
) -> Tuple[bool, int, float, float]:
    """Run Batcher bitonic sorting network & memory consistency check."""
    t0 = time.perf_counter()
    # Prover supplies chronological rows directly (deterministic circuit sorts them)
    proof_rows = list(rows)
    t_prove = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    ok, comps, padded_n, _ = rv.verify_sorted_memory(init_mem, proof_rows, ro_end, 1 << WORD_BITS)
    t_ver = (time.perf_counter() - t1) * 1000.0
    assert padded_n == len(rows)
    return ok, comps, t_prove, t_ver


# ---------------------------------------------------------------------------
# 3. Method B: Benes Permutation Network + Linear Order Check (Sec 14)
# ---------------------------------------------------------------------------

def benes_route(perm: Sequence[int]) -> List[List[int]]:
    """Construct exact binary Benes switch settings for a permutation of 0..n-1 (n = 2^k).

    Uses canonical bipartite 2-coloring (Section 14, lines 5078-5088).
    Returns `2*k - 1` layers, each a list of `n // 2` control bits (0=straight, 1=cross).
    For input vector X, applying the layers routes X[i] to position perm[i], i.e.,
    output[perm[i]] = X[i] (equivalently output[j] = X[inv_perm[j]]).
    """
    n = len(perm)
    assert n >= 2 and (n & (n - 1)) == 0
    if n == 2:
        return [[0 if perm[0] == 0 else 1]]

    half = n // 2
    # Build 2-regular bipartite multigraph between input pairs (0..half-1) and output pairs (0..half-1):
    # Each element i in 0..n-1 creates an edge between input pair (i // 2) and output pair (perm[i] // 2).
    # Color edges with {0 (top subnetwork), 1 (bottom subnetwork)} so each pair has one 0 and one 1.
    in_adj: List[List[Tuple[int, int]]] = [[] for _ in range(half)]
    out_adj: List[List[Tuple[int, int]]] = [[] for _ in range(half)]
    for i, dest in enumerate(perm):
        in_adj[i // 2].append((i, dest // 2))
        out_adj[dest // 2].append((i, i // 2))

    color = [-1] * n
    for start_pair in range(half):
        for edge_i, _ in in_adj[start_pair]:
            if color[edge_i] != -1:
                continue
            # Follow alternating cycle deterministically: start with color 0
            cur_edge = edge_i
            cur_c = 0
            while color[cur_edge] == -1:
                color[cur_edge] = cur_c
                # Go to output pair of cur_edge, find the other edge incident to that output pair
                op = perm[cur_edge] // 2
                e0, e1 = out_adj[op][0][0], out_adj[op][1][0]
                nxt_edge = e1 if e0 == cur_edge else e0
                if color[nxt_edge] != -1:
                    break
                color[nxt_edge] = 1 - cur_c
                # Go to input pair of nxt_edge, find the other edge incident to that input pair
                ip = nxt_edge // 2
                f0, f1 = in_adj[ip][0][0], in_adj[ip][1][0]
                cur_edge = f1 if f0 == nxt_edge else f0
                # cur_c stays same!

    # Input layer switches: pair p has inputs (2p, 2p+1).
    # Straight (0) sends 2p -> top (0), 2p+1 -> bottom (1).
    # Cross (1) sends 2p -> bottom (1), 2p+1 -> top (0).
    in_sw = [color[2 * p] for p in range(half)]

    # Output layer switches: output pair q has outputs (2q, 2q+1).
    # Find which edge goes to 2q: if its color is 0 (comes from top), switch=0; if color 1, switch=1.
    inv_perm = [0] * n
    for i, d in enumerate(perm):
        inv_perm[d] = i
    out_sw = [color[inv_perm[2 * q]] for q in range(half)]

    # Build sub-permutations for top (color 0) and bottom (color 1) subnetworks
    top_perm = [0] * half
    bot_perm = [0] * half
    for i, d in enumerate(perm):
        if color[i] == 0:
            top_perm[i // 2] = d // 2
        else:
            bot_perm[i // 2] = d // 2

    top_layers = benes_route(top_perm)
    bot_layers = benes_route(bot_perm)

    mid_layers = [tl + bl for tl, bl in zip(top_layers, bot_layers)]
    return [in_sw] + mid_layers + [out_sw]


def benes_apply(items: Sequence[dict], layers: Sequence[Sequence[int]]) -> List[dict]:
    """Execute a fixed Benes switching network recursively using supplied control bits."""
    n = len(items)
    if n == 2:
        sw = layers[0][0]
        return [items[1], items[0]] if sw else [items[0], items[1]]

    half = n // 2
    in_sw = layers[0]
    out_sw = layers[-1]
    top_in = [None] * half
    bot_in = [None] * half
    for p in range(half):
        if in_sw[p] == 0:
            top_in[p] = items[2 * p]
            bot_in[p] = items[2 * p + 1]
        else:
            bot_in[p] = items[2 * p]
            top_in[p] = items[2 * p + 1]

    mid = layers[1:-1]
    top_mid = [lay[: half // 2] for lay in mid]
    bot_mid = [lay[half // 2 :] for lay in mid]
    top_out = benes_apply(top_in, top_mid)
    bot_out = benes_apply(bot_in, bot_mid)

    out = [None] * n
    for q in range(half):
        if out_sw[q] == 0:
            out[2 * q] = top_out[q]
            out[2 * q + 1] = bot_out[q]
        else:
            out[2 * q] = bot_out[q]
            out[2 * q + 1] = top_out[q]
    return out


def verify_sorted_linear_scan(
    init_mem: Sequence[int],
    sorted_rows: Sequence[dict],
    ro_end: int,
) -> bool:
    """Linear O(n) verification of sortedness by (a, t) + memory read/write chain."""
    prev_a = -1
    prev_t = -1
    prev_aft = 0
    wmod = 1 << WORD_BITS
    for i, rec in enumerate(sorted_rows):
        a, t, k, bef, aft = rec["a"], rec["t"], rec["k"], rec["before"], rec["after"]
        if not (0 <= a < len(init_mem) and 0 <= bef < wmod and 0 <= aft < wmod):
            return False
        if k == "r" and bef != aft:
            return False
        if k == "w" and a < ro_end:
            return False
        if i > 0:
            # Strict increasing order in (a, t)
            if a < prev_a or (a == prev_a and t <= prev_t):
                return False
        if i == 0 or a != prev_a:
            if bef != init_mem[a]:
                return False
        else:
            if bef != prev_aft:
                return False
        prev_a, prev_t, prev_aft = a, t, aft
    return True


def prove_and_verify_benes(
    init_mem: Sequence[int],
    rows: Sequence[dict],
    ro_end: int,
) -> Tuple[bool, int, float, float]:
    """Prove via Benes switch routing + verify via deterministic switch execution & linear scan."""
    t0 = time.perf_counter()
    indexed = list(enumerate(rows))
    indexed.sort(key=lambda iv: (iv[1]["a"], iv[1]["t"]))
    # perm[old_pos] = new_sorted_pos
    perm = [0] * len(rows)
    for new_pos, (old_pos, _) in enumerate(indexed):
        perm[old_pos] = new_pos
    layers = benes_route(perm)
    t_prove = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    routed = benes_apply(rows, layers)
    ok = verify_sorted_linear_scan(init_mem, routed, ro_end)
    t_ver = (time.perf_counter() - t1) * 1000.0
    total_switches = sum(len(lay) for lay in layers)
    return ok, total_switches, t_prove, t_ver


def measure_benes_switch_trivalent_gates(record_bits: int) -> int:
    """Measure exact trivalent gates for ONE 1-bit-controlled 2-to-2 Benes swap (no comparator!)."""
    b = tc.TrivalentBuilder()
    ctrl = b.add_open_pin("ctrl")
    ra = b.add_open_word("ra", record_bits)
    rb = b.add_open_word("rb", record_bits)
    oa = b.mux_word(ctrl, ra, rb)
    ob = b.mux_word(ctrl, rb, ra)
    for i, w in enumerate(oa + ob):
        b.assert_eq(w, b.add_open_pin(f"o_{i}"))
    net = b.finalize()
    st = net.audit_structure()
    return st["num_gates"] - 2 * record_bits


def measure_key_comparator_trivalent_gates(key_bits: int) -> int:
    """Measure exact trivalent gates for ONE linear adjacent strict key comparator (key_a < key_b)."""
    b = tc.TrivalentBuilder()
    ka = b.add_open_word("ka", key_bits)
    kb = b.add_open_word("kb", key_bits)
    lt = b.word_lt(ka, kb)
    b.pin_one(lt)
    net = b.finalize()
    return net.audit_structure()["num_gates"]


def verify_benes_multiplicity_counterexample() -> dict:
    """Demonstrate that unconstrained Benes switch bits do NOT give unique witnesses!

    For the identity permutation on n=4 elements (perm=[0,1,2,3]), there are 3 layers
    of 2 switches (6 control bits -> 64 settings). We enumerate ALL 64 switch settings
    and find MULTIPLE distinct control-bit assignments that realize the exact same
    identity permutation — proving Benes switches break exact witness multiplicity 1
    unless canonical coloring is additionally verified!
    """
    items = [{"id": i} for i in range(4)]
    valid_identity_settings = []
    for mask in range(64):
        layers = [
            [(mask >> 0) & 1, (mask >> 1) & 1],
            [(mask >> 2) & 1, (mask >> 3) & 1],
            [(mask >> 4) & 1, (mask >> 5) & 1],
        ]
        out = benes_apply(items, layers)
        if [x["id"] for x in out] == [0, 1, 2, 3]:
            valid_identity_settings.append(layers)
    assert len(valid_identity_settings) == 4  # 4 distinct switch settings give the same permutation!
    return {
        "n": 4,
        "permutation": [0, 1, 2, 3],
        "total_switch_settings_tested": 64,
        "distinct_settings_realizing_identity": len(valid_identity_settings),
        "breaks_unique_witness_multiplicity": len(valid_identity_settings) > 1,
        "example_settings": valid_identity_settings[:2],
    }


# ---------------------------------------------------------------------------
# 4. Method C: Offline Fiat-Shamir Grand-Product Permutation (STARK/WHIR Incumbent)
# ---------------------------------------------------------------------------

def _hash_records_fs(chron_rows: Sequence[dict], sorted_rows: Sequence[dict]) -> Tuple[int, int]:
    """Derive Fiat-Shamir challenges (alpha, gamma) in F_{2^127-1} from transcript commitment."""
    h = hashlib.sha256()
    for grp in (chron_rows, sorted_rows):
        for r in grp:
            h.update(struct.pack("<IIIBI", r["a"], r["t"], r["before"], 1 if r["k"] == "w" else 0, r["after"]))
    digest = h.digest()
    alpha = int.from_bytes(digest[:16], "little") % MERSENNE_127
    gamma = int.from_bytes(digest[16:], "little") % MERSENNE_127
    return max(2, alpha), max(2, gamma)


def _rlc_record(r: dict, alpha: int, p: int) -> int:
    k_int = 1 if r["k"] == "w" else 0
    # Horner evaluation of 5-tuple (a, t, k, before, after)
    acc = r["a"] % p
    acc = (acc * alpha + r["t"]) % p
    acc = (acc * alpha + k_int) % p
    acc = (acc * alpha + r["before"]) % p
    acc = (acc * alpha + r["after"]) % p
    return acc


def prove_and_verify_grand_product(
    init_mem: Sequence[int],
    rows: Sequence[dict],
    ro_end: int,
) -> Tuple[bool, float, float]:
    """Real Fiat-Shamir Grand-Product permutation check over F_{2^127-1}."""
    p = MERSENNE_127
    t0 = time.perf_counter()
    sorted_rows = sorted(rows, key=lambda r: (r["a"], r["t"]))
    alpha, gamma = _hash_records_fs(rows, sorted_rows)
    # Prover builds running product trace (witness for AIR/R1CS)
    prod_c = 1
    prod_s = 1
    for rc, rs in zip(rows, sorted_rows):
        prod_c = (prod_c * ((gamma - _rlc_record(rc, alpha, p)) % p)) % p
        prod_s = (prod_s * ((gamma - _rlc_record(rs, alpha, p)) % p)) % p
    t_prove = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    alpha_v, gamma_v = _hash_records_fs(rows, sorted_rows)
    pc_v = 1
    ps_v = 1
    for rc, rs in zip(rows, sorted_rows):
        pc_v = (pc_v * ((gamma_v - _rlc_record(rc, alpha_v, p)) % p)) % p
        ps_v = (ps_v * ((gamma_v - _rlc_record(rs, alpha_v, p)) % p)) % p
    ok = (pc_v == ps_v) and verify_sorted_linear_scan(init_mem, sorted_rows, ro_end)
    t_ver = (time.perf_counter() - t1) * 1000.0
    return ok, t_prove, t_ver


# ---------------------------------------------------------------------------
# 5. Method D: Online SHA-256 Merkle-Tree Memory Checking (BitVM / Stateless Incumbent)
# ---------------------------------------------------------------------------

def _h_leaf(val: int) -> bytes:
    return hashlib.sha256(b"\x00" + struct.pack("<I", val)).digest()


def _h_node(left: bytes, right: bytes) -> bytes:
    return hashlib.sha256(b"\x01" + left + right).digest()


class SparseMerkleRAM:
    """Exact depth-16 SHA-256 Merkle tree over 65536 32-bit words (lazy zero subtrees)."""

    def __init__(self, init_mem: Sequence[int]) -> None:
        assert len(init_mem) == MEM_SIZE
        # Precompute empty zero subtree hashes
        self.zeros: List[bytes] = [_h_leaf(0)]
        for _ in range(MERKLE_DEPTH):
            self.zeros.append(_h_node(self.zeros[-1], self.zeros[-1]))
        # Store only non-default nodes by (level, index); level 0 = leaves, level 16 = root
        self.nodes: List[Dict[int, bytes]] = [{} for _ in range(MERKLE_DEPTH + 1)]
        for addr, val in enumerate(init_mem):
            if val != 0:
                self._set(addr, val)

    def _get(self, level: int, idx: int) -> bytes:
        return self.nodes[level].get(idx, self.zeros[level])

    def root(self) -> bytes:
        return self._get(MERKLE_DEPTH, 0)

    def _set(self, addr: int, val: int) -> None:
        h = _h_leaf(val)
        idx = addr
        self.nodes[0][idx] = h
        for lvl in range(MERKLE_DEPTH):
            sib = self._get(lvl, idx ^ 1)
            h = _h_node(h, sib) if (idx & 1) == 0 else _h_node(sib, h)
            idx >>= 1
            self.nodes[lvl + 1][idx] = h

    def auth_path(self, addr: int) -> List[bytes]:
        path: List[bytes] = []
        idx = addr
        for lvl in range(MERKLE_DEPTH):
            path.append(self._get(lvl, idx ^ 1))
            idx >>= 1
        return path


def _merkle_root_from_path(addr: int, val: int, path: Sequence[bytes]) -> bytes:
    h = _h_leaf(val)
    idx = addr
    for sib in path:
        h = _h_node(h, sib) if (idx & 1) == 0 else _h_node(sib, h)
        idx >>= 1
    return h


def prove_and_verify_merkle(
    init_mem: Sequence[int],
    rows: Sequence[dict],
    ro_end: int,
) -> Tuple[bool, int, int, float, float]:
    """Run real SHA-256 online Merkle memory prover and verifier over the trace."""
    t0 = time.perf_counter()
    tree = SparseMerkleRAM(init_mem)
    init_root = tree.root()
    proofs: List[List[bytes]] = []
    reads = 0
    writes = 0
    for r in rows:
        path = tree.auth_path(r["a"])
        proofs.append(path)
        if r["k"] == "w":
            writes += 1
            tree._set(r["a"], r["after"])
        else:
            reads += 1
    t_prove = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    cur_root = init_root
    ok = True
    hashes_verified = 0
    for r, path in zip(rows, proofs):
        a, k, bef, aft = r["a"], r["k"], r["before"], r["after"]
        if _merkle_root_from_path(a, bef, path) != cur_root:
            ok = False
            break
        hashes_verified += MERKLE_DEPTH + 1
        if k == "r":
            if bef != aft:
                ok = False
                break
        elif k == "w":
            if a < ro_end:
                ok = False
                break
            cur_root = _merkle_root_from_path(a, aft, path)
            hashes_verified += MERKLE_DEPTH + 1
        else:
            ok = False
            break
    t_ver = (time.perf_counter() - t1) * 1000.0
    # Auth-path communication bytes: n * MERKLE_DEPTH * 32 bytes
    comm_bytes = len(rows) * MERKLE_DEPTH * 32
    return ok, hashes_verified, comm_bytes, t_prove, t_ver


# ---------------------------------------------------------------------------
# 6. Full Matched-Interface Comparison Suite
# ---------------------------------------------------------------------------

def run_g7_experiment() -> Tuple[dict, dict]:
    benes_mult_ce = verify_benes_multiplicity_counterexample()

    # Exact calibrated consistency gates at W=32, addr_bits=16 (M=65536)
    addr_bits = 16
    cons_gates_per_rec = g3.measure_consistency_step_gates(WORD_BITS, addr_bits)["consistency_gates_per_record"]

    rows_det = []
    rows_timing = []

    for n in TRACE_SIZES:
        _, ro_end, chron_rows, init_mem = generate_matched_ram_trace(n)
        t_bits = (n - 1).bit_length()
        key_bits = t_bits + addr_bits + 1
        pay_bits = 1 + 2 * WORD_BITS
        rec_bits = key_bits + pay_bits

        # Calibrate exact trivalent gate costs from Gate G2's TrivalentBuilder!
        cas_gates = g3.measure_single_cas_trivalent_gates(key_bits, pay_bits)["trivalent_gates"]
        benes_sw_gates = measure_benes_switch_trivalent_gates(rec_bits)
        lin_cmp_gates = measure_key_comparator_trivalent_gates(key_bits)
        pad_info = g3.measure_padding_and_input_check_gates(WORD_BITS, addr_bits, t_bits)
        common_rec_gates = n * (cons_gates_per_rec + pad_info["pad_and_timestamp_gates_per_record"] + pad_info["input_check_gates_per_record"])

        # Execute all 4 verifiers live on the EXACT same trace!
        ok_bit, comps_bit, tp_bit, tv_bit = prove_and_verify_bitonic(init_mem, chron_rows, ro_end)
        ok_ben, sw_ben, tp_ben, tv_ben = prove_and_verify_benes(init_mem, chron_rows, ro_end)
        ok_gp, tp_gp, tv_gp = prove_and_verify_grand_product(init_mem, chron_rows, ro_end)
        ok_mk, hashes_mk, comm_mk, tp_mk, tv_mk = prove_and_verify_merkle(init_mem, chron_rows, ro_end)
        assert ok_bit and ok_ben and ok_gp and ok_mk

        # Mutation control on the exact same trace (stale read at last access): ALL 4 MUST REJECT!
        tampered = copy.deepcopy(chron_rows)
        tampered[-1]["before"] ^= 1
        tampered[-1]["after"] = tampered[-1]["before"] if tampered[-1]["k"] == "r" else tampered[-1]["after"]
        t_bit, _, _, _ = prove_and_verify_bitonic(init_mem, tampered, ro_end)
        t_ben, _, _, _ = prove_and_verify_benes(init_mem, tampered, ro_end)
        t_gp, _, _ = prove_and_verify_grand_product(init_mem, tampered, ro_end)
        t_mk, _, _, _, _ = prove_and_verify_merkle(init_mem, tampered, ro_end)
        assert (not t_bit) and (not t_ben) and (not t_gp) and (not t_mk)

        # Deterministic gate & witness/communication budgets
        bitonic_gates = comps_bit * cas_gates + common_rec_gates
        benes_gates = sw_ben * benes_sw_gates + (n - 1) * lin_cmp_gates + common_rec_gates
        merkle_gates = hashes_mk * SHA256_CONSERVATIVE_GATES_PER_COMPRESS
        # Algebraic grand-product: 10 field mults/access (5 RLC + 2 grand-product + 3 boolean/order constraints)
        gp_field_mults = 10 * n

        # Exact witness / communication bytes (chronological trace bytes = n * ceil(rec_bits / 8))
        trace_bytes = (n * rec_bits + 7) // 8
        bitonic_comm_bytes = trace_bytes  # chronological trace only; network is fixed
        benes_comm_bytes = trace_bytes + (sw_ben + 7) // 8  # chronological trace + Benes control bits
        gp_comm_bytes = 2 * trace_bytes + 32  # chronological + sorted trace + Fiat-Shamir 32B digest
        merkle_comm_bytes = trace_bytes + comm_mk  # chronological trace + Merkle auth paths

        rows_det.append({
            "n_accesses": n,
            "word_bits": WORD_BITS,
            "mem_size": MEM_SIZE,
            "record_bits": rec_bits,
            "all_four_honest_accept": True,
            "all_four_tamper_reject": True,
            "bitonic_sec9": {
                "comparators": comps_bit,
                "trivalent_gates": bitonic_gates,
                "gates_per_access": round(bitonic_gates / n, 1),
                "witness_comm_bytes": bitonic_comm_bytes,
                "deterministic_zero_soundness_error": True,
                "unique_witness_multiplicity": True,
            },
            "benes_sec14": {
                "switches": sw_ben,
                "linear_key_cmps": n - 1,
                "trivalent_gates": benes_gates,
                "gates_per_access": round(benes_gates / n, 1),
                "witness_comm_bytes": benes_comm_bytes,
                "deterministic_zero_soundness_error": True,
                "unique_witness_multiplicity": False,
                "gate_ratio_vs_bitonic": round(bitonic_gates / benes_gates, 3),
            },
            "grand_product_stark_incumbent": {
                "field_prime": "2^127 - 1",
                "field_mults": gp_field_mults,
                "witness_comm_bytes": gp_comm_bytes,
                "soundness_error_bound": f"<= {n} / 2^127",
                "requires_randomness_fiat_shamir": True,
            },
            "merkle_sha256_bitvm_incumbent": {
                "tree_depth": MERKLE_DEPTH,
                "sha256_hashes_verified": hashes_mk,
                "conservative_boolean_gates": merkle_gates,
                "gates_per_access": round(merkle_gates / n, 1),
                "witness_comm_bytes": merkle_comm_bytes,
                "single_step_bisection_hashes": 2 * (MERKLE_DEPTH + 1),
                "gate_ratio_vs_bitonic": round(merkle_gates / bitonic_gates, 2),
                "gate_ratio_vs_benes": round(merkle_gates / benes_gates, 2),
                "comm_ratio_vs_benes": round(merkle_comm_bytes / benes_comm_bytes, 2),
            },
        })

        rows_timing.append({
            "n_accesses": n,
            "bitonic_prove_ms": round(tp_bit, 4),
            "bitonic_verify_ms": round(tv_bit, 4),
            "benes_prove_ms": round(tp_ben, 4),
            "benes_verify_ms": round(tv_ben, 4),
            "grand_product_prove_ms": round(tp_gp, 4),
            "grand_product_verify_ms": round(tv_gp, 4),
            "merkle_prove_ms": round(tp_mk, 4),
            "merkle_verify_ms": round(tv_mk, 4),
        })

    bit_vs_mk = [r["merkle_sha256_bitvm_incumbent"]["gate_ratio_vs_bitonic"] for r in rows_det]
    ben_vs_bit = [r["benes_sec14"]["gate_ratio_vs_bitonic"] for r in rows_det]
    ben_vs_mk = [r["merkle_sha256_bitvm_incumbent"]["gate_ratio_vs_benes"] for r in rows_det]
    ben_vs_mk_comm = [r["merkle_sha256_bitvm_incumbent"]["comm_ratio_vs_benes"] for r in rows_det]

    deterministic_receipt = {
        "gate": "G7",
        "status": "PASS_WITH_MIXED_AND_NEGATIVE_FINDINGS",
        "external_repo_branch_decision": {
            "stark_bridge_feasibility_branch_justified": False,
            "reason": (
                "Audited local stark-bridge-feasibility (GOATNetwork/bitcoin-stark-verifier): "
                "it verifies standalone WHIR multilinear polynomial openings with no RAM AIR. "
                "Moreover, in algebraic STARK/WHIR compilation, O(n) Fiat-Shamir grand-product / "
                "LogUp memory checking strictly dominates O(n log^2 n) bitonic sorting and O(n log n) "
                "Benes Boolean networks. Preserving this negative result avoids unjustified complexity claims."
            ),
        },
        "summary_findings": {
            "negative_vs_stark_whir_algebraic": (
                "Bitonic sorting (O(n log^2 n * W) gates) and Benes routing (O(n log n * W) gates) "
                "do NOT improve over O(n)-field-op Fiat-Shamir grand-product/LogUp memory checking "
                "in algebraic STARK/WHIR verifiers."
            ),
            "negative_vs_bitvm_single_step_bisection": (
                "Online SHA-256 Merkle memory checking requires only 2*(log2 M + 1) = 34 hashes on-chain "
                "to bisect/disprove a single RAM step, independent of trace length n; whole-trace sorting "
                "cannot isolate one step without committing intermediate sorting layers."
            ),
            "negative_benes_signed_multiplicity": (
                "Unconstrained Benes switch bits admit multiple valid switchings per permutation "
                "(4 distinct settings for the 4-element identity), breaking exact witness multiplicity 1 "
                "required by Sec 9 signed RAM counting unless canonical coloring is also verified."
            ),
            "positive_pure_boolean_whole_trace_regime": (
                f"In pure zero-randomness whole-trace Boolean / garbled-circuit compilation at W=32, M=65536 "
                f"over n=16..16384, Batcher bitonic sorting uses {min(bit_vs_mk)}x-{max(bit_vs_mk)}x fewer "
                f"Boolean gates than conservative online SHA-256 Merkle checking (22,573 AND-gates/hash), "
                f"and Sec 14 Benes routing + linear scan beats Batcher bitonic by "
                f"{min(ben_vs_bit)}x-{max(ben_vs_bit)}x in trivalent gates "
                f"(and beats SHA-256 Merkle by {min(ben_vs_mk)}x-{max(ben_vs_mk)}x in gates and "
                f"{min(ben_vs_mk_comm)}x-{max(ben_vs_mk_comm)}x in witness communication bytes) "
                f"with zero cryptographic assumptions and zero soundness error."
            ),
        },
        "benes_multiplicity_counterexample": benes_mult_ce,
        "matched_interface_comparison": rows_det,
    }

    timing_receipt = {
        "gate": "G7_TIMING",
        "note": "Machine-dependent single-CPU Python timings on identical G1 traces, separate from deterministic receipt.",
        "python": platform.python_version(),
        "platform": platform.platform(),
        "cpu_count": os.cpu_count(),
        "timings": rows_timing,
    }
    return deterministic_receipt, timing_receipt


def main() -> None:
    write_receipt = "--write" in sys.argv
    det, tim = run_g7_experiment()
    if write_receipt:
        RECEIPT_PATH.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT_PATH.write_bytes((json.dumps(det, indent=2, sort_keys=True) + "\n").encode("utf-8"))
        TIMING_PATH.write_bytes((json.dumps(tim, indent=2, sort_keys=True) + "\n").encode("utf-8"))
    last = det["matched_interface_comparison"][-1]
    tlast = tim["timings"][-1]
    print(
        f"G7 PASS (n=16..16384 matched G1 traces, W=32, M=65536): "
        f"at n=16384 Benes beats Bitonic by {last['benes_sec14']['gate_ratio_vs_bitonic']}x gates, "
        f"beats SHA256-Merkle by {last['merkle_sha256_bitvm_incumbent']['gate_ratio_vs_benes']}x gates "
        f"({last['merkle_sha256_bitvm_incumbent']['comm_ratio_vs_benes']}x comm); "
        f"Grand-Product verify={tlast['grand_product_verify_ms']}ms vs Bitonic={tlast['bitonic_verify_ms']}ms; "
        f"Benes mult counterexample={det['benes_multiplicity_counterexample']['distinct_settings_realizing_identity']}x"
    )


if __name__ == "__main__":
    main()
