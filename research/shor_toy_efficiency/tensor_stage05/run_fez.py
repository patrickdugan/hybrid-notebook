"""Submit the explicitly authorized TG-SHOR-05 job once, or collect it read-only."""

import argparse
import gzip
from io import BytesIO
import json
from pathlib import Path
from time import sleep
from zipfile import ZipFile

from qiskit import qpy
from qiskit_ibm_runtime import Executor, QiskitRuntimeService
from qiskit_ibm_runtime.api.session import RetrySession
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS

from check_fez import inspect_circuit, verify, write_json

# The sibling Stage 04 bundle supplies the previously verified transport guard.
from execute_fez import require, save_gzip, single_post, utc_now
from build import jhash, signature

ZIP = Path(__file__).resolve().parent / "live_fez_gate" / "tg-shor-05-original.zip"
SHOTS = 2048
LIMIT = 11
MIN_BALANCE = 84
TAG = "tg-shor05"
CONVERTER = QUANTUM_PROGRAM_PARAMS_CONVERTERS[Executor._SCHEMA_VERSION]


def frozen():
    verify(ZIP)
    with ZipFile(ZIP) as archive:
        registry = json.loads(archive.read("registry.json"))
        circuits = qpy.load(BytesIO(archive.read("job1.qpy")))
    require(
        len(circuits) == registry["pubs"] == 16
        and [c.name for c in circuits] == registry["order"],
        "Frozen PUB order mismatch",
    )
    return registry, circuits


def verify_params(params, registry, circuits, rep_delay):
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[params["schema_version"]]
    program, options = converter.decoder(converter.model.model_validate(params))
    require(program.shots == SHOTS and len(program.items) == len(circuits), "Changed PUB count or shot count")
    require(
        options.execution.init_qubits is True and options.execution.rep_delay == rep_delay,
        "Changed initialization or repetition delay",
    )
    out = {}
    for item, circuit, row in zip(program.items, circuits, registry["registry_rows"], strict=True):
        actual = item.circuit
        require(
            actual.name == circuit.name and actual.num_qubits == circuit.num_qubits
            and actual.cregs == circuit.cregs and actual.global_phase == circuit.global_phase
            and actual.data == circuit.data,
            f"Changed circuit header or instruction sequence: {circuit.name}",
        )
        ordered = signature(actual)
        require(
            ordered == row["ordered_native"] and jhash(ordered) == row["ordered_native_sha256"],
            f"Changed recursive native fingerprint: {circuit.name}",
        )
        out[circuit.name] = jhash(ordered)
    return out


def prepare_program(registry, circuits, rep_delay, backend=None):
    tag = f"{TAG}-j1-{registry['qpy_sha256'][:16]}"
    options = SamplerOptions(max_execution_time=LIMIT)
    options.environment.job_tags = [TAG, tag]
    options.execution.init_qubits = True
    options.execution.rep_delay = rep_delay
    options.twirling.enable_gates = False
    options.twirling.enable_measure = False
    options.dynamical_decoupling.enable = False
    program, execution = prepare(circuits, options, shots=SHOTS, backend=backend)
    program._semantic_role = "sampler_v2"
    params = CONVERTER.encoder(program, execution).model_dump(mode="json")
    fingerprints = verify_params(params, registry, circuits, rep_delay)
    return params, execution, program, fingerprints, tag


def submit(service, out):
    registry, circuits = frozen()
    intent_file = out / "submission-intent.json"
    require(not intent_file.exists(), "Existing submission intent. Recover or collect by tag only.")
    backend = service.backend("ibm_fez")
    config = backend.configuration()
    require(backend.status().operational and "dynamic_circuits" in config.supported_features
            and {"measure", "reset", "if_else"} <= set(config.supported_instructions),
            "Fez live dynamic compatibility gate failed")
    require(SHOTS <= config.max_shots, "Authorized shot count exceeds backend support")
    tagged = [job.job_id() for tag in (TAG, "tg-shor-05")
              for job in service.jobs(backend_name=backend.name, job_tags=[tag], limit=4)]
    require(not tagged, f"Existing TG-SHOR-05 job IDs: {tagged}")
    calibration = {}
    reviews = [
        inspect_circuit(c, {**row, "arm": row["mode"], "metrics": {
            "physical_sites": row["physical_sites"], "native_ops_worst_path": row["ops"],
        }}, backend, calibration)
        for c, row in zip(circuits, registry["registry_rows"], strict=True)
    ]
    require(not any(row["issues"] for row in reviews), "Frozen recursive operand checks failed")
    rep_delay = config.default_rep_delay
    params, execution, program, fingerprints, tag = prepare_program(registry, circuits, rep_delay, backend)
    session = service._api_clients[backend._instance]._session
    require(isinstance(session, RetrySession), "Unknown Runtime submission transport")
    remaining = service.usage()["usage_remaining_seconds"]
    require(remaining >= MIN_BALANCE, f"Only {remaining} seconds remaining. Expected at least {MIN_BALANCE}.")

    out.mkdir(parents=True, exist_ok=True)
    properties = backend.properties()
    save_gzip(out / "fez-backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
    write_json(out / "live-circuit-checks.json", reviews)
    intent = {
        "created_at_utc": utc_now(), "backend": backend.name, "tag": tag,
        "authorization": "User authorized the TG-SHOR-05-only timing override and chose 2,048 shots with an 11-second limit",
        "timing_override": True,
        "frozen_registry_shots_per_pub": registry["shots_per_pub"],
        "authorized_shots_per_pub": SHOTS, "requested_max_execution_time_s": LIMIT,
        "balance_before_seconds": remaining, "projected_balance_at_requested_limit": remaining - LIMIT,
        "qpy_sha256": registry["qpy_sha256"], "pub_order": registry["order"],
        "recursive_native_fingerprints": fingerprints, "rep_delay_s": rep_delay,
        "calibration_timestamp": properties.last_update_date.isoformat(),
        "twirling": False, "dynamical_decoupling": False, "additional_jobs": 0,
    }

    def audit_post(payload):
        require(
            payload["program_id"] == "executor" and payload["backend"] == backend.name
            and payload["cost"] == LIMIT and payload["params"] == params
            and payload["tags"] == [TAG, tag],
            "Outbound job differs from the verified request",
        )
        save_gzip(out / "submitted-payload.json.gz", json.dumps(payload).encode())

    with intent_file.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2, sort_keys=True)
        stream.write("\n")
    print(f"Submitting the single frozen job with {remaining} seconds remaining", flush=True)
    with single_post(session, audit_post) as attempts:
        try:
            job = Executor(mode=backend, options=execution).run(program)
            write_json(out / "job.json", {"id": job.job_id(), "tag": tag})
        finally:
            write_json(out / "transport.json", attempts)
    require(attempts["posts"] == 1, "Expected exactly one Runtime execution POST")
    print(job.job_id(), flush=True)


def collect(service, out):
    registry, circuits = frozen()
    intent = json.loads((out / "submission-intent.json").read_text())
    job_file = out / "job.json"
    if job_file.exists():
        job = service.job(json.loads(job_file.read_text())["id"])
    else:
        matches = service.jobs(job_tags=[intent["tag"]], limit=2)
        require(len(matches) == 1, "No unique provider job for this intent. Keep the submission lock.")
        (job,) = matches
        write_json(job_file, {"id": job.job_id(), "tag": intent["tag"], "recovered_from_tag": True})

    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in {"DONE", "ERROR", "CANCELLED"}:
        return False
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    billed = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {
        "job_id": job.job_id(), "status": status, "checked_at_utc": utc_now(), "job_metrics": metrics,
        "actual_billed_qpu_seconds": billed,
        "remaining_account_seconds": service.usage()["usage_remaining_seconds"],
        "provider_inputs_verified": False, "raw_counts_verified": False,
    }
    try:
        if status == "DONE":
            raw_file = out / "provider-result.json.gz"
            if not raw_file.exists():
                raw = job._api_client.job_results(job.job_id())
                save_gzip(raw_file, raw.encode())
                write_json(out / "execution-chunks.json", json.loads(raw)["metadata"]["chunk_timing"])
            result = job.result()
            counts = {}
            for circuit, pub in zip(circuits, result, strict=True):
                bit_array = getattr(pub.data, circuit.cregs[0].name)
                counts[circuit.name] = bit_array.get_counts()
            write_json(out / "counts.json", counts)
            receipt["raw_counts_verified"] = all(
                sum(row.values()) == SHOTS and all(len(key) == 4 and set(key) <= {"0", "1"} for key in row)
                for row in counts.values()
            )
            receipt["unused_padding_one_counts"] = sum(
                count for row in counts.values() for key, count in row.items() if key.startswith("1")
            )
        elif status == "ERROR":
            receipt["provider_error"] = job.error_message()

        # Retrieve the provider wire schema rather than the SDK's decoded Python objects.
        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        save_gzip(out / "provider-inputs.json.gz", json.dumps(params).encode())
        fingerprints = verify_params(params, registry, circuits, intent["rep_delay_s"])
        write_json(out / "provider-input-fingerprints.json", fingerprints)
        submitted = json.loads(gzip.decompress((out / "submitted-payload.json.gz").read_bytes()))
        receipt["provider_inputs_verified"] = fingerprints == intent["recursive_native_fingerprints"]
        receipt["provider_params_equal_submitted"] = params == submitted["params"]
    finally:
        write_json(out / "billing.json", receipt)
    print(f"Finalized billed seconds: {billed}; remaining: {receipt['remaining_account_seconds']}", flush=True)
    return billed is not None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("selftest", "submit", "watch"))
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.action == "selftest":
        registry, circuits = frozen()
        _, execution, _, fingerprints, _ = prepare_program(registry, circuits, 0.00025)
        require(execution.max_execution_time == LIMIT and len(fingerprints) == 16, "Self-test contract mismatch")
        print(f"All 16 frozen circuits survived Executor serialization at {SHOTS} shots and {LIMIT} seconds.")
    elif args.out is None:
        parser.error("--out is required for submit and watch")
    else:
        service = QiskitRuntimeService()
        if args.action == "submit":
            submit(service, args.out)
        else:
            while not collect(service, args.out):
                sleep(20)


if __name__ == "__main__":
    main()
