"""Freeze and audit a uniform-shot revision. The only POST target is a local mock."""

import argparse
from datetime import datetime, timezone
import gzip
import json
import logging
import math
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock

from qiskit import __version__ as qiskit_version
from qiskit.primitives.containers.sampler_pub import SamplerPub
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.api.rest.runtime import Runtime
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS

import pilot
from review_admission import digest, hashed, load_physical, native_checks, scheduling, signature, write

HERE = Path(__file__).resolve().parent
ORIGINAL = HERE / "admission_receipts"
REVISION = "hybrid-shor-pilot-01-uniform-448-v1"
SHOTS = 448
TOTAL = 7168
TAG = "hybrid-shor-pilot-01-uniform-448"


def uniform_plan():
    source = HERE / "plan.json"
    plan = json.loads(source.read_bytes())
    pilot.require([row["id"] for row in plan["rows"]] == list(pilot.ORDER), "Source PUB order")
    pilot.require(len(plan["rows"]) * SHOTS == plan["shots_total"] == TOTAL, "Revised shots")
    return {**plan, "schema": REVISION, "scope": "Read-only uniform-shot revision of the exploratory acquisition.",
            "parent_plan_sha256": digest(source), "shots_per_pub": SHOTS,
            "rows": [{**row, "shots": SHOTS} for row in plan["rows"]]}


def original_packet():
    with TemporaryDirectory(prefix="hybrid-uniform-pilot-") as folder:
        root = Path(folder)
        packet, physical = root / "packet", root / "physical"
        packet.mkdir()
        physical.mkdir()
        for dest, names in ((packet, ("manifest.json", "historical-local.qpy")), (physical, ("physical.qpy",))):
            for name in names:
                (dest / name).write_bytes(gzip.decompress((ORIGINAL / f"{name}.gz").read_bytes()))
        (physical / "embedding.json").write_bytes((ORIGINAL / "embedding.json").read_bytes())
        _, embedding, circuits, fingerprints = load_physical(packet, physical)
    return embedding, circuits, {name: {**row, "shots": SHOTS} for name, row in fingerprints.items()}


def verify_wire(raw, circuits, expected, rep):
    body = json.loads(raw)
    pilot.require(body["program_id"] == "executor" and body["backend"] == "ibm_fez"
                  and body["cost"] == pilot.PROPOSED_CAP and body["tags"] == [TAG], "REST request contract")
    params = body["params"]
    options = params["options"]
    pilot.require(options["init_qubits"] is True and options["rep_delay"] == rep
                  and options["scheduler_timing"] is True, "Runtime execution options")
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[params["schema_version"]]
    pilot.require(all(r["item_type"] == "circuit" for r in params["quantum_program"]["items"]), "Extra Runtime items")
    decoded, _ = converter.decoder(converter.model.model_validate(params))
    pilot.require(decoded.shots == SHOTS and len(decoded.items) == 16, "Runtime shot contract")
    for item, before in zip(decoded.items, circuits, strict=True):
        restored = item.circuit
        sig = signature(restored, list(range(restored.num_qubits)), list(range(restored.num_clbits)))
        pilot.require(restored.name == before.name and hashed(sig) == expected[before.name]["sha256"],
                      "Recursive Runtime signature or PUB order")


def prepared_request(backend, circuits, expected, rep):
    opts = SamplerOptions(max_execution_time=pilot.PROPOSED_CAP)
    opts.execution.init_qubits = True
    opts.execution.rep_delay = rep
    opts.execution.scheduler_timing = True
    opts.twirling.enable_gates = False
    opts.twirling.enable_measure = False
    opts.dynamical_decoupling.enable = False
    opts.environment.job_tags = [TAG]
    pubs = [SamplerPub.coerce((c, None, SHOTS), None) for c in circuits]
    program, options = prepare(pubs, opts, backend=backend)
    program._semantic_role = "sampler_v2"
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[runtime.Executor._SCHEMA_VERSION]
    params = converter.encoder(program, options).model_dump(mode="json")
    transport = Mock()
    Runtime(transport).program_run("executor", backend.name, params,
                                   max_execution_time=options.max_execution_time, job_tags=options.environment.job_tags)
    pilot.require(transport.post.call_count == 1 and transport.post.call_args.args == ("/jobs",), "Mock transport")
    raw = transport.post.call_args.kwargs["data"].encode()
    verify_wire(raw, circuits, expected, rep)
    return program, options, raw


def analyze(counts):
    report = pilot.analyze_plan(counts, uniform_plan())
    report["schema"] = REVISION + "-analysis"
    report["shots_per_pub"] = SHOTS
    report["shots_total"] = TOTAL
    return report


def selftest():
    rows = uniform_plan()["rows"]
    fixture = {r["id"]: {format(5 if r["kind"] == "algorithm" else r["expected_word"], "04b"): SHOTS} for r in rows}
    output = analyze(fixture)
    pilot.require(len(output["rows"]) == 16 and len(output["contrasts"]) == 6
                  and all(r["shots"] == SHOTS and r["raw_rate"] == 1 for r in output["rows"].values()),
                  "Uniform-shot analysis")
    for invalid in (pilot.analyze, lambda d: analyze({**d, "a7": {"0101": 1024}})):
        try:
            invalid(fixture)
        except ValueError:
            continue
        raise ValueError("Analysis accepted the other acquisition's denominator")
    return {"uniform_positive_fixture": True, "cross_protocol_denominator_rejections": 2}


def prepare_live(out):
    out.mkdir(parents=True, exist_ok=False)
    pilot.require(qiskit_version == "2.6.2" and runtime.__version__ == "0.52.0", "Pinned SDK versions")
    plan = uniform_plan()
    write(out / "plan.json", plan)
    write(out / "selftest.json", selftest())
    embedding, circuits, fingerprints = original_packet()
    logging.getLogger("qiskit_ibm_runtime").setLevel(logging.ERROR)
    service = runtime.QiskitRuntimeService()
    backend = service.backend("ibm_fez")
    status, config = backend.status(), backend.configuration()
    balance = service.usage()["usage_remaining_seconds"]
    instance = service.active_instance()
    plan_name = next((p.get("plan") for p in service.instances() if p.get("crn") == instance), None)
    pilot.require(isinstance(balance, (int, float)) and math.isfinite(balance), "Live balance")
    required = pilot.PROPOSED_CAP + pilot.PROPOSED_RESERVE
    result = {"schema": REVISION + "-admission", "checked_at_utc": datetime.now(timezone.utc).isoformat(),
              "backend": "ibm_fez", "device_status": status.status_msg, "plan_type": plan_name,
              "qiskit": qiskit_version, "runtime": runtime.__version__, "remaining_qpu_seconds": balance,
              "required_qpu_seconds": required, "minimum_balance_met": balance >= required,
              "requested_runtime_limit_s": pilot.PROPOSED_CAP, "required_reserve_s": pilot.PROPOSED_RESERVE,
              "arithmetic_reserve_at_requested_limit_s": balance - pilot.PROPOSED_CAP,
              "conservative_complete_charge_bound_s": None,
              "status": "HOLD_DEVICE", "approval_requested": False, "actual_submissions": 0, "qpu_seconds_spent": 0}
    try:
        pilot.require(status.operational and backend.num_qubits == embedding["backend_width"]
                      and "dynamic_circuits" in config.supported_features, "Live Fez compatibility")
        pilot.require(config.max_shots >= SHOTS and (config.max_experiments is None or config.max_experiments >= 16),
                      "Fez workload size limits")
        properties = backend.properties()
        result["calibration_timestamp"] = properties.last_update_date.isoformat()
        (out / "live-calibration.json.gz").write_bytes(gzip.compress(
            json.dumps(properties.to_dict(), default=str).encode(), mtime=0))
        resources, operands = native_checks(backend, circuits, fingerprints, properties)
        write(out / "resources.json", {"circuits": resources, "calibrated_operands": operands})
        timing = scheduling(backend, circuits, resources, config)
        (out / "timing.json.gz").write_bytes(gzip.compress(json.dumps(timing, indent=2).encode(), mtime=0))
        result["local_schedules_verified"] = sum(r["verified_locally"] for r in timing["local_asap"])
        _, _, raw = prepared_request(backend, circuits, fingerprints, config.default_rep_delay)
        (out / "runtime-envelope.json.gz").write_bytes(gzip.compress(raw, mtime=0))
        packet = {"schema": REVISION + "-packet", "plan_sha256": digest(out / "plan.json"),
                  "physical_qpy_sha256": embedding["physical_qpy_sha256"], "runtime_envelope_sha256": pilot.sha(raw),
                  "backend": backend.name, "roster": [{"id": row["id"], "shots": row["shots"]} for row in plan["rows"]],
                  "physical_fingerprints": fingerprints, "total_shots": TOTAL, "proposed_complete_charge_cap_s": 8,
                  "minimum_post_job_reserve_s": 1}
        write(out / "packet.json", packet)
        result.update({"packet_sha256": digest(out / "packet.json"), "decoded_runtime_roundtrip_passed": True,
                       "runtime_envelope_sha256": packet["runtime_envelope_sha256"],
                       "live_recursive_isa_verified": len(resources), "mock_posts": 1,
                       "blocker": "The provider schedule and conservative complete charge are unverified."})
    except Exception as err:
        result["blocker"] = f"{type(err).__name__}: {err}"
        raise
    finally:
        write(out / "admission.json", result)
    print(json.dumps(result))


def replay(root):
    manifest = json.loads((root / "artifact-sha256.json").read_bytes())
    pilot.require(set(manifest) == {p.name for p in root.iterdir() if p.is_file() and p.name != "artifact-sha256.json"},
                  "Archive file roster")
    for name, expected in manifest.items():
        pilot.require(digest(root / name) == expected, "Receipt SHA-256 " + name)
    plan = json.loads((root / "plan.json").read_bytes())
    pilot.require(plan == uniform_plan(), "Frozen uniform plan")
    embedding, circuits, fingerprints = original_packet()
    packet = json.loads((root / "packet.json").read_bytes())
    admission = json.loads((root / "admission.json").read_bytes())
    raw = gzip.decompress((root / "runtime-envelope.json.gz").read_bytes())
    timing = json.loads(gzip.decompress((root / "timing.json.gz").read_bytes()))
    pilot.require(admission["packet_sha256"] == digest(root / "packet.json")
                  and packet["plan_sha256"] == digest(root / "plan.json")
                  and packet["physical_qpy_sha256"] == embedding["physical_qpy_sha256"]
                  and packet["runtime_envelope_sha256"] == pilot.sha(raw) == admission["runtime_envelope_sha256"]
                  and packet["physical_fingerprints"] == fingerprints, "Packet identities")
    pilot.require(packet["roster"] == [{"id": row["id"], "shots": SHOTS} for row in plan["rows"]]
                  and packet["total_shots"] == TOTAL and packet["proposed_complete_charge_cap_s"] == 8
                  and packet["minimum_post_job_reserve_s"] == 1 and admission["actual_submissions"] == 0,
                  "Revised packet contract")
    verify_wire(raw, circuits, fingerprints, timing["default_repetition_delay_s"])
    print(json.dumps({"verified_artifacts": len(manifest), "verified_pubs": len(circuits), **selftest()}))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cmd = cli.add_subparsers(dest="action", required=True)
    prep = cmd.add_parser("prepare-live")
    prep.add_argument("--out", type=Path, required=True)
    rep = cmd.add_parser("replay")
    rep.add_argument("receipts", type=Path)
    cmd.add_parser("selftest")
    stats = cmd.add_parser("analyze")
    stats.add_argument("--counts", type=Path, required=True)
    stats.add_argument("--out", type=Path, required=True)
    a = cli.parse_args()
    if a.action == "prepare-live":
        prepare_live(a.out)
    elif a.action == "replay":
        replay(a.receipts)
    elif a.action == "selftest":
        print(json.dumps(selftest()))
    else:
        write(a.out, analyze(pilot.load_counts(a.counts)))
