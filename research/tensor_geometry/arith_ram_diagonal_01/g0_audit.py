"""Gate G0 audit: verify source pins, baseline preflight replay, and theorem ledger."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
PARENT = ROOT.parent / "arith_tensor_01"
RECEIPT_PATH = ROOT / "receipts" / "g0_source_ledger.json"


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def verify_preflight_bundle() -> dict:
    bundle_bytes = (ROOT / "BUNDLE.json").read_bytes()
    bundle_sha = sha256_bytes(bundle_bytes)
    expected_sha = (ROOT / "BUNDLE.sha256").read_text("utf-8").strip().split()[0].lower()
    if bundle_sha != expected_sha:
        raise ValueError(f"BUNDLE.json SHA-256 mismatch: {bundle_sha} != {expected_sha}")

    bundle = json.loads(bundle_bytes.decode("utf-8"))
    file_checks = {}
    for entry in bundle["files"]:
        name = entry["name"]
        content_bytes = entry["content"].encode("utf-8")
        digest = sha256_bytes(content_bytes)
        if digest != entry["sha256"]:
            raise ValueError(f"Bundle member {name} SHA-256 mismatch")
        file_checks[name] = digest

    # Verify preflight.js and PREFLIGHT.json on disk remain byte-identical to bundle
    for pinned in ("preflight.js", "PREFLIGHT.json"):
        disk_sha = sha256_file(ROOT / pinned)
        if disk_sha != file_checks[pinned]:
            raise ValueError(f"On-disk {pinned} drifted from preflight bundle")

    # Replay preflight.js using Node if available
    node_version = None
    replay_exact = False
    try:
        node_version = subprocess.check_output(["node", "--version"], text=True).strip()
        out = subprocess.check_output(["node", str(ROOT / "preflight.js")])
        ref = (ROOT / "PREFLIGHT.json").read_bytes()
        replay_exact = (out == ref)
        if not replay_exact:
            raise ValueError("Node replay of preflight.js did not match PREFLIGHT.json byte-for-byte")
    except FileNotFoundError:
        node_version = "NOT_ON_PATH"

    preflight_data = json.loads((ROOT / "PREFLIGHT.json").read_text("utf-8"))
    return {
        "bundle_sha256": bundle_sha,
        "bundle_members": file_checks,
        "node_version": node_version,
        "replay_byte_exact": replay_exact,
        "preflight_tests_passed": preflight_data["tests_passed"],
        "preflight_status": preflight_data["status"],
    }


def run_g0_audit(check_parent: bool = True) -> dict:
    sources = json.loads((ROOT / "SOURCES.json").read_text("utf-8"))

    # Verify pinned preparation files that must never drift
    prep_checks = {}
    for fname in ("preflight.js", "PREFLIGHT.json", "BUNDLE.json", "BUNDLE.sha256"):
        actual = sha256_file(ROOT / fname)
        expected = sources["preparation"]["sha256"][fname]
        if actual != expected:
            raise ValueError(f"Preparation file {fname} hash mismatch: {actual} != {expected}")
        prep_checks[fname] = actual

    parent_checks = {}
    if check_parent and PARENT.exists():
        for fname, expected in sources["parent_study"]["sha256"].items():
            actual = sha256_file(PARENT / fname)
            if actual != expected:
                raise ValueError(f"Parent file {fname} hash mismatch: {actual} != {expected}")
            parent_checks[fname] = actual

    # Verify ledger structural completeness
    theorems = sources["theorems"]
    ids = [t["id"] for t in theorems]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate theorem IDs in SOURCES.json")

    id_set = set(ids)
    # Every internal modular/thm dependency should either be in id_set or explicitly in spatial/external
    missing_internal = []
    for t in theorems:
        if t["lines"][0] >= t["lines"][1] and t["lines"][0] != t["lines"][1]:
            raise ValueError(f"Invalid line range for {t['id']}")
        for dep in t["depends_on"]:
            if dep.startswith(("modular:", "thm:", "cor:")) and dep not in id_set:
                missing_internal.append((t["id"], dep))
    if missing_internal:
        raise ValueError(f"Unresolved internal theorem dependencies: {missing_internal}")

    # Verify required sections 1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15 are all represented
    sections = sorted({int(t["section"]) for t in theorems})
    required_sections = [1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
    if sections != required_sections:
        raise ValueError(f"Section coverage mismatch: got {sections}, expected {required_sections}")

    # Verify LEDGER.md references key locators
    ledger_text = (ROOT / "LEDGER.md").read_text("utf-8")
    for key in (
        "0a77d073455e0aad605714aed0fc009598b633a6",
        "2c4c41bc28c6b9ea621a8ca587988cfff55c269c",
        "454c78cb02f90e80dd10cfa59c3e46ea16a5b818",
        "modular:cor:coordinate-barrier",
        "modular:thm:accelerate",
        "modular:lem:digits",
        "modular:sec:controller",
    ):
        if key not in ledger_text:
            raise ValueError(f"LEDGER.md missing required pin/locator: {key}")

    preflight_check = verify_preflight_bundle()

    return {
        "gate": "G0",
        "status": "PASS",
        "study": sources["study"],
        "manuscript_commit": sources["manuscript"]["commit"],
        "manuscript_tex_blob_sha1": sources["manuscript"]["tex_blob_sha1"],
        "manuscript_tex_sha256": sources["manuscript"]["tex_sha256"],
        "predecessor_pdf_blob_sha1": sources["predecessor"]["pdf_blob_sha1"],
        "predecessor_modules_pinned": len(sources["predecessor"]["modules"]),
        "theorems_mapped": len(theorems),
        "sections_covered": sections,
        "preparation_hashes_verified": prep_checks,
        "parent_study_verified": bool(parent_checks),
        "parent_files_verified": len(parent_checks),
        "preflight": preflight_check,
    }


def main() -> None:
    write_receipt = "--write" in sys.argv
    check_parent = "--no-parent" not in sys.argv
    result = run_g0_audit(check_parent=check_parent)
    encoded = (json.dumps(result, indent=2, sort_keys=True) + "\n").encode("utf-8")
    if write_receipt:
        RECEIPT_PATH.parent.mkdir(parents=True, exist_ok=True)
        RECEIPT_PATH.write_bytes(encoded)
    print(f"G0 PASS: {result['theorems_mapped']} theorems across sections {result['sections_covered']}, "
          f"{result['predecessor_modules_pinned']} predecessor modules pinned, "
          f"preflight replay_byte_exact={result['preflight']['replay_byte_exact']}")


if __name__ == "__main__":
    main()
