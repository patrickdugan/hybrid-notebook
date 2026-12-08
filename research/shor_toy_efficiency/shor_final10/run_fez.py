"""Submit SHOR-FINAL10 once after explicit authorization, or collect it read-only."""

import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import gzip
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
from tempfile import TemporaryDirectory
from time import sleep
from unittest.mock import patch

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.api.session import RetrySession
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits
from urllib3.util.retry import Retry

from build import fingerprint, readmap
from prepare_live import P, ck, prepare_wire, sha, verify_runtime_params, write
from select_path import verify_archive

HERE = Path(__file__).resolve().parent
FROZEN = HERE / "live_fez_gate"
LIMIT = P["hardware"]["maxExecutionSeconds"]
RESERVE = 60
TAG = "shor-final10"


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def save_gzip(path, value):
    path.write_bytes(gzip.compress(value, mtime=0))


@contextmanager
def single_post(session, audit):
    retries = {adapter: adapter.max_retries for adapter in session.adapters.values()}
    ck(retries, "No Runtime HTTP adapters")
    original = session.post
    attempts = {"posts": 0, "status_code": None}

    def post(url, **kwargs):
        ck(attempts["posts"] == 0 and url.rstrip("/").lower().endswith("/jobs"),
           "Unexpected additional POST or endpoint")
        audit(json.loads(kwargs["data"]))
        attempts["posts"] += 1
        response = original(url, allow_redirects=False, **kwargs)
        attempts["status_code"] = response.status_code
        ck(not 300 <= response.status_code < 400, "Runtime redirect blocked")
        return response

    try:
        for adapter in retries:
            adapter.max_retries = Retry(total=0, connect=0, read=0, status=0, redirect=0, other=0)
        with patch.object(session, "post", post):
            yield attempts
    finally:
        for adapter, policy in retries.items():
            adapter.max_retries = policy


def frozen():
    ck(qiskit.__version__ == P["qiskit"] and runtime.__version__ == P["runtime"], "Pinned SDK versions")
    with TemporaryDirectory() as temp:
        receipt, artifact = verify_archive(FROZEN / "shor-final10-original.zip", Path(temp) / "bundle")
    admitted = json.loads(gzip.decompress((FROZEN / "admission-full.json.gz").read_bytes()))
    path = admitted["physicalPath"]
    qpy_path = FROZEN / "physical.qpy"
    ck(sha(qpy_path) == admitted["physicalQpySha256"], "Frozen physical QPY hash")
    with qpy_path.open("rb") as stream:
        circuits = qpy.load(stream)
    ck([c.name for c in circuits] == artifact["roster"], "Frozen order")
    for circuit, original, physical in zip(circuits, receipt["registry"], admitted["native"], strict=True):
        expected = [{**op, "q": [path[q] for q in op["q"]]} for op in original["native"]]
        ck(fingerprint(circuit) == physical["native"] == expected
           and readmap(circuit) == physical["readoutMap"] == [path[q] for q in original["readoutMap"]],
           f"Frozen physical operands or readout map: {circuit.name}")
    return admitted, circuits


def fingerprints(circuits, sequences):
    return {
        circuit.name: sha256(json.dumps(rows, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        for circuit, rows in zip(circuits, sequences, strict=True)
    }


def submit(service, out):
    admitted, circuits = frozen()
    lock = out / "submission-intent.json"
    ck(not lock.exists(), "Existing submission intent. Use read-only recovery or collection.")
    backend = service.backend(P["hardware"]["backend"])
    config = backend.configuration()
    ck(backend.status().operational and config.max_shots >= P["shotsPerPub"]
       and (config.max_experiments is None or config.max_experiments >= len(circuits)), "Live Fez job limits")
    rep_delay = config.default_rep_delay
    ck(rep_delay == admitted["defaultRepDelaySeconds"], "Default repetition delay changed")
    path = admitted["physicalPath"]
    selected_calibration = []
    for record in admitted["selectedCalibration"]:
        name, operands = record["instruction"], tuple(record["operands"])
        ck(backend.target.instruction_supported(operation_name=name, qargs=operands),
           f"Unsupported live operand {name}{operands}")
        props = backend.target[name].get(operands)
        duration = props.duration if props is not None else None
        ck(name == "rz" or (duration is not None and isfinite(duration) and duration >= 0),
           f"Missing calibrated duration for {name}{operands}")
        selected_calibration.append({"instruction": name, "operands": operands, "durationSeconds": duration,
                                     "error": props.error if props is not None else None})
    for a, b in zip(path, path[1:]):
        ck(all(backend.target.instruction_supported(operation_name="cz", qargs=pair)
               for pair in ((a, b), (b, a))), "Frozen path CZ support")
    validate_isa_circuits(circuits, backend.target)
    for circuit in circuits:
        backend.check_faulty(circuit)

    tag = f"{TAG}-{admitted['physicalQpySha256'][:16]}"
    for prior_tag in (tag, TAG):
        ck(not service.jobs(backend_name=backend.name, job_tags=[prior_tag], limit=2), "Existing SHOR-FINAL10 job")
    program, execution, local_wire = prepare_wire(
        circuits, backend, LIMIT, rep_delay, tags=[TAG, tag], scheduler_timing=True,
    )
    expected = json.loads(local_wire)
    transport = service._api_clients[backend._instance]._session
    ck(isinstance(transport, RetrySession), "Unknown Runtime submission transport")
    remaining = service.usage()["usage_remaining_seconds"]
    ck(remaining >= LIMIT + RESERVE, f"Live allocation {remaining} cannot preserve the 60-second reserve")
    configured = expected["params"]["quantum_program"]["passthrough_data"]["post_processor"]["options"]
    ck(not configured["twirling"]["enable_gates"] and not configured["twirling"]["enable_measure"]
       and not configured["dynamical_decoupling"]["enable"], "Unexpected auxiliary execution options")

    out.mkdir(parents=True, exist_ok=True)
    properties = backend.properties()
    save_gzip(out / "fez-backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
    write(out / "live-selected-calibration.json", selected_calibration)
    intent = {
        "authorization": "User approved one frozen job, the six-second request, revised 60-second reserve and timing override.",
        "created_at_utc": utc_now(), "backend": backend.name, "tag": tag,
        "reserve_seconds": RESERVE, "requested_limit_seconds": LIMIT, "balance_before_seconds": remaining,
        "physical_path": path, "physical_qpy_sha256": admitted["physicalQpySha256"],
        "wire_fingerprints": fingerprints(circuits, [fingerprint(c) for c in circuits]),
        "readout_map": {c.name: readmap(c) for c in circuits},
        "pub_order": [c.name for c in circuits], "shots_per_pub": P["shotsPerPub"],
        "rep_delay_s": rep_delay, "calibration_timestamp": properties.last_update_date.isoformat(),
        "scheduler_timing_requested": True, "twirling": False, "dynamical_decoupling": False,
        "additional_jobs": 0,
    }

    def audit(payload):
        ck(payload == expected and payload["cost"] == LIMIT
           and payload["params"]["options"]["scheduler_timing"] is True, "Outbound wire mismatch")
        save_gzip(out / "submitted-payload.json.gz", json.dumps(payload).encode())

    with lock.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2, sort_keys=True)
        stream.write("\n")
    print(f"Submitting one guarded frozen job with {remaining} seconds available", flush=True)
    with single_post(transport, audit) as attempts:
        try:
            job = runtime.Executor(mode=backend, options=execution).run(program)
            write(out / "job.json", {"id": job.job_id(), "tag": tag})
        finally:
            write(out / "transport.json", attempts)
    ck(attempts["posts"] == 1, "Unexpected submission POST count")
    print(job.job_id(), flush=True)


def collect(service, out):
    _, circuits = frozen()
    intent = json.loads((out / "submission-intent.json").read_bytes())
    job_file = out / "job.json"
    if job_file.exists():
        job = service.job(json.loads(job_file.read_bytes())["id"])
    else:
        matches = service.jobs(job_tags=[intent["tag"]], limit=2)
        ck(len(matches) == 1, "Unresolved submission. Preserve the lock.")
        (job,) = matches
        write(job_file, {"id": job.job_id(), "tag": intent["tag"], "recovered": True})

    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in {"DONE", "ERROR", "CANCELLED"}:
        return False
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    billed = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {
        "job_id": job.job_id(), "status": status, "checked_at_utc": utc_now(), "job_metrics": metrics,
        "actual_billed_qpu_seconds": billed, "remaining_account_seconds": service.usage()["usage_remaining_seconds"],
        "provider_fingerprints_verified": False, "provider_parameters_equal_submitted": False,
        "counts_verified": False,
    }
    try:
        if status == "DONE":
            raw_path = out / "provider-result.json.gz"
            if not raw_path.exists():
                save_gzip(raw_path, job._api_client.job_results(job.job_id()).encode())
            raw = json.loads(gzip.decompress(raw_path.read_bytes()))
            write(out / "execution-chunks.json", raw["metadata"]["chunk_timing"])
            schedule = {
                circuit.name: item.get("metadata", {}).get("scheduler_timing")
                for circuit, item in zip(circuits, raw["data"], strict=True)
            }
            write(out / "scheduler-timing.json", schedule)
            receipt["pubs_with_scheduler_timing"] = sum(item is not None for item in schedule.values())
            counts = {
                c.name: getattr(pub.data, c.cregs[0].name).get_counts()
                for c, pub in zip(circuits, job.result(), strict=True)
            }
            write(out / "counts.json", counts)
            receipt["counts_verified"] = all(sum(row.values()) == P["shotsPerPub"]
                and all(len(k) == 5 and set(k) <= {"0", "1"} for k in row) for row in counts.values())
        elif status == "ERROR":
            receipt["provider_error"] = job.error_message()

        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        save_gzip(out / "provider-inputs.json.gz", json.dumps(params).encode())
        actual = fingerprints(circuits, verify_runtime_params(params, circuits, intent["rep_delay_s"]))
        write(out / "provider-input-fingerprints.json", actual)
        receipt["provider_fingerprints_verified"] = actual == intent["wire_fingerprints"]
        sent = json.loads(gzip.decompress((out / "submitted-payload.json.gz").read_bytes()))
        receipt["provider_parameters_equal_submitted"] = sent["params"] == params
    finally:
        write(out / "billing.json", receipt)
    print(f"Finalized usage {billed} seconds; balance {receipt['remaining_account_seconds']} seconds", flush=True)
    return billed is not None


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("submit", "watch", "selftest"))
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.action == "selftest":
        from types import SimpleNamespace
        from unittest.mock import Mock

        registered, circuits = frozen()
        prepare_wire(circuits, SimpleNamespace(name=P["hardware"]["backend"]), LIMIT,
                     registered["defaultRepDelaySeconds"], tags=[TAG], scheduler_timing=True)
        adapter = Mock(max_retries=None)
        session = SimpleNamespace(adapters={"https://": adapter},
                                  post=Mock(return_value=SimpleNamespace(status_code=200)))
        with single_post(session, lambda body: ck(body == {}, "Synthetic POST body")) as attempts:
            session.post("/jobs", data="{}")
            try:
                session.post("/jobs", data="{}")
            except ValueError:
                pass
            ck(attempts["posts"] == 1 and adapter.max_retries.total == 0, "Single-POST guard")
        session.post.assert_called_once_with("/jobs", allow_redirects=False, data="{}")
        print("Original ZIP, physical QPY, all three frozen circuit envelopes, and one-POST guard verified.")
    elif args.out is None:
        parser.error("--out is required")
    else:
        service = runtime.QiskitRuntimeService()
        if args.action == "submit":
            submit(service, args.out)
        else:
            while not collect(service, args.out):
                sleep(20)
