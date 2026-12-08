"""Read-only live Fez and local Executor wire checks for frozen TG-SHOR-08."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
from io import BytesIO
import json
from math import isclose
from pathlib import Path
from unittest.mock import Mock
from zipfile import ZipFile

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.api.rest.runtime import Runtime
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

from build_candidate import signature
from verify_candidate import ck, jhash, sha, verify


def prepare_wire(circuits, registry, backend, rep_delay, *, tags=None):
    options = SamplerOptions(max_execution_time=registry["proposed_cap_seconds"])
    options.execution.init_qubits = True
    options.execution.rep_delay = rep_delay
    options.execution.scheduler_timing = True
    options.twirling.enable_gates = False
    options.twirling.enable_measure = False
    options.dynamical_decoupling.enable = False
    if tags:
        options.environment.job_tags = tags
    program, execution = prepare(circuits, options, shots=registry["shots_per_pub"], backend=backend)
    program._semantic_role = "sampler_v2"
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[runtime.Executor._SCHEMA_VERSION]
    params = converter.encoder(program, execution).model_dump(mode="json")

    # Exercise the actual Runtime HTTP serializer with a purely in-memory session.
    mock_session = Mock()
    Runtime(mock_session).program_run(
        "executor", backend.name, params, max_execution_time=execution.max_execution_time,
        log_level=execution.environment.log_level, job_tags=execution.environment.job_tags,
    )
    ck(mock_session.post.call_count == 1 and mock_session.post.call_args.args == ("/jobs",),
       "Local mock did not capture the job envelope")
    wire = mock_session.post.call_args.kwargs["data"].encode()
    envelope = json.loads(wire)
    ck(envelope["cost"] == 5 and envelope["backend"] == backend.name
       and envelope["params"]["options"]["scheduler_timing"] is True, "Outgoing option contract")
    decoder_value, fingerprints = verify_runtime_params(envelope["params"], circuits, registry, rep_delay)
    return program, execution, wire, decoder_value, fingerprints


def verify_runtime_params(params, circuits, registry, rep_delay):
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[params["schema_version"]]
    decoded, opts = converter.decoder(converter.model.model_validate(params))
    ck(decoded.shots == 256 and len(decoded.items) == 16
       and opts.execution.init_qubits is True and opts.execution.rep_delay == rep_delay, "Decoded job contract")
    fingerprints = []
    for item, source, row in zip(decoded.items, circuits, registry["registry_rows"], strict=True):
        actual = item.circuit
        ck(actual.name == source.name == row["name"] and actual.num_qubits == source.num_qubits
           and actual.cregs == source.cregs and actual.global_phase == source.global_phase
           and actual.data == source.data, f"Instruction sequence changed for {source.name}")
        ordered = signature(actual)
        native = [op for op in ordered if op["op"] != "barrier"]
        ck(ordered == row["ordered_with_barriers"] and native == row["ordered_native"], source.name)
        fingerprints.append({
            "name": actual.name, "barrier_aware_sha256": jhash(ordered), "native_sha256": jhash(native),
            "barrier_indices": [i for i, op in enumerate(ordered) if op["op"] == "barrier"],
            "delay_instructions": [op for op in ordered if op["op"] == "delay"],
            "conditionals": [op for op in ordered if op["op"] == "if_else"],
            "measurement_map": [[op["q"][0], op["c"][0]] for op in ordered if op["op"] == "measure"],
        })
    return repr(opts.execution.scheduler_timing), fingerprints


def screen_delays(target, dt):
    timing = target.timing_constraints()
    fields = {key: getattr(timing, key) for key in ("granularity", "min_length", "pulse_alignment", "acquire_alignment")}
    checks = []
    for ticks in (6, 170, 176):
        checks.append({
            "site": 143, "ticks": ticks, "duration_s": ticks * dt,
            "target_operation_supported": target.instruction_supported(
                operation_name="delay", qargs=(143,), parameters=[ticks],
            ),
            "meets_min_length": ticks >= fields["min_length"],
            "granularity_remainder_ticks": ticks % fields["granularity"],
            "pulse_alignment_remainder_ticks": ticks % fields["pulse_alignment"],
            "acquire_alignment_remainder_ticks": ticks % fields["acquire_alignment"],
        })
    return fields, checks


def circuit_components(circuit, row, backend, watched):
    validate_isa_circuits([circuit], backend.target)
    backend.check_faulty(circuit)
    target = backend.target
    totals = Counter()
    events = Counter()
    measured = set()

    def walk(sequence):
        for op in sequence:
            name = op["op"]
            if name == "barrier":
                continue
            if name == "if_else":
                qargs = tuple(sorted({q for inst in op["body"] for q in inst["q"]}))
                ck(op["bit"] in measured and target.instruction_supported(operation_name=name, qargs=qargs),
                   f"{circuit.name} conditional")
                events["feedforward_evaluations"] += 1
                walk(op["body"])
                continue
            operands = tuple(op["q"])
            ck(target.instruction_supported(operation_name=name, qargs=operands), f"{name}{operands}")
            if name == "delay":
                ck(op["unit"] == "dt", "Changed native delay units")
                totals[name] += op["params"][0] * backend.dt
                continue
            prop = target[name].get(operands)
            duration = prop.duration if prop is not None else None
            ck(duration is not None or name == "rz", f"No duration for {name}{operands}")
            watched[name, operands] = {"duration_s": duration, "error": prop.error if prop is not None else None}
            if name == "measure":
                measured.update(op["c"])
                if op["c"][0] in (0, 1):
                    name = "intermediate_measure"
                    events["intermediate_measurements"] += 1
            elif name == "reset":
                events["explicit_resets"] += 1
            totals[name] += duration or 0.0

    walk(row["ordered_native"])
    init = max(target["reset"][(q,)].duration for q in (123, 136, 143))
    return {"name": circuit.name, "calibrated_serial_s": dict(totals), "events": dict(events), "init_s": init}


def check(zip_path, out):
    verified = verify(zip_path)
    with ZipFile(zip_path) as archive:
        registry = json.loads(archive.read("registry.json"))
        circuits = qpy.load(BytesIO(archive.read("job1.qpy")))
    ck([c.name for c in circuits] == registry["order"], "QPY order")

    service = runtime.QiskitRuntimeService()
    backend = service.backend("ibm_fez")
    config = backend.configuration()
    status = backend.status()
    properties = backend.properties()
    usage = {key: value for key, value in service.usage().items() if key.endswith("_seconds")}
    instance = service.active_instance()
    plan = next((item["plan"] for item in service.instances() if item["crn"] == instance), None)
    dynamic = bool(service.backends(name=backend.name, instance=instance, dynamic_circuits=True))
    ck(status.operational and dynamic and {"delay", "measure", "reset", "if_else"} <= set(config.supported_instructions),
       "Live Fez dynamic instruction advertisement")
    ck(config.max_shots >= 256 and (config.max_experiments is None or config.max_experiments >= 16),
       "Live Fez job size limits")
    existing = {
        job.job_id(): str(job.status())
        for tag in ("tg-shor08", "tg-shor-08")
        for job in service.jobs(backend_name=backend.name, job_tags=[tag], limit=4)
    }

    dt = backend.dt
    ck(dt is not None and dt > 0, "Fez does not report a positive dt")
    fields, delays = screen_delays(backend.target, dt)
    dt_gate = isclose(dt, registry["historical_dt_s"], rel_tol=0, abs_tol=1e-21)
    delay_gate = all(
        v["target_operation_supported"] and v["meets_min_length"]
        and not any(v[key] for key in v if key.endswith("_remainder_ticks"))
        for v in delays
    )
    rep_delay = config.default_rep_delay
    _, _, wire, decoder_value, fingerprints = prepare_wire(circuits, registry, backend, rep_delay)
    selected = {}
    rows = [circuit_components(c, r, backend, selected)
            for c, r in zip(circuits, registry["registry_rows"], strict=True)]
    shots, cap, reserve = registry["shots_per_pub"], registry["proposed_cap_seconds"], registry["reserve_seconds"]
    events = Counter()
    for row in rows:
        events.update(row["events"])
    totals = {
        key: shots * sum(row["calibrated_serial_s"].get(key, 0) for row in rows)
        for key in sorted({key for row in rows for key in row["calibrated_serial_s"]})
    }
    totals["shot_initialization"] = shots * sum(row["init_s"] for row in rows)
    totals["repetition_delay"] = shots * len(rows) * rep_delay
    calibrated = sum(totals.values())
    scenarios = [{
        "assumed_chunks": n,
        "calibrated_components_plus_nominal_overhead_s": calibrated + 2 * n,
        "equal_unmeasured_latency_budget_us": (cap - calibrated - 2 * n) * 1e6 / (shots * sum(events.values())),
    } for n in (1, 2, 3)]
    receipt = {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        "software": {"qiskit": qiskit.__version__, "qiskit_ibm_runtime": runtime.__version__},
        "backend": backend.name, "backend_operational": status.operational, "live_dynamic_filter": dynamic,
        "plan": plan, "calibration_timestamp": properties.last_update_date.isoformat(),
        "usage_seconds": usage, "existing_tagged_jobs": existing,
        "backend_dt_s": dt, "target_dt_s": backend.target.dt, "backend_config_dt_s": config.dt,
        "historical_dt_s": registry["historical_dt_s"], "live_dt_matches_historical": dt_gate,
        "target_timing_constraints_ticks": fields,
        "backend_config_timing_constraints": getattr(config, "timing_constraints", None),
        "exact_delay_checks": delays, "live_delay_duration_arithmetic_passed": delay_gate,
        "configuration": {
            key: getattr(config, key, None) for key in (
                "backend_version", "supported_features", "supported_instructions", "default_rep_delay",
                "conditional_latency", "clbit_write_latency", "feedback_latency", "mid_circuit_measurement_latency",
            )
        },
        "verified_archive": verified, "qpy_sha256": registry["qpy_sha256"],
        "local_envelope_sha256": sha(wire), "pub_order": registry["order"],
        "local_outgoing_scheduler_timing": True, "decoded_scheduler_timing_repr": decoder_value,
        "live_isa_gate_passed": True, "local_wire_fingerprints": fingerprints,
        "selected_calibration": [
            {"instruction": name, "operands": operands, **data}
            for (name, operands), data in sorted(selected.items())
        ],
        "per_pub_timing_components": rows, "job_timing_components_s": totals,
        "serial_calibrated_components_s": calibrated, "dynamic_events_per_roster_sweep": dict(events),
        "timing_scenarios": scenarios, "provider_verified_chunk_count": None,
        "provider_dynamic_latency_bound_s": None, "provider_scheduled_alignment_verified": False,
        "conservative_five_second_bound_established": False,
        "proposed_cap_s": cap, "reserve_s": reserve, "shots_per_pub": shots,
        "remaining_at_full_cap_s": usage["usage_remaining_seconds"] - cap,
        "allocation_sufficient_at_full_cap": usage["usage_remaining_seconds"] >= reserve + cap,
        "probe_jobs": 0, "submission_attempts": 0, "qpu_seconds_spent": 0,
    }
    out.mkdir(parents=True, exist_ok=True)
    (out / "local-executor-envelope.json.gz").write_bytes(gzip.compress(wire, mtime=0))
    raw = json.dumps(properties.to_dict(), sort_keys=True, default=str).encode()
    (out / "fez-backend-properties.json.gz").write_bytes(gzip.compress(raw, mtime=0))
    (out / "live-gate-receipt.json").write_text(
        json.dumps(receipt, sort_keys=True, indent=2, default=str) + "\n", encoding="utf-8", newline="\n",
    )
    print(json.dumps({key: receipt[key] for key in (
        "plan", "calibration_timestamp", "usage_seconds", "backend_dt_s", "target_timing_constraints_ticks",
        "exact_delay_checks", "live_dt_matches_historical", "live_delay_duration_arithmetic_passed",
        "local_outgoing_scheduler_timing", "decoded_scheduler_timing_repr",
        "serial_calibrated_components_s", "timing_scenarios", "existing_tagged_jobs",
    )}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    check(args.zip, args.out)
