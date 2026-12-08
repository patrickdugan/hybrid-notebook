"""Run each approved NATIVE05 window once and collect results after admission closes."""

import argparse
from datetime import datetime, timezone
import gzip
import json
from pathlib import Path
from time import sleep

from prepare_live import (H, ORDERS, P, SHOTS, ck, digest, fingerprint, gzip_file, numpy,
                          prepare_wire, qiskit_version, runtime, support, timing,
                          validate_isa_circuits, walk, write, signature, load_cpu)
from prepare_review import verify_runtime_params
from run_fez import RetrySession, single_post

TAG = "native05-fez"
TERMINAL = {"DONE", "ERROR", "CANCELLED"}


def now():
    return datetime.now(timezone.utc).isoformat()


def load_plan(root, window):
    admission = json.loads((root / "admission.json").read_bytes())
    ck(admission["liveIsaPassed"] and admission["localSerializationPassed"], "Verified live circuits and wire plans")
    key = admission["windows"][window - 1]
    ck(key["window"] == window and key["order"] == ORDERS[window - 1], "Frozen order")
    expected = gzip.decompress((root / f"window{window}-envelope.json.gz").read_bytes())
    ck(digest(expected) == key["envelopeSha256"], "Frozen envelope hash")
    return admission, key, expected


def ordered_circuits(root, admission, key):
    from qiskit import qpy

    path = root / "physical.qpy"
    ck(digest(path.read_bytes()) == admission["physicalQpySha256"], "Frozen physical QPY hash")
    with path.open("rb") as stream:
        physical = qpy.load(stream)
    ck([c.name for c in physical] == ORDERS[0] and
       {c.name: fingerprint(c) for c in physical} == admission["physicalSignatures"], "Frozen physical fingerprints")
    lookup = {c.name: c for c in physical}
    return physical, [lookup[name] for name in key["order"]]


def window_dir(root, window):
    return root / f"window{window}"


def recover_job(service, folder, tag):
    lock = folder / "submission-intent.json"
    ck(lock.exists() and json.loads(lock.read_bytes())["tag"] == tag, "No matching submission intent")
    path = folder / "job.json"
    if path.exists():
        return service.job(json.loads(path.read_bytes())["id"])
    jobs = service.jobs(backend_name=H["backend"], job_tags=[tag], limit=2)
    ck(len(jobs) <= 1, "More than one provider match")
    if not jobs:
        return None
    job = jobs[0]
    write(path, {"id": job.job_id(), "tag": tag, "recoveredByTag": True})
    return job


def metrics_only(service, folder, key):
    job = recover_job(service, folder, key["tag"])
    if job is None:
        print("No provider job visible for the frozen tag. Keep submission lock.", flush=True)
        return None
    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in TERMINAL:
        return None
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    remaining = service.usage()["usage_remaining_seconds"]
    billed = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {"checked_at_utc": now(), "job_id": job.job_id(), "backend": job.backend().name,
               "status": status, "job_metrics": metrics, "actual_billed_qpu_seconds": billed,
               "remaining_account_seconds": remaining}
    write(folder / "billing.json", receipt)
    return receipt if isinstance(billed, (int, float)) else None


def submit(service, bundle, root, window):
    folder = window_dir(root, window)
    folder.mkdir(exist_ok=True)
    lock = folder / "submission-intent.json"
    ck(not lock.exists(), "Submission intent already exists. Only read-only recovery is permitted.")
    admission, key, expected = load_plan(root, window)
    ck(admission["allocationSufficient"], "Initial allocation gate")
    if window == 2:
        first_folder = window_dir(root, 1)
        first_billing = json.loads((first_folder / "billing.json").read_bytes())
        first = metrics_only(service, first_folder, admission["windows"][0])
        ck(first is not None and first["job_id"] == first_billing["job_id"] and first["status"] == "DONE"
           and 0 <= first["actual_billed_qpu_seconds"] <= H["capEachSeconds"]
           and first["remaining_account_seconds"] >= H["requiredBeforeSecond"], "Window 1 status, charge and balance")
        ck(not (first_folder / "counts.json").exists() and not (first_folder / "provider-result.json.gz").exists(),
           "Window 1 outcomes must remain sealed before window 2 admission")
    cpu, _ = load_cpu(bundle)
    ck(cpu["compactQpySha256"] == admission["compactQpySha256"], "Compact identity")
    physical, ordered = ordered_circuits(root, admission, key)
    backend = service.backend(H["backend"])
    cfg = backend.configuration()
    ck(backend.status().operational and "dynamic_circuits" in cfg.supported_features
       and {"if_else", "measure", "reset"} <= set(cfg.supported_instructions)
       and cfg.max_shots >= SHOTS and (cfg.max_experiments is None or cfg.max_experiments >= 30),
       "Live dynamic Fez and job size")
    properties = backend.properties()
    sites = admission["selectedSites"]
    faults = {(g.gate, tuple(g.qubits)) for g in properties.faulty_gates()}
    ck(not set(sites).intersection(properties.faulty_qubits()), "Frozen site fault")
    ck(all(support(backend.target, op["op"], tuple(op["q"]), faults)
           for c in physical for op in walk(signature(c)["ops"]) if op["op"] != "barrier"),
       "Frozen recursive native operand")
    ck(all(support(backend.target, "cz", e, faults) for a, b in P["graphs"]["11"]
           for e in ((sites[a], sites[b]), (sites[b], sites[a]))), "Frozen nested graph")
    ck(all(support(backend.target, "reset", (q,), faults) for q in sites), "Frozen initialization support")
    validate_isa_circuits(physical, backend.target)
    for c in physical:
        backend.check_faulty(c)
    rep = cfg.default_rep_delay
    ck(rep == key["executionOptions"]["rep_delay"] and backend.dt == admission["dtSeconds"], "Timing configuration")
    estimate = timing(physical, cpu["registry"], backend.target, sites, rep)
    write(folder / "live-timing.json", estimate)
    ck(all(s["withinRequestedLimit"] for s in estimate["scenarios"]
           if s["chunks"] <= 3 and s["conditionMicroseconds"] == 0),
       "Fresh nominal one-to-three chunk timing exceeds the requested limit")
    gzip_file(folder / "fez-backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
    found = service.jobs(backend_name=backend.name, job_tags=[TAG], limit=4)
    known_first = first["job_id"] if window == 2 else None
    ck({job.job_id() for job in found} == ({known_first} if known_first else set()),
       "Unexpected prior NATIVE05 job")
    ck(not service.jobs(backend_name=backend.name, job_tags=[key["tag"]], limit=2), "Existing window job")
    program, options, wire = prepare_wire(ordered, backend, rep, tags=[TAG, key["tag"]],
                                          shots=SHOTS, cap=H["capEachSeconds"])
    ck(wire == expected, "Actual mock reserialization differs from frozen window")
    expected_payload = json.loads(expected)
    ck(expected_payload["cost"] == H["capEachSeconds"], "Requested window limit")
    session = service._api_clients[backend._instance]._session
    ck(isinstance(session, RetrySession), "Unknown transport")
    remaining = service.usage()["usage_remaining_seconds"]
    required = H["requiredInitialBalance"] if window == 1 else H["requiredBeforeSecond"]
    ck(remaining >= required, "Insufficient allocation for this window")
    intent = {"window": window, "created_at_utc": now(), "tag": key["tag"],
              "authorization": "User approved the frozen two-window plan and timing override with the three-second contingency.",
              "balance_before_seconds": remaining, "required_balance_seconds": required,
              "previous_job_id": known_first, "requested_limit_seconds": H["capEachSeconds"],
              "calibration_timestamp": properties.last_update_date.isoformat(),
              "frozen_envelope_sha256": key["envelopeSha256"], "physical_qpy_sha256": admission["physicalQpySha256"],
              "physical_sites": sites, "pub_order": key["order"], "shots_per_pub": SHOTS,
              "total_shots": P["shotsPerWindow"], "timing_override": True}
    with lock.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2)
        stream.write("\n")

    def audit(payload):
        ck(payload == expected_payload, "Actual outgoing Runtime window differs from frozen payload")
        gzip_file(folder / "submitted-envelope.json.gz", json.dumps(payload, separators=(",", ":")).encode())

    print(f"Submitting frozen window {window} with {remaining} QPU seconds available", flush=True)
    with single_post(session, audit) as attempts:
        try:
            job = runtime.Executor(mode=backend, options=options).run(program)
            write(folder / "job.json", {"id": job.job_id(), "tag": key["tag"]})
            print(job.job_id(), flush=True)
        finally:
            write(folder / "transport.json", attempts)
    ck(attempts["posts"] == 1, "Unexpected submission POST count")


def collect(service, root, window):
    folder = window_dir(root, window)
    admission, key, expected = load_plan(root, window)
    ck((root / "campaign-closed.json").exists(), "Keep outcomes sealed through second-window admission")
    billing = metrics_only(service, folder, key)
    ck(billing is not None, "Wait for finalized provider billing")
    _, ordered = ordered_circuits(root, admission, key)
    job = service.job(billing["job_id"])
    intent = json.loads((folder / "submission-intent.json").read_bytes())
    receipt = {**billing, **{k: intent[k] for k in ("physical_sites", "physical_qpy_sha256", "pub_order",
                                                   "shots_per_pub", "total_shots")},
               "compact_qpy_sha256": admission["compactQpySha256"],
               "one_guarded_submission": json.loads((folder / "transport.json").read_bytes())["posts"] == 1,
               "provider_fingerprints_verified": False, "provider_parameters_equal_submitted": False,
               "counts_verified": False}
    try:
        if billing["status"] == "DONE":
            raw = job._api_client.job_results(job.job_id()).encode()
            gzip_file(folder / "provider-result.json.gz", raw)
            result = json.loads(raw)
            write(folder / "execution-chunks.json", result["metadata"].get("chunk_timing"))
            schedules = {c.name: row.get("metadata", {}).get("scheduler_timing")
                         for c, row in zip(ordered, result["data"], strict=True)}
            gzip_file(folder / "scheduler-timing.json.gz", json.dumps(schedules).encode())
            counts = {c.name: getattr(pub.data, c.cregs[0].name).get_counts()
                      for c, pub in zip(ordered, job.result(), strict=True)}
            write(folder / "counts.json", counts)
            receipt["counts_sha256"] = digest((folder / "counts.json").read_bytes())
            receipt["counts_verified"] = list(counts) == key["order"] and all(
                sum(row.values()) == SHOTS and all(len(k) == 10 and set(k) <= {"0", "1"} for k in row)
                for row in counts.values())
            receipt["pubs_with_scheduler_timing"] = sum(trace is not None for trace in schedules.values())
        elif billing["status"] == "ERROR":
            receipt["provider_error"] = job.error_message()
        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        gzip_file(folder / "provider-inputs.json.gz", json.dumps(params).encode())
        matched = verify_runtime_params(params, ordered, key["executionOptions"]["rep_delay"], shots=SHOTS)
        write(folder / "provider-input-fingerprints.json", matched)
        receipt["provider_fingerprints_verified"] = matched == {c.name: fingerprint(c) for c in ordered}
        sent = json.loads(gzip.decompress((folder / "submitted-envelope.json.gz").read_bytes()))
        receipt["provider_parameters_equal_submitted"] = params == sent["params"] == json.loads(expected)["params"]
    finally:
        write(folder / "execution.json", receipt)
    print(json.dumps(receipt), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["submit", "wait-billing", "collect", "check-plan"])
    parser.add_argument("--window", type=int, choices=[1, 2], required=True)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--bundle", type=Path)
    parser.add_argument("--authorized-timing-override", action="store_true")
    args = parser.parse_args()
    ck((qiskit_version, numpy.__version__, runtime.__version__) == (P["qiskit"], P["numpy"], P["runtime"]), "SDK")
    if args.action == "check-plan":
        admission, key, raw = load_plan(args.root, args.window)
        _, ordered = ordered_circuits(args.root, admission, key)
        matched = verify_runtime_params(json.loads(raw)["params"], ordered, key["executionOptions"]["rep_delay"], shots=SHOTS)
        ck(matched == {c.name: fingerprint(c) for c in ordered}, "Offline plan fingerprints")
        print(f"Window {args.window}: all 30 frozen Runtime fingerprints and 1,024 shots verified.")
        return
    if args.action == "submit":
        ck(args.bundle is not None and args.authorized_timing_override, "User authorization and CPU bundle required")
        ck(not (args.root / "campaign-closed.json").exists(), "Campaign is closed")
        service = runtime.QiskitRuntimeService()
        try:
            submit(service, args.bundle, args.root, args.window)
        except Exception as error:
            folder = window_dir(args.root, args.window)
            folder.mkdir(exist_ok=True)
            write(folder / "submission-blocker.json", {"time": now(), "error": str(error),
                                                       "intent_exists": (folder / "submission-intent.json").exists()})
            raise
    else:
        service = runtime.QiskitRuntimeService()
        if args.action == "collect":
            collect(service, args.root, args.window)
        else:
            _, key, _ = load_plan(args.root, args.window)
            folder = window_dir(args.root, args.window)
            while (receipt := metrics_only(service, folder, key)) is None:
                sleep(20)
            print(json.dumps(receipt), flush=True)


if __name__ == "__main__":
    main()
