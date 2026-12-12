"""CPU receipts for seven-field point lifetimes, with frozen native references.

Run --write to generate receipts or --verify to reproduce every byte. Every
reported circuit runs all padded binary scalar inputs. Fourier recovery uses
the same ideal Z_q transforms as the two preceding studies.
"""
from __future__ import annotations

import argparse
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
import hashlib
import json
from pathlib import Path

from seven_field import AuditCircuit, cfs, pipeline, schedule_summary, seven_policy
from projective_phase import Curve, affine, projective, rcb_add
from scheduler import audit_schedule


ROOT = Path(__file__).resolve().parent
TGB04 = ROOT.parent / "tg04_qpeak"
TGB05 = ROOT.parent / "tg05_clean_mac"
BASELINE = "ec2013c1d8e8026cc686412d3e676856b0e8e820"
PARENT = "7cae584b44bef43aa03a1a01e037468ec7ac9532"
NATIVE = TGB04 / "results/native.json"
SUMMARY = TGB04 / "results/summary.json"
PREVIOUS = TGB05 / "results/fixed.json"
PREVIOUS_FRONTIER = TGB05 / "results/frontier.json"
DISPLAY = Curve(11, 2, 4, (0, 2), 17)
DISPLAY_PEAK = 120
DISPLAY_CCX = 1589960


def require(ok, detail):
    if not ok:
        raise AssertionError(detail)


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def call_counts(c):
    return {f"{name}/{width}": count for (name, width), count in sorted(c.calls.items())}


def check_temporaries(c):
    require(c.seven_field_peak == 7 and c.seven_field_calls > 0,
            (getattr(c, "seven_field_peak", None), "seven-field runtime certificate"))
    return {"peak_fields": c.seven_field_peak, "point_calls": c.seven_field_calls}


@lru_cache(maxsize=1)
def previous_cases():
    return {(case["q"], case["fixture_index"]): case
            for case in json.loads(PREVIOUS.read_bytes())["cases"]}


@lru_cache(maxsize=1)
def previous_frontiers():
    return {case["q"]: case for case in json.loads(PREVIOUS_FRONTIER.read_bytes())["examples"]}


def check_points():
    curve = DISPLAY
    points = curve.subgroup()
    require(set(points) == set(curve.points()) and len(set(points)) == 17, "fixture")
    rows = [(projective(pt, gauge, 11), bit, pt)
            for pt in points for gauge in range(1, 11) for bit in range(2)]
    counts = Counter()
    calls = 0
    with seven_policy():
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
                cfs.rcb_step(c, curve, public, source, control, target,
                             inverse=True, coordinates=coords)
                require(c.gates == before + before and c.peak == len(start) + 62,
                        (public, coords, "inverse ledger", c.peak, c.gates))
                require(c.live == set(range(len(start))) and c.values == start + [0]*62,
                        (public, coords, "full inverse state"))
                certificate = check_temporaries(c)
                calls += certificate["point_calls"]
                counts.update(call_counts(c))
    return {"status": "PASS", "source_points": len(points), "nonzero_gauges": 10,
            "control_bits": [0, 1], "public_points": len(points)-1,
            "cases_per_coordinate_set": len(rows)*(len(points)-1),
            "coordinates": ["XYZ", "YZ"], "calls_by_kind_and_scratch": dict(counts),
            "max_live_temporary_fields": 7, "native_forward_inverse_point_calls": calls,
            "schedule": schedule_summary(curve),
            "checks": ["exact RCB coordinates", "affine group law", "all arithmetic boundaries",
                       "preserved source/control", "inverse to fresh zero", "62 extra wires",
                       "at most seven live temporary fields through inverse cleanup"]}


def fixed_row(prepared, original):
    kind, policy = original["kind"], original["readout_policy"]
    problem, dag, profile = pipeline.problem_for(prepared, kind, policy)
    path = {k: original[k] for k in ("forward", "cleanup", "apex_mask")}
    path.update(audit_schedule(problem, path["forward"], path["cleanup"], path["apex_mask"]))
    row = pipeline.compiled_resources(prepared, kind, path, dag, profile, policy)
    for k in ("final_point_coordinates", "retained_output_qubits", "readout_extra_qubits",
              "point_policy", "readout_policy"):
        require(row[k] == original[k], (kind, k))
    require(row["step_extra_qubits"] == [0] + [15*prepared["n"]+2]*(problem.steps-1),
            (kind, row["step_extra_qubits"]))
    return row


def trace_record(c, replay):
    # Keep every maximum-width event while deduplicating identical register maps.
    layouts, events = [], []
    for event in c.peak_layouts:
        regs = event["registers"]
        if regs not in layouts:
            layouts.append(regs)
        events.append([event["context"], event["update"], layouts.index(regs)])
        temporary_fields = [reg for name, reg in regs if name.startswith("CFS temporary ")]
        require(len(temporary_fields) <= 7, (event, "trace exceeds seven fields"))
        require(len({w for _, reg in regs for w in reg}) == event["peak"] == c.peak,
                "trace fails to account for every live wire")
    require(events and c.peak == len(c.values) == DISPLAY_PEAK, "missing peak allocations")
    return {"live_peak": c.peak, "temporary_lifetimes": check_temporaries(c),
            "checkpoint_trace": replay["allocation_trace"],
            "layouts": layouts, "events_context_update_layout": events}


def verify_fixture(case):
    data = case["curve"]
    curve = Curve(**{**data, "generator": tuple(data["generator"])})
    public = tuple(case["public_key"])
    index = case["fixture_scalar_for_audit_only"]
    require(curve.multiply(index, curve.generator) == public, "fixture label")
    previous = previous_cases()[(curve.q, index)]
    require(tuple(previous["public"]) == public, "previous fixture key")
    display = curve == DISPLAY and index == 3
    results, traces = {}, {}
    with seven_policy(trace=display) as observed:
        prepared = pipeline.prepare(curve, public, "cfs")
        for kind in pipeline.KINDS:
            original = case["results"][kind]
            old = original["schedule"]
            prior = previous["results"][kind]
            for key in ("forward", "cleanup", "apex_mask"):
                require(prior["schedule"][key] == old[key], (curve.q, index, kind, "frozen path"))
            row = fixed_row(prepared, old)
            replay = pipeline.execute(prepared, row)
            c = observed.pop()
            certificate = check_temporaries(c)
            for key in ("binary_scalar_pairs", "phase_bits_sha256", "output_labels_sha256",
                        "clean_ancillas_verified", "inputs_preserved", "retained_output_qubits"):
                require(replay[key] == original["native_replay"][key], (curve, public, kind, key))
            require(replay["phase_bits_sha256"] == prior["phase_sha256"]
                    and replay["output_labels_sha256"] == prior["labels_sha256"],
                    (curve.q, index, kind, "TGB-05 native hashes"))
            require(replay["binary_scalar_pairs"] == 1 << (2*prepared["ns"]), "padded input count")
            fourier = pipeline.fourier_from_replay(replay, curve, public, kind)
            phase = kind.startswith("legendre")
            denom = curve.q**2 if phase else curve.q
            require(abs(fourier["verified_recovery"] - (denom-1)/denom) <= 2e-12, "decoder")
            if curve == DISPLAY and phase:
                require(c.peak == DISPLAY_PEAK and c.live == set(range(10)), "phase cleanup/width")
                if display:
                    expected = DISPLAY_CCX + (7046 if kind == "legendre_split" else 0)
                    require(old["peak_qubits"] == 128 and prior["allocator_peak"] == 124
                            and c.gates["CCX"] == expected,
                            (kind, "display ledger", c.peak, c.gates["CCX"]))
                    traces[kind] = trace_record(c, replay)
            results[kind] = {
                "tgb04_peak_ccx": [old["peak_qubits"], old["weighted_gate_cost"]],
                "tgb05_peak_ccx": [prior["allocator_peak"], prior["schedule"]["weighted_gate_cost"]],
                "schedule": row, "allocator_peak": c.peak, "padded_pairs": c.examples,
                "decoder_target_verified": [denom-1, denom],
                "phase_sha256": replay["phase_bits_sha256"],
                "labels_sha256": replay["output_labels_sha256"],
                "calls_by_kind_and_scratch": call_counts(c),
                "temporary_lifetimes": certificate,
                "preserved_inputs": replay["inputs_preserved"],
                "clean": replay["clean_ancillas_verified"]}
    return {"q": curve.q, "public": public, "fixture_index": index, "results": results}, traces


def frontier(example):
    data = example["curve"]
    curve = Curve(**{**data, "generator": tuple(data["generator"])})
    public = tuple(example["public_key"])
    prior = previous_frontiers()[curve.q]
    require(tuple(prior["public"]) == public, "previous frontier public point")
    solutions, historical = {}, {}
    with seven_policy() as observed:
        prepared = pipeline.prepare(curve, public, "cfs")

        def verify(row):
            replay = pipeline.execute(prepared, row)
            circuit = observed.pop()
            check_temporaries(circuit)
            pipeline.fourier_from_replay(replay, curve, public, row["kind"])
            ref = example["optimized_readouts"][row["kind"]]["native_replay"]
            for key in ("phase_bits_sha256", "output_labels_sha256"):
                require(replay[key] == ref[key], ("frontier", curve.q, row["kind"], key))
            return replay

        for kind in pipeline.KINDS:
            choice = pipeline.compile_choices(prepared, kind, frontier=True)
            # Cache only byte-identical paths; all distinct previous paths run too.
            completed = set()

            def key(row):
                return (row["readout_policy"], tuple(row["forward"]), tuple(row["cleanup"]),
                        row["apex_mask"])

            for row in choice["frontier"]:
                verify(row)
                completed.add(key(row))
            solutions[kind] = choice["frontier"]
            historical[kind] = []
            for old in prior["frontiers"][kind]:
                row = fixed_row(prepared, old)
                shared = key(row) in completed
                if not shared:
                    verify(row)
                    completed.add(key(row))
                historical[kind].append({"tgb05_peak_ccx": [old["peak_qubits"], old["weighted_gate_cost"]],
                                         "schedule": row, "native_replay": "PASS",
                                         "shared_with_new_frontier": shared})
    return {"q": curve.q, "public": public, "frontiers": solutions,
            "tgb05_paths_replayed": historical}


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
    require(set(previous_cases()) == expected, "incomplete TGB-05 fixture set")
    cases, traces = [], {}
    with ProcessPoolExecutor(max_workers=workers) as pool:
        points = pool.submit(check_points)
        for row, detail in pool.map(verify_fixture, native["cases"]):
            cases.append(row)
            if detail:
                traces = detail
            if len(cases) % 10 == 0 or len(cases) == 66:
                print("Fixed fixtures passed", len(cases), flush=True)
        receipt("points", points.result())
        receipt("peak", traces)
        all_rows = [entry for case in cases for entry in case["results"].values()]
        total = sum(entry["padded_pairs"] for entry in all_rows)
        require((total, len(all_rows), len(traces)) == (202752, 264, 2), "coverage")
        receipt("fixed", {"status": "PASS", "parent": PARENT, "tgb04_baseline": BASELINE,
                          "tgb04_native_sha256": sha256(NATIVE),
                          "tgb05_fixed_sha256": sha256(PREVIOUS),
                          "inherited_arithmetic_receipt_sha256": sha256(TGB05 / "results/arithmetic.json"),
                          "qpu_seconds": 0, "cases": cases, "oracles": len(all_rows),
                          "padded_pairs": total, "fourier_tolerance": 2e-12,
                          "domain": "odd field modulus with n >= 3; fresh point targets",
                          "max_live_temporary_fields": 7})
        # Compile frontiers only after every fixed path has passed native replay.
        frontiers = list(pool.map(frontier, native["examples"]))
        new_count = sum(len(rows) for case in frontiers for rows in case["frontiers"].values())
        old_count = sum(len(rows) for case in frontiers for rows in case["tgb05_paths_replayed"].values())
        extra = sum(not row["shared_with_new_frontier"] for case in frontiers
                    for rows in case["tgb05_paths_replayed"].values() for row in rows)
        require(old_count == 81, (old_count, "frozen frontier coverage"))
        receipt("frontier", {"examples": frontiers, "native_replay": "PASS",
                             "new_frontier_schedules": new_count,
                             "tgb05_frontier_paths_replayed": old_count,
                             "distinct_native_replays": new_count + extra,
                             "tgb05_frontier_sha256": sha256(PREVIOUS_FRONTIER),
                             "objective": "minimum CCX at each nondominated logical width"})
    print(f"PASS: CPU only, 264 fixed oracles, 202752 padded pairs, "
          f"{new_count} new frontier schedules, {old_count} frozen frontier paths", flush=True)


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
