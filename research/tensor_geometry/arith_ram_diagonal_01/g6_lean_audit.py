"""Gate G6 audit: Lean 4.35.0 formal companion, theorem statement audit, and axiom check."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from typing import List, Optional

ROOT = Path(__file__).resolve().parent
LEAN_FILE = ROOT / "DiagonalCompanion.lean"
AXIOMS_FILE = ROOT / "AXIOMS.txt"
RECEIPT_PATH = ROOT / "receipts" / "g6_lean_audit.json"

PINNED_LEAN_VERSION = "4.35.0"
PINNED_LEAN_COMMIT = "eb6cafb7290e8bd5f2937522d8d804f58f02bafc"
ALLOWED_AXIOMS = {"propext", "Quot.sound", "Classical.choice"}
FORBIDDEN_TOKENS = re.compile(r"\b(sorry|admit|axiom|unsafe|native_decide|implemented_by|extern)\b")

THEOREM_AUDIT_MAP = {
    "chron_implies_addrChain": ("G1/G6", "Chronological consistency implies per-address chain consistency"),
    "addrChains_imply_chron": ("G1/G6", "Per-address chain consistency implies chronological consistency"),
    "chron_iff_all_addr_chains": ("G1/G6", "Exact iff equivalence: chronological vs all address chains"),
    "sorted_filter_eq_of_strict_time": ("G1/G6", "Any (addr,time)-sorted permutation preserves per-address time order"),
    "chron_iff_sorted_addr_chains": ("G1/G6", "Full sorted-trace memory consistency theorem (Sec 9 L2740-2756)"),
    "readonly_preserved": ("G1/G4/G6", "Read-only memory region [0, roEnd) is invariant across consistent traces"),
    "first_access_tamper_rejected": ("G1/G6", "Mutating initial-value read at head breaks chronological consistency"),
    "signedSum_append": ("G2/G6", "Additivity of integer signed sum over list concatenation"),
    "signedSum_perm": ("G2/G6", "Permutation invariance of finite integer signed sum"),
    "signedSum_map": ("G2/G6", "Reindexing lemma for finite integer signed sums"),
    "signedSum_bijection": ("G1/G2/G6", "Exact witness bijection preserves signed integer sum (Sec 9 L2627-2630)"),
    "signedSum_unconstrained_aux_doubles": ("G2/G6", "Unconstrained auxiliary bit exactly doubles signed sum"),
    "signedSum_pinned_aux_restores": ("G2/G6", "Pinning auxiliary bit to false restores exact signed sum"),
    "signedSum_asymmetric_aux_breaks_cancel": ("G2/G6", "Asymmetric aux bit turns canceling (+1,-1)=0 into 1"),
    "initRowsMatch_iff_eq": ("G4/G6", "Initializer row checker accepts iff rows equal exact indexed code copy"),
    "initRowsMatch_self_accepts": ("G4/G6", "Read-only self-initializer copy always passes (Sec 15 L5480-5495)"),
    "initRowsMatch_substitution_rejects": ("G4/G6", "Any single-word code substitution is rejected by initializer checker"),
    "selector_identity_exact": ("G4/G6", "Exact selector identity Z(u) - F(u) = I (Sec 15 L5510-5514)"),
    "descriptor_multiplicity_additive": ("G4/G6", "Descriptor concatenation adds entries without deduplication"),
    "repeated_descriptor_pair_preserved": ("G4/G6", "Repeated identical-pin descriptor pairs contribute 2*w (Sec 15 L5310)"),
    "two_copy_message_unique": ("G4/G6", "Valid zero-padded two-copy message has unique equal copies (Sec 15 L5500)"),
    "two_error_combine_exact": ("G5/G6", "Combining Z-Zhat=C+G1+L1, F-Zhat=G2+L2, Z=I+F yields I-C=(G1-G2)+(L1-L2)"),
    "low_first_divisibility_survival": ("G5/G6", "High divisibility survives denominator clearing when z + b <= cH"),
    "elementary_diagonal_contradiction": ("G5/G6", "Lower bound 2E-loss and upper bound 2E-gap with loss<gap yield False"),
    "explicit_section15_numeric_margin": ("G5/G6", "Concrete Section 15 margin at E=65536, h=16, d*=1/100 yields False"),
    "multiplicity_two_escapes_isolation": ("G5/G6", "Formal counterexample: Z=I+2F lets C=Z-Zhat=0 != I escape isolation"),
}


def find_lean_executable() -> Optional[str]:
    env_lean = os.getenv("LEAN")
    if env_lean and Path(env_lean).exists():
        return env_lean
    pinned = Path.home() / ".elan" / "toolchains" / f"leanprover--lean4---v{PINNED_LEAN_VERSION}" / "bin" / (
        "lean.exe" if os.name == "nt" else "lean"
    )
    if pinned.exists():
        return str(pinned)
    return shutil.which("lean")


def parse_axiom_line(line: str, expected_name: str) -> List[str]:
    prefix_none = f"'ArithRamDiagonal.{expected_name}' does not depend on any axioms"
    if line == prefix_none:
        return []
    prefix = f"'ArithRamDiagonal.{expected_name}' depends on axioms: ["
    if not (line.startswith(prefix) and line.endswith("]")):
        raise ValueError(f"Malformed axiom line for {expected_name}: {line!r}")
    inner = line[len(prefix):-1].strip()
    axioms = [a.strip() for a in inner.split(",") if a.strip()]
    unexpected = set(axioms) - ALLOWED_AXIOMS
    if unexpected:
        raise ValueError(f"Unexpected axioms for {expected_name}: {unexpected}")
    return axioms


def run_g6_audit(run_lean: bool = True, write_axioms: bool = False) -> dict:
    source = LEAN_FILE.read_text("utf-8")
    bad = FORBIDDEN_TOKENS.search(source)
    if bad:
        raise ValueError(f"Forbidden Lean escape token found in {LEAN_FILE.name}: {bad.group(0)!r}")

    # Collect all public theorem declarations (excluding `private theorem`)
    public_theorems = re.findall(r"^theorem (\w+)", source, re.M)
    if len(public_theorems) != len(THEOREM_AUDIT_MAP):
        raise ValueError(
            f"Theorem count mismatch: {len(public_theorems)} in Lean vs {len(THEOREM_AUDIT_MAP)} in audit map"
        )
    if set(public_theorems) != set(THEOREM_AUDIT_MAP.keys()):
        raise ValueError(
            f"Theorem set mismatch: diff={set(public_theorems) ^ set(THEOREM_AUDIT_MAP.keys())}"
        )

    # Check every public theorem has a matching `#print axioms` directive
    printed_cmds = re.findall(r"^#print axioms ArithRamDiagonal\.(\w+)", source, re.M)
    if printed_cmds != public_theorems:
        raise ValueError("Mismatch between public theorems and #print axioms order")

    lean_version_str = None
    kernel_verified = False

    if run_lean:
        exe = find_lean_executable()
        if not exe:
            raise FileNotFoundError("Lean 4.35.0 executable not found (set LEAN env var)")
        lean_version_str = subprocess.check_output([exe, "--version"], text=True).strip()
        if PINNED_LEAN_VERSION not in lean_version_str or PINNED_LEAN_COMMIT not in lean_version_str:
            raise ValueError(
                f"Lean version/commit mismatch: got {lean_version_str!r}, "
                f"expected {PINNED_LEAN_VERSION} ({PINNED_LEAN_COMMIT})"
            )
        proc = subprocess.run(
            [exe, "-j1", "-M", "2400", str(LEAN_FILE.name)],
            cwd=ROOT,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            encoding="utf-8",
        )
        if proc.returncode != 0:
            raise RuntimeError(f"Lean compilation failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}")
        if proc.stderr.strip():
            raise RuntimeError(f"Unexpected Lean stderr warnings/errors:\n{proc.stderr}")
        out_lines = proc.stdout.splitlines()
        if write_axioms:
            AXIOMS_FILE.write_bytes(("\n".join(out_lines) + "\n").encode("utf-8"))
        recorded_lines = AXIOMS_FILE.read_text("utf-8").splitlines()
        if out_lines != recorded_lines:
            raise ValueError("Live Lean axiom output differs from recorded AXIOMS.txt")
        kernel_verified = True
    else:
        recorded_lines = AXIOMS_FILE.read_text("utf-8").splitlines()

    if len(recorded_lines) != len(public_theorems):
        raise ValueError(f"AXIOMS.txt line count {len(recorded_lines)} != {len(public_theorems)}")

    audited_theorems = []
    all_used_axioms = set()
    for name, line in zip(public_theorems, recorded_lines):
        axs = parse_axiom_line(line, name)
        all_used_axioms.update(axs)
        gate_tag, summary = THEOREM_AUDIT_MAP[name]
        audited_theorems.append({
            "name": f"ArithRamDiagonal.{name}",
            "gate": gate_tag,
            "summary": summary,
            "axioms": axs,
        })

    return {
        "gate": "G6",
        "status": "PASS",
        "compiler": {
            "lean_version": PINNED_LEAN_VERSION,
            "lean_commit": PINNED_LEAN_COMMIT,
            "mathlib": "none (self-contained Lean 4.35.0 Init core)",
            "flags": ["-j1", "-M", "2400"],
            "kernel_verified": kernel_verified,
        },
        "files": {
            "DiagonalCompanion.lean": hashlib.sha256(LEAN_FILE.read_bytes()).hexdigest(),
            "AXIOMS.txt": hashlib.sha256(AXIOMS_FILE.read_bytes()).hexdigest(),
        },
        "theorems_verified": len(audited_theorems),
        "distinct_axioms_used": sorted(all_used_axioms),
        "allowed_axioms": sorted(ALLOWED_AXIOMS),
        "no_sorry_or_escape_tokens": True,
        "scope_note": "Kernel-verified finite memory consistency, witness bijection/signed sum, aux-bit counterexamples, initializer copy, selector identity, two-error combination, and explicit-bound diagonal contradiction. Full CAT(0)/ultralimit geometry proof remains separate.",
        "theorems": audited_theorems,
    }


def main() -> None:
    write_receipt = "--write" in sys.argv
    run_lean = "--no-lean" not in sys.argv
    result = run_g6_audit(run_lean=run_lean, write_axioms=write_receipt)
    encoded = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode("utf-8")
    if write_receipt:
        RECEIPT_PATH.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT_PATH.write_bytes(encoded)
    print(
        f"G6 PASS: {result['theorems_verified']} Lean 4.35.0 theorems verified "
        f"(kernel_verified={result['compiler']['kernel_verified']}), "
        f"axioms used={result['distinct_axioms_used']}"
    )


if __name__ == "__main__":
    main()
