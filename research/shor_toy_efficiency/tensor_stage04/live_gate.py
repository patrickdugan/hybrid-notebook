"""Read-only Fez compatibility and timing receipt for the original Stage 04 artifact."""

import argparse
from collections import Counter, defaultdict
from datetime import datetime, timezone
from io import BytesIO
import json
from math import ceil
from pathlib import Path
from zipfile import ZipFile

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

from build import jhash, signature
from verify_payload import verify


def write_json(path, data):
    path.write_text(
        json.dumps(data, sort_keys=True, indent=2, default=str) + "\n",
        encoding="utf-8",
        newline="\n",
    )


def inspect_circuit(circuit, row, backend, calibration):
    instructions = signature(circuit)
    if instructions != row["ordered_native"] or jhash(instructions) != row["ordered_native_sha256"]:
        raise ValueError(f"QPY instruction fingerprint mismatch: {circuit.name}")
    if circuit.num_qubits != backend.num_qubits or circuit.num_clbits != 4:
        raise ValueError(f"Unexpected physical or classical register size: {circuit.name}")

    issues = []
    metrics = row["metrics"]
    operations = Counter()
    serial_seconds = defaultdict(float)
    condition_sites = []
    checked_operands = set()
    measured = set()
    terminal = len(instructions)
    while terminal and instructions[terminal - 1]["op"] == "measure":
        terminal -= 1

    def walk(items, branch=False):
        for index, item in enumerate(items):
            name = item["op"]
            operations[name] += 1
            if name == "if_else":
                if branch or item["bit"] not in measured or item["value"] not in (0, 1):
                    issues.append(f"Unsupported conditional: {item}")
                sites = sorted({q for inner in item["body"] for q in inner.get("q", [])})
                condition_sites.append({"bit": item["bit"], "value": item["value"], "sites": sites})
                if not backend.target.instruction_supported(operation_name=name, qargs=tuple(sites)):
                    issues.append(f"Unsupported control-flow operands: {sites}")
                walk(item["body"], branch=True)
                continue
            operands = tuple(item["q"])
            checked_operands.add((name, operands))
            if branch and name in {"measure", "reset"}:
                issues.append(f"{name} in conditional")
            if name == "measure" and not branch:
                measured.update(item["c"])
            if not backend.target.instruction_supported(operation_name=name, qargs=operands):
                issues.append(f"Unsupported instruction {name}{operands}")
                continue
            properties = backend.target[name].get(operands, backend.target[name].get(None))
            duration = properties.duration if properties is not None else None
            error = properties.error if properties is not None else None
            calibration[name, operands] = {"duration_s": duration, "error": error}
            if duration is None and name != "rz":
                issues.append(f"No calibrated duration for {name}{operands}")
            category = "mid_circuit_measure_pulse" if name == "measure" and index < terminal else name
            serial_seconds[category] += duration or 0

    walk(instructions)
    sites = sorted({q for _, operands in checked_operands for q in operands})
    if sites != metrics["physical_sites"] or dict(operations) != metrics["native_ops_worst_path"]:
        raise ValueError(f"Frozen width or instruction counts differ: {circuit.name}")

    try:
        validate_isa_circuits([circuit], backend.target)
        backend.check_faulty(circuit)
    except (ValueError, runtime.exceptions.IBMRuntimeError) as err:
        issues.append(str(err))

    init = max(
        (backend.target["reset"][(q,)].duration for q in sites), default=0
    )
    if init is None:
        raise ValueError(f"No live initialization estimate for {circuit.name}")
    return {
        "name": circuit.name,
        "arm": row["arm"],
        "physical_sites": sites,
        "physical_width": len(sites),
        "depth_top_level": circuit.depth(),
        "operations_including_true_bodies": dict(operations),
        "condition_sites": condition_sites,
        "max_single_bit_broadcasts": len(condition_sites),
        "mid_circuit_measurements": sum(
            item["op"] == "measure" for item in instructions[:terminal]
        ),
        "serial_calibrated_seconds": dict(serial_seconds),
        "initialization_seconds": init,
        "recursive_native_sha256": jhash(instructions),
        "checked_native_operands": [
            {"instruction": name, "physical_qubits": operands}
            for name, operands in sorted(checked_operands)
        ],
        "issues": sorted(set(issues)),
    }


def estimate_group(rows, group, rep_delay):
    # Sum native durations serially and take every true branch. This accounts
    # for calibrated physical instructions but needs provider-side timing too.
    shots = group["shots_per_pub"]
    cap = group["conditional_qpu_cap_s"]
    payload = shots * sum(
        sum(row["serial_calibrated_seconds"].values()) + row["initialization_seconds"] + rep_delay
        for row in rows
    )
    events = {
        "conditional_evaluations": sum(row["max_single_bit_broadcasts"] for row in rows),
        "mid_circuit_measurements": sum(row["mid_circuit_measurements"] for row in rows),
        "explicit_resets": sum(row["operations_including_true_bodies"].get("reset", 0) for row in rows),
    }
    # Sensitivity only: equal extra allowance per event, treating all assumed
    # sub-jobs as exactly 2 s. No provider bound on either input is implied.
    total_events = shots * sum(events.values())
    scenarios = [
        {
            "assumed_chunks": chunks,
            "serial_components_plus_nominal_overhead_s": payload + 2 * chunks,
            "allowable_extra_us_per_event_before_cap": (cap - payload - 2 * chunks)
            / total_events * 1e6,
        }
        for chunks in range(1, ceil(cap / 2) + 1)
    ]
    return {
        "job": group["job"],
        "qpy_sha256": group["sha256"],
        "pub_order": group["order"],
        "shots_per_pub": shots,
        "cap_s": cap,
        "serial_calibrated_components_and_repetition_s": payload,
        "events_per_one_shot_of_each_pub": events,
        "timing_sensitivity": scenarios,
        "provider_verified_chunk_count": None,
        "provider_verified_dynamic_latency_bound": None,
        "within_cap_established": False,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    verification = verify(args.zip)
    with ZipFile(args.zip) as archive:
        registry = json.loads(archive.read("registry.json"))
        groups = {
            group["job"]: qpy.load(BytesIO(archive.read(group["file"])))
            for group in registry["groups"]
        }
    records = {row["name"]: row for row in registry["registry_rows"]}

    service = runtime.QiskitRuntimeService()
    backend = service.backend("ibm_fez")
    config = backend.configuration()
    status = backend.status()
    properties = backend.properties()
    usage = service.usage()
    plan = next(
        (item.get("plan") for item in service.instances() if item.get("crn") == backend._instance),
        None,
    )
    if isinstance(plan, dict):
        plan = plan.get("name") or plan.get("type")
    dynamic_listed = any(
        candidate.name == backend.name
        for candidate in service.backends(name=backend.name, dynamic_circuits=True)
    )

    calibration = {}
    rows = []
    timings = []
    for group in registry["groups"]:
        circuits = groups[group["job"]]
        if [circuit.name for circuit in circuits] != group["order"]:
            raise ValueError(f"QPY PUB order mismatch: job {group['job']}")
        group_rows = [
            inspect_circuit(circuit, records[circuit.name], backend, calibration) for circuit in circuits
        ]
        rows.extend(group_rows)
        timings.append(estimate_group(group_rows, group, config.default_rep_delay))

    write_json(args.out / "fez-backend-properties.json", properties.to_dict())
    flags = {
        key: getattr(config, key, None)
        for key in (
            "supported_features", "supported_instructions", "conditional",
            "conditional_latency", "clbit_write_latency", "feedback_latency",
            "mid_circuit_measurement_latency", "n_registers", "max_shots",
            "max_experiments", "default_rep_delay", "rep_delay_range", "backend_version",
        )
    }
    remaining = usage.get("usage_remaining_seconds")
    balance_gate = remaining is not None and remaining >= 74 + 18
    write_json(args.out / "live-gate-receipt.json", {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        "software": {"qiskit": qiskit.__version__, "qiskit_ibm_runtime": runtime.__version__},
        "backend": backend.name,
        "backend_operational": status.operational,
        "backend_status": status.status_msg,
        "live_dynamic_backend_filter": dynamic_listed,
        "provider_plan": plan,
        "calibration_last_update": properties.last_update_date,
        "live_configuration": flags,
        "usage_seconds": {key: value for key, value in usage.items() if key.endswith("_seconds")},
        "balance_gate_passed": balance_gate,
        "reserve_after_full_18_s": remaining - 18 if remaining is not None else None,
        "artifact_verification": verification,
        "checked_native_properties": [
            {"instruction": name, "physical_qubits": operands, **data}
            for (name, operands), data in sorted(calibration.items())
        ],
        "circuits": rows,
        "jobs": timings,
        "authorizations": 0,
        "submission_attempts": 0,
        "qpu_seconds_spent": 0,
        "ready_for_authorization": False,
    })
    print(json.dumps({
        "backend": backend.name, "operational": status.operational, "dynamic_listed": dynamic_listed,
        "plan": plan, "remaining_s": remaining, "calibration": str(properties.last_update_date),
        "circuit_issues": {row["name"]: row["issues"] for row in rows if row["issues"]},
        "groups": timings,
    }, indent=2))


if __name__ == "__main__":
    main()
