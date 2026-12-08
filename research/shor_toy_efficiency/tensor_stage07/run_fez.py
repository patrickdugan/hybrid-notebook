"""Single authorized TG-SHOR-07 submission and read-only collection."""

import argparse
import gzip
from io import BytesIO
import json
from pathlib import Path
import sys
from time import sleep
from zipfile import ZipFile

from qiskit import qpy
from qiskit_ibm_runtime import Executor, QiskitRuntimeService
from qiskit_ibm_runtime.api.session import RetrySession

from check_fez import inspect_live, prepare_executor, verify_runtime_params, write_json
from verify_payload import ck, verify

sys.path.append(str(Path(__file__).resolve().parents[1] / "tensor_stage04"))
from execute_fez import save_gzip, single_post, utc_now

ZIP = Path(__file__).resolve().parent / "live_fez_gate" / "tg-shor-07-original.zip"
TAG = "tg-shor07"
RESERVE = 64
LIMIT = 9


def frozen():
    verify(ZIP)
    with ZipFile(ZIP) as archive:
        registry = json.loads(archive.read("registry.json"))
        circuits = qpy.load(BytesIO(archive.read("job1.qpy")))
    ck(registry["shots_per_pub"] == 512 and registry["proposed_cap_seconds"] == LIMIT
       and len(circuits) == 16 and [c.name for c in circuits] == registry["order"], "Frozen PUB contract")
    return registry, circuits


def prepared(registry, circuits, backend, rep_delay):
    tag = f"{TAG}-j1-{registry['qpy_sha256'][:16]}"
    program, execution, wire, fingerprints = prepare_executor(
        circuits, registry, backend, rep_delay, tags=[TAG, tag], scheduler_timing=True,
    )
    params = json.loads(wire)
    ck(execution.max_execution_time == LIMIT and params["options"]["scheduler_timing"] is True,
       "Execution options changed")
    return tag, program, execution, params, fingerprints


def submit(service, out):
    registry, circuits = frozen()
    lock = out / "submission-intent.json"
    ck(not lock.exists(), "Existing intent. Recover or collect with read-only calls.")
    backend = service.backend("ibm_fez")
    config = backend.configuration()
    ck(backend.status().operational and "dynamic_circuits" in config.supported_features
       and {"measure", "reset", "if_else"} <= set(config.supported_instructions)
       and config.max_shots >= registry["shots_per_pub"]
       and (config.max_experiments is None or config.max_experiments >= len(circuits)), "Live Fez compatibility")
    rep_delay = config.default_rep_delay
    tag, program, execution, params, fingerprints = prepared(registry, circuits, backend, rep_delay)
    for existing_tag in (tag, TAG, "tg-shor-07"):
        ck(not service.jobs(backend_name=backend.name, job_tags=[existing_tag], limit=3), "Existing TG-SHOR-07 job")
    calibration = {}
    reviews = [
        inspect_live(c, r, backend, calibration)
        for c, r in zip(circuits, registry["registry_rows"], strict=True)
    ]
    session = service._api_clients[backend._instance]._session
    ck(isinstance(session, RetrySession), "Unknown submission transport")
    remaining = service.usage()["usage_remaining_seconds"]
    ck(remaining >= LIMIT + RESERVE, f"Live balance {remaining} cannot preserve {RESERVE} seconds at the full cap")

    properties = backend.properties()
    out.mkdir(parents=True, exist_ok=True)
    save_gzip(out / "fez-backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
    write_json(out / "live-circuit-checks.json", reviews)
    intent = {
        "authorization": "The user approved the single frozen job, 9-second requested limit and 64-second reserve, "
                         "then explicitly approved proceeding with timing and scheduling uncertainties.",
        "created_at_utc": utc_now(), "backend": backend.name, "tag": tag,
        "requested_max_execution_time_s": LIMIT, "reserve_seconds": RESERVE,
        "balance_before_seconds": remaining, "balance_at_full_requested_limit": remaining - LIMIT,
        "qpy_sha256": registry["qpy_sha256"], "pub_order": registry["order"],
        "shots_per_pub": registry["shots_per_pub"], "runtime_fingerprints": fingerprints,
        "rep_delay_s": rep_delay, "calibration_timestamp": properties.last_update_date.isoformat(),
        "scheduler_timing_requested": True, "twirling": False, "dynamical_decoupling": False,
        "additional_jobs": 0,
    }

    def audit(payload):
        ck(payload["backend"] == backend.name and payload["program_id"] == "executor"
           and payload["cost"] == LIMIT and payload["tags"] == [TAG, tag]
           and payload["params"] == params, "Changed outbound job")
        save_gzip(out / "submitted-payload.json.gz", json.dumps(payload).encode())

    with lock.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2, sort_keys=True)
        stream.write("\n")
    print(f"Submitting one guarded job with {remaining} seconds available", flush=True)
    with single_post(session, audit) as attempts:
        try:
            job = Executor(mode=backend, options=execution).run(program)
            write_json(out / "job.json", {"id": job.job_id(), "tag": tag})
        finally:
            write_json(out / "transport.json", attempts)
    ck(attempts["posts"] == 1, "Execution POST count")
    print(job.job_id(), flush=True)


def collect(service, out):
    registry, circuits = frozen()
    intent = json.loads((out / "submission-intent.json").read_bytes())
    id_path = out / "job.json"
    if id_path.exists():
        job = service.job(json.loads(id_path.read_bytes())["id"])
    else:
        matches = service.jobs(job_tags=[intent["tag"]], limit=2)
        ck(len(matches) == 1, "No unique provider job for existing intent. Keep the submission lock.")
        (job,) = matches
        write_json(id_path, {"id": job.job_id(), "tag": intent["tag"], "recovered": True})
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
        "provider_fingerprints_verified": False, "params_equal_submitted": False, "raw_counts_verified": False,
    }
    try:
        if status == "DONE":
            raw_path = out / "provider-result.json.gz"
            if not raw_path.exists():
                raw = job._api_client.job_results(job.job_id())
                save_gzip(raw_path, raw.encode())
            raw = json.loads(gzip.decompress(raw_path.read_bytes()))
            write_json(out / "execution-chunks.json", raw["metadata"]["chunk_timing"])
            schedule = {
                name: item.get("metadata", {}).get("scheduler_timing")
                for name, item in zip(registry["order"], raw["data"], strict=True)
            }
            write_json(out / "scheduler-timing.json", schedule)
            receipt["pubs_with_scheduler_timing"] = sum(value is not None for value in schedule.values())
            result = job.result()
            counts = {
                c.name: getattr(pub.data, c.cregs[0].name).get_counts()
                for c, pub in zip(circuits, result, strict=True)
            }
            write_json(out / "counts.json", counts)
            receipt["raw_counts_verified"] = all(
                sum(row.values()) == registry["shots_per_pub"]
                and all(len(key) == 4 and set(key) <= {"0", "1"} for key in row)
                for row in counts.values()
            )
        elif status == "ERROR":
            receipt["provider_error"] = job.error_message()

        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        wire = json.dumps(params).encode()
        save_gzip(out / "provider-inputs.json.gz", wire)
        fingerprints = verify_runtime_params(wire, circuits, registry, intent["rep_delay_s"])
        write_json(out / "provider-input-fingerprints.json", fingerprints)
        receipt["provider_fingerprints_verified"] = fingerprints == intent["runtime_fingerprints"]
        submitted = json.loads(gzip.decompress((out / "submitted-payload.json.gz").read_bytes()))
        receipt["params_equal_submitted"] = submitted["params"] == params
    finally:
        write_json(out / "billing.json", receipt)
    print(f"Finalized usage {billed} seconds; balance {receipt['remaining_account_seconds']} seconds", flush=True)
    return billed is not None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("selftest", "submit", "watch"))
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.action == "selftest":
        registry, circuits = frozen()
        _, _, _, _, rows = prepared(registry, circuits, None, 0.00025)
        ck(sum(len(row["barrier_instruction_indices"]) for row in rows) == 48, "Ordering directives")
        print("All 16 frozen PUBs and 48 barriers verified with scheduler metadata requested.")
    elif args.out is None:
        parser.error("--out is required")
    else:
        service = QiskitRuntimeService()
        if args.action == "submit":
            submit(service, args.out)
        else:
            while not collect(service, args.out):
                sleep(20)


if __name__ == "__main__":
    main()
