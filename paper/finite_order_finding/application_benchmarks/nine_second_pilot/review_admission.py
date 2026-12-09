"""Audit the fixed hybrid Shor pilot on the read-only live Fez target."""

import argparse
from collections import Counter
from datetime import datetime, timezone
from hashlib import sha256
import gzip
import json
import logging
from pathlib import Path
from unittest.mock import patch

import numpy
import qiskit
import qiskit_ibm_runtime as runtime
import scipy
from qiskit import qpy
from qiskit.circuit import Clbit
from qiskit.primitives.containers.sampler_pub import SamplerPub
from qiskit.transpiler import PassManager
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.options import SamplerOptions as LegacyOptions
from qiskit_ibm_runtime.server_side import SamplerV2 as LegacySampler
from qiskit_ibm_runtime.transpiler.passes.scheduling import ASAPScheduleAnalysis
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

import pilot


def write(path, value):
    path.write_text(json.dumps(value, indent=2, allow_nan=False) + "\n", encoding="utf-8", newline="\n")


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def signature(circuit, qubits, bits):
    operations = []
    for inst in circuit.data:
        op = inst.operation
        qs = [qubits[circuit.find_bit(q).index] for q in inst.qubits]
        bs = [bits[circuit.find_bit(b).index] for b in inst.clbits]
        row = {"op": op.name, "qubits": qs, "bits": bs}
        if op.name == "if_else":
            bit, value = op.condition
            pilot.require(isinstance(bit, Clbit) and int(value) == 1 and len(op.blocks) == 1,
                          "Frozen branch shape")
            row["condition"] = [bits[circuit.find_bit(bit).index], int(value)]
            row["body"] = signature(op.blocks[0], qs, bs)
        else:
            row["params"] = [str(p) for p in op.params]
        operations.append(row)
    return {"phase": str(circuit.global_phase), "operations": operations}


def walk(sig):
    for row in sig["operations"]:
        yield row
        if "body" in row:
            yield from walk(row["body"])


def hashed(value):
    return sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def load_physical(packet, embedded):
    manifest = json.loads((packet / "manifest.json").read_bytes())
    identity = json.loads((embedded / "embedding.json").read_bytes())
    compact = packet / "historical-local.qpy"
    physical = embedded / "physical.qpy"
    pilot.require(digest(compact) == manifest["qpy_sha256"]
                  and digest(packet / "manifest.json") == identity["manifest_sha256"]
                  and digest(physical) == identity["physical_qpy_sha256"], "Offline receipt hashes")
    with compact.open("rb") as f:
        source = qpy.load(f)
    with physical.open("rb") as f:
        circuits = qpy.load(f)
    pilot.require(len(circuits) == len(source) == 16, "QPY roster")
    fingerprints = {}
    for before, after, row in zip(source, circuits, manifest["rows"], strict=True):
        pilot.require(before.name == after.name == row["id"], "Frozen PUB order")
        pilot.require(after.num_qubits == identity["backend_width"] and after.num_clbits == 4,
                      "Physical width or register size")
        local = signature(before, row["physical_layout"], list(range(4)))
        mapped = signature(after, list(range(after.num_qubits)), list(range(4)))
        pilot.require(local == mapped, "Physical sequence or phase changed: " + after.name)
        fingerprints[after.name] = {"sha256": hashed(mapped), "physical_layout": row["physical_layout"],
                                    "physical_measurements": row["physical_measurements"], "shots": row["shots"]}
    return manifest, identity, circuits, fingerprints


def native_checks(backend, circuits, fingerprints, properties):
    target = backend.target
    bad_sites = set(properties.faulty_qubits())
    bad_gates = {(g.gate, tuple(g.qubits)) for g in properties.faulty_gates()}
    needed = {}
    rows = []
    for circuit in circuits:
        sig = signature(circuit, list(range(circuit.num_qubits)), list(range(4)))
        counts = Counter()
        components = Counter()
        conditions, measurements, resets, barriers = [], [], [], []
        for row in walk(sig):
            name, qs = row["op"], tuple(row["qubits"])
            counts[name] += 1
            if name == "barrier":
                barriers.append(list(qs))
                continue
            pilot.require(not bad_sites.intersection(qs) and (name, qs) not in bad_gates
                          and target.instruction_supported(operation_name=name, qargs=qs),
                          f"Unsupported or faulty physical operand: {name}{qs}")
            if name == "if_else":
                conditions.append({"condition": row["condition"], "qubits": list(qs), "body": row["body"]})
                continue
            props = target[name].get(qs, target[name].get(None))
            seconds = None if props is None else props.duration
            if name == "rz" and seconds is None:
                seconds = 0.
            pilot.require(seconds is not None and seconds >= 0, f"Missing live duration: {name}{qs}")
            needed[name, qs] = {"op": name, "qubits": list(qs), "duration_seconds": seconds,
                                 "error": props.error if props is not None else None}
            components[name] += seconds
            if name == "measure":
                measurements.append({"qubit": qs[0], "bit": row["bits"][0]})
            if name == "reset":
                resets.append(qs[0])
        pilot.require([r["qubit"] for r in sorted(measurements, key=lambda r: r["bit"])]
                      == fingerprints[circuit.name]["physical_measurements"], "Physical measurement map")
        rows.append({"id": circuit.name, "shots": fingerprints[circuit.name]["shots"], "counts": dict(counts),
                     "conditions": conditions, "measurement_mapping": measurements, "reset_sites": resets,
                     "barriers": barriers, "serial_operation_seconds": dict(components),
                     "serial_all_branch_seconds": sum(components.values())})
    validate_isa_circuits(circuits, target)
    for c in circuits:
        backend.check_faulty(c)
    return rows, list(needed.values())


def scheduling(backend, circuits, rows, config):
    estimates = []
    for circuit in circuits:
        schedule = ASAPScheduleAnalysis(target=backend.target)
        try:
            PassManager([schedule]).run(circuit)
            by_block = {}
            for node, (block, tick) in schedule.property_set["node_start_time"].items():
                by_block.setdefault(block, []).append({"instruction": node.op.name, "start_tick": tick})
            estimates.append({"id": circuit.name, "verified_locally": True,
                              "blocks": [{"block": i, "instructions": ops} for i, ops in sorted(by_block.items())]})
        except Exception as err:
            estimates.append({"id": circuit.name, "verified_locally": False,
                              "error_type": type(err).__name__, "error": str(err)})
    reset_times = [backend.target["reset"][(q,)].duration for q in pilot.SITES]
    pilot.require(all(s is not None and s >= 0 for s in reset_times), "Active-site initialization durations unavailable")
    init, rep = max(reset_times), config.default_rep_delay
    grid = []
    for chunks in (1, 2, 3, 4):
        for feed_us, reset_measure_us in ((0, 0), (10, 5), (20, 10)):
            seconds = 2 * chunks + .5
            for row in rows:
                counts = row["counts"]
                pad = 0.
                if counts.get("if_else") or counts.get("reset"):
                    pad = 1e-6 * (feed_us * counts.get("if_else", 0)
                                  + reset_measure_us * (counts.get("measure", 0) + counts.get("reset", 0)))
                seconds += row["shots"] * max(.00035, init + rep + row["serial_all_branch_seconds"] + pad)
            grid.append({"assumed_chunks": chunks, "feedback_us": feed_us,
                         "measurement_reset_pad_us": reset_measure_us, "modeled_seconds": seconds,
                         "within_proposed_cap": seconds <= pilot.PROPOSED_CAP})
    return {"dt_s": backend.dt, "default_repetition_delay_s": rep, "initialization_s": init,
            "local_asap": estimates, "usage_scenarios": grid,
            "model": "All native branch bodies serialized, 350 us floor per shot, nominal 2 s per chunk, 0.5 s buffer.",
            "provider_schedule_available": False, "conservative_complete_charge_bound_s": None}


def capture_mixed_shots(backend, manifest, circuits):
    pubs = [SamplerPub.coerce((c, None, r["shots"]), None)
            for c, r in zip(circuits, manifest["rows"], strict=True)]
    roster = [{"id": pub.circuit.name, "shots": pub.shots} for pub in pubs]
    pilot.require(sum(p["shots"] for p in roster) == 7168, "Frozen mixed shots")
    options = SamplerOptions(max_execution_time=8)
    options.execution.init_qubits = True
    options.execution.rep_delay = backend.configuration().default_rep_delay
    options.execution.scheduler_timing = True
    options.twirling.enable_gates = options.twirling.enable_measure = False
    options.dynamical_decoupling.enable = False
    checked = {}
    try:
        prepare(pubs, options, backend=backend)
    except (ValueError, runtime.exceptions.IBMInputValueError) as err:
        checked["executor_sampler"] = {"passed": False, "type": type(err).__name__, "error": str(err)}
    else:
        checked["executor_sampler"] = {"passed": False, "error": "Did not complete a verified REST round trip."}

    opts = LegacyOptions(max_execution_time=8)
    opts.execution.init_qubits = True
    opts.execution.rep_delay = backend.configuration().default_rep_delay
    opts.twirling.enable_gates = opts.twirling.enable_measure = False
    opts.dynamical_decoupling.enable = False
    legacy = LegacySampler(mode=backend, options=opts)
    with patch.object(legacy, "_run") as mocked_transport:
        try:
            legacy.run(pubs)
        except ValueError as err:
            checked["server_side_sampler"] = {"passed": False, "type": type(err).__name__, "error": str(err)}
        else:
            checked["server_side_sampler"] = {"passed": False, "error": "Did not complete a verified REST round trip."}
        checked["server_side_sampler"]["mock_transport_calls"] = mocked_transport.call_count
    return {"pub_roster": roster, "total_shots": sum(p["shots"] for p in roster), "sdk_checks": checked,
            "execution_envelope_created": False, "execution_envelope_sha256": None, "submission_attempts": 0}


def review(packet, physical, out):
    out.mkdir(parents=True, exist_ok=False)
    versions = {"qiskit": qiskit.__version__, "numpy": numpy.__version__, "scipy": scipy.__version__,
                "runtime": runtime.__version__}
    pilot.require(versions == {"qiskit": "2.6.2", "numpy": "2.3.5", "scipy": "1.17.0", "runtime": "0.52.0"},
                  "Pinned review environment")
    manifest, embedding, circuits, fingerprints = load_physical(packet, physical)
    logging.getLogger("qiskit_ibm_runtime").setLevel(logging.ERROR)
    service = runtime.QiskitRuntimeService()
    backend = service.backend("ibm_fez")
    config, status = backend.configuration(), backend.status()
    balance = service.usage()["usage_remaining_seconds"]
    record = {"schema": "hybrid-shor-pilot-01-admission-audit-v1",
              "checked_at_utc": datetime.now(timezone.utc).isoformat(), "status": "HOLD_DEVICE",
              "versions": versions, "backend": backend.name, "device_status": status.status_msg,
              "remaining_s": balance, "requested_complete_cap_s": pilot.PROPOSED_CAP,
              "reserved_s": pilot.PROPOSED_RESERVE, "minimum_balance_met": balance >= 9,
              "hardware_ready": False, "authorization_requested": False, "submission_attempts": 0,
              "qpu_seconds_spent": 0, "embedding": embedding, "fingerprints": fingerprints}
    try:
        pilot.require(status.operational and backend.num_qubits == embedding["backend_width"]
                      and "dynamic_circuits" in config.supported_features, "Live backend width, status or dynamic support")
        pilot.require(config.max_shots >= 1024 and (config.max_experiments is None or config.max_experiments >= 16),
                      "Live shot or PUB limit")
        properties = backend.properties()
        record["calibration_timestamp"] = properties.last_update_date.isoformat()
        (out / "live-calibration.json.gz").write_bytes(gzip.compress(
            json.dumps(properties.to_dict(), default=str).encode(), mtime=0))
        resources, operands = native_checks(backend, circuits, fingerprints, properties)
        write(out / "resources.json", {"circuits": resources, "calibrated_operands": operands})
        record["live_recursive_isa_verified"] = len(resources)
        mixed = capture_mixed_shots(backend, manifest, circuits)
        write(out / "mixed-shot-test.json", mixed)
        local = scheduling(backend, circuits, resources, config)
        write(out / "timing.json", local)
        record.update({"locally_scheduled_pubs": sum(s["verified_locally"] for s in local["local_asap"]),
                       "conservative_complete_charge_bound_s": None,
                       "blockers": ["No verified mixed-shot execution envelope from the installed Runtime SDK.",
                                    "Provider dynamic schedule and conservative complete charge bound unavailable."]})
        if not record["minimum_balance_met"]:
            record["blockers"].append("Live allocation below required nine seconds.")
    except Exception as err:
        record["blockers"] = [f"{type(err).__name__}: {err}"]
        raise
    finally:
        write(out / "admission.json", record)
    print(json.dumps({k: v for k, v in record.items() if k != "fingerprints"}))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--packet", type=Path, required=True)
    p.add_argument("--physical", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    review(a.packet, a.physical, a.out)
