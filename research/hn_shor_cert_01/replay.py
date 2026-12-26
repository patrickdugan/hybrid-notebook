#!/usr/bin/env python3
"""Independent reproducible replay for HN-SHOR-CERT-01.

Runs:
  1. Eight exact (int / Fraction, zero floating-point tolerance) synthetic
     negative controls and ShorECDLP resource/frontier arithmetic checks.
  2. Cross-checks against SOURCE_PINS.json, RESOURCE_LEDGER.json, and
     TRANSFER_MATRIX.md.
  3. Full Lean 4.34.1 compilation, leanchecker .olean kernel replay, and
     92-theorem axiom hygiene audit via formal_audit.py (unless --skip-lean).
  4. Measured CPU time and peak RSS RAM telemetry for both Python controls
     and Lean elaboration/replay.

Usage:
  python3 replay.py           # verify against frozen receipts (exit nonzero on drift)
  python3 replay.py --write   # write deterministic receipts and telemetry
"""
from __future__ import annotations

import ctypes
import hashlib
import itertools
import json
import os
import platform
import subprocess
import sys
import time
from fractions import Fraction
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE_PINS = HERE / "SOURCE_PINS.json"
RESOURCE_LEDGER = HERE / "RESOURCE_LEDGER.json"
TRANSFER_MATRIX = HERE / "TRANSFER_MATRIX.md"
REPLAY_RECEIPT = HERE / "replay_receipt.json"
TELEMETRY_RECEIPT = HERE / "telemetry_receipt.json"
LEAN_RECEIPT = HERE / "lean_receipt.json"
LEAN_TELEMETRY = HERE / "lean_telemetry.json"


def check(cond: bool, msg: str) -> None:
    if not cond:
        raise AssertionError(msg)


def self_rss_mib() -> float | None:
    if os.name == "nt":
        class PROCESS_MEMORY_COUNTERS(ctypes.Structure):
            _fields_ = [
                ("cb", ctypes.c_ulong),
                ("PageFaultCount", ctypes.c_ulong),
                ("PeakWorkingSetSize", ctypes.c_size_t),
                ("WorkingSetSize", ctypes.c_size_t),
                ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
                ("QuotaPagedPoolUsage", ctypes.c_size_t),
                ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
                ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
                ("PagefileUsage", ctypes.c_size_t),
                ("PeakPagefileUsage", ctypes.c_size_t),
            ]
        try:
            kernel32 = ctypes.WinDLL("kernel32")
            psapi = ctypes.WinDLL("psapi")
            kernel32.GetCurrentProcess.restype = ctypes.c_void_p
            psapi.GetProcessMemoryInfo.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong]
            psapi.GetProcessMemoryInfo.restype = ctypes.c_int
            pmc = PROCESS_MEMORY_COUNTERS()
            pmc.cb = ctypes.sizeof(pmc)
            handle = kernel32.GetCurrentProcess()
            if psapi.GetProcessMemoryInfo(handle, ctypes.byref(pmc), pmc.cb):
                return round(pmc.PeakWorkingSetSize / (1024 * 1024), 3)
        except Exception:
            return None
        return None
    else:
        import resource
        r = resource.getrusage(resource.RUSAGE_SELF)
        mult = 1 if sys.platform == "darwin" else 1024
        return round((r.ru_maxrss * mult) / (1024 * 1024), 3)


def nc01_rank_one_and_phase_controls() -> dict:
    """Exhaustive d=2,3 signed-permutation Choi audit + normalized Q[i] 2D controls."""
    def signed_perm_matrices(d: int) -> list[list[int]]:
        mats = []
        for perm in itertools.permutations(range(d)):
            for mask in range(1 << d):
                signs = [-1 if (mask >> i) & 1 else 1 for i in range(d)]
                m = [0] * (d * d)
                for col in range(d):
                    row = perm[col]
                    m[row * d + col] = signs[col]
                mats.append(m)
        return mats

    def gram(a: list[int], d: int) -> list[int]:
        out = [0] * (d * d)
        for i in range(d):
            for j in range(d):
                out[i * d + j] = sum(a[r * d + i] * a[r * d + j] for r in range(d))
        return out

    def choi_eq_id(a: list[int], b: list[int], ident: list[int]) -> bool:
        n = len(ident)
        for i in range(n):
            for j in range(n):
                if a[i] * a[j] + b[i] * b[j] != 2 * ident[i] * ident[j]:
                    return False
        return True

    phase_rows = []
    for d in (2, 3):
        mats = signed_perm_matrices(d)
        ident = [1 if (i // d) == (i % d) else 0 for i in range(d * d)]
        neg_ident = [-x for x in ident]
        pairs = gram_pass = chan_pass = strict_pass = chan_not_strict = label_pass = label_gram_not_chan = 0
        for a in mats:
            ga = gram(a, d) == ident
            la = [abs(x) for x in a] == ident
            ca = (a == ident) or (a == neg_ident)
            for b in mats:
                pairs += 1
                g = ga and (gram(b, d) == ident)
                ch = choi_eq_id(a, b, ident)
                collinear = ca and ((b == ident) or (b == neg_ident))
                strict = (a == ident) and (b == ident)
                labels_ok = la and ([abs(x) for x in b] == ident)
                check(g, "signed permutation must satisfy branch Gram identity")
                check(ch == collinear, "rank-one Choi criterion mismatch")
                check((not strict) or ch, "strict sign restoration must imply channel equality")
                gram_pass += int(g)
                chan_pass += int(ch)
                strict_pass += int(strict)
                chan_not_strict += int(ch and not strict)
                label_pass += int(labels_ok)
                label_gram_not_chan += int(labels_ok and g and not ch)
        expected_pairs = (8 if d == 2 else 48) ** 2
        check(pairs == expected_pairs and chan_pass == 4 and strict_pass == 1 and chan_not_strict == 3,
              f"unexpected phase totals for d={d}")
        phase_rows.append({
            "dimension": d,
            "signedPermutations": len(mats),
            "pairs": pairs,
            "gramPass": gram_pass,
            "channelPass": chan_pass,
            "strictPass": strict_pass,
            "channelButNotStrict": chan_not_strict,
            "labelPass": label_pass,
            "labelGramButNotChannel": label_gram_not_chan,
        })

    # Normalized Q[i] (3/5, 4/5) instruments matching ShorCertTransfer.lean
    def qg_mul(x: tuple[Fraction, Fraction], y: tuple[Fraction, Fraction]) -> tuple[Fraction, Fraction]:
        return (x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0])

    def qg_add(x: tuple[Fraction, Fraction], y: tuple[Fraction, Fraction]) -> tuple[Fraction, Fraction]:
        return (x[0] + y[0], x[1] + y[1])

    def qg_conj(x: tuple[Fraction, Fraction]) -> tuple[Fraction, Fraction]:
        return (x[0], -x[1])

    def choi_qg(branches: list[list[tuple[Fraction, Fraction]]]) -> list[list[tuple[Fraction, Fraction]]]:
        n = len(branches[0])
        J = [[(Fraction(0), Fraction(0)) for _ in range(n)] for _ in range(n)]
        for i in range(n):
            for j in range(n):
                acc = (Fraction(0), Fraction(0))
                for br in branches:
                    acc = qg_add(acc, qg_mul(br[i], qg_conj(br[j])))
                J[i][j] = acc
        return J

    z0, z1 = (Fraction(0), Fraction(0)), (Fraction(1), Fraction(0))
    f35, f45 = Fraction(3, 5), Fraction(4, 5)
    vec_id = [z1, z0, z0, z1]
    vec_z = [z1, z0, z0, (Fraction(-1), Fraction(0))]
    target_J = choi_qg([vec_id])

    inst_IZ = [
        [qg_mul((f35, Fraction(0)), x) for x in vec_id],
        [qg_mul((f45, Fraction(0)), x) for x in vec_z],
    ]
    inst_InegI = [
        [qg_mul((f35, Fraction(0)), x) for x in vec_id],
        [qg_mul((-f45, Fraction(0)), x) for x in vec_id],
    ]
    inst_IiI = [
        [qg_mul((f35, Fraction(0)), x) for x in vec_id],
        [qg_mul((Fraction(0), f45), x) for x in vec_id],
    ]
    check(choi_qg(inst_IZ) != target_J, "inst_IZ must fail Choi equality")
    check(choi_qg(inst_InegI) == target_J, "inst_InegI must pass Choi equality")
    check(choi_qg(inst_IiI) == target_J, "inst_IiI must pass Choi equality")

    return {
        "status": "PASS",
        "signedPermutationAudit": phase_rows,
        "normalizedQGaussControls": {
            "instIZ_choiEqId": False,
            "instInegI_choiEqId": True,
            "instInegI_strictPositiveSign": False,
            "instIiI_choiEqId": True,
            "instIiI_realSign": False,
            "pythagoreanMassSum": str(f35 * f35 + f45 * f45),
        },
    }


def nc02_signed_witness_multiplicity() -> dict:
    """Exhaustive check of all 126 nonempty +-1 signed lists of length 1..6."""
    lists = zero_sums = dup_hidden = 0
    for n in range(1, 7):
        for mask in range(1 << n):
            w = [-1 if (mask >> i) & 1 else 1 for i in range(n)]
            s = sum(w)
            dup = [x for x in w for _ in (0, 1)]
            check(sum(dup) == 2 * s and len(dup) == 2 * len(w), "duplication invariant failed")
            lists += 1
            if s == 0:
                zero_sums += 1
            if sum(dup) == s:
                dup_hidden += 1
    check(lists == 126 and zero_sums == 28 and dup_hidden == 28, "witness totals mismatch")
    check(sum([1, -1]) == sum([1, 1, -1, -1]) == 0 and sum([1, 1, -1]) == 1, "witness example failed")
    return {
        "status": "PASS",
        "nonemptyListsChecked": lists,
        "zeroSumLists": zero_sums,
        "symmetricDuplicatesHiddenByScalarSum": dup_hidden,
        "asymmetricDuplicateShift": {"original": [1, -1], "shifted": [1, 1, -1], "sumDelta": 1},
    }


def nc03_static_support_vs_intervals() -> dict:
    """Exhaustive 36-schedule check of static support vs live peak vs discrete area."""
    trace = ["A", "B", "C"]
    reserved = ["R", "S"]
    static_support = len(set(trace + reserved))
    choices = lambda t: [(lo, hi) for lo in range(t + 1) for hi in range(t, 3)]
    schedules = 0
    min_peak, max_peak = 10**9, 0
    min_area, max_area = 10**9, 0
    for iv_a in choices(0):
        for iv_b in choices(1):
            for iv_c in choices(2):
                ivs = [iv_a, iv_b, iv_c]
                check(all(lo <= t <= hi for t, (lo, hi) in enumerate(ivs)), "use uncovered")
                live = [sum(1 for lo, hi in ivs if lo <= t <= hi) for t in range(3)]
                peak = max(live)
                area = sum(live)
                check(len(set(trace + reserved)) == static_support, "static support changed")
                schedules += 1
                min_peak, max_peak = min(min_peak, peak), max(max_peak, peak)
                min_area, max_area = min(min_area, area), max(max_area, area)
    check(schedules == 36 and static_support == 5 and (min_peak, max_peak) == (1, 3) and (min_area, max_area) == (3, 9),
          "interval totals mismatch")
    return {
        "status": "PASS",
        "schedulesChecked": schedules,
        "staticSupport": static_support,
        "traceLength": len(trace),
        "temporaryLivePeakRange": [min_peak, max_peak],
        "temporaryDiscreteAreaRange": [min_area, max_area],
        "totalWithReservedPeakRange": [min_peak + len(reserved), max_peak + len(reserved)],
        "totalWithReservedAreaRange": [min_area + len(reserved) * 3, max_area + len(reserved) * 3],
    }


def nc04_toy_cost_invariance_and_synthesis() -> dict:
    """Toy ShorECDLP cost model invariance under unpriced axes and rotation synthesis."""
    # Base circuit: one CCX(0,1,2) -> Q=3, tModel=7, Q*T=21, M=0, slots=1
    base = {"Q": 3, "tModel": 7, "M": 0, "slots": 1, "toffoli": 1, "nonClifford": 1}
    inflated = {
        "Q": 3,
        "tModel": 7,
        "M": 7_900_000_000,
        "slots": 1 + 1_000_000_000_000,
        "toffoli": 1,
        "nonClifford": 1,
    }
    check(base["Q"] * base["tModel"] == inflated["Q"] * inflated["tModel"] == 21, "Q*T invariance failed")
    check(7 * inflated["toffoli"] <= inflated["tModel"], "toffoli bound failed")
    check(inflated["nonClifford"] <= inflated["slots"], "nonClifford bound failed")

    # Rotation synthesis blindness: 100,000 P(k=3) vs 100,000 P(k=26) on wire 0 + base CCX(0,1,2)
    n_rot = 100_000
    synth_factor = 50
    t_model_common = 7 + n_rot
    qt_common = 3 * t_model_common
    synth_k3 = 7 + n_rot * 1
    synth_k26 = 7 + n_rot * synth_factor
    check(synth_k26 - synth_k3 == n_rot * (synth_factor - 1), "synthesis delta formula failed")

    return {
        "status": "PASS",
        "unpricedInflationControl": {
            "fixedQ": 3,
            "fixedTModel": 7,
            "fixedQT": 21,
            "measurementsDelta": inflated["M"] - base["M"],
            "cliffordSlotsDelta": inflated["slots"] - base["slots"],
        },
        "rotationSynthesisBlindnessControl": {
            "nPhaseGates": n_rot,
            "synthTPerHighK": synth_factor,
            "fixedQ": 3,
            "fixedTModel": t_model_common,
            "fixedQT": qt_common,
            "synthTCostK3": synth_k3,
            "synthTCostK26": synth_k26,
            "unmodelledSynthesisDelta": synth_k26 - synth_k3,
        },
    }


def nc05_fixed_input_d1_vs_unknown_d2() -> dict:
    """Verify D=1 vacuous capacity cap vs D>=2 nontrivial lower bound & finite rank-1 obstruction."""
    caps = {}
    for D in (1, 2, 3, 4, 7, 8, 16, 256):
        caps[str(D)] = [str(Fraction(min(D, 1 << m), D)) for m in range(9)]
    check(caps["1"][0] == "1", "D=1 m=0 must already saturate capacity 1")
    for D in (2, 3, 4, 7, 8, 16, 256):
        check(Fraction(caps[str(D)][0]) < 1, f"D={D} m=0 must be strictly < 1")

    # Finite exhaustive check over {-2..2}^4 that B (2x1) * A (1x2) != I_2
    checked_factorizations = 0
    for b0, b1, a0, a1 in itertools.product(range(-2, 3), repeat=4):
        checked_factorizations += 1
        is_id2 = (b0 * a0 == 1) and (b0 * a1 == 0) and (b1 * a0 == 0) and (b1 * a1 == 1)
        check(not is_id2, "rank-1 matrix cannot equal I_2")
    check(checked_factorizations == 625, "expected 5^4 factorizations")
    return {
        "status": "PASS",
        "d1ZeroQubitCapacity": caps["1"][0],
        "d2ZeroQubitCapacity": caps["2"][0],
        "d2OneQubitCapacity": caps["2"][1],
        "rank1FactorizationsRejectedForI2": checked_factorizations,
        "capacitiesChecked": caps,
    }


def nc06_shorecdlp_frontier_and_mam() -> dict:
    """Verify ShorECDLP exact arithmetic, 5D Pareto incomparability, budget48 flip, and MAM-01/02 controls."""
    order = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141
    budget48 = 1 << 48
    budget55 = 56 * ((1 << 49) + 2)
    per_trial_208 = 2 * (order // (1 << 208) + 2)
    per_trial_207 = 2 * (order // (1 << 207) + 2)
    cand_stream = 56 * per_trial_208
    cand_record = 28 * per_trial_207

    check(cand_stream == budget55, "56-trial 256/208 wrappedShift must equal budget55")
    check(cand_record == budget55 - 56, "28-trial 256/207 wrappedShift must be budget55 - 56")
    check(cand_record <= budget55 and cand_record > budget48, "budget55 vs budget48 flip failed")

    naive = (206624, 8918039383771648, 5385536, 26, 512)
    record = (1323, 137608573, 7900000000, cand_record, 983040)
    stream = (854, 800005504760, 47471340504, cand_stream, 983040)

    check(naive[0] * naive[1] == 1842680969632432996352, "Naive Q*T mismatch")
    check(record[0] * record[1] == 182056142079, "Record Q*T mismatch")
    check(stream[0] * stream[1] == 683204701065040, "Streaming ref Q*T mismatch")
    check(record[1] // 7 == 19658367, "Record derived Toffoli mismatch")

    def dominates(x: tuple[int, ...], y: tuple[int, ...]) -> bool:
        return all(a <= b for a, b in zip(x, y)) and any(a < b for a, b in zip(x, y))

    check(not dominates(naive, record) and not dominates(record, naive), "5D Pareto incomparability failed")
    check(not dominates(stream[:2], record[:2]) and not dominates(record[:2], stream[:2]),
          "2D Streaming vs Record Pareto incomparability failed")

    # Cross-check RESOURCE_LEDGER.json exact values
    ledger = json.loads(RESOURCE_LEDGER.read_text(encoding="utf-8"))
    rec_m = ledger["publishedEntries"]["recordEntrant7d85a52"]["certifiedMetrics"]
    naive_m = ledger["publishedEntries"]["naiveBaseline"]["certifiedMetrics"]
    check(rec_m["qtScoreExact"] == "182056142079", "ledger record qtScoreExact mismatch")
    check(rec_m["candidateChecksBound"] == cand_record, "ledger record candidateChecksBound mismatch")
    check(naive_m["qtScoreExact"] == "1842680969632432996352", "ledger naive qtScoreExact mismatch")

    # MAM-01 rational compensation vs hard-floor control
    x_mam = [Fraction(95, 100)] * 4 + [Fraction(2, 100)]
    y_mam = [Fraction(72, 100)] * 5
    floor = Fraction(40, 100)
    mean_x = sum(x_mam) / 5
    mean_y = sum(y_mam) / 5
    check(mean_x == Fraction(764, 1000) and mean_y == Fraction(720, 1000) and mean_x > mean_y, "MAM-01 mean failed")
    check(min(x_mam) < floor <= min(y_mam), "MAM-01 hard-floor flip failed")

    # MAM-02 local vs global Pareto witness (U, R, -C)
    A = (Fraction(7, 10), Fraction(9, 10), Fraction(-4))
    B = (Fraction(8, 10), Fraction(7, 10), Fraction(-3))
    D = (Fraction(9, 10), Fraction(9, 10), Fraction(-3))

    def dom_up(u: tuple[Fraction, ...], v: tuple[Fraction, ...]) -> bool:
        return all(a >= b for a, b in zip(u, v)) and any(a > b for a, b in zip(u, v))

    check(not dom_up(B, A) and dom_up(D, A) and dom_up(D, B), "MAM-02 witness failed")

    return {
        "status": "PASS",
        "secp256k1OrderHex": hex(order),
        "budget48": budget48,
        "budget55": budget55,
        "recordCandidateChecks": cand_record,
        "recordSlackBelowBudget55": budget55 - cand_record,
        "naiveQTExact": str(naive[0] * naive[1]),
        "recordQTExact": str(record[0] * record[1]),
        "streamingRefQTExact": str(stream[0] * stream[1]),
        "naiveVsRecord5DPareto": "INCOMPARABLE",
        "streamingVsRecord2DQT": "INCOMPARABLE",
        "admissibleUnderBudget55": ["naive", "record"],
        "admissibleUnderBudget48": ["naive"],
        "mam01CompensationControl": {
            "meanX": str(mean_x),
            "meanY": str(mean_y),
            "floor": str(floor),
            "xAdmissible": False,
            "yAdmissible": True,
        },
        "mam02LocalVsGlobalControl": {
            "B_dominates_A": False,
            "D_dominates_A": True,
            "D_dominates_B": True,
        },
    }


def nc07_verifier_ceiling_hard_feasibility() -> dict:
    """Verify MAM-01 hard feasibility gate for 120-min (7200 s) CI timeout and runner RAM."""
    max_sec = 7200
    max_ram_mib = 65536
    profiles = [
        {"id": "admitted_baseline", "qt": 182056142079, "sec": 3600, "ramMiB": 24576, "expected": True},
        {"id": "timeout_breach_lower_qt", "qt": 182056140756, "sec": 7201, "ramMiB": 24576, "expected": False},
        {"id": "oom_breach_lower_qt", "qt": 180000000000, "sec": 2400, "ramMiB": 70000, "expected": False},
        {"id": "exact_boundary_feasible", "qt": 182056142079, "sec": 7200, "ramMiB": 65536, "expected": True},
    ]
    results = []
    for p in profiles:
        admitted = (p["sec"] <= max_sec) and (p["ramMiB"] <= max_ram_mib)
        check(admitted == p["expected"], f"feasibility mismatch for {p['id']}")
        results.append({"id": p["id"], "qt": p["qt"], "admitted": admitted})
    return {
        "status": "PASS",
        "wallClockCeilingSeconds": max_sec,
        "runnerRamCeilingMiB": max_ram_mib,
        "profiles": results,
    }


def nc08_source_pins_and_ecdsafail07_guard() -> dict:
    """Verify frozen pin integrity and that ECDSAFAIL-07 is marked UNQUALIFIED."""
    pins = json.loads(SOURCE_PINS.read_text(encoding="utf-8"))
    ledger = json.loads(RESOURCE_LEDGER.read_text(encoding="utf-8"))
    matrix_text = TRANSFER_MATRIX.read_text(encoding="utf-8")

    check(pins["shorEcdlpUpstream"]["commit"] == "7d85a524c6054b1f89f8dcff41a95cfce51cd339",
          "upstream commit pin mismatch")
    check(pins["evalMath"]["commit"] == "dc5a0d28b731c2d25cfff02d5b08ec0062767577",
          "EvalMath commit pin mismatch")
    check(pins["priorHybridNotebook"]["ECDSAFAIL-07"]["commit"] == "fefcfbd38cdd31b2121cbf654385f0ff9ad76ea5",
          "ECDSAFAIL-07 pin mismatch")
    check("| **TM-09** | **ECDSAFAIL-07**" in matrix_text and "| **UNQUALIFIED** |" in matrix_text,
          "ECDSAFAIL-07 must be explicitly marked UNQUALIFIED in TRANSFER_MATRIX.md")
    check(any("ECDSAFAIL-07" in c and "failed CI" in c for c in ledger["claimsThatCannotFollowFromPublicCertificate"]),
          "RESOURCE_LEDGER.json must explicitly guard against promoting ECDSAFAIL-07")

    return {
        "status": "PASS",
        "pinnedUpstreamFilesHashed": len(pins["shorEcdlpUpstream"]["files"]),
        "pinnedPriorNotebookStudies": sorted(pins["priorHybridNotebook"].keys()),
        "ecdsafail07GuardedUnqualified": True,
    }


def main() -> None:
    write_mode = "--write" in sys.argv[1:]
    skip_lean = "--skip-lean" in sys.argv[1:]
    for arg in sys.argv[1:]:
        if arg not in ("--write", "--skip-lean"):
            raise SystemExit("usage: python3 replay.py [--write] [--skip-lean]")

    t0 = time.perf_counter()
    c0 = time.process_time()

    controls = {
        "NC-01_rank_one_and_phase_controls": nc01_rank_one_and_phase_controls(),
        "NC-02_signed_witness_multiplicity": nc02_signed_witness_multiplicity(),
        "NC-03_static_support_vs_intervals": nc03_static_support_vs_intervals(),
        "NC-04_toy_cost_invariance_and_synthesis": nc04_toy_cost_invariance_and_synthesis(),
        "NC-05_fixed_input_d1_vs_unknown_d2": nc05_fixed_input_d1_vs_unknown_d2(),
        "NC-06_shorecdlp_frontier_and_mam": nc06_shorecdlp_frontier_and_mam(),
        "NC-07_verifier_ceiling_hard_feasibility": nc07_verifier_ceiling_hard_feasibility(),
        "NC-08_source_pins_and_ecdsafail07_guard": nc08_source_pins_and_ecdsafail07_guard(),
    }

    py_wall_ms = round((time.perf_counter() - t0) * 1000.0, 3)
    py_cpu_s = round(time.process_time() - c0, 6)
    py_rss_mib = self_rss_mib()

    lean_summary: dict
    lean_telem: dict | None = None
    if not skip_lean:
        cmd = [sys.executable, str(HERE / "formal_audit.py")] + (["--write"] if write_mode else [])
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            raise SystemExit(f"formal_audit.py failed:\n{res.stdout}\n{res.stderr}")
        lean_out = json.loads(res.stdout)
        check(lean_out["status"] == "HN_SHOR_CERT_01_LEAN_PASS", "Lean audit did not pass")
        check(lean_out["sorryCount"] == 0 and lean_out["warningCount"] == 0, "Lean hygiene failed")
        check(lean_out["leancheckerReplayPassed"] is True, "leanchecker replay failed")
        if not write_mode and LEAN_RECEIPT.exists():
            expected_lean = json.loads(LEAN_RECEIPT.read_text(encoding="utf-8"))
            check(lean_out == expected_lean, "lean_receipt.json drift detected")
        lean_summary = {
            "status": lean_out["status"],
            "compilerVersion": lean_out["compiler"]["version"],
            "sourceSha256": lean_out["sourceSha256"],
            "theoremCount": lean_out["theoremCount"],
            "axiomsUsed": lean_out["axiomsUsed"],
            "leancheckerReplayPassed": lean_out["leancheckerReplayPassed"],
            "sorryCount": lean_out["sorryCount"],
            "warningCount": lean_out["warningCount"],
        }
        if LEAN_TELEMETRY.exists():
            lean_telem = json.loads(LEAN_TELEMETRY.read_text(encoding="utf-8"))
    else:
        lean_saved = json.loads(LEAN_RECEIPT.read_text(encoding="utf-8"))
        lean_summary = {
            "status": "SKIPPED_USING_SAVED_RECEIPT",
            "savedSourceSha256": lean_saved["sourceSha256"],
            "savedTheoremCount": lean_saved["theoremCount"],
        }

    receipt = {
        "study": "HN-SHOR-CERT-01",
        "status": "HN_SHOR_CERT_01_REPLAY_PASS",
        "controlsPassed": len(controls),
        "controlsTotal": len(controls),
        "controls": controls,
        "leanVerification": lean_summary,
        "artifactDigests": {
            "SOURCE_PINS.json": hashlib.sha256(SOURCE_PINS.read_bytes()).hexdigest(),
            "RESOURCE_LEDGER.json": hashlib.sha256(RESOURCE_LEDGER.read_bytes()).hexdigest(),
            "TRANSFER_MATRIX.md": hashlib.sha256(TRANSFER_MATRIX.read_bytes()).hexdigest(),
        },
        "scopeBoundaries": {
            "frozenJudgeModified": False,
            "assumptionsWeakened": False,
            "realKeysAttacked": False,
            "challengeSubmitted": False,
            "paidComputeUsed": False,
        },
    }

    telemetry = {
        "study": "HN-SHOR-CERT-01",
        "platform": {
            "system": platform.system(),
            "machine": platform.machine(),
            "python": platform.python_version(),
            "cpuCount": os.cpu_count(),
        },
        "pythonNegativeControls": {
            "wallMs": py_wall_ms,
            "cpuProcessSec": py_cpu_s,
            "peakRssMiB": py_rss_mib,
        },
        "leanFormalAudit": lean_telem,
    }

    rendered = json.dumps(receipt, indent=2) + "\n"
    if write_mode:
        REPLAY_RECEIPT.write_text(rendered, encoding="utf-8", newline="\n")
        TELEMETRY_RECEIPT.write_text(json.dumps(telemetry, indent=2) + "\n", encoding="utf-8", newline="\n")
    else:
        if not REPLAY_RECEIPT.exists():
            raise SystemExit("Missing replay_receipt.json; run with --write first")
        expected = REPLAY_RECEIPT.read_text(encoding="utf-8")
        if rendered != expected:
            raise SystemExit("Deterministic replay_receipt.json mismatch!")
    print(rendered, end="")


if __name__ == "__main__":
    main()
