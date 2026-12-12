"""CPU-only receipts for TGB-05. Run from the repository root or unpacked bundle."""
from __future__ import annotations

import argparse
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
import hashlib
import json
from pathlib import Path

from adder_seed import TGB04, ROOT, BASE_COMMIT, run as seed_run
from candidate import AuditCircuit, cfs, fused_policy, pipeline
from check_mac import verify_arithmetic
from projective_phase import Curve, affine, projective, rcb_add
from scheduler import audit_schedule

RESOURCE = "5fd1af4bfc3b3755080c4f4362c9e089bfa78b8e"
NATIVE = TGB04 / "results/native.json"
SUMMARY = TGB04 / "results/summary.json"
DISPLAY = Curve(11, 2, 4, (0, 2), 17)


def require(ok, detail):
    if not ok:
        raise AssertionError(detail)


def call_counts(c):
    return {f"{name}/{width}": count for (name, width), count in sorted(c.calls.items())}


def check_points():
    curve = DISPLAY
    points = curve.subgroup()
    require(set(points) == set(curve.points()) and len(set(points)) == 17, "fixture")
    rows = [(projective(pt, gauge, 11), bit, pt)
            for pt in points for gauge in range(1, 11) for bit in range(2)]
    counts = Counter()
    with fused_policy():
        for public in points[1:]:
            for coords in (("X", "Y", "Z"), ("Y", "Z")):
                c = AuditCircuit(len(rows))
                source = tuple(c.allocate(4, axis) for axis in "XYZ")
                control = c.allocate(1, "scalar control")
                for j, reg in enumerate(source):
                    c.set_input(reg, [xyz[j] for xyz, _, _ in rows])
                c.set_input(control, [bit for _, bit, _ in rows])
                target = tuple(c.allocate(4, axis + "3") for axis in coords)
                start = c.values[:]
                cfs.rcb_step(c, curve, public, source, control, target, coordinates=coords)
                require(c.values[:13] == start[:13], "forward source/control")
                for (xyz, bit, pt), got in zip(rows, zip(*(c.read(r) for r in target)), strict=True):
                    other = public if bit else None
                    ref = rcb_add(curve, xyz, projective(other))
                    require(got == ref[-len(coords):] and affine(ref, 11) == curve.add(pt, other),
                            (public, xyz, bit, got, ref))
                before = c.gates.copy()
                cfs.rcb_step(c, curve, public, source, control, target, inverse=True, coordinates=coords)
                require(c.gates == before + before and c.peak == len(start) + 66, "inverse ledger")
                require(c.live == set(range(len(start))) and c.values == start + [0]*66,
                        (public, coords, "full inverse state"))
                counts.update(call_counts(c))
    return {"status": "PASS", "source_points": len(points), "nonzero_gauges": 10,
            "control_bits": [0, 1], "public_points": len(points)-1,
            "cases_per_coordinate_set": len(rows)*(len(points)-1),
            "coordinates": ["XYZ", "YZ"], "calls_by_kind_and_scratch": dict(counts),
            "checks": ["exact RCB coordinates", "affine group law", "all arithmetic boundaries",
                       "preserved source/control", "inverse to fresh zero", "66 extra wires"]}


def fixed_row(prepared, original):
    kind, policy = original["kind"], original["readout_policy"]
    problem, dag, profile = pipeline.problem_for(prepared, kind, policy)
    path = {k: original[k] for k in ("forward", "cleanup", "apex_mask")}
    path.update(audit_schedule(problem, path["forward"], path["cleanup"], path["apex_mask"]))
    row = pipeline.compiled_resources(prepared, kind, path, dag, profile, policy)
    for k in ("final_point_coordinates", "retained_output_qubits", "readout_extra_qubits",
              "point_policy", "readout_policy"):
        require(row[k] == original[k], (kind, k))
    require(row["step_extra_qubits"] == [0] + [16*prepared["n"]+2]*(problem.steps-1),
            (kind, row["step_extra_qubits"]))
    return row


def trace_record(c, replay):
    # Deduplicate identical layouts, retaining every occurrence in execution order.
    layouts, events = [], []
    for event in c.peak_layouts:
        regs = event["registers"]
        if regs not in layouts:
            layouts.append(regs)
        events.append([event["context"], event["update"], layouts.index(regs)])
    require(events and c.peak == len(c.values) == 124, "missing peak allocations")
    return {"live_peak": c.peak, "checkpoint_trace": replay["allocation_trace"],
            "layouts": layouts, "events_context_update_layout": events}


def verify_fixture(case):
    data = case["curve"]
    curve = Curve(**{**data, "generator": tuple(data["generator"])})
    public = tuple(case["public_key"])
    index = case["fixture_scalar_for_audit_only"]
    require(curve.multiply(index, curve.generator) == public, "fixture label")
    display = curve == DISPLAY and index == 3
    results, traces = {}, {}
    with fused_policy(trace=display) as observed:
        prepared = pipeline.prepare(curve, public, "cfs")
        for kind in pipeline.KINDS:
            original = case["results"][kind]
            old = original["schedule"]
            row = fixed_row(prepared, old)
            replay = pipeline.execute(prepared, row)
            c = observed.pop()
            for key in ("binary_scalar_pairs", "phase_bits_sha256", "output_labels_sha256",
                        "clean_ancillas_verified", "inputs_preserved", "retained_output_qubits"):
                require(replay[key] == original["native_replay"][key], (curve, public, kind, key))
            require(replay["binary_scalar_pairs"] == 1 << (2*prepared["ns"]), "padded input count")
            fourier = pipeline.fourier_from_replay(replay, curve, public, kind)
            phase = kind.startswith("legendre")
            denom = curve.q**2 if phase else curve.q
            require(abs(fourier["verified_recovery"] - (denom-1)/denom) <= 2e-12, "decoder")
            if curve == DISPLAY and phase:
                require(c.peak == 124 and c.live == set(range(10)), "phase cleanup/width")
                if display:
                    require(old["peak_qubits"] == 128 and c.gates["CCX"] <= 2242840, "display cap")
                    traces[kind] = trace_record(c, replay)
            results[kind] = {
                "old_peak_ccx": [old["peak_qubits"], old["weighted_gate_cost"]],
                "schedule": row, "allocator_peak": c.peak, "padded_pairs": c.examples,
                "decoder_target_verified": [denom-1, denom],
                "phase_sha256": replay["phase_bits_sha256"],
                "labels_sha256": replay["output_labels_sha256"],
                "calls_by_kind_and_scratch": call_counts(c),
                "preserved_inputs": replay["inputs_preserved"],
                "clean": replay["clean_ancillas_verified"]}
    return {"q": curve.q, "public": public, "fixture_index": index, "results": results}, traces


def frontier(example):
    data = example["curve"]
    curve = Curve(**{**data, "generator": tuple(data["generator"])})
    public = tuple(example["public_key"])
    with fused_policy():
        prepared = pipeline.prepare(curve, public, "cfs")
        solutions = {}
        for kind in pipeline.KINDS:
            choice = pipeline.compile_choices(prepared, kind, frontier=True)
            for row in choice["frontier"]:
                replay = pipeline.execute(prepared, row)
                pipeline.fourier_from_replay(replay, curve, public, kind)
                require(replay["output_labels_sha256"] ==
                        example["optimized_readouts"][kind]["native_replay"]["output_labels_sha256"],
                        ("frontier", curve, kind))
            solutions[kind] = choice["frontier"]
    return {"q": curve.q, "public": public, "frontiers": solutions}


def encode(value):
    return (json.dumps(value, sort_keys=True, indent=2) + "\n").encode()


def study(write, workers):
    def receipt(name, value):
        path = ROOT / "results" / (name + ".json")
        data = encode(value)
        if write:
            path.write_bytes(data)
        else:
            require(data == path.read_bytes(), ("receipt mismatch", name))
        print(name, hashlib.sha256(data).hexdigest(), flush=True)

    require(seed_run() == json.loads((ROOT / "results/adder_seed.json").read_bytes()), "seed")
    native = json.loads(NATIVE.read_bytes())
    summary = json.loads(SUMMARY.read_bytes())
    require(native["counts"] == summary["native_counts"], "baseline totals")
    require({(case["curve"]["q"], case["fixture_scalar_for_audit_only"])
             for case in native["cases"]} == {(q, i) for q in (11, 13, 17, 29) for i in range(1, q)}
            and len(native["cases"]) == 66, "incomplete fixture set")
    cases, traces = [], {}
    with ProcessPoolExecutor(max_workers=workers) as pool:
        arithmetic = pool.submit(verify_arithmetic)
        points = pool.submit(check_points)
        for row, detail in pool.map(verify_fixture, native["cases"]):
            cases.append(row)
            if detail:
                traces = detail
            if len(cases) % 10 == 0 or len(cases) == 66:
                print("Fixed fixtures passed", len(cases), flush=True)
        receipt("arithmetic", arithmetic.result())
        receipt("points", points.result())
        receipt("peak", traces)
        all_rows = [entry for case in cases for entry in case["results"].values()]
        total = sum(entry["padded_pairs"] for entry in all_rows)
        require((total, len(all_rows), len(traces)) == (202752, 264, 2), "coverage")
        receipt("fixed", {"status": "PASS", "resource": RESOURCE, "baseline": BASE_COMMIT,
                          "baseline_native_sha256": hashlib.sha256(NATIVE.read_bytes()).hexdigest(),
                          "qpu_seconds": 0, "cases": cases, "oracles": len(all_rows),
                          "padded_pairs": total, "fourier_tolerance": 2e-12})
        # No optimization before the full fixed-schedule comparison succeeds.
        frontiers = list(pool.map(frontier, native["examples"]))
        receipt("frontier", {"examples": frontiers, "native_replay": "PASS",
                             "objective": "minimum CCX at each nondominated logical width"})
    print("PASS: CPU only, 264 fixed oracles, 202752 padded pairs", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--verify", action="store_true")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    study(args.write, args.workers)
