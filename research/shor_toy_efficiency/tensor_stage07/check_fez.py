"""Read-only Fez preparation for the frozen TG-SHOR-07 payload."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.json import RuntimeEncoder
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

from build import signature
from verify_payload import ck, jhash, sha, verify


def verify_sequence(circuit, row, sites):
    recorded = signature(circuit)
    native = [op for op in recorded if op["op"] != "barrier"]
    ck(recorded == row["ordered_with_barriers"] and native == row["ordered_native"], circuit.name)
    barriers = [i for i, op in enumerate(recorded) if op["op"] == "barrier"]
    ck(len(barriers) == 3 and all(recorded[i]["q"] == sites for i in barriers), "barrier operands")
    # Locate the first and final spectator SX in relation to the three directives.
    pulses = [i for i, op in enumerate(recorded) if op["op"] == "sx" and op["q"] == [143]]
    ck(len(pulses) == 2 and pulses[1] > barriers[2], "spectator final pulse")
    prefix = [[i, op["q"][0], op["c"][0]] for i, op in enumerate(recorded) if op["op"] == "measure"]
    ck([(site, bit) for _, site, bit in prefix] == [(123, 0), (136, 1), (136, 2), (143, 3)], "measurement map")
    ck(all(barriers[0] < i < barriers[1] for i, _, _ in prefix[:2]), "prefix order")
    if row["timing"] == "early":
        ck(pulses[0] < barriers[0], "early spectator pulse")
    else:
        ck(barriers[1] < pulses[0] < barriers[2], "late spectator pulse")
    return {
        "name": circuit.name,
        "mode": row["mode"],
        "timing": row["timing"],
        "native_sha256": jhash(native),
        "barrier_aware_sha256": jhash(recorded),
        "barrier_instruction_indices": barriers,
        "spectator_sx_instruction_indices": pulses,
        "measurements": prefix,
    }


def prepare_executor(circuits, registry, backend, rep_delay, *, tags=None, scheduler_timing=False):
    options = SamplerOptions(max_execution_time=registry["proposed_cap_seconds"])
    options.execution.init_qubits = True
    options.execution.rep_delay = rep_delay
    options.execution.scheduler_timing = scheduler_timing
    if tags:
        options.environment.job_tags = tags
    options.twirling.enable_gates = False
    options.twirling.enable_measure = False
    options.dynamical_decoupling.enable = False
    program, execution = prepare(circuits, options, shots=registry["shots_per_pub"], backend=backend)
    program._semantic_role = "sampler_v2"
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[runtime.Executor._SCHEMA_VERSION]
    params = converter.encoder(program, execution).model_dump(mode="json")
    payload = json.dumps(params, cls=RuntimeEncoder, separators=(",", ":")).encode()
    rows = verify_runtime_params(payload, circuits, registry, rep_delay)
    return program, execution, payload, rows


def verify_runtime_params(payload, circuits, registry, rep_delay):
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[json.loads(payload)["schema_version"]]
    decoded, decoded_options = converter.decoder(converter.model.model_validate_json(payload))
    ck(decoded.shots == registry["shots_per_pub"] and len(decoded.items) == 16, "Runtime PUB contract")
    ck(decoded_options.execution.init_qubits is True and decoded_options.execution.rep_delay == rep_delay,
       "Runtime execution options")
    rows = []
    for item, circuit, row in zip(decoded.items, circuits, registry["registry_rows"], strict=True):
        actual = item.circuit
        ck(actual.name == circuit.name and actual.num_qubits == circuit.num_qubits
           and actual.cregs == circuit.cregs and actual.global_phase == circuit.global_phase
           and actual.data == circuit.data, f"Runtime changed {circuit.name}")
        rows.append(verify_sequence(actual, row, registry["physical_sites"]))
    return rows


def inspect_live(circuit, row, backend, calibration):
    validate_isa_circuits([circuit], backend.target)
    backend.check_faulty(circuit)
    target = backend.target
    total = Counter()
    ops = Counter()
    measured = set()

    def walk(instructions, branch=False):
        for op in instructions:
            name = op["op"]
            if name == "barrier":
                continue
            ops[name] += 1
            if name == "if_else":
                sites = tuple(sorted({q for inner in op["body"] for q in inner["q"]}))
                ck(not branch and op["bit"] in measured and op["value"] == 1, "condition shape")
                ck(target.instruction_supported(operation_name=name, qargs=sites), "live if_else")
                walk(op["body"], branch=True)
                continue
            operands = tuple(op["q"])
            ck(target.instruction_supported(operation_name=name, qargs=operands), f"live {name}{operands}")
            p = target[name].get(operands)
            duration = p.duration if p else None
            ck(duration is not None or name == "rz", f"Missing duration {name}{operands}")
            calibration[name, operands] = {"duration_s": duration, "error": p.error if p else None}
            if name == "measure":
                measured.update(op["c"])
                name = "intermediate_measure" if op["c"][0] in (0, 1) else "terminal_measure"
            total[name] += duration or 0.0

    walk(row["ordered_with_barriers"])
    ck(dict(ops) == row["ops"], f"Frozen native operation counts: {circuit.name}")
    return {
        "name": circuit.name, "operations": dict(ops), "serial_calibrated_s_by_operation": dict(total),
        "initialization_s": max(target["reset"][(q,)].duration for q in row["physical_sites"]),
    }


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, sort_keys=True, default=str) + "\n", encoding="utf-8", newline="\n")


def check(archive_path, out):
    verification = verify(archive_path)
    with ZipFile(archive_path) as archive:
        registry = json.loads(archive.read("registry.json"))
        circuits = qpy.load(BytesIO(archive.read("job1.qpy")))
    ck([c.name for c in circuits] == registry["order"], "QPY PUB order")
    for circuit, row in zip(circuits, registry["registry_rows"], strict=True):
        verify_sequence(circuit, row, registry["physical_sites"])

    service = runtime.QiskitRuntimeService()
    backend = service.backend("ibm_fez")
    config = backend.configuration()
    status = backend.status()
    properties = backend.properties()
    usage = service.usage()
    instance = service.active_instance()
    plan = next((item["plan"] for item in service.instances() if item["crn"] == instance), None)
    dynamic = bool(service.backends(name=backend.name, instance=instance, dynamic_circuits=True))
    tags = {
        job.job_id(): str(job.status())
        for tag in ("tg-shor07", "tg-shor-07")
        for job in service.jobs(backend_name=backend.name, job_tags=[tag], limit=4)
    }
    ck(status.operational and dynamic and {"measure", "reset", "if_else"} <= set(config.supported_instructions),
       "Live backend capability")
    ck(config.max_shots >= registry["shots_per_pub"] and
       (config.max_experiments is None or config.max_experiments >= len(circuits)), "Live job size limits")
    rep_delay = config.default_rep_delay
    _, _, payload, fingerprints = prepare_executor(circuits, registry, backend, rep_delay)
    calibration = {}
    reviews = [
        inspect_live(c, row, backend, calibration)
        for c, row in zip(circuits, registry["registry_rows"], strict=True)
    ]

    shots = registry["shots_per_pub"]
    cap = registry["proposed_cap_seconds"]
    remaining = usage["usage_remaining_seconds"]
    components = shots * sum(
        sum(r["serial_calibrated_s_by_operation"].values()) + r["initialization_s"] + rep_delay
        for r in reviews
    )
    events = {
        "feedforward_evaluations": sum(r["operations"].get("if_else", 0) for r in reviews),
        "intermediate_measurements": sum(op["op"] == "measure" and op["c"][0] in (0, 1)
                                         for row in registry["registry_rows"] for op in row["ordered_native"]),
        "resets": sum(r["operations"]["reset"] for r in reviews),
    }
    nominal_overhead = 2.0
    scenarios = [
        {
            "assumed_chunks": n, "serial_components_and_nominal_overhead_s": components + n * nominal_overhead,
            "equal_unmeasured_latency_budget_us": (
                (cap - components - n * nominal_overhead) * 1e6 / (shots * sum(events.values()))
            ),
        }
        for n in (1, 2, 3, 4)
    ]
    receipt = {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        "software": {"qiskit": qiskit.__version__, "qiskit_ibm_runtime": runtime.__version__},
        "backend": backend.name, "status": status.status_msg, "provider_plan": plan,
        "calibration_last_update": properties.last_update_date.isoformat(),
        "usage_seconds": {k: v for k, v in usage.items() if k.endswith("_seconds")},
        "previous_reserve_seconds": registry["previous_reserve_seconds"],
        "proposed_cap_s": cap, "remaining_at_full_proposed_cap_s": remaining - cap,
        "live_backend_configuration": {
            key: getattr(config, key, None) for key in (
                "backend_version", "supported_features", "supported_instructions", "conditional",
                "conditional_latency", "clbit_write_latency", "feedback_latency",
                "mid_circuit_measurement_latency", "default_rep_delay", "max_shots", "max_experiments",
            )
        },
        "existing_tagged_jobs": tags,
        "verified_payload": verification,
        "qpy_sha256": registry["qpy_sha256"], "pub_order": registry["order"], "shots_per_pub": shots,
        "live_recursive_operand_gate_passed": True,
        "local_executor_input_sha256": sha(payload),
        "local_runtime_barrier_and_native_roundtrip_passed": True,
        "provider_scheduler_barrier_placement_verified": False,
        "runtime_fingerprints": fingerprints,
        "live_circuit_reviews": reviews,
        "selected_calibration": [
            {"instruction": name, "physical_qubits": operands, **value}
            for (name, operands), value in sorted(calibration.items())
        ],
        "calibrated_serial_components_and_rep_delay_s": components,
        "dynamic_events_per_sweep": events,
        "timing_scenarios": scenarios,
        "provider_chunk_count": None, "provider_dynamic_latency_bound_s": None,
        "conservative_nine_second_bound_established": False,
        "probe_jobs": 0, "submission_attempts": 0, "qpu_seconds_spent": 0,
    }
    out.mkdir(parents=True, exist_ok=True)
    (out / "local-executor-params.json.gz").write_bytes(gzip.compress(payload, mtime=0))
    raw = json.dumps(properties.to_dict(), sort_keys=True, default=str).encode()
    (out / "fez-backend-properties.json.gz").write_bytes(gzip.compress(raw, mtime=0))
    write_json(out / "live-gate-receipt.json", receipt)
    print(json.dumps({
        key: receipt[key] for key in (
            "checked_at_utc", "provider_plan", "calibration_last_update", "usage_seconds",
            "remaining_at_full_proposed_cap_s", "calibrated_serial_components_and_rep_delay_s",
            "dynamic_events_per_sweep", "timing_scenarios", "existing_tagged_jobs",
            "local_runtime_barrier_and_native_roundtrip_passed", "provider_scheduler_barrier_placement_verified",
        )
    }, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    check(args.zip, args.out)
