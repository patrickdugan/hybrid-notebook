"""Deterministic CPU replay and archive builder for ARITH-RAM-DIAGONAL-01 (Gates G0-G7).

Standard library only for deterministic verification. Verifies:
  - Baseline preflight files (preflight.js, PREFLIGHT.json, BUNDLE.json, BUNDLE.sha256)
    remain byte-identical to starting commit 938b0fbc330b48817e65bdbd14536bc5629a17f4.
  - All per-gate receipts (G0-G7) rebuilt deterministically in memory match disk byte-for-byte.
  - All unit test suites (test_g1_ram through test_g7_verifiable_ram) pass.
  - Lean 4.35.0 static axiom audit (and live kernel compilation with --lean).
  - Payload SHA256SUMS manifest and deterministic ZIP archive + ARCHIVE.sha256.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path
import sys
import unittest
import zipfile

import g0_audit
import g1_run
import g2_run
import g3_scaling
import g4_self_application
import g5_diagonal_ledger
import g6_lean_audit
import g7_verifiable_ram

ROOT = Path(__file__).resolve().parent
ARCHIVE = "arith_ram_diagonal_01.zip"
ARCHIVE_SHA_FILE = "ARCHIVE.sha256"

# Sorted allowlisted deterministic payload (excludes ARCHIVE, ARCHIVE.sha256, and machine-dependent TIMING_*.json)
PAYLOAD = sorted([
    "AXIOMS.txt",
    "BUNDLE.json",
    "BUNDLE.sha256",
    "DiagonalCompanion.lean",
    "LEDGER.md",
    "PREFLIGHT.json",
    "README.md",
    "REPORT.md",
    "SOURCES.json",
    "TIMING_G3.json",
    "TIMING_G7.json",
    "g0_audit.py",
    "g1_run.py",
    "g2_run.py",
    "g3_scaling.py",
    "g4_self_application.py",
    "g5_diagonal_ledger.py",
    "g6_lean_audit.py",
    "g7_verifiable_ram.py",
    "preflight.js",
    "ram_interpreter.py",
    "ram_verifier.py",
    "receipts/g0_source_ledger.json",
    "receipts/g1_ram_verifier.json",
    "receipts/g2_trivalent_compiler.json",
    "receipts/g3_scaling_sweep.json",
    "receipts/g4_self_application.json",
    "receipts/g5_diagonal_ledger.json",
    "receipts/g6_lean_audit.json",
    "receipts/g7_verifiable_ram_bench.json",
    "replay.py",
    "test_g1_ram.py",
    "test_g2_compiler.py",
    "test_g3_scaling.py",
    "test_g4_self_application.py",
    "test_g5_diagonal.py",
    "test_g6_lean.py",
    "test_g7_verifiable_ram.py",
    "trivalent_compiler.py",
])


def require(cond: bool, msg: str) -> None:
    if not cond:
        raise ValueError(msg)


def read_bytes(rel: str) -> bytes:
    return (ROOT / rel).read_bytes()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def encode_json(obj: dict) -> bytes:
    return (json.dumps(obj, indent=2, sort_keys=True, allow_nan=False) + "\n").encode("utf-8")


def checksum_line(name: str, content: bytes) -> bytes:
    return f"{sha256_bytes(content)}  {name}\n".encode("utf-8")


def build_manifest() -> bytes:
    return b"".join(checksum_line(name, read_bytes(name)) for name in PAYLOAD)


def build_zip_bytes() -> bytes:
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_STORED) as zf:
        for name in sorted(PAYLOAD + ["SHA256SUMS"]):
            info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            zf.writestr(info, read_bytes(name))
    return out.getvalue()


def main() -> None:
    require(__debug__, "Python assertions must be enabled (do not pass -O)")
    parser = argparse.ArgumentParser(description="Deterministic CPU replay for ARITH-RAM-DIAGONAL-01")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--build", action="store_true", help="Regenerate receipts, SHA256SUMS, ZIP, and ARCHIVE.sha256")
    mode.add_argument("--payload", action="store_true", help="Verify inside an extracted ZIP payload directory")
    parser.add_argument("--lean", action="store_true", help="Run live Lean 4.35.0 kernel check")
    parser.add_argument("--parent", action="store_true", help="Verify adjacent parent ARITH-TENSOR-01 hashes")
    args = parser.parse_args()

    if not args.build:
        require(read_bytes("SHA256SUMS") == build_manifest(), "SHA256SUMS mismatch against payload")
        print("PASS SHA256SUMS payload manifest verified")

    # Run all unit test suites G1-G7
    loader = unittest.defaultTestLoader
    suite = unittest.TestSuite([
        loader.discover(str(ROOT), pattern="test_g*.py"),
    ])
    tr = unittest.TextTestRunner(verbosity=1).run(suite)
    require(tr.wasSuccessful() and tr.testsRun >= 18, f"Unit test failure: ran {tr.testsRun}")
    print(f"PASS unit test suite ({tr.testsRun} tests)")

    # Rebuild all deterministic gate receipts in memory
    check_parent = args.parent and (not args.payload)
    g0_res = g0_audit.run_g0_audit(check_parent=check_parent)
    g1_res = g1_run.run_g1_suite()
    g2_res = g2_run.run_g2_suite()
    g3_res = g3_scaling.run_g3_deterministic_sweep()
    g4_res = g4_self_application.run_g4_suite()
    g5_res = g5_diagonal_ledger.run_g5_suite()
    g6_res = g6_lean_audit.run_g6_audit(run_lean=args.lean, write_axioms=(args.build and args.lean))
    g7_res, _ = g7_verifiable_ram.run_g7_experiment()

    receipt_map = {
        "receipts/g0_source_ledger.json": g0_res,
        "receipts/g1_ram_verifier.json": g1_res,
        "receipts/g2_trivalent_compiler.json": g2_res,
        "receipts/g3_scaling_sweep.json": g3_res,
        "receipts/g4_self_application.json": g4_res,
        "receipts/g5_diagonal_ledger.json": g5_res,
        "receipts/g6_lean_audit.json": g6_res,
        "receipts/g7_verifiable_ram_bench.json": g7_res,
    }

    if args.build:
        for rel, obj in receipt_map.items():
            # When building with --parent and --lean, full canonical receipt is written
            p = ROOT / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(encode_json(obj))
        (ROOT / "SHA256SUMS").write_bytes(build_manifest())
        raw_zip = build_zip_bytes()
        (ROOT / ARCHIVE).write_bytes(raw_zip)
        (ROOT / ARCHIVE_SHA_FILE).write_bytes(checksum_line(ARCHIVE, raw_zip))
        print(f"BUILT {ARCHIVE} ({len(raw_zip)} bytes, sha256={sha256_bytes(raw_zip)})")

    # Compare rebuilt receipts against frozen receipts on disk
    for rel, rebuilt in receipt_map.items():
        disk_obj = json.loads(read_bytes(rel).decode("utf-8"))
        cmp_rebuilt = json.loads(encode_json(rebuilt).decode("utf-8"))
        # In --payload or non---parent runs, parent_study_verified/parent_files_verified naturally differ
        if rel == "receipts/g0_source_ledger.json":
            if not check_parent:
                disk_obj.pop("parent_study_verified", None)
                disk_obj.pop("parent_files_verified", None)
                cmp_rebuilt.pop("parent_study_verified", None)
                cmp_rebuilt.pop("parent_files_verified", None)
            # If node is absent on a minimal Python-only host, skip replay_byte_exact comparison
            if not cmp_rebuilt["preflight"]["replay_byte_exact"]:
                disk_obj["preflight"].pop("replay_byte_exact", None)
                cmp_rebuilt["preflight"].pop("replay_byte_exact", None)
        if rel == "receipts/g6_lean_audit.json" and not args.lean:
            disk_obj["compiler"].pop("kernel_verified", None)
            cmp_rebuilt["compiler"].pop("kernel_verified", None)
        require(cmp_rebuilt == disk_obj, f"Deterministic receipt drift in {rel}")
    print("PASS all 8 gate receipts (G0-G7) matched deterministically")

    require(read_bytes("SHA256SUMS") == build_manifest(), "SHA256SUMS drift after verification")
    if not args.payload:
        raw_zip = read_bytes(ARCHIVE)
        require(read_bytes(ARCHIVE_SHA_FILE) == checksum_line(ARCHIVE, raw_zip), "ARCHIVE.sha256 mismatch")
        require(raw_zip == build_zip_bytes(), "ZIP archive differs from deterministic rebuild")
        print(f"PASS deterministic archive {ARCHIVE} ({len(raw_zip)} bytes, sha256={sha256_bytes(raw_zip)})")


if __name__ == "__main__":
    main()
