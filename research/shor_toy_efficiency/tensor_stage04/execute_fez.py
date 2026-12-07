"""Guarded job-mode execution and read-only collection of frozen TG-SHOR-04 PUBs."""

import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import gzip
from io import BytesIO
import json
from pathlib import Path
from time import sleep
from unittest.mock import patch
from zipfile import ZipFile

from qiskit import qpy
from qiskit_ibm_runtime import Executor, QiskitRuntimeService
from qiskit_ibm_runtime.api.session import RetrySession
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS
from urllib3.util import Retry

from build import jhash, signature
from live_gate import inspect_circuit, write_json
from verify_payload import verify

ZIP = Path(__file__).resolve().parent / "live_fez_gate" / "tg-shor-04-original.zip"
TAG = "tg-shor04"
RESERVE = 74
CAP = 9
SHOTS = 1024
CONVERTER = QUANTUM_PROGRAM_PARAMS_CONVERTERS[Executor._SCHEMA_VERSION]


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def require(ok, why):
    if not ok:
        raise ValueError(why)


def frozen(number):
    verify(ZIP)
    with ZipFile(ZIP) as archive:
        registry = json.loads(archive.read("registry.json"))
        group = registry["groups"][number - 1]
        circuits = qpy.load(BytesIO(archive.read(group["file"])))
    records = [row for row in registry["registry_rows"] if row["job"] == number]
    require(
        group["job"] == number and len(circuits) == group["pubs"] == 6
        and group["shots_per_pub"] == SHOTS
        and group["order"] == [c.name for c in circuits] == [row["name"] for row in records],
        "Frozen group or PUB order mismatch",
    )
    return group, circuits, records


def program_fingerprints(program, circuits, records):
    require(program.shots == SHOTS and len(program.items) == len(circuits), "Executor shot or PUB mismatch")
    fingerprints = {}
    for item, circuit, row in zip(program.items, circuits, records, strict=True):
        actual = item.circuit
        require(
            actual.name == circuit.name and actual.num_qubits == circuit.num_qubits
            and actual.cregs == circuit.cregs and actual.global_phase == circuit.global_phase,
            f"Executor circuit header mismatch for {circuit.name}",
        )
        actual_sig = signature(actual)
        require(
            actual_sig == row["ordered_native"]
            and jhash(actual_sig) == row["ordered_native_sha256"]
            and actual.data == circuit.data,
            f"Executor changed original instructions for {circuit.name}",
        )
        fingerprints[actual.name] = jhash(actual_sig)
    return fingerprints


def prepare_program(circuits, records, rep_delay, tag, backend=None):
    options = SamplerOptions(max_execution_time=CAP)
    options.execution.init_qubits = True
    options.execution.rep_delay = rep_delay
    options.twirling.enable_gates = False
    options.twirling.enable_measure = False
    options.dynamical_decoupling.enable = False
    options.environment.job_tags = [TAG, tag]
    program, executor_options = prepare(circuits, options, shots=SHOTS, backend=backend)
    program._semantic_role = "sampler_v2"
    program_fingerprints(program, circuits, records)
    encoded = CONVERTER.encoder(program, executor_options).model_dump(mode="json")
    fingerprints = verify_params(encoded, circuits, records, rep_delay)
    return program, executor_options, encoded, fingerprints


def verify_params(params, circuits, records, rep_delay):
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[params["schema_version"]]
    program, options = converter.decoder(converter.model.model_validate(params))
    require(
        options.execution.init_qubits is True and options.execution.rep_delay == rep_delay,
        "Executor shot initialization or repetition delay changed",
    )
    return program_fingerprints(program, circuits, records)


def save_gzip(path, contents):
    path.write_bytes(gzip.compress(contents, mtime=0))


@contextmanager
def single_post(session, preflight):
    """Disable adapter retries and redirects and block a second execution POST."""
    adapters = list({id(adapter): adapter for adapter in session.adapters.values()}.values())
    require(adapters, "Missing Runtime HTTP adapters")
    saved = [(adapter, adapter.max_retries) for adapter in adapters]
    original = session.post
    attempts = {"posts": 0, "status_code": None}

    def post(url, **kwargs):
        require(attempts["posts"] == 0, "Second Runtime POST blocked")
        require(url.rstrip("/").lower().endswith("/jobs"), "Unexpected Runtime POST endpoint")
        preflight(json.loads(kwargs["data"]))
        attempts["posts"] += 1
        response = original(url, allow_redirects=False, **kwargs)
        attempts["status_code"] = response.status_code
        require(not 300 <= response.status_code < 400, "Runtime POST redirection blocked")
        return response

    try:
        for adapter, _ in saved:
            adapter.max_retries = Retry(total=0, connect=0, read=0, status=0, redirect=0, other=0)
        with patch.object(session, "post", post):
            yield attempts
    finally:
        for adapter, retry in saved:
            adapter.max_retries = retry


def submit(service, number, out):
    group, circuits, records = frozen(number)
    tagged = f"{TAG}-j{number}-{group['sha256'][:16]}"
    require(not (out / "submission-intent.json").exists(), "Existing submission intent. Use collect only.")
    require(not service.jobs(job_tags=[tagged], limit=2), "Job already exists for this frozen group")
    backend = service.backend("ibm_fez")
    status = backend.status()
    configuration = backend.configuration()
    require(
        status.operational and "dynamic_circuits" in configuration.supported_features
        and {"if_else", "measure", "reset"} <= set(configuration.supported_instructions),
        "Fez operational or dynamic capability gate failed",
    )
    calibration = {}
    assessed = [inspect_circuit(c, row, backend, calibration) for c, row in zip(circuits, records, strict=True)]
    require(all(not row["issues"] for row in assessed), "Live recursive instruction gate failed")
    remaining = service.usage()["usage_remaining_seconds"]
    if number == 1:
        require(remaining >= RESERVE + 2 * CAP, f"Insufficient initial allocation: {remaining} seconds")
    else:
        first = json.loads((out.parent / "job1" / "billing.json").read_text())
        actual = first["actual_billed_qpu_seconds"]
        require(first["provider_inputs_verified"] and first["raw_counts_verified"], "Job 1 receipts incomplete")
        require(
            actual is not None and actual <= CAP and remaining >= RESERVE + CAP,
            f"Job 2 budget gate failed: job 1 billed {actual} seconds, {remaining} seconds remain",
        )

    rep_delay = configuration.default_rep_delay
    program, options, encoded, fingerprints = prepare_program(circuits, records, rep_delay, tagged, backend)
    session = service._api_clients[backend._instance]._session
    require(isinstance(session, RetrySession), "Unknown submission transport")
    out.mkdir(parents=True, exist_ok=True)
    write_json(out / "live-circuit-checks.json", assessed)
    save_gzip(out / "fez-properties.json.gz", json.dumps(backend.properties().to_dict(), default=str).encode())
    intent = {
        "created_at_utc": utc_now(), "backend": backend.name, "job_number": number,
        "tag": tagged, "authorization": "User explicitly said 'override do it' after the timing blocker",
        "conservative_pre_submission_timing_gate_overridden": True,
        "remaining_before_seconds": remaining, "requested_max_execution_time_s": CAP,
        "qpy_sha256": group["sha256"], "pub_order": group["order"], "shots_per_pub": SHOTS,
        "rep_delay_s": rep_delay, "recursive_native_fingerprints": fingerprints,
        "twirling": False, "dynamical_decoupling": False, "extra_circuits": 0,
        "calibration_timestamp": backend.properties().last_update_date.isoformat(),
    }

    def audit_post(payload):
        require(
            payload["backend"] == backend.name and payload["program_id"] == "executor"
            and payload["cost"] == CAP and payload["tags"] == [TAG, tagged] and payload["params"] == encoded,
            "Outbound request does not match the reviewed Executor parameters",
        )
        save_gzip(out / "submitted-payload.json.gz", json.dumps(payload).encode())

    with (out / "submission-intent.json").open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2, sort_keys=True)
        stream.write("\n")
    print(f"Submitting frozen job {number} once with {remaining} seconds remaining", flush=True)
    with single_post(session, audit_post) as attempts:
        try:
            job = Executor(mode=backend, options=options).run(program)
            write_json(out / "job.json", {"id": job.job_id(), "tag": tagged})
        finally:
            write_json(out / "transport.json", attempts)
    require(attempts["posts"] == 1, "Expected exactly one execution POST")
    print(job.job_id(), flush=True)


def collect(service, number, out):
    _, circuits, records = frozen(number)
    intent = json.loads((out / "submission-intent.json").read_text())
    job_file = out / "job.json"
    if job_file.exists():
        job = service.job(json.loads(job_file.read_text())["id"])
    else:
        matches = service.jobs(job_tags=[intent["tag"]], limit=2)
        require(len(matches) == 1, "No unique provider ID found for the existing intent. Keep the submit lock.")
        (job,) = matches
        write_json(job_file, {"id": job.job_id(), "tag": intent["tag"], "recovered_from_tag": True})

    job_status = job.status()
    print(f"{job.job_id()} {job_status}", flush=True)
    if job_status not in {"DONE", "ERROR", "CANCELLED"}:
        return False
    metrics = job.metrics()
    usage = metrics.get("usage", {})
    actual = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {
        "job_id": job.job_id(), "status": job_status, "checked_at_utc": utc_now(),
        "job_metrics": metrics, "actual_billed_qpu_seconds": actual,
        "remaining_account_seconds": service.usage()["usage_remaining_seconds"],
        "provider_inputs_verified": False, "raw_counts_verified": False,
    }
    try:
        if job_status == "DONE" and not (out / "provider-result.json.gz").exists():
            raw = job._api_client.job_results(job.job_id())
            save_gzip(out / "provider-result.json.gz", raw.encode() if isinstance(raw, str) else raw)
        # The SDK's job.inputs eagerly decodes programs into Python objects.
        # Keep the provider's serialized wire representation for replay.
        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(
            endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT,
        ).json()["params"]
        save_gzip(out / "provider-inputs.json.gz", json.dumps(params).encode())
        fingerprints = verify_params(params, circuits, records, intent["rep_delay_s"])
        require(fingerprints == intent["recursive_native_fingerprints"], "Provider fingerprints differ")
        write_json(out / "provider-input-fingerprints.json", fingerprints)
        receipt["provider_inputs_verified"] = True
        if job_status == "DONE":
            result = job.result()
            counts = {}
            for circuit, pub in zip(circuits, result, strict=True):
                register = getattr(pub.data, circuit.cregs[0].name)
                raw_counts = register.get_counts()
                require(
                    register.num_shots == SHOTS and sum(raw_counts.values()) == SHOTS
                    and all(len(key) == 4 and set(key) <= {"0", "1"} for key in raw_counts),
                    f"Invalid provider counts for {circuit.name}",
                )
                counts[circuit.name] = raw_counts
            write_json(out / "counts.json", counts)
            receipt["raw_counts_verified"] = True
    finally:
        write_json(out / "billing.json", receipt)
    print(f"Billed seconds: {actual}; remaining seconds: {receipt['remaining_account_seconds']}", flush=True)
    return actual is not None


def selftest():
    from types import SimpleNamespace
    from unittest.mock import Mock

    for number in (1, 2):
        group, circuits, records = frozen(number)
        prepare_program(circuits, records, 0.00025, f"{TAG}-j{number}-{group['sha256'][:16]}")
    adapter = SimpleNamespace(max_retries=None)
    session = SimpleNamespace(adapters={"https://": adapter}, post=Mock(return_value=SimpleNamespace(status_code=200)))
    with single_post(session, lambda payload: require(payload == {}, "Unexpected test body")) as attempts:
        session.post("/jobs", data="{}")
        try:
            session.post("/jobs", data="{}")
        except ValueError:
            pass
        require(attempts["posts"] == 1 and adapter.max_retries.total == 0, "Guard test failed")
    session.post.assert_called_once_with("/jobs", allow_redirects=False, data="{}")
    print("Both frozen groups passed Executor serialization. One-shot transport guard passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("selftest", "submit", "collect", "watch"))
    parser.add_argument("--job", type=int, choices=(1, 2))
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.action == "selftest":
        selftest()
    elif args.job and args.out:
        service = QiskitRuntimeService()
        if args.action == "watch":
            while not collect(service, args.job, args.out):
                sleep(20)
        else:
            {"submit": submit, "collect": collect}[args.action](service, args.job, args.out)
    else:
        parser.error("submit, collect and watch require --job and --out")


if __name__ == "__main__":
    main()
