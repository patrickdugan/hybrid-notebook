#!/usr/bin/env python3
"""Compile the CBS-20 mathematical core and audit every theorem's axioms.

Set CBS20_LEAN_BIN to the Lean executable; the default is `lean`.
The default command prints a deterministic receipt. --write also refreshes
formal-receipt.json and formal-axioms.txt in this directory.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys


EXPECTED_VERSION = "4.34.1"
EXPECTED_COMMIT = "5045d0056413266e57c625dcd7c365b10e377c52"
ALLOWED_AXIOMS = {"propext", "Classical.choice", "Quot.sound"}
EXPECTED_THEOREMS = (
    "wsum_congr",
    "wsum_mono",
    "wsum_eq_support",
    "wsum_permute",
    "wsum_merge",
    "wsum_scale",
    "expression_scale_exact",
    "memo_exact",
    "remember_sound",
    "bounded_remember_sound",
    "capacity_independent_result",
    "face_refines_refl",
    "face_refines_antisymm",
    "coupled_face_refines",
    "face_bellman_simulation",
    "face_unique",
    "matched_low_attains",
    "matched_high_attains",
    "reach_refines_refl",
    "reach_refines_antisymm",
    "coupled_reach_refines",
    "reach_bellman_simulation",
    "max_unique",
    "matched_max_attains",
    "coupling_mass_equal",
    "matched_face_action",
    "matched_reach_action",
    "terminal_face_boundary",
    "continuation_face_boundary",
    "terminal_reach_boundary",
    "continuation_reach_boundary",
    "coupled_face_simulation",
    "coupled_reach_simulation",
    "wsum_pushforward",
    "face_action_push",
    "reach_action_push",
    "face_rows_push",
    "reach_rows_push",
    "mutual_star_face_quotient",
    "mutual_star_reach_quotient",
    "policy_lift_composes",
    "composed_action_valid",
    "finite_witness_replay",
)


def check(condition: bool, message: str) -> None:
    if not condition:
        raise RuntimeError(message)


def run() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="refresh the committed formal receipts")
    args = parser.parse_args()
    directory = Path(__file__).resolve().parent
    source_path = directory / "CompositionalCompression.lean"
    source_bytes = source_path.read_bytes()
    source = source_bytes.decode("utf-8")
    declarations = tuple(re.findall(r"^theorem ([A-Za-z0-9_]+)", source, re.MULTILINE))
    check(declarations == EXPECTED_THEOREMS, "theorem declaration inventory differs from the pinned inventory")
    expected_names = tuple("CBS20." + name for name in EXPECTED_THEOREMS)
    printed = tuple(re.findall(r"^#print axioms (CBS20\.[A-Za-z0-9_]+)$", source, re.MULTILINE))
    check(printed == expected_names, "axiom-print inventory differs from the theorem inventory")
    check(not re.search(r"\b(?:sorry|admit|sorryAx)\b", source), "unfinished proof token in the Lean source")
    check(not re.search(r"^\s*(?:axiom|constant)\s", source, re.MULTILINE), "unregistered declaration in the Lean source")

    lean = os.environ.get("CBS20_LEAN_BIN", "lean")
    version_run = subprocess.run([lean, "--version"], cwd=directory, text=True, capture_output=True, timeout=30)
    check(version_run.returncode == 0, "Lean version check failed: " + version_run.stdout + version_run.stderr)
    version = re.search(r"version ([0-9.]+),", version_run.stdout)
    commit = re.search(r"commit ([0-9a-f]+),", version_run.stdout)
    check(version is not None and version.group(1) == EXPECTED_VERSION, "expected Lean " + EXPECTED_VERSION)
    check(commit is not None and commit.group(1) == EXPECTED_COMMIT, "Lean compiler commit differs from the pinned release")

    compiled = subprocess.run([lean, source_path.name], cwd=directory, text=True, capture_output=True, timeout=180)
    transcript = compiled.stdout + compiled.stderr
    check(compiled.returncode == 0, "Lean compilation failed:\n" + transcript)
    rows = []
    union = set()
    for line in transcript.splitlines():
        line = line.strip()
        if not line:
            continue
        has_axioms = re.fullmatch(r"'(CBS20\.[A-Za-z0-9_]+)' depends on axioms: \[(.*)\]", line)
        no_axioms = re.fullmatch(r"'(CBS20\.[A-Za-z0-9_]+)' does not depend on any axioms", line)
        check(has_axioms is not None or no_axioms is not None, "unexpected Lean diagnostic: " + line)
        name = (has_axioms or no_axioms).group(1)
        axioms = sorted(a.strip() for a in has_axioms.group(2).split(",") if a.strip()) if has_axioms else []
        check(set(axioms) <= ALLOWED_AXIOMS, name + " uses an unregistered axiom: " + repr(axioms))
        union.update(axioms)
        rows.append({"name": name, "axioms": axioms})
    check(tuple(row["name"] for row in rows) == expected_names, "compiled axiom inventory differs from the pinned theorem inventory")

    receipt = {
        "status": "CBS20_FORMAL_CORE_PASS",
        "compiler": {"version": EXPECTED_VERSION, "commit": EXPECTED_COMMIT},
        "source": source_path.name,
        "sourceSha256": hashlib.sha256(source_bytes).hexdigest(),
        "theoremCount": len(rows),
        "axiomsUsed": sorted(union),
        "theorems": rows,
        "scope": {
            "finiteIntegerScaledMathematics": True,
            "coupledBellmanInduction": True,
            "explicitRepresentativePushforward": True,
            "javascriptCheckerVerified": False,
            "rationalScalingBridgeMechanized": False,
            "concreteGraphArtifactsImportedIntoLean": False,
            "globalMemoryBound": False,
        },
    }
    rendered = json.dumps(receipt, indent=2) + "\n"
    if args.write:
        (directory / "formal-receipt.json").write_text(rendered)
        (directory / "formal-axioms.txt").write_text(transcript)
    sys.stdout.write(rendered)


if __name__ == "__main__":
    try:
        run()
    except (RuntimeError, OSError, subprocess.TimeoutExpired) as error:
        print("CBS20 formal audit failed: " + str(error), file=sys.stderr)
        raise SystemExit(1)
