"""Submit the authorized NATIVE04 job at most once and collect its raw receipts."""

import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import gzip
import json
from pathlib import Path
from time import sleep
from unittest.mock import patch

import numpy
import qiskit
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.api.session import RetrySession
from urllib3.util.retry import Retry

from prepare_review import (
    CAP, H, HERE, NAMES, P, SHOTS, ck, digest, embed, finite, load_frozen,
    prepare_wire, rank_stars, required, support, synthetic_target, timing, verify_runtime_params, write,
)
from build import fingerprint

GATE = HERE / "live_fez_gate"
ARCHIVE = GATE / "native04-original.zip"
TAG = "native04-fez"


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def save_gzip(path, data):
    path.write_bytes(gzip.compress(data, mtime=0))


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


def versions():
    ck((qiskit.__version__, numpy.__version__, runtime.__version__)
       == (P["qiskit"], P["numpy"], P["runtimeForReview"]), "Pinned SDK versions")


def submit(service, out):
    lock = out / "submission-intent.json"
    ck(not lock.exists(), "Existing submission intent. Use read-only recovery or collection.")
    registry, compact = load_frozen(ARCHIVE)
    reviewed = json.loads((GATE / "live-admission.json").read_bytes())
    sites = reviewed["selectedSites"]
    ck(reviewed["softwareChecksPassed"] and reviewed["wirePubOrder"] == NAMES
       and reviewed["wireShotsPerPub"] == SHOTS == 768 and reviewed["liveTargetVerified"],
       "Frozen read-only receipt")
    backend = service.backend(H["backend"])
    config = backend.configuration()
    ck(backend.status().operational and "dynamic_circuits" in config.supported_features
       and {"if_else", "measure", "reset"} <= set(config.supported_instructions)
       and (config.max_experiments is None or config.max_experiments >= 14)
       and config.max_shots >= SHOTS, "Live dynamic Fez and job size gates")
    properties = backend.properties()
    faulty = {(item.gate, tuple(item.qubits)) for item in properties.faulty_gates()}
    ck(not set(sites).intersection(properties.faulty_qubits()), "Frozen star includes a faulty qubit")
    req, _ = required(registry)
    ck(all(support(backend.target, op, tuple(sites[i] for i in operands), faulty)
           for op, operands in req), "Frozen recursive operands")
    ck(all(support(backend.target, "cz", e, faulty)
           for leaf in sites[1:] for e in ((sites[0], leaf), (leaf, sites[0]))), "Frozen star links")

    rep = config.default_rep_delay
    ck(finite(rep) and rep == reviewed["timing"]["repDelaySeconds"], "Default repetition delay")
    out.mkdir(parents=True, exist_ok=True)
    physical, physical_hash = embed(compact, registry, backend, sites, qpy_output=out / "physical.qpy")
    mapping = {c.name: fingerprint(c) for c in physical}
    ck(physical_hash == reviewed["reviewOnlyPhysicalQpySha256"]
       and mapping == {row["name"]: row["sha256"] for row in reviewed["physicalSignatures"]},
       "Frozen QPY and recursive live signatures")
    tag = f"{TAG}-{physical_hash[:16]}"
    for prior_tag in (TAG, tag):
        ck(not service.jobs(backend_name=backend.name, job_tags=[prior_tag], limit=2), "Existing NATIVE04 job")
    program, execution, raw = prepare_wire(physical, backend, rep, tags=[TAG, tag])
    expected = json.loads(raw)
    transport = service._api_clients[backend._instance]._session
    ck(isinstance(transport, RetrySession), "Unknown Runtime transport")
    remaining = service.usage()["usage_remaining_seconds"]
    ck(remaining >= CAP, "Live allocation below the nine-second authorized request")
    write(out / "live-timing.json", timing(physical, backend.target, sites, rep))
    save_gzip(out / "fez-backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
    intent = {
        "authorization": "User approved one 14-PUB Fez job at the nine-second requested limit and the timing "
                         "override, then explicitly waived the proposed reserve.",
        "created_at_utc": utc_now(), "tag": tag, "backend": backend.name, "requested_limit_seconds": CAP,
        "balance_before_seconds": remaining, "protected_reserve_seconds": None, "timing_override": True,
        "physical_sites": sites, "physical_qpy_sha256": physical_hash,
        "compact_qpy_sha256": registry["compactQpySha256"], "wire_fingerprints": mapping,
        "pub_order": NAMES, "shots_per_pub": SHOTS, "total_shots": 14 * SHOTS,
        "rep_delay_s": rep, "calibration_timestamp": properties.last_update_date.isoformat(),
        "scheduler_timing_requested": True, "twirling": False, "dynamical_decoupling": False,
    }

    def audit(envelope):
        ck(envelope == expected and envelope["cost"] == CAP
           and envelope["params"]["options"]["scheduler_timing"] is True, "Changed actual outgoing envelope")
        save_gzip(out / "submitted-payload.json.gz", json.dumps(envelope).encode())

    with lock.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2, sort_keys=True)
        stream.write("\n")
    print(f"Submitting one frozen job with {remaining} seconds available", flush=True)
    with single_post(transport, audit) as attempts:
        try:
            job = runtime.Executor(mode=backend, options=execution).run(program)
            write(out / "job.json", {"id": job.job_id(), "tag": tag})
        finally:
            write(out / "transport.json", attempts)
    ck(attempts["posts"] == 1, "Unexpected submission POST count")
    print(job.job_id(), flush=True)


def collect(service, out):
    intent = json.loads((out / "submission-intent.json").read_bytes())
    file = out / "physical.qpy"
    ck(digest(file.read_bytes()) == intent["physical_qpy_sha256"], "Archived physical QPY hash")
    with file.open("rb") as stream:
        physical = qiskit.qpy.load(stream)
    id_path = out / "job.json"
    if id_path.exists():
        job = service.job(json.loads(id_path.read_bytes())["id"])
    else:
        matches = service.jobs(job_tags=[intent["tag"]], limit=2)
        ck(len(matches) == 1, "No unique provider match. Preserve the submission lock.")
        (job,) = matches
        write(id_path, {"id": job.job_id(), "tag": intent["tag"], "recovered": True})
    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in {"DONE", "ERROR", "CANCELLED"}:
        return False
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    billed = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {key: intent[key] for key in (
        "physical_sites", "physical_qpy_sha256", "compact_qpy_sha256", "pub_order", "shots_per_pub", "total_shots",
    )}
    receipt.update({
        "job_id": job.job_id(), "backend": job.backend().name, "status": status,
        "checked_at_utc": utc_now(), "job_metrics": metrics, "actual_billed_qpu_seconds": billed,
        "remaining_account_seconds": service.usage()["usage_remaining_seconds"],
        "one_guarded_submission": json.loads((out / "transport.json").read_bytes())["posts"] == 1,
        "provider_fingerprints_verified": False, "provider_parameters_equal_submitted": False,
        "counts_verified": False,
    })
    try:
        if status == "DONE":
            raw_file = out / "provider-result.json.gz"
            if not raw_file.exists():
                save_gzip(raw_file, job._api_client.job_results(job.job_id()).encode())
            raw = json.loads(gzip.decompress(raw_file.read_bytes()))
            write(out / "execution-chunks.json", raw["metadata"]["chunk_timing"])
            schedules = {name: row.get("metadata", {}).get("scheduler_timing")
                         for name, row in zip(NAMES, raw["data"], strict=True)}
            save_gzip(out / "scheduler-timing.json.gz", json.dumps(schedules).encode())
            counts = {c.name: getattr(pub.data, c.cregs[0].name).get_counts()
                      for c, pub in zip(physical, job.result(), strict=True)}
            write(out / "counts.json", counts)
            receipt["counts_sha256"] = digest((out / "counts.json").read_bytes())
            receipt["counts_verified"] = list(counts) == NAMES and all(
                sum(row.values()) == SHOTS and all(len(k) == 10 and set(k) <= {"0", "1"} for k in row)
                for row in counts.values()
            )
            receipt["pubs_with_scheduler_timing"] = sum(trace is not None for trace in schedules.values())
        elif status == "ERROR":
            receipt["provider_error"] = job.error_message()

        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        save_gzip(out / "provider-inputs.json.gz", json.dumps(params).encode())
        matched = verify_runtime_params(params, physical, intent["rep_delay_s"])
        write(out / "provider-input-fingerprints.json", matched)
        receipt["provider_fingerprints_verified"] = matched == intent["wire_fingerprints"]
        sent = json.loads(gzip.decompress((out / "submitted-payload.json.gz").read_bytes()))
        receipt["provider_parameters_equal_submitted"] = params == sent["params"]
    finally:
        write(out / "execution.json", receipt)
    print(f"Finalized usage {billed} seconds; remaining {receipt['remaining_account_seconds']} seconds", flush=True)
    return billed is not None


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("submit", "watch", "selftest"))
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    versions()
    if args.action == "selftest":
        from types import SimpleNamespace
        from unittest.mock import Mock

        r, compact = load_frozen(ARCHIVE)
        b = synthetic_target()
        physical, _ = embed(compact, r, b, rank_stars(b.target, r)[0]["sites"])
        prepare_wire(physical, b, .00025, tags=[TAG])
        adapter = Mock(max_retries=None)
        session = SimpleNamespace(adapters={"https://": adapter},
                                  post=Mock(return_value=SimpleNamespace(status_code=200)))
        with single_post(session, lambda body: ck(body == {}, "Synthetic POST body")) as attempts:
            session.post("/jobs", data="{}")
            try:
                session.post("/jobs", data="{}")
            except ValueError:
                pass
            ck(attempts["posts"] == 1 and adapter.max_retries.total == 0, "One-POST guard")
        session.post.assert_called_once_with("/jobs", allow_redirects=False, data="{}")
        print("Fourteen recursive wire identities and the no-retry, no-redirect transport guard passed.")
    elif args.out is None:
        parser.error("--out is required")
    else:
        service = runtime.QiskitRuntimeService()
        if args.action == "submit":
            submit(service, args.out)
        else:
            while not collect(service, args.out):
                sleep(20)
