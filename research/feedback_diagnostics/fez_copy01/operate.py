"""Submit each authorized FEZ-COPY01 window once and preserve provider evidence."""

import argparse
import gzip
import io
import json
from pathlib import Path
from time import sleep

from prepare_live import (CAP, H, ORDERS, P, SHOTS, SITES, TAG, check_target, ck, digest, fingerprint,
                          frozen, now, prepare_wire, qpy, runtime, save_gzip, timing, verify_runtime_params,
                          versions, write)
from run_fez import RetrySession, single_post

TERMINAL = {"DONE", "ERROR", "CANCELLED"}


def plan(root, window):
    admission = json.loads((root / "admission.json").read_bytes())
    ck(admission["liveIsaPassed"] and admission["localSerializationPassed"] and admission["sites"] == SITES,
       "Verified plan")
    row = admission["windows"][window - 1]
    ck(row["window"] == window and row["order"] == ORDERS[window - 1], "Frozen window order")
    qpy_raw = (root / "physical.qpy").read_bytes()
    raw = gzip.decompress((root / f"window{window}-envelope.json.gz").read_bytes())
    ck(digest(qpy_raw) == admission["physicalQpySha256"] and digest(raw) == row["sha256"], "Frozen hashes")
    physical = qpy.load(io.BytesIO(qpy_raw))
    ck([c.name for c in physical] == ORDERS[0]
       and {c.name: fingerprint(c) for c in physical} == admission["physicalFingerprints"], "Frozen identities")
    ordered = physical if window == 1 else physical[::-1]
    return admission, row, ordered, raw


def job_for(service, folder, key):
    lock = json.loads((folder / "submission-intent.json").read_bytes())
    ck(lock["tag"] == key["tag"], "Submission tag")
    path = folder / "job.json"
    if path.exists():
        return service.job(json.loads(path.read_bytes())["id"])
    matches = service.jobs(backend_name=H["backend"], job_tags=[key["tag"]], limit=2)
    ck(len(matches) <= 1, "Ambiguous job identity")
    if matches:
        job = matches[0]
        write(path, {"id": job.job_id(), "tag": key["tag"], "recoveredByTag": True})
        return job
    return None


def billing(service, folder, key):
    job = job_for(service, folder, key)
    if job is None:
        print("Submission lock is intact. No provider ID is visible yet.", flush=True)
        return None
    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in TERMINAL:
        return None
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    charged = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {"job_id": job.job_id(), "backend": job.backend().name, "status": status,
               "checked_at_utc": now(), "job_metrics": metrics, "actual_billed_qpu_seconds": charged,
               "remaining_account_seconds": service.usage()["usage_remaining_seconds"]}
    if charged is None:
        write(folder / "billing-pending.json", receipt)
        return None
    path = folder / "billing.json"
    if not path.exists():
        write(path, receipt)
    else:
        archived = json.loads(path.read_bytes())
        ck(archived["job_id"] == receipt["job_id"] and archived["actual_billed_qpu_seconds"] == charged,
           "Finalized charge changed")
    return receipt


def submit(service, root, archive, window):
    folder = root / f"window{window}"
    folder.mkdir(exist_ok=True)
    lock = folder / "submission-intent.json"
    ck(not lock.exists() and not (root / "campaign-closed.json").exists(),
       "Existing submission lock or closed campaign")
    admission, key, ordered, raw = plan(root, window)
    first = None
    if window == 2:
        w1 = root / "window1"
        first = json.loads((w1 / "billing.json").read_bytes())
        ck(first["status"] == "DONE" and 0 <= first["actual_billed_qpu_seconds"] <= CAP, "Window 1 finalized gate")
        ck(not (w1 / "counts.json").exists() and not (w1 / "provider-result.json.gz").exists(),
           "Window 1 outcomes must still be sealed")
    cpu, _ = frozen(archive)
    ck(cpu["compactQpySha256"] == admission["compactQpySha256"]
       and digest(archive.read_bytes()) == admission["archiveSha256"], "Original artifact hash")
    backend = service.backend(H["backend"])
    properties, rep, status = check_target(backend, ordered)
    ck(rep == key["executionOptions"]["rep_delay"], "Frozen default repetition delay")
    estimate = timing(backend, ordered, rep)
    write(folder / "live-timing.json", estimate)
    save_gzip(folder / "fez-backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
    ck(all(s["withinCap"] for s in estimate["scenarios"] if s["chunks"] <= 3
           and s["feedbackPadMicroseconds"] == 0), "Refreshed nominal timing")
    known = {first["job_id"]} if first else set()
    prior = service.jobs(backend_name=backend.name, job_tags=[TAG], limit=3)
    ck({j.job_id() for j in prior} == known, "Unexpected prior diagnostic job")
    ck(not service.jobs(backend_name=backend.name, job_tags=[key["tag"]], limit=2), "Existing window")
    program, options, mock_wire = prepare_wire(ordered, backend, rep, tags=[TAG, key["tag"]], shots=SHOTS, cap=CAP)
    ck(mock_wire == raw, "Reserialized payload changed")
    expected = json.loads(raw)
    transport = service._api_clients[backend._instance]._session
    ck(isinstance(transport, RetrySession), "Unsupported transport")
    remaining = service.usage()["usage_remaining_seconds"]
    required = H["requiredBalanceFirstSeconds"] if first is None else H["requiredBalanceSecondSeconds"]
    ck(remaining >= required, f"Live allocation {remaining} seconds is below {required} seconds")
    intent = {"window": window, "tag": key["tag"], "created_at_utc": now(), "authorized_timing_override": True,
              "requested_limit_seconds": CAP, "balance_before_seconds": remaining, "balance_required_seconds": required,
              "contingency_seconds": H["proposedContingencySeconds"], "previous_job_id": first["job_id"] if first else None,
              "previous_finalized_charge_seconds": first["actual_billed_qpu_seconds"] if first else None,
              "device_status": status.status_msg, "calibration_timestamp": properties.last_update_date.isoformat(),
              "frozen_envelope_sha256": key["sha256"], "physical_qpy_sha256": admission["physicalQpySha256"],
              "physical_sites": SITES, "pub_order": key["order"], "shots_per_pub": SHOTS,
              "total_shots": P["shotsPerWindow"]}
    with lock.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2)
        stream.write("\n")

    def audit(envelope):
        ck(envelope == expected and envelope["cost"] == CAP, "Actual outgoing envelope changed")
        save_gzip(folder / "submitted-envelope.json.gz", json.dumps(envelope).encode())

    print(f"Submitting window {window} with {remaining} QPU seconds available.", flush=True)
    with single_post(transport, audit) as attempts:
        try:
            job = runtime.Executor(mode=backend, options=options).run(program)
            write(folder / "job.json", {"id": job.job_id(), "tag": key["tag"]})
            print(job.job_id(), flush=True)
        finally:
            write(folder / "transport.json", attempts)
    ck(attempts["posts"] == 1, "Submission count")


def collect(service, root, window):
    folder = root / f"window{window}"
    ck((root / "campaign-closed.json").exists(), "Outcomes remain sealed until the campaign closes")
    admission, key, ordered, expected = plan(root, window)
    job = job_for(service, folder, key)
    bill = json.loads((folder / "billing.json").read_bytes())
    ck(job is not None and job.job_id() == bill["job_id"] and bill["status"] in TERMINAL, "Finalized job identity")
    intent = json.loads((folder / "submission-intent.json").read_bytes())
    result = {**bill, **{k: intent[k] for k in ("physical_sites", "physical_qpy_sha256", "pub_order",
                                              "shots_per_pub", "total_shots")},
              "compact_qpy_sha256": admission["compactQpySha256"],
              "one_guarded_submission": json.loads((folder / "transport.json").read_bytes())["posts"] == 1,
              "provider_fingerprints_verified": False, "provider_parameters_equal_submitted": False,
              "counts_verified": False}
    try:
        if bill["status"] == "DONE":
            raw = job._api_client.job_results(job.job_id()).encode()
            save_gzip(folder / "provider-result.json.gz", raw)
            parsed = json.loads(raw)
            write(folder / "execution-chunks.json", parsed["metadata"].get("chunk_timing"))
            schedules = {c.name: row.get("metadata", {}).get("scheduler_timing")
                         for c, row in zip(ordered, parsed["data"], strict=True)}
            save_gzip(folder / "scheduler-timing.json.gz", json.dumps(schedules).encode())
            counts = {c.name: getattr(pub.data, c.cregs[0].name).get_counts()
                      for c, pub in zip(ordered, job.result(), strict=True)}
            write(folder / "counts.json", counts)
            result["counts_sha256"] = digest((folder / "counts.json").read_bytes())
            result["counts_verified"] = list(counts) == key["order"] and all(
                sum(c.values()) == SHOTS and all(len(k) == 10 and set(k) <= {"0", "1"} for k in c)
                for c in counts.values())
            result["pubs_with_scheduler_timing"] = sum(trace is not None for trace in schedules.values())
        elif bill["status"] == "ERROR":
            result["provider_error"] = job.error_message()
        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        save_gzip(folder / "provider-inputs.json.gz", json.dumps(params).encode())
        checked = verify_runtime_params(params, ordered, key["executionOptions"]["rep_delay"], shots=SHOTS)
        write(folder / "provider-input-fingerprints.json", checked)
        result["provider_fingerprints_verified"] = checked == {c.name: fingerprint(c) for c in ordered}
        sent = json.loads(gzip.decompress((folder / "submitted-envelope.json.gz").read_bytes()))
        result["provider_parameters_equal_submitted"] = params == sent["params"] == json.loads(expected)["params"]
    finally:
        write(folder / "execution.json", result)
    print(json.dumps({k: v for k, v in result.items() if k not in {"pub_order", "job_metrics"}}), flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=("check-plan", "submit", "wait-billing", "collect"))
    p.add_argument("--window", type=int, choices=(1, 2), required=True)
    p.add_argument("--root", type=Path, required=True)
    p.add_argument("--archive", type=Path)
    p.add_argument("--authorized-timing-override", action="store_true")
    a = p.parse_args()
    versions()
    if a.action == "check-plan":
        _, key, ordered, raw = plan(a.root, a.window)
        verified = verify_runtime_params(json.loads(raw)["params"], ordered, key["executionOptions"]["rep_delay"], shots=SHOTS)
        ck(verified == {c.name: fingerprint(c) for c in ordered}, "Offline Runtime identities")
        print(f"Window {a.window}: 24 frozen Runtime identities and 768 shots verified.")
    elif a.action == "submit":
        ck(a.archive is not None and a.authorized_timing_override, "Separate hardware authorization required")
        submit(runtime.QiskitRuntimeService(), a.root, a.archive, a.window)
    elif a.action == "collect":
        collect(runtime.QiskitRuntimeService(), a.root, a.window)
    else:
        _, key, _, _ = plan(a.root, a.window)
        folder = a.root / f"window{a.window}"
        service = runtime.QiskitRuntimeService()
        while (receipt := billing(service, folder, key)) is None:
            sleep(20)
        print(json.dumps(receipt), flush=True)
