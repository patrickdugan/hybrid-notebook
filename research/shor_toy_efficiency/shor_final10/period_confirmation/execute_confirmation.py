"""Run the amended six-PUB confirmation, with one guarded submission."""

import argparse
from collections import Counter
import gzip
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
import sys
from time import sleep
from types import SimpleNamespace

import qiskit
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.api.session import RetrySession
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

from confirm import HERE, NAMES, P, WIRE_ORDER, WIRE_PUBS, WIRE_SHOTS, ck, combine_wire_counts, sha
from prepare_confirmation import frozen, instructions

sys.path.append(str(HERE.parent))
from prepare_live import prepare_wire, verify_runtime_params, write
from run_fez import save_gzip, single_post, utc_now

LIMIT = P["hardware"]["proposedCapSeconds"]
SHOTS = 1024
TAG = "final10-period-confirm"


def payload():
    ck(qiskit.__version__ == P["payload"]["qiskit"] and runtime.__version__ == P["payload"]["runtime"],
       "Pinned Qiskit and Runtime versions")
    originals, verified = frozen()
    by_name = dict(zip(NAMES, originals, strict=True))
    return [by_name[name] for name in WIRE_ORDER], verified


def fingerprints(sequences):
    rows = {}
    for pub, signature in zip(WIRE_PUBS, sequences, strict=True):
        native = json.dumps(signature, sort_keys=True, separators=(",", ":")).encode()
        rows[pub["id"]] = sha256(native).hexdigest()
    return rows


def prepared(circuits, backend, rep):
    tag = f"{TAG}-{P['payload']['physicalQpySha256'][:16]}-6pub"
    program, options, wire = prepare_wire(circuits, backend, LIMIT, rep, tags=[TAG, tag], scheduler_timing=True)
    envelope = json.loads(wire)
    params = envelope["params"]
    qprogram = params["quantum_program"]
    ck(envelope["cost"] == LIMIT and params["options"]["scheduler_timing"] is True
       and qprogram["shots"] == SHOTS and len(qprogram["items"]) == 6, "Frozen wire PUB contract")
    sampling = qprogram["passthrough_data"]["post_processor"]["options"]
    ck(not sampling["twirling"]["enable_gates"] and not sampling["twirling"]["enable_measure"]
       and not sampling["dynamical_decoupling"]["enable"], "Auxiliary execution options")
    return tag, program, options, envelope


def live_review(service, backend, circuits):
    config = backend.configuration()
    ck(backend.status().operational and config.max_shots >= SHOTS
       and (config.max_experiments is None or config.max_experiments >= len(circuits)), "Live Fez job limits")
    rep = config.default_rep_delay
    ck(rep is not None and isfinite(rep) and rep >= 0, "Live repetition delay")
    calibration = {}

    def duration(name, operands):
        ck(backend.target.instruction_supported(operation_name=name, qargs=operands), f"Live {name}{operands}")
        props = backend.target[name].get(operands)
        value = props.duration if props is not None else None
        if value is None and name == "rz":
            value = 0.0
        ck(value is not None and isfinite(value) and value >= 0, f"Missing duration {name}{operands}")
        calibration[name, operands] = {"duration_s": value, "error": props.error if props is not None else None}
        return value

    path = P["payload"]["path"]
    for a, b in zip(path, path[1:]):
        duration("cz", (a, b))
        duration("cz", (b, a))
    init = max(duration("reset", (site,)) for site in path)
    validate_isa_circuits(circuits, backend.target)
    rows = []
    for pub, circuit in zip(WIRE_PUBS, circuits, strict=True):
        backend.check_faulty(circuit)
        serial = sum(duration(op["op"], tuple(op["q"])) for op in instructions(circuit))
        rows.append({**pub, "serial_s": serial, "modeled_shot_component_s": SHOTS * max(.00035, rep + init + serial)})
    usage = service.usage()
    remaining = usage["usage_remaining_seconds"]
    elapsed = sum(row["modeled_shot_component_s"] for row in rows)
    evidence = {
        "checked_at_utc": utc_now(), "balance_before_seconds": remaining, "rep_delay_s": rep, "init_s": init,
        "physical_path": path, "readout_map": P["payload"]["readoutMap"], "pub_timing": rows,
        "one_subjob_model_s": elapsed + 2.5, "two_subjob_model_s": elapsed + 4.5,
        "provider_bound_established": False, "calibration_timestamp": backend.properties().last_update_date.isoformat(),
        "selected_calibration": [{"operation": op, "operands": args, **details}
                                 for (op, args), details in sorted(calibration.items())],
    }
    return remaining, rep, evidence


def submit(service, out):
    circuits, verified = payload()
    lock = out / "submission-intent.json"
    ck(not lock.exists(), "Existing intent. Use read-only recovery or collection.")
    ck(P["hardware"]["authorized"] is True and P["hardware"]["authorizedTimingOverride"] is True
       and P["hardware"]["protectedReserveSeconds"] is None, "Amendment approval")
    backend = service.backend(P["hardware"]["backend"])
    remaining, rep, evidence = live_review(service, backend, circuits)
    ck(remaining >= LIMIT, "Live balance below authorized request")
    ck(evidence["one_subjob_model_s"] <= LIMIT and evidence["two_subjob_model_s"] <= LIMIT,
       "Live model exceeds the authorized request")
    tag, program, options, expected = prepared(circuits, backend, rep)
    for possible_tag in (tag, TAG):
        ck(not service.jobs(backend_name=backend.name, job_tags=[possible_tag], limit=3), "Existing confirmation job")
    transport = service._api_clients[backend._instance]._session
    ck(isinstance(transport, RetrySession), "Unknown Runtime submission transport")
    out.mkdir(parents=True, exist_ok=True)
    write(out / "live-preparation.json", evidence)
    save_gzip(out / "fez-backend-properties.json.gz", json.dumps(backend.properties().to_dict(), default=str).encode())
    intent = {
        "authorization": "User authorized one six-PUB job, waived the reserve, and explicitly approved the timing override at seven seconds.",
        "created_at_utc": utc_now(), "tag": tag, "backend": backend.name,
        "protocol_sha256": sha(HERE / "protocol.json"), "requested_limit_seconds": LIMIT,
        "balance_before_seconds": remaining, "protected_reserve_seconds": None,
        "timing_override": True, "scheduler_timing_requested": True, "rep_delay_s": rep,
        "physical_qpy_sha256": verified["physical_qpy_sha256"], "physical_path": P["payload"]["path"],
        "pub_order": WIRE_ORDER, "executed_pubs": WIRE_PUBS, "shots_per_pub": WIRE_SHOTS,
        "total_shots": sum(WIRE_SHOTS.values()),
        "wire_fingerprints": fingerprints(instructions(circuit) for circuit in circuits),
    }

    def audit(envelope):
        ck(envelope == expected and envelope["params"]["quantum_program"]["shots"] == SHOTS
           and envelope["cost"] == LIMIT, "Changed outgoing confirmation envelope")
        save_gzip(out / "submitted-payload.json.gz", json.dumps(envelope).encode())

    with lock.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(intent, stream, indent=2, sort_keys=True)
        stream.write("\n")
    print(f"Submitting the six frozen PUBs with {remaining} seconds available", flush=True)
    with single_post(transport, audit) as attempts:
        try:
            job = runtime.Executor(mode=backend, options=options).run(program)
            write(out / "job.json", {"id": job.job_id(), "tag": tag})
        finally:
            write(out / "transport.json", attempts)
    ck(attempts["posts"] == 1, "POST count")
    print(job.job_id(), flush=True)


def collect(service, out):
    circuits, _ = payload()
    intent = json.loads((out / "submission-intent.json").read_bytes())
    id_path = out / "job.json"
    if id_path.exists():
        job = service.job(json.loads(id_path.read_bytes())["id"])
    else:
        matches = service.jobs(job_tags=[intent["tag"]], limit=2)
        ck(len(matches) == 1, "No unique match. Preserve the submission lock.")
        (job,) = matches
        write(id_path, {"id": job.job_id(), "tag": intent["tag"], "recovered": True})
    status = job.status()
    print(f"{job.job_id()} {status}", flush=True)
    if status not in {"DONE", "ERROR", "CANCELLED"}:
        return False
    ck(job.job_id() != P["discovery"]["job"], "Unexpected historical job ID")
    metrics = job.metrics()
    usage = metrics.get("usage") or {}
    billed = usage.get("qpu_charge_time_seconds") if usage.get("status") == "complete" else None
    receipt = {key: intent[key] for key in (
        "physical_qpy_sha256", "physical_path", "pub_order", "executed_pubs", "shots_per_pub", "total_shots",
    )}
    receipt.update({
        "job_id": job.job_id(), "backend": job.backend().name, "status": status,
        "checked_at_utc": utc_now(), "job_metrics": metrics, "actual_billed_qpu_seconds": billed,
        "remaining_account_seconds": service.usage()["usage_remaining_seconds"],
        "provider_fingerprints_verified": False, "provider_parameters_equal_submitted": False,
        "counts_verified": False,
    })
    try:
        if status == "DONE":
            raw_path = out / "provider-result.json.gz"
            if not raw_path.exists():
                save_gzip(raw_path, job._api_client.job_results(job.job_id()).encode())
            raw = json.loads(gzip.decompress(raw_path.read_bytes()))
            write(out / "execution-chunks.json", raw["metadata"]["chunk_timing"])
            schedules = {pub["id"]: item.get("metadata", {}).get("scheduler_timing")
                         for pub, item in zip(WIRE_PUBS, raw["data"], strict=True)}
            save_gzip(out / "scheduler-timing.json.gz", json.dumps(schedules).encode())
            counts = {
                spec["id"]: getattr(result.data, circuit.cregs[0].name).get_counts()
                for spec, circuit, result in zip(WIRE_PUBS, circuits, job.result(), strict=True)
            }
            write(out / "pub-counts.json", counts)
            write(out / "counts.json", combine_wire_counts(counts))
            receipt["pub_counts_sha256"] = sha(out / "pub-counts.json")
            receipt["counts_sha256"] = sha(out / "counts.json")
            receipt["pubs_with_scheduler_timing"] = sum(trace is not None for trace in schedules.values())
            receipt["counts_verified"] = True
        elif status == "ERROR":
            receipt["provider_error"] = job.error_message()

        endpoint = job._api_client._api.program_job(job.job_id())
        params = endpoint.session.get(endpoint.get_url("self"), headers=endpoint._HEADER_JSON_ACCEPT).json()["params"]
        save_gzip(out / "provider-inputs.json.gz", json.dumps(params).encode())
        actual = fingerprints(verify_runtime_params(params, circuits, intent["rep_delay_s"]))
        write(out / "provider-input-fingerprints.json", actual)
        receipt["provider_fingerprints_verified"] = actual == intent["wire_fingerprints"]
        expected = json.loads(gzip.decompress((out / "submitted-payload.json.gz").read_bytes()))
        receipt["provider_parameters_equal_submitted"] = params == expected["params"]
    finally:
        write(out / "execution.json", receipt)
    print(f"Finalized billed usage {billed} seconds; remaining {receipt['remaining_account_seconds']} seconds", flush=True)
    return billed is not None


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("selftest", "submit", "watch"))
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.action == "selftest":
        circuits, _ = payload()
        _, _, _, wire = prepared(circuits, SimpleNamespace(name=P["hardware"]["backend"]), .00025)
        ck(wire["params"]["quantum_program"]["shots"] == 1024, "Mock request shots")
        print("Six frozen Executor PUBs verified: four selected copies, then zero and one controls.")
    elif args.out is None:
        parser.error("--out is required")
    else:
        service = runtime.QiskitRuntimeService()
        if args.action == "submit":
            submit(service, args.out)
        else:
            while not collect(service, args.out):
                sleep(20)
