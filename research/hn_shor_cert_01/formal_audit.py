#!/usr/bin/env python3
"""Compile ShorCertTransfer.lean with Lean 4.34.1, run independent leanchecker
.olean kernel replay, verify all public theorem axioms against the standard
allowlist, and measure wall-clock time and peak RSS RAM.
"""
from __future__ import annotations

import ctypes
import hashlib
import json
import os
import platform
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "ShorCertTransfer.lean"
RECEIPT = HERE / "lean_receipt.json"
AXIOMS_TXT = HERE / "formal_axioms.txt"
TELEMETRY_JSON = HERE / "lean_telemetry.json"
REQUIRED_VERSION = "4.34.1"
ALLOWED_AXIOMS = {"propext", "Classical.choice", "Quot.sound"}

THEOREMS = [
    "HNSHOR01.Q.add_comm",
    "HNSHOR01.Q.add_assoc",
    "HNSHOR01.Q.zero_add",
    "HNSHOR01.Q.add_neg_cancel",
    "HNSHOR01.Q.mul_comm",
    "HNSHOR01.Q.mul_assoc",
    "HNSHOR01.Q.one_mul",
    "HNSHOR01.Q.left_distrib",
    "HNSHOR01.Q.mul_inv_cancel",
    "HNSHOR01.Q.one_ne_zero",
    "HNSHOR01.Q.le_refl",
    "HNSHOR01.Q.zero_le_mul_self",
    "HNSHOR01.Q.mul_self_eq_zero",
    "HNSHOR01.Q.add_nonneg",
    "HNSHOR01.Q.add_eq_zero_of_nonneg",
    "HNSHOR01.Q.mul_zero",
    "HNSHOR01.Q.zero_mul",
    "HNSHOR01.Q.neg_mul",
    "HNSHOR01.Q.mul_neg",
    "HNSHOR01.Q.neg_neg",
    "HNSHOR01.Q.right_distrib",
    "HNSHOR01.Q.add_zero",
    "HNSHOR01.Q.mul_one",
    "HNSHOR01.Q.neg_add",
    "HNSHOR01.Q.neg_zero",
    "HNSHOR01.QGauss.nsq_nonneg",
    "HNSHOR01.QGauss.nsq_eq_zero",
    "HNSHOR01.QGauss.conj_mul_self",
    "HNSHOR01.QGauss.mul_inv_cancel",
    "HNSHOR01.PosStarField.fAdd_zero",
    "HNSHOR01.PosStarField.fMul_one",
    "HNSHOR01.PosStarField.fRight_distrib",
    "HNSHOR01.PosStarField.fMul_zero",
    "HNSHOR01.PosStarField.fZero_mul",
    "HNSHOR01.PosStarField.fMul_neg",
    "HNSHOR01.PosStarField.fNeg_mul",
    "HNSHOR01.PosStarField.fNeg_add",
    "HNSHOR01.PosStarField.fNeg_zero",
    "HNSHOR01.PosStarField.fSub_eq_zero_iff",
    "HNSHOR01.PosStarField.rAdd_zero",
    "HNSHOR01.PosStarField.fMul_cancel_right",
    "HNSHOR01.PosStarField.sumF_congr",
    "HNSHOR01.PosStarField.sumR_congr",
    "HNSHOR01.PosStarField.sumF_add",
    "HNSHOR01.PosStarField.sumF_neg",
    "HNSHOR01.PosStarField.sumF_mul_left",
    "HNSHOR01.PosStarField.sumF_mul_right",
    "HNSHOR01.PosStarField.sumF_conj",
    "HNSHOR01.PosStarField.sumF_zero_const",
    "HNSHOR01.PosStarField.sumR_zero_const",
    "HNSHOR01.PosStarField.sumF_comm",
    "HNSHOR01.PosStarField.embed_sumR",
    "HNSHOR01.PosStarField.sumR_nonneg",
    "HNSHOR01.PosStarField.sumR_eq_zero_of_nonneg",
    "HNSHOR01.PosStarField.embed_vecNormSq",
    "HNSHOR01.PosStarField.vecNormSq_eq_zero_iff",
    "HNSHOR01.PosStarField.ip_conj_symm",
    "HNSHOR01.PosStarField.ip_sub_right",
    "HNSHOR01.PosStarField.ip_smul_right",
    "HNSHOR01.PosStarField.choi_quadForm",
    "HNSHOR01.PosStarField.rankOneChoi_quadForm",
    "HNSHOR01.PosStarField.choi_eq_rankOne_orth",
    "HNSHOR01.PosStarField.rankOne_choi_iff_collinear",
    "HNSHOR01.PosStarField.isometry_vecNormSq_ne_zero",
    "HNSHOR01.rankOne_choi_iff_collinear_QGauss",
    "HNSHOR01.rankOne_choi_iff_collinear_Q",
    "HNSHOR01.rankOne_choi_isometry_QGauss",
    "HNSHOR01.pyth_3_4_5",
    "HNSHOR01.vecId2_normSq_ne_zero",
    "HNSHOR01.counterexample_IZ_gram_and_tp",
    "HNSHOR01.counterexample_IZ_fails_channel_eq",
    "HNSHOR01.counterexample_InegI_channel_eq_not_strict",
    "HNSHOR01.counterexample_IiI_channel_eq_complex_phase",
    "HNSHOR01.int_equiprobable_counterexamples",
    "HNSHOR01.signedSum_dup",
    "HNSHOR01.length_dup",
    "HNSHOR01.signedSum_zero_hides_dup",
    "HNSHOR01.witness_symm_and_asymm_duplication",
    "HNSHOR01.staticSupport_invariant_of_intervals",
    "HNSHOR01.interval_peak_and_area_separated",
    "HNSHOR01.toy_toffoli_mul_seven_le_tModel",
    "HNSHOR01.toy_nonClifford_le_gateSlots",
    "HNSHOR01.qt_invariant_under_unpriced_inflation",
    "HNSHOR01.qt_blind_to_rotation_synthesis",
    "HNSHOR01.cap_one_vacuous",
    "HNSHOR01.cap_two_requires_one_qubit",
    "HNSHOR01.fixed_input_zero_memory_cut_achieves_one",
    "HNSHOR01.scalar_projection_nonidentifiable",
    "HNSHOR01.published_qt_scores_exact",
    "HNSHOR01.naive_record_pareto_incomparable",
    "HNSHOR01.budget48_flips_admissibility",
    "HNSHOR01.budget_dependent_winner_reversal",
    "HNSHOR01.verifier_ceiling_blocks_lower_qt",
]


def resolve_tool(tool_name: str) -> list[str]:
    env_key = f"HN_SHOR_{tool_name.upper()}_BIN"
    explicit = os.environ.get(env_key)
    if explicit:
        return [explicit]
    for candidate in (Path.home() / ".elan/bin/elan.exe", Path.home() / ".elan/bin/elan"):
        if candidate.exists():
            return [str(candidate), "run", f"leanprover/lean4:v{REQUIRED_VERSION}", tool_name]
    return [tool_name]


def strip_comments(source: str) -> str:
    out = []
    i = depth = 0
    while i < len(source):
        if source.startswith("/-", i):
            depth += 1
            out.append(" ")
            i += 2
        elif depth and source.startswith("-/", i):
            depth -= 1
            out.append(" ")
            i += 2
        elif depth:
            if source[i] == "\n":
                out.append("\n")
            i += 1
        elif source.startswith("--", i):
            end = source.find("\n", i)
            i = len(source) if end == -1 else end
        else:
            out.append(source[i])
            i += 1
    if depth:
        raise SystemExit("Unclosed block comment in Lean source")
    return "".join(out)


def check_source_hygiene(src_text: str) -> None:
    if "skipKernelTC" in src_text:
        raise SystemExit("Forbidden debug.skipKernelTC spelling found in source")
    clean = strip_comments(src_text)
    forbidden = [
        r"\bsorry\b",
        r"\badmit\b",
        r"\baxiom\b",
        r"\bunsafe\b",
        r"\bpartial\b",
        r"\bopaque\b",
        r"@\[implemented_by\b",
        r"@\[extern\b",
        r"@\[csimp\b",
    ]
    for pat in forbidden:
        m = re.search(pat, clean)
        if m:
            raise SystemExit(f"Forbidden token {m.group(0)!r} found in {SOURCE.name}")


def run_measured(cmd: list[str], env: dict[str, str] | None = None) -> tuple[int, str, str, dict]:
    """Run a child command while measuring wall time and peak RSS (KiB)."""
    t0 = time.perf_counter()
    peak_rss_bytes: int | None = None
    cpu_user_s: float | None = None
    cpu_sys_s: float | None = None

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

        class FILETIME(ctypes.Structure):
            _fields_ = [("dwLowDateTime", ctypes.c_uint32), ("dwHighDateTime", ctypes.c_uint32)]

        def ft_to_sec(ft: FILETIME) -> float:
            return ((ft.dwHighDateTime << 32) | ft.dwLowDateTime) * 1e-7

        psapi = ctypes.WinDLL("psapi")
        kernel32 = ctypes.WinDLL("kernel32")
        psapi.GetProcessMemoryInfo.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong]
        psapi.GetProcessMemoryInfo.restype = ctypes.c_int
        kernel32.GetProcessTimes.argtypes = [
            ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p
        ]
        kernel32.GetProcessTimes.restype = ctypes.c_int
        # Resolve real binary directly if running via elan wrapper so peak RSS measures lean/leanchecker itself
        actual_cmd = cmd
        if len(cmd) >= 4 and Path(cmd[0]).name.lower().startswith("elan") and cmd[1] == "run":
            toolchain_dir = cmd[2].replace("/", "--").replace(":", "---")
            exe_name = cmd[3] if cmd[3].endswith(".exe") else cmd[3] + ".exe"
            direct = Path.home() / ".elan" / "toolchains" / toolchain_dir / "bin" / exe_name
            if direct.exists():
                actual_cmd = [str(direct)] + cmd[4:]

        proc = subprocess.Popen(
            actual_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env
        )
        stdout, stderr = proc.communicate()
        rc = proc.returncode
        try:
            pmc = PROCESS_MEMORY_COUNTERS()
            pmc.cb = ctypes.sizeof(pmc)
            if psapi.GetProcessMemoryInfo(int(proc._handle), ctypes.byref(pmc), pmc.cb):
                peak_rss_bytes = int(pmc.PeakWorkingSetSize)
            c_ft, e_ft, k_ft, u_ft = FILETIME(), FILETIME(), FILETIME(), FILETIME()
            if kernel32.GetProcessTimes(
                int(proc._handle), ctypes.byref(c_ft), ctypes.byref(e_ft), ctypes.byref(k_ft), ctypes.byref(u_ft)
            ):
                cpu_user_s = round(ft_to_sec(u_ft), 6)
                cpu_sys_s = round(ft_to_sec(k_ft), 6)
        except Exception:
            pass
    else:
        import resource

        r_before = resource.getrusage(resource.RUSAGE_CHILDREN)
        res = subprocess.run(cmd, capture_output=True, text=True, env=env)
        r_after = resource.getrusage(resource.RUSAGE_CHILDREN)
        rc, stdout, stderr = res.returncode, res.stdout, res.stderr
        cpu_user_s = round(max(0.0, r_after.ru_utime - r_before.ru_utime), 6)
        cpu_sys_s = round(max(0.0, r_after.ru_stime - r_before.ru_stime), 6)
        # Linux ru_maxrss is KiB; macOS is bytes
        mult = 1 if sys.platform == "darwin" else 1024
        peak_rss_bytes = int(r_after.ru_maxrss * mult)

    wall_ms = round((time.perf_counter() - t0) * 1000.0, 3)
    metrics = {
        "wallMs": wall_ms,
        "cpuUserSec": cpu_user_s,
        "cpuSysSec": cpu_sys_s,
        "peakRssMiB": round(peak_rss_bytes / (1024 * 1024), 3) if peak_rss_bytes is not None else None,
    }
    return rc, stdout, stderr, metrics


def audit() -> tuple[dict, str, dict]:
    lean_cmd = resolve_tool("lean")
    checker_cmd = resolve_tool("leanchecker")

    ver_res = subprocess.run(lean_cmd + ["--version"], capture_output=True, text=True, check=True)
    ver = ver_res.stdout.strip()
    m_ver = re.search(r"version\s+([0-9.]+)", ver)
    m_com = re.search(r"commit\s+([0-9a-f]+)", ver)
    if not m_ver or m_ver.group(1) != REQUIRED_VERSION:
        raise SystemExit(f"Expected Lean {REQUIRED_VERSION}, got: {ver}")

    raw = SOURCE.read_bytes()
    if b"\r\n" in raw:
        raw = raw.replace(b"\r\n", b"\n")
        SOURCE.write_bytes(raw)
    src_text = raw.decode("utf-8")
    check_source_hygiene(src_text)

    with tempfile.TemporaryDirectory(prefix="hn-shor-cert-01-") as td:
        td_path = Path(td)
        olean = td_path / "ShorCertTransfer.olean"

        # 1. Clean compilation to .olean with zero warnings
        rc1, out1, err1, m_compile = run_measured(
            lean_cmd + ["-R", str(HERE), "-o", str(olean), str(SOURCE)]
        )
        if rc1 != 0:
            raise SystemExit(f"Lean compilation failed:\n{out1}\n{err1}")
        if out1.strip() or err1.strip():
            raise SystemExit(f"Lean emitted unexpected warnings/output:\nSTDOUT:\n{out1}\nSTDERR:\n{err1}")

        # 2. Independent kernel replay of the compiled .olean via leanchecker
        replay_env = os.environ.copy()
        prev_lp = replay_env.get("LEAN_PATH", "")
        replay_env["LEAN_PATH"] = str(td_path) + (os.pathsep + prev_lp if prev_lp else "")
        rc2, out2, err2, m_replay = run_measured(
            checker_cmd + ["--verbose", "ShorCertTransfer"], env=replay_env
        )
        if rc2 != 0:
            raise SystemExit(f"leanchecker replay failed:\n{out2}\n{err2}")
        replayed = [
            ln[len("replaying ") :].strip()
            for ln in out2.replace("\r\n", "\n").splitlines()
            if ln.startswith("replaying ")
        ]
        if "ShorCertTransfer" not in replayed:
            raise SystemExit(f"leanchecker did not report replaying ShorCertTransfer:\n{out2}")

        # 3. Exhaustive #print axioms audit against compiled .olean
        audit_lean = td_path / "AxiomAudit.lean"
        audit_code = "import ShorCertTransfer\n" + "\n".join(f"#print axioms {t}" for t in THEOREMS) + "\n"
        audit_lean.write_text(audit_code, encoding="utf-8", newline="\n")
        rc3, out3, err3, m_axioms = run_measured(lean_cmd + [str(audit_lean)], env=replay_env)
        if rc3 != 0:
            raise SystemExit(f"Axiom audit elaboration failed:\n{out3}\n{err3}")
        if err3.strip():
            raise SystemExit(f"Unexpected stderr during axiom audit:\n{err3}")
        lines = [ln.strip() for ln in out3.replace("\r\n", "\n").splitlines() if ln.strip()]

    if len(lines) != len(THEOREMS):
        raise SystemExit(f"Expected {len(THEOREMS)} axiom lines, got {len(lines)}:\n" + "\n".join(lines))

    parsed = []
    used: set[str] = set()
    for expected_name, line in zip(THEOREMS, lines):
        m_none = re.fullmatch(r"'([^']+)' does not depend on any axioms", line)
        m_some = re.fullmatch(r"'([^']+)' depends on axioms: \[([^\]]*)\]", line)
        if m_none:
            name, axs = m_none.group(1), []
        elif m_some:
            name = m_some.group(1)
            axs = sorted(a.strip() for a in m_some.group(2).split(",") if a.strip())
        else:
            raise SystemExit(f"Unexpected axiom line: {line}")
        if name != expected_name:
            raise SystemExit(f"Theorem order/name mismatch: expected {expected_name}, got {name}")
        bad_ax = set(axs) - ALLOWED_AXIOMS
        if bad_ax:
            raise SystemExit(f"Disallowed axiom(s) {sorted(bad_ax)} in {name}")
        used.update(axs)
        parsed.append({"name": name, "axioms": axs})

    receipt = {
        "status": "HN_SHOR_CERT_01_LEAN_PASS",
        "compiler": {
            "version": m_ver.group(1),
            "commit": m_com.group(1) if m_com else "",
        },
        "source": SOURCE.name,
        "sourceSha256": hashlib.sha256(raw).hexdigest(),
        "leancheckerReplayPassed": True,
        "leancheckerReplayedModules": replayed,
        "theoremCount": len(parsed),
        "axiomsAllowlist": sorted(ALLOWED_AXIOMS),
        "axiomsUsed": sorted(used),
        "sorryCount": 0,
        "warningCount": 0,
        "theorems": parsed,
        "scope": {
            "rankOneChoiCriterionAnyPosStarField": True,
            "rankOneChoiInstantiatedOnQAndQGauss": True,
            "exact2DSignRestorationAndBranchGramCounterexamples": True,
            "signedWitnessAndTranscriptMultiplicityObstructions": True,
            "staticSupportVsLivePeakAndAreaSeparation": True,
            "toyStraightLineAdaptiveCostInvarianceAndSynthesisBlindness": True,
            "fixedInputD1VsUnknownCodeD2MemoryCutObstruction": True,
            "mamNonidentifiability5DParetoIncomparabilityAndVerifierCeiling": True,
            "targetSpecificKeyRecoveryCircuitDeveloped": False,
            "shorEcdlpUpstreamEntrantReplayed": False,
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
        "leanVersion": m_ver.group(1),
        "compileOlean": m_compile,
        "leancheckerReplay": m_replay,
        "axiomAudit": m_axioms,
    }
    return receipt, "\n".join(lines) + "\n", telemetry


def main() -> None:
    receipt, axioms_text, telemetry = audit()
    if sys.argv[1:] == ["--write"]:
        RECEIPT.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8", newline="\n")
        AXIOMS_TXT.write_text(axioms_text, encoding="utf-8", newline="\n")
        TELEMETRY_JSON.write_text(json.dumps(telemetry, indent=2) + "\n", encoding="utf-8", newline="\n")
    elif sys.argv[1:]:
        raise SystemExit("usage: python3 formal_audit.py [--write]")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    main()
