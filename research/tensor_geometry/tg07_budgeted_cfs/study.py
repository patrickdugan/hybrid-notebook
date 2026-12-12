"""CPU receipts for CFS macro selection under a hard live-qubit capacity.

The fixed study replays every padded scalar input at each frozen TGB-06 path's
capacity. The frontier study executes the new optimum schedules and every
previous TGB-05/TGB-06 frontier path at its original capacity.
"""
from __future__ import annotations

import argparse
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
import hashlib
import json
from pathlib import Path

from budgeted import compile_choices, fixed_row, mixed_policy, pipeline, prepare
from projective_phase import Curve


ROOT = Path(__file__).resolve().parent
TGB04 = ROOT.parent / "tg04_qpeak"
TGB05 = ROOT.parent / "tg05_clean_mac"
TGB06 = ROOT.parent / "tg06_seven_field"
BASELINE = "ec2013c1d8e8026cc686412d3e676856b0e8e820"
PARENT = "bd462f351c1a3aa63d4c457b92aec526c7f26b6e"
NATIVE = TGB04 / "results/native.json"
SUMMARY = TGB04 / "results/summary.json"
DISPLAY = Curve(11, 2, 4, (0, 2), 17)
DISPLAY_PEAK = 120
DISPLAY_FIXED_CCX = 1401800
DISPLAY_OPTIMIZED_CCX = 1354760
CALL_COLUMNS = ("choice", "inverse", "context", "live_qubits", "scratch_qubits", "actual_peak")


def require(ok, detail):
    if not ok:
        raise AssertionError(detail)


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def call_counts(c):
    return {f"{name}/{width}": count for (name, width), count in sorted(c.calls.items())}


def recorded_row(row):
    """Keep the path and costs; full compiled/native plans were compared first."""
    return {key: value for key, value in row.items() if key != "point_call_plan"}


def recorded_calls(certificate):
    """Store every observed dispatch in a compact, explicitly labelled table."""
    return {**{key: value for key, value in certificate.items() if key != "calls"},
            "call_columns": list(CALL_COLUMNS),
            "calls": [[call[key] for key in CALL_COLUMNS] for call in certificate["calls"]]}


@lru_cache(maxsize=None)
def previous_cases(version):
    path = {5: TGB05, 6: TGB06}[version] / "results/fixed.json"
    return {(case["q"], case["fixture_index"]): case
            for case in json.loads(path.read_bytes())["cases"]}


@lru_cache(maxsize=None)
def previous_frontiers(version):
    path = {5: TGB05, 6: TGB06}[version] / "results/frontier.json"
    return {case["q"]: case for case in json.loads(path.read_bytes())["examples"]}


def call_certificate(c, row, n):
    """Cross-check every observed dispatch against schedule and live allocation."""
    expected = []
    for stage, path, choices in (("compute", row["forward"], row["forward_choices"]),
                                 ("cleanup", row["cleanup"], row["cleanup_choices"])):
        require(len(path) == len(choices), (stage, "choice alignment"))
        for signed, choice in zip(path, choices, strict=True):
            if abs(signed) != 1:
                expected.append((choice, signed < 0, stage + f" step {abs(signed)}"))
    calls = c.macro_calls
    require(len(calls) == len(expected), (len(calls), len(expected), "macro call count"))
    require(len(row["point_call_plan"]) == len(calls), "compiled point-call plan count")
    for plan, call in zip(row["point_call_plan"], calls, strict=True):
        for key, value in plan.items():
            require(call[key] == value, (key, value, call[key], "point-call plan mismatch"))
    counts = Counter()
    for call, (choice, inverse, context) in zip(calls, expected, strict=True):
        require((call["choice"], call["inverse"], call["context"]) == (choice, inverse, context),
                (call, choice, inverse, context, "native dispatch mismatch"))
        require(choice in ("seven", "eight"), (choice, "unknown field schedule"))
        fields = 8 if choice == "eight" else 7
        scratch = (fields+5)*n+3
        require(call["cap"] == row["capacity"], (call, "capacity changed"))
        require(call["scratch_qubits"] == scratch
                and call["required_peak"] == call["live_qubits"]+scratch
                and call["actual_peak"] == call["required_peak"] <= call["cap"],
                (call, "incorrect point allocation bound"))
        cheapest = "eight" if call["live_qubits"]+13*n+3 <= call["cap"] else "seven"
        require(choice == cheapest, (call, "failed cheapest feasible selection"))
        counts[choice] += 1
    for choice in ("seven", "eight"):
        require(counts[choice] == row["choice_counts"].get(choice, 0),
                (counts, row["choice_counts"], "compiler/native choice counts"))
    require(c.peak == row["peak_qubits"] <= row["capacity"], "whole-oracle capacity")
    return {"point_calls": len(calls), "choice_counts": dict(sorted(counts.items())),
            "all_dispatches_match_schedule": True, "all_calls_fit_capacity": True,
            "all_calls_use_cheapest_feasible_macro": True, "calls": calls}


def trace_record(c, replay, row, certificate):
    layouts, events = [], []
    for event in c.peak_layouts:
        regs = event["registers"]
        if regs not in layouts:
            layouts.append(regs)
        events.append([event["context"], event["update"], layouts.index(regs)])
        fields = [reg for name, reg in regs if name.startswith("CFS temporary ")]
        require(len(fields) <= 8, "trace exceeds declared temporary portfolio")
        require(len({w for _, reg in regs for w in reg}) == event["peak"] == c.peak,
                "trace fails to account for every live wire")
    require(events and c.peak == len(c.values) == DISPLAY_PEAK, "missing peak allocations")
    return {"live_peak": c.peak, "capacity": row["capacity"], "gates": dict(c.gates),
            "compiled_point_call_plan": row["point_call_plan"], "macro_selection": certificate,
            "checkpoint_trace": replay["allocation_trace"], "layouts": layouts,
            "events_context_update_layout": events}


def check_reference(replay, original, priors, curve, public, kind):
    for key in ("binary_scalar_pairs", "phase_bits_sha256", "output_labels_sha256",
                "clean_ancillas_verified", "inputs_preserved", "retained_output_qubits"):
        require(replay[key] == original["native_replay"][key], (curve, public, kind, key))
    for version, prior in priors.items():
        require(replay["phase_bits_sha256"] == prior["phase_sha256"]
                and replay["output_labels_sha256"] == prior["labels_sha256"],
                (version, curve, public, kind, "frozen native hashes"))
    fourier = pipeline.fourier_from_replay(replay, curve, public, kind)
    denominator = curve.q**2 if kind.startswith("legendre") else curve.q
    require(abs(fourier["verified_recovery"] - (denominator-1)/denominator) <= 2e-12,
            "ideal decoder")
    return [denominator-1, denominator]


def verify_fixture(case):
    data = case["curve"]
    curve = Curve(**{**data, "generator": tuple(data["generator"])})
    public = tuple(case["public_key"])
    index = case["fixture_scalar_for_audit_only"]
    require(curve.multiply(index, curve.generator) == public, "fixture label")
    previous = {version: previous_cases(version)[(curve.q, index)] for version in (5, 6)}
    for version, prior in previous.items():
        require(tuple(prior["public"]) == public, (version, "previous fixture key"))
    display = curve == DISPLAY and index == 3
    results, traces = {}, {}
    prepared = prepare(curve, public)
    for kind in pipeline.KINDS:
        original = case["results"][kind]
        old = original["schedule"]
        priors = {version: prior["results"][kind] for version, prior in previous.items()}
        for version, prior in priors.items():
            for key in ("forward", "cleanup", "apex_mask"):
                require(prior["schedule"][key] == old[key],
                        (version, curve.q, index, kind, "frozen path"))
        frozen = priors[6]["schedule"]
        row = fixed_row(prepared, frozen, frozen["peak_qubits"])
        for key in ("forward", "cleanup", "apex_mask", "readout_policy", "final_point_coordinates"):
            require(row[key] == frozen[key], (curve.q, index, kind, "changed frozen path", key))
        require(row["capacity"] == frozen["peak_qubits"]
                and row["weighted_gate_cost"] <= frozen["weighted_gate_cost"],
                (curve.q, index, kind, "fixed path resource regression"))
        with mixed_policy(row["capacity"], trace=display) as observed:
            replay = pipeline.execute(prepared, row)
            require(len(observed) == 1, "unexpected native observer count")
            c = observed.pop()
        certificate = call_certificate(c, row, prepared["n"])
        decoder = check_reference(replay, original, priors, curve, public, kind)
        require(replay["binary_scalar_pairs"] == 1 << (2*prepared["ns"]), "padded input count")
        phase = kind.startswith("legendre")
        if curve == DISPLAY and phase:
            require(c.peak == DISPLAY_PEAK and c.live == set(range(10)), "phase cleanup/width")
            if display:
                expected = DISPLAY_FIXED_CCX + (7046 if kind == "legendre_split" else 0)
                require(c.gates["CCX"] == expected and certificate["choice_counts"] == {"eight": 16, "seven": 12},
                        (kind, "fixed display ledger", c.peak, c.gates["CCX"], certificate["choice_counts"]))
                traces[kind] = trace_record(c, replay, row, certificate)
        results[kind] = {
            "tgb04_peak_ccx": [old["peak_qubits"], old["weighted_gate_cost"]],
            **{f"tgb{version:02d}_peak_ccx": [prior["allocator_peak"], prior["schedule"]["weighted_gate_cost"]]
               for version, prior in priors.items()},
            "schedule": recorded_row(row), "allocator_peak": c.peak, "padded_pairs": c.examples,
            "decoder_target_verified": decoder, "phase_sha256": replay["phase_bits_sha256"],
            "labels_sha256": replay["output_labels_sha256"],
            "calls_by_kind_and_scratch": call_counts(c), "macro_selection": recorded_calls(certificate),
            "preserved_inputs": replay["inputs_preserved"], "clean": replay["clean_ancillas_verified"]}
    return {"q": curve.q, "public": public, "fixture_index": index, "results": results}, traces


def verify_optimized_fixture(task):
    """Replay the newly selected minimum-cap paths on every public fixture key."""
    case, template = task
    data = case["curve"]
    curve = Curve(**{**data, "generator": tuple(data["generator"])})
    public = tuple(case["public_key"])
    index = case["fixture_scalar_for_audit_only"]
    require(curve.multiply(index, curve.generator) == public, "optimized fixture label")
    previous = {version: previous_cases(version)[(curve.q, index)] for version in (5, 6)}
    prepared = prepare(curve, public)
    results = {}
    for kind in pipeline.KINDS:
        selected = template["rows"][kind]
        row = fixed_row(prepared, selected, selected["capacity"])
        for key in ("forward", "cleanup", "apex_mask", "readout_policy", "final_point_coordinates",
                    "choice_counts", "weighted_gate_cost", "peak_qubits", "capacity"):
            require(row[key] == selected[key], (curve.q, index, kind, "template invariant", key))
        with mixed_policy(row["capacity"]) as observed:
            replay = pipeline.execute(prepared, row)
            require(len(observed) == 1, "unexpected optimized observer count")
            c = observed.pop()
        certificate = call_certificate(c, row, prepared["n"])
        priors = {version: prior["results"][kind] for version, prior in previous.items()}
        decoder = check_reference(replay, case["results"][kind], priors, curve, public, kind)
        require(replay["binary_scalar_pairs"] == 1 << (2*prepared["ns"]), "optimized padded count")
        if curve == DISPLAY and kind.startswith("legendre"):
            expected = DISPLAY_OPTIMIZED_CCX + (7046 if kind == "legendre_split" else 0)
            require(c.peak == 120 and c.gates["CCX"] == expected
                    and certificate["choice_counts"] == {"eight": 20, "seven": 8},
                    (index, kind, "optimized display ledger"))
        results[kind] = {"schedule": recorded_row(row), "allocator_peak": c.peak,
                         "padded_pairs": c.examples, "decoder_target_verified": decoder,
                         "phase_sha256": replay["phase_bits_sha256"],
                         "labels_sha256": replay["output_labels_sha256"],
                         "calls_by_kind_and_scratch": call_counts(c),
                         "macro_selection": recorded_calls(certificate),
                         "preserved_inputs": replay["inputs_preserved"],
                         "clean": replay["clean_ancillas_verified"]}
    return {"q": curve.q, "public": public, "fixture_index": index,
            "template_public": template["public"], "results": results}


def frontier(example):
    data = example["curve"]
    curve = Curve(**{**data, "generator": tuple(data["generator"])})
    public = tuple(example["public_key"])
    priors = {version: previous_frontiers(version)[curve.q] for version in (5, 6)}
    for version, prior in priors.items():
        require(tuple(prior["public"]) == public, (version, "previous frontier public point"))
    solutions, checks, peak_traces = {}, {}, {}
    historical = {version: {} for version in priors}
    cache = {}
    prepared = prepare(curve, public)

    def key(row):
        return (row["kind"], row["readout_policy"], tuple(row["forward"]), tuple(row["cleanup"]),
                row["apex_mask"], row["capacity"])

    def verify(row, trace=False):
        identity = key(row)
        if identity in cache:
            certificate = cache[identity]
            require(certificate["gates"] == row["gates"]
                    and certificate["allocator_peak"] == row["peak_qubits"],
                    "identical path/capacity compiled differently")
            return certificate, True
        with mixed_policy(row["capacity"], trace=trace) as observed:
            replay = pipeline.execute(prepared, row)
            require(len(observed) == 1, "unexpected frontier observer count")
            c = observed.pop()
        selected = call_certificate(c, row, prepared["n"])
        if trace:
            peak_traces[row["kind"]] = trace_record(c, replay, row, selected)
        pipeline.fourier_from_replay(replay, curve, public, row["kind"])
        ref = example["optimized_readouts"][row["kind"]]["native_replay"]
        for field in ("phase_bits_sha256", "output_labels_sha256"):
            require(replay[field] == ref[field], ("frontier", curve.q, row["kind"], field))
        certificate = {"replay_id": len(cache), "status": "PASS", "capacity": row["capacity"],
                       "allocator_peak": c.peak, "gates": dict(c.gates),
                       "choice_counts": selected["choice_counts"],
                       "all_calls_fit_capacity": True, "all_dispatches_match_schedule": True,
                       "clean": replay["clean_ancillas_verified"],
                       "preserved_inputs": replay["inputs_preserved"],
                       "phase_sha256": replay["phase_bits_sha256"],
                       "labels_sha256": replay["output_labels_sha256"]}
        cache[identity] = certificate
        return certificate, False

    for kind in pipeline.KINDS:
        choice = compile_choices(prepared, kind, frontier=True)
        solutions[kind] = choice["frontier"]
        checks[kind] = []
        for index, row in enumerate(solutions[kind]):
            trace = curve == DISPLAY and kind.startswith("legendre") and index == 0
            certificate, reused = verify(row, trace)
            require(not reused, "duplicate new frontier path/capacity")
            checks[kind].append(certificate)
        for version in (6, 5):
            historical[version][kind] = []
            for old in priors[version]["frontiers"][kind]:
                row = fixed_row(prepared, old, old["peak_qubits"])
                require(row["weighted_gate_cost"] <= old["weighted_gate_cost"],
                        (version, curve.q, kind, "historical gate regression"))
                certificate, reused = verify(row)
                historical[version][kind].append({"previous_peak_ccx": [old["peak_qubits"], old["weighted_gate_cost"]],
                                                  "schedule": recorded_row(row), "native_certificate": certificate,
                                                  "reused_identical_path_and_capacity": reused})
    recorded = {kind: [recorded_row(row) for row in rows] for kind, rows in solutions.items()}
    return {"q": curve.q, "public": public, "frontiers": recorded, "native_certificates": checks,
            "tgb06_paths_replayed": historical[6], "tgb05_paths_replayed": historical[5],
            "distinct_native_replays": len(cache)}, peak_traces


def encode(value):
    return (json.dumps(value, sort_keys=True, indent=2) + "\n").encode()


def study(write, workers):
    def receipt(name, value):
        path = ROOT / "results" / (name + ".json")
        data = encode(value)
        if write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        else:
            require(data == path.read_bytes(), ("receipt mismatch", name))
        print(name, hashlib.sha256(data).hexdigest(), flush=True)

    native = json.loads(NATIVE.read_bytes())
    summary = json.loads(SUMMARY.read_bytes())
    require(native["counts"] == summary["native_counts"], "baseline totals")
    expected = {(q, i) for q in (11, 13, 17, 29) for i in range(1, q)}
    require({(case["curve"]["q"], case["fixture_scalar_for_audit_only"])
             for case in native["cases"]} == expected and len(native["cases"]) == 66,
            "incomplete fixture set")
    for version in (5, 6):
        require(set(previous_cases(version)) == expected, (version, "incomplete frozen fixture set"))
    cases, traces = [], {}
    with ProcessPoolExecutor(max_workers=workers) as pool:
        for row, detail in pool.map(verify_fixture, native["cases"]):
            cases.append(row)
            if detail:
                traces = detail
            if len(cases) % 10 == 0 or len(cases) == 66:
                print("Fixed fixtures passed", len(cases), flush=True)
        all_rows = [entry for case in cases for entry in case["results"].values()]
        total = sum(entry["padded_pairs"] for entry in all_rows)
        require((total, len(all_rows), len(traces)) == (202752, 264, 2), "coverage")
        receipt("fixed", {"status": "PASS", "parent": PARENT, "tgb04_baseline": BASELINE,
                          "tgb04_native_sha256": sha256(NATIVE),
                          "tgb05_fixed_sha256": sha256(TGB05 / "results/fixed.json"),
                          "tgb06_fixed_sha256": sha256(TGB06 / "results/fixed.json"),
                          "inherited_arithmetic_receipt_sha256": sha256(TGB05 / "results/arithmetic.json"),
                          "inherited_point_receipt_sha256": sha256(TGB06 / "results/points.json"),
                          "qpu_seconds": 0, "cases": cases, "oracles": len(all_rows),
                          "padded_pairs": total, "fourier_tolerance": 2e-12,
                          "domain": "odd field modulus with n >= 3; fresh point targets",
                          "capacity_policy": "each frozen TGB-06 path's peak logical width"})
        frontiers, optimized_traces = [], {}
        for result, detail in pool.map(frontier, native["examples"]):
            frontiers.append(result)
            if detail:
                optimized_traces = detail
        require(len(optimized_traces) == 2, "optimized phase traces")
        receipt("peak", {"fixed": traces, "optimized": optimized_traces})
        new_count = sum(len(rows) for case in frontiers for rows in case["frontiers"].values())
        old_counts = {version: sum(len(rows) for case in frontiers
                                  for rows in case[f"tgb{version:02d}_paths_replayed"].values())
                      for version in (5, 6)}
        require(old_counts == {5: 81, 6: 82}, (old_counts, "frozen frontier coverage"))
        distinct = sum(case["distinct_native_replays"] for case in frontiers)
        receipt("frontier", {"examples": frontiers, "native_replay": "PASS",
                             "new_frontier_schedules": new_count,
                             "tgb05_frontier_paths_replayed": old_counts[5],
                             "tgb06_frontier_paths_replayed": old_counts[6],
                             "distinct_native_replays": distinct,
                             "tgb05_frontier_sha256": sha256(TGB05 / "results/frontier.json"),
                             "tgb06_frontier_sha256": sha256(TGB06 / "results/frontier.json"),
                             "objective": "minimum CCX at each nondominated logical width within declared portfolio"})
        templates = {case["q"]: {"public": case["public"],
                                  "rows": {kind: rows[0] for kind, rows in case["frontiers"].items()}}
                     for case in frontiers}
        optimized = []
        tasks = [(case, templates[case["curve"]["q"]]) for case in native["cases"]]
        for row in pool.map(verify_optimized_fixture, tasks):
            optimized.append(row)
            if len(optimized) % 10 == 0 or len(optimized) == 66:
                print("Optimized fixtures passed", len(optimized), flush=True)
        optimized_rows = [entry for case in optimized for entry in case["results"].values()]
        optimized_total = sum(entry["padded_pairs"] for entry in optimized_rows)
        require((len(optimized), len(optimized_rows), optimized_total) == (66, 264, 202752),
                "optimized census coverage")
        receipt("optimized", {"status": "PASS", "parent": PARENT,
                              "frontier_receipt_sha256": sha256(ROOT / "results/frontier.json"),
                              "tgb04_native_sha256": sha256(NATIVE), "qpu_seconds": 0,
                              "cases": optimized, "oracles": len(optimized_rows),
                              "padded_pairs": optimized_total, "fourier_tolerance": 2e-12,
                              "frontier_native_replays_reused": False,
                              "path_policy": "new minimum-cap path for each curve and readout, replayed across all keys"})
    print(f"PASS: CPU only, 264 fixed and 264 optimized oracles, "
          f"202752 padded pairs per census, "
          f"{new_count} new frontier schedules, {old_counts[6]} TGB-06 paths, "
          f"{old_counts[5]} TGB-05 paths, {distinct} distinct frontier replays", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--verify", action="store_true")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    if args.workers < 1:
        parser.error("--workers must be positive")
    study(args.write, args.workers)
