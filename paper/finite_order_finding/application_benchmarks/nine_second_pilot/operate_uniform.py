"""Execute the separately approved uniform pilot once, then collect provider records."""

import argparse
from datetime import datetime, timezone
import gzip
import json
import logging
from pathlib import Path
import sys
from time import sleep

from qiskit_ibm_runtime.api.session import RetrySession
from qiskit_ibm_runtime.decoders.executor.decoder import ExecutorResultDecoder
from qiskit_ibm_runtime.decoders.executor_sampler.decoder import ClientSideSamplerResultDecoder
from qiskit_ibm_runtime.runtime_options import RuntimeOptions

from uniform_448 import (HERE, SHOTS, TAG, TOTAL, analyze, digest, original_packet, pilot, prepared_request,
                         qiskit_version, runtime, uniform_plan, verify_wire, write)
from review_admission import native_checks, scheduling

# Reuse the existing audited HTTP guard for this account.
sys.path.insert(0, str(HERE.parents[3] / "research/shor_toy_efficiency/tensor_stage04"))
from execute_fez import single_post
sys.path.pop(0)

FROZEN = HERE / "uniform_448_receipts"
TERMINAL = {"DONE", "ERROR", "CANCELLED"}


def now():
    return datetime.now(timezone.utc).isoformat()


def gzip_file(path, raw):
    path.write_bytes(gzip.compress(raw, mtime=0))


def load_frozen():
    admission = json.loads((FROZEN / "admission.json").read_bytes())
    path = FROZEN / "packet.json"
    packet = json.loads(path.read_bytes())
    raw = gzip.decompress((FROZEN / "runtime-envelope.json.gz").read_bytes())
    embedding, circuits, fingerprints = original_packet()
    pilot.require(digest(path) == admission["packet_sha256"]
                  and digest(FROZEN / "plan.json") == packet["plan_sha256"]
                  and json.loads((FROZEN / "plan.json").read_bytes()) == uniform_plan()
                  and embedding["physical_qpy_sha256"] == packet["physical_qpy_sha256"]
                  and fingerprints == packet["physical_fingerprints"]
                  and pilot.sha(raw) == packet["runtime_envelope_sha256"] == admission["runtime_envelope_sha256"],
                  "Frozen packet identities")
    rep = json.loads(raw)["params"]["options"]["rep_delay"]
    verify_wire(raw, circuits, fingerprints, rep)
    return admission, packet, circuits, raw, rep


def submit(service, out, approved_packet, previous_local_attempt=None):
    out.mkdir(parents=True, exist_ok=True)
    lock = out / "submission-intent.json"
    pilot.require(not lock.exists(), "Existing intent. Use read-only collection.")
    admission, packet, circuits, wire, rep = load_frozen()
    pilot.require(approved_packet == admission["packet_sha256"], "Explicit authorization for frozen packet")
    if previous_local_attempt is not None:
        prior = json.loads((previous_local_attempt / "submission-intent.json").read_bytes())
        recorded = json.loads((previous_local_attempt / "transport.json").read_bytes())
        pilot.require(prior["packet_sha256"] == approved_packet and recorded == {"posts": 0, "status_code": None}
                      and not (previous_local_attempt / "job.json").exists()
                      and not (previous_local_attempt / "submitted-envelope.json.gz").exists(),
                      "Previous attempt must be proven local-only")
        write(out / "pre-post-local-guard.json", {"intent": prior, "transport": recorded,
              "reason": "Executor added its default outer WARNING log level. The guarded POST never reached IBM.",
              "resolution": "RuntimeOptions omits the logging field and the mocked request is byte-identical."})
    backend = service.backend("ibm_fez")
    cfg, status = backend.configuration(), backend.status()
    pilot.require(status.operational and "dynamic_circuits" in cfg.supported_features
                  and cfg.default_rep_delay == rep and cfg.max_shots >= SHOTS
                  and (cfg.max_experiments is None or cfg.max_experiments >= len(circuits)),
                  "Current Fez support and default timing")
    props = backend.properties()
    resources, operands = native_checks(backend, circuits, packet["physical_fingerprints"], props)
    write(out / "submission-resources.json", {"circuits": resources, "calibrated_operands": operands})
    gzip_file(out / "submission-calibration.json.gz", json.dumps(props.to_dict(), default=str).encode())
    timing = scheduling(backend, circuits, resources, cfg)
    gzip_file(out / "submission-timing.json.gz", json.dumps(timing, indent=2).encode())
    pilot.require(all(x["verified_locally"] for x in timing["local_asap"]), "Local scheduling verification")
    pilot.require(not service.jobs(backend_name=backend.name, job_tags=[TAG], limit=2),
                  "Existing tagged pilot job")
    _, _, rebuilt = prepared_request(backend, circuits, packet["physical_fingerprints"], rep)
    pilot.require(rebuilt == wire, "Live reserialization changed the frozen Runtime request")
    expected = json.loads(wire)
    transport = service._api_clients[backend._instance]._session
    pilot.require(isinstance(transport, RetrySession), "Unknown Runtime transport")
    balance = service.usage()["usage_remaining_seconds"]
    pilot.require(balance >= pilot.PROPOSED_CAP, "Live balance below requested eight-second limit")
    intent = {"created_at_utc": now(), "backend": backend.name, "tag": TAG, "packet_sha256": approved_packet,
              "frozen_wire_sha256": packet["runtime_envelope_sha256"], "physical_qpy_sha256": packet["physical_qpy_sha256"],
              "pub_roster": packet["roster"], "total_shots": TOTAL, "requested_runtime_limit_seconds": pilot.PROPOSED_CAP,
              "balance_before_seconds": balance, "device_status": status.status_msg,
              "calibration_timestamp": props.last_update_date.isoformat(),
              "authorization": {"more_than_two_chunks_accepted": True, "billed_charge_over_eight_seconds_accepted": True,
                                "one_second_reserve_may_be_used": True, "maximum_jobs": 1}}

    def audit(body):
        pilot.require(body == expected and body["cost"] == pilot.PROPOSED_CAP, "Actual Runtime request changed")
        gzip_file(out / "submitted-envelope.json.gz", json.dumps(body).encode())

    with lock.open("x", encoding="utf-8", newline="\n") as f:
        json.dump(intent, f, indent=2)
        f.write("\n")
    print(f"Submitting the authorized frozen pilot with {balance} QPU seconds available.", flush=True)
    with single_post(transport, audit) as attempts:
        try:
            options = RuntimeOptions(backend=backend, max_execution_time=pilot.PROPOSED_CAP,
                                     job_tags=[TAG], log_level=None)
            job = service._run(program_id="executor", options=options, inputs=expected["params"])
            write(out / "job.json", {"id": job.job_id(), "tag": TAG})
            print(job.job_id(), flush=True)
        finally:
            write(out / "transport.json", attempts)
    pilot.require(attempts["posts"] == 1, "Execution POST count")


def recover_job(service, out, intent):
    known = out / "job.json"
    if known.exists():
        return service.job(json.loads(known.read_bytes())["id"])
    jobs = service.jobs(backend_name=intent["backend"], job_tags=[intent["tag"]], limit=2)
    pilot.require(len(jobs) <= 1, "More than one provider match")
    if jobs:
        job = jobs[0]
        write(known, {"id": job.job_id(), "tag": intent["tag"], "recovered_by_tag": True})
        return job
    return None


def collect(service, out):
    _, packet, circuits, frozen, rep = load_frozen()
    intent = json.loads((out / "submission-intent.json").read_bytes())
    job = recover_job(service, out, intent)
    if job is None:
        print("No provider job visible yet. Submission lock retained.", flush=True)
        return False
    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in TERMINAL:
        return False
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    charged = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    execution = {"checked_at_utc": now(), "job_id": job.job_id(), "backend": job.backend().name, "status": status,
                 "job_metrics": metrics, "actual_billed_qpu_seconds": charged,
                 "remaining_account_seconds": service.usage()["usage_remaining_seconds"],
                 "provider_fingerprints_verified": False, "provider_parameters_equal_submitted": False,
                 "counts_verified": False}
    execution.update({k: intent[k] for k in ("packet_sha256", "physical_qpy_sha256", "pub_roster", "total_shots",
                                             "requested_runtime_limit_seconds", "balance_before_seconds")})
    transport = out / "transport.json"
    execution["one_guarded_submission"] = transport.exists() and json.loads(transport.read_bytes())["posts"] == 1
    try:
        if status == "DONE":
            raw_path = out / "provider-result.json.gz"
            if not raw_path.exists():
                gzip_file(raw_path, job._api_client.job_results(job.job_id()).encode())
            raw = json.loads(gzip.decompress(raw_path.read_bytes()))
            write(out / "execution-chunks.json", raw["metadata"].get("chunk_timing"))
            schedules = {c.name: row.get("metadata", {}).get("scheduler_timing")
                         for c, row in zip(circuits, raw["data"], strict=True)}
            gzip_file(out / "scheduler-timing.json.gz", json.dumps(schedules).encode())
            counts = {c.name: getattr(r.data, c.cregs[0].name).get_counts()
                      for c, r in zip(circuits, job.result(), strict=True)}
            write(out / "counts.json", counts)
            execution["counts_sha256"] = digest(out / "counts.json")
            execution["counts_verified"] = list(counts) == list(pilot.ORDER) and all(
                sum(row.values()) == SHOTS and all(len(k) == 4 and set(k) <= {"0", "1"} for k in row)
                for row in counts.values())
            execution["pubs_with_scheduler_timing"] = sum(v is not None for v in schedules.values())
        else:
            if status == "ERROR":
                execution["provider_error"] = job.error_message()
            try:
                raw = job._api_client.job_results(job.job_id())
            except runtime.exceptions.IBMRuntimeError as error:
                execution["provider_result_read_error"] = str(error)
            else:
                gzip_file(out / "provider-result.json.gz", raw.encode())

        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        gzip_file(out / "provider-inputs.json.gz", json.dumps(params).encode())
        frozen_body = json.loads(frozen)
        verify_wire(json.dumps({**frozen_body, "params": params}), circuits, packet["physical_fingerprints"], rep)
        write(out / "provider-input-fingerprints.json", packet["physical_fingerprints"])
        execution["provider_fingerprints_verified"] = True
        submitted = json.loads(gzip.decompress((out / "submitted-envelope.json.gz").read_bytes()))
        execution["provider_parameters_equal_submitted"] = params == submitted["params"] == frozen_body["params"]
    finally:
        write(out / "execution.json", execution)
    if charged is not None:
        print(json.dumps(execution), flush=True)
    return charged is not None


def replay_execution(out):
    manifest = json.loads((out / "artifact-sha256.json").read_bytes())
    pilot.require(set(manifest) == {p.name for p in out.iterdir() if p.is_file() and p.name != "artifact-sha256.json"},
                  "Execution archive file roster")
    for name, expected in manifest.items():
        pilot.require(digest(out / name) == expected, "Execution artifact hash " + name)
    admission, packet, circuits, wire, rep = load_frozen()
    execution = json.loads((out / "execution.json").read_bytes())
    intent = json.loads((out / "submission-intent.json").read_bytes())
    provider = json.loads(gzip.decompress((out / "provider-inputs.json.gz").read_bytes()))
    submitted = json.loads(gzip.decompress((out / "submitted-envelope.json.gz").read_bytes()))
    expected = json.loads(wire)
    pilot.require(execution["packet_sha256"] == intent["packet_sha256"] == admission["packet_sha256"]
                  and submitted == expected and provider == submitted["params"]
                  and json.loads((out / "transport.json").read_bytes()) == {"posts": 1, "status_code": 200},
                  "Execution packet, single guarded POST or provider input mismatch")
    verify_wire(json.dumps({**submitted, "params": provider}), circuits, packet["physical_fingerprints"], rep)
    raw = gzip.decompress((out / "provider-result.json.gz").read_bytes()).decode()
    result = ClientSideSamplerResultDecoder.decode(ExecutorResultDecoder.decode(raw))
    counts = {c.name: getattr(r.data, c.cregs[0].name).get_counts() for c, r in zip(circuits, result, strict=True)}
    pilot.require(counts == json.loads((out / "counts.json").read_bytes())
                  and execution["counts_sha256"] == digest(out / "counts.json"), "Raw counts replay")
    pilot.require(json.loads(raw)["metadata"].get("chunk_timing")
                  == json.loads((out / "execution-chunks.json").read_bytes()), "Provider timing replay")
    pilot.require(analyze(counts) == json.loads((out / "analysis.json").read_bytes()), "Exploratory analysis replay")
    print(f"Verified {len(manifest)} archive digests, all 16 provider PUBs and the exploratory analysis.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=("check", "submit", "collect", "replay-execution"))
    p.add_argument("--out", type=Path)
    p.add_argument("--authorize-packet-sha256")
    p.add_argument("--previous-local-attempt", type=Path)
    a = p.parse_args()
    pilot.require(qiskit_version == "2.6.2" and runtime.__version__ == "0.52.0", "Pinned SDK")
    if a.action == "check":
        admission, _, circuits, _, _ = load_frozen()
        print(f"Verified the frozen packet {admission['packet_sha256']} and all {len(circuits)} runtime PUBs.")
    else:
        pilot.require(a.out is not None, "Output directory is required")
        logging.getLogger("qiskit_ibm_runtime").setLevel(logging.ERROR)
        if a.action == "submit":
            pilot.require(a.authorize_packet_sha256 is not None, "Explicit authorization required")
            submit(runtime.QiskitRuntimeService(), a.out, a.authorize_packet_sha256, a.previous_local_attempt)
        elif a.action == "replay-execution":
            replay_execution(a.out)
        else:
            service = runtime.QiskitRuntimeService()
            while not collect(service, a.out):
                sleep(20)
