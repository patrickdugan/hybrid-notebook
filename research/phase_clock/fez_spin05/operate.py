"""Execute the separately authorized one-job FEZ-SPIN05 run and collect receipts."""

import argparse
import gzip
from io import BytesIO
import json
from pathlib import Path
from time import sleep

from prepare_live import (CAP, H, P, ROSTER, SHOTS, TAG, check_backend, ck, digest, fingerprint, frozen,
                          now, prepare_wire, qpy, runtime, save_gzip, timing, validate_physical,
                          verify_runtime_params, versions, write)
from run_fez import RetrySession, single_post

TERMINAL = {"DONE", "ERROR", "CANCELLED"}


def plan(root):
    admission = json.loads((root / "admission.json").read_bytes())
    ck(admission["liveIsaPassed"] and admission["localSerializationPassed"]
       and admission["pubOrder"] == ROSTER and admission["shotsPerPub"] == SHOTS, "Verified frozen admission")
    qpy_raw = (root / "physical.qpy").read_bytes()
    wire = gzip.decompress((root / "runtime-envelope.json.gz").read_bytes())
    ck(digest(qpy_raw) == admission["physicalQpySha256"] and digest(wire) == admission["wireEnvelopeSha256"],
       "Frozen physical QPY and Runtime hashes")
    circuits = qpy.load(BytesIO(qpy_raw))
    ck([c.name for c in circuits] == ROSTER
       and {c.name: fingerprint(c) for c in circuits} == admission["physicalFingerprints"], "Frozen mapped fingerprints")
    return admission, circuits, wire


def submit(service, root, archive):
    lock = root / "submission-intent.json"
    ck(not lock.exists(), "Existing submission intent. Use read-only recovery.")
    admission, ordered, wire = plan(root)
    ck(admission["allocationSufficient"], "Original live balance gate")
    cpu, _ = frozen(archive)
    ck(cpu["compactQpySha256"] == admission["compactQpySha256"], "Hosted compact identity")
    backend = service.backend(H["backend"])
    properties, rep, status = check_backend(backend)
    sites = admission["physicalSites"]
    validate_physical(backend, ordered, sites, properties)
    ck(rep == admission["executionOptions"]["rep_delay"], "Frozen default repetition delay")
    estimate = timing(backend, ordered, sites, rep)
    write(root / "submission-timing.json", estimate)
    save_gzip(root / "submission-calibration.json.gz", json.dumps(properties.to_dict(), default=str).encode())
    ck(all(s["withinCap"] for s in estimate["scenarios"] if s["chunks"] <= 3 and s["feedbackMicroseconds"] == 0),
       "Fresh nominal timing within budget")
    tag = admission["jobTag"]
    for value in (TAG, tag):
        ck(not service.jobs(backend_name=backend.name, job_tags=[value], limit=2), "Existing FEZ-SPIN05 job")
    program, options, mock = prepare_wire(ordered, backend, rep, tags=[TAG, tag], shots=SHOTS, cap=CAP)
    ck(mock == wire, "Frozen Runtime serialization changed")
    expected = json.loads(wire)
    transport = service._api_clients[backend._instance]._session
    ck(isinstance(transport, RetrySession), "Unrecognized Runtime transport")
    balance = service.usage()["usage_remaining_seconds"]
    ck(balance >= H["requiredLiveBalanceSeconds"], f"Live allocation {balance} seconds below registered minimum")
    intent = {"created_at_utc": now(), "authorized_timing_override": True, "tag": tag,
              "requested_limit_seconds": CAP, "balance_before_seconds": balance, "device_status": status.status_msg,
              "calibration_timestamp": properties.last_update_date.isoformat(), "physical_sites": sites,
              "physical_qpy_sha256": admission["physicalQpySha256"], "compact_qpy_sha256": admission["compactQpySha256"],
              "frozen_envelope_sha256": admission["wireEnvelopeSha256"], "pub_order": ROSTER, "shots_per_pub": SHOTS,
              "total_shots": P["totalShots"]}
    with lock.open("x", encoding="utf-8", newline="\n") as f:
        json.dump(intent, f, indent=2)
        f.write("\n")

    def audit(envelope):
        ck(envelope == expected and envelope["cost"] == CAP, "Actual envelope differs from frozen one")
        save_gzip(root / "submitted-envelope.json.gz", json.dumps(envelope).encode())

    print(f"Submitting the frozen FEZ-SPIN05 job with {balance} QPU seconds available.", flush=True)
    with single_post(transport, audit) as attempts:
        try:
            job = runtime.Executor(mode=backend, options=options).run(program)
            write(root / "job.json", {"id": job.job_id(), "tag": tag})
            print(job.job_id(), flush=True)
        finally:
            write(root / "transport.json", attempts)
    ck(attempts["posts"] == 1, "Actual POST count")


def retrieve_job(service, root, intent):
    path = root / "job.json"
    if path.exists():
        return service.job(json.loads(path.read_bytes())["id"])
    tag = intent["tag"]
    jobs = service.jobs(backend_name=H["backend"], job_tags=[tag], limit=2)
    ck(len(jobs) <= 1, "Ambiguous provider job identity")
    if jobs:
        job = jobs[0]
        write(path, {"id": job.job_id(), "tag": tag, "recoveredByTag": True})
        return job
    return None


def collect(service, root):
    admission, ordered, expected = plan(root)
    intent = json.loads((root / "submission-intent.json").read_bytes())
    job = retrieve_job(service, root, intent)
    if job is None:
        print("No provider job visible yet. Preserve the submission lock.", flush=True)
        return False
    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in TERMINAL:
        return False
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    charged = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {**{k: intent[k] for k in ("physical_sites", "physical_qpy_sha256", "compact_qpy_sha256",
                                       "pub_order", "shots_per_pub", "total_shots")},
               "checked_at_utc": now(), "job_id": job.job_id(), "backend": job.backend().name, "status": status,
               "job_metrics": metrics, "actual_billed_qpu_seconds": charged,
               "remaining_account_seconds": service.usage()["usage_remaining_seconds"],
               "one_guarded_submission": json.loads((root / "transport.json").read_bytes())["posts"] == 1,
               "provider_fingerprints_verified": False, "provider_parameters_equal_submitted": False,
               "counts_verified": False}
    try:
        if status == "DONE":
            file = root / "provider-result.json.gz"
            if not file.exists():
                save_gzip(file, job._api_client.job_results(job.job_id()).encode())
            parsed = json.loads(gzip.decompress(file.read_bytes()))
            write(root / "execution-chunks.json", parsed["metadata"].get("chunk_timing"))
            schedules = {c.name: r.get("metadata", {}).get("scheduler_timing")
                         for c, r in zip(ordered, parsed["data"], strict=True)}
            save_gzip(root / "scheduler-timing.json.gz", json.dumps(schedules).encode())
            counts = {c.name: getattr(r.data, c.cregs[0].name).get_counts()
                      for c, r in zip(ordered, job.result(), strict=True)}
            write(root / "counts.json", counts)
            receipt["counts_sha256"] = digest((root / "counts.json").read_bytes())
            receipt["counts_verified"] = list(counts) == ROSTER and all(
                sum(c.values()) == SHOTS and all(len(k) == 4 and set(k) <= {"0", "1"} for k in c)
                for c in counts.values())
            receipt["pubs_with_scheduler_timing"] = sum(v is not None for v in schedules.values())
        elif status == "ERROR":
            receipt["provider_error"] = job.error_message()

        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        save_gzip(root / "provider-inputs.json.gz", json.dumps(params).encode())
        checked = verify_runtime_params(params, ordered, admission["executionOptions"]["rep_delay"], shots=SHOTS)
        write(root / "provider-input-fingerprints.json", checked)
        receipt["provider_fingerprints_verified"] = checked == {c.name: fingerprint(c) for c in ordered}
        sent = json.loads(gzip.decompress((root / "submitted-envelope.json.gz").read_bytes()))
        receipt["provider_parameters_equal_submitted"] = params == sent["params"] == json.loads(expected)["params"]
    finally:
        write(root / "execution.json", receipt)
    if charged is not None:
        print(json.dumps(receipt), flush=True)
    return charged is not None


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=("check-plan", "submit", "collect"))
    p.add_argument("--root", type=Path, required=True)
    p.add_argument("--archive", type=Path)
    p.add_argument("--authorized-timing-override", action="store_true")
    a = p.parse_args()
    versions()
    if a.action == "check-plan":
        admission, ordered, raw = plan(a.root)
        checked = verify_runtime_params(json.loads(raw)["params"], ordered, admission["executionOptions"]["rep_delay"],
                                        shots=SHOTS)
        ck(checked == admission["physicalFingerprints"], "Offline Runtime PUB identities")
        print("All eight frozen Runtime identities and 1,536 shots per PUB verified offline.")
    elif a.action == "submit":
        ck(a.archive is not None and a.authorized_timing_override, "Separate timing authorization and original archive required")
        submit(runtime.QiskitRuntimeService(), a.root, a.archive)
    else:
        service = runtime.QiskitRuntimeService()
        while not collect(service, a.root):
            sleep(20)
