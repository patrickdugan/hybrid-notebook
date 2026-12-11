"""Reproduce source-derived scaling and compare deterministic receipts."""
from __future__ import annotations

import argparse
import hashlib
import importlib.metadata
import json
from pathlib import Path
import platform

from arithmetic_scaling import run_study
from resource_model import study, BASE_COMMIT

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def source_hashes():
    paths = list((ROOT / "research/tensor_geometry/tg04_qpeak").glob("*.py"))
    paths += [HERE / "sources.json"]
    return {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(paths)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--out", type=Path)
    group.add_argument("--verify", type=Path)
    args = parser.parse_args()
    target = args.out or args.verify
    arithmetic = run_study()
    model = study()
    validation = {
        "status": "PASS", "base_commit": BASE_COMMIT, "qpu_seconds": 0,
        "native_formula_comparisons": arithmetic["native_formula_comparisons"],
        "native_basis_checks": arithmetic["native_basis_checks"],
        "native_macro_profile_comparisons": arithmetic["native_macro_profile_comparisons"],
        "native_widths": arithmetic["native_widths"],
        "secp256k1_arithmetic_peak": arithmetic["secp256k1_arithmetic"]["peak_qubits"],
        "secp256k1_arithmetic_ccx": arithmetic["secp256k1_arithmetic"]["ccx"],
        "cryptographic_size_key_recovery_executed": False,
        "whole_oracle_depth_compiled": False,
        "fault_tolerant_implementation_compiled": False,
        "gate_recurrence_kind": "Exact source-loop formulas plus analytical macro composition",
        "external_source_kind": "Version-pinned paper resource inputs accepted conditionally",
        "source_sha256": source_hashes(),
    }
    outputs = {"arithmetic_scaling": arithmetic, "resource_model": model,
               "validation": validation}
    for name, value in outputs.items():
        path = target / f"{name}.json"
        if args.verify:
            if json.loads(path.read_text()) != value:
                raise AssertionError(f"Receipt mismatch: {name}")
        else:
            target.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(value, indent=2, sort_keys=True) + "\n")
    if args.out:
        (target / "environment.json").write_text(json.dumps({
            "python": platform.python_version(), "platform": platform.platform(),
            "libraries": {name: importlib.metadata.version(name) for name in ("numpy","matplotlib")},
            "threads": "OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1",
        }, indent=2, sort_keys=True) + "\n")
    print(json.dumps({"status": "PASS", "mode": "verify" if args.verify else "write",
                      "native_basis_checks": arithmetic["native_basis_checks"],
                      "secp256k1_arithmetic_peak": arithmetic["secp256k1_arithmetic"]["peak_qubits"],
                      "qpu_seconds": 0}, sort_keys=True))


if __name__ == "__main__":
    main()
