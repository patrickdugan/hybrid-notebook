"""Verify the original FEZ-COPY01 artifact and freeze both windows read-only."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
import importlib.util
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import numpy
from qiskit import QuantumCircuit, __version__ as qiskit_version, qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

HERE = Path(__file__).resolve().parent
P = json.loads((HERE / "protocol.json").read_bytes())
H = P["hardware"]
SHOTS = P["shotsPerPub"]
SITES = H["fixedSites"]
ORDERS = (P["window1"], P["window2"])
CAP = H["proposedCapEachSeconds"]
TAG = "fez-copy01"
NATIVE04 = HERE.parents[1] / "toy_ec_notebook/native04"
sys.path.insert(0, str(NATIVE04))
from prepare_review import (ck, digest, finite, fingerprint, map_signature, prepare_wire, prop,
                            signature, support, verify_runtime_params, walk, write)


def load_local(name):
    spec = importlib.util.spec_from_file_location(f"fez_copy01_{name}", HERE / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def now():
    return datetime.now(timezone.utc).isoformat()


def versions():
    versions = {"qiskit": qiskit_version, "numpy": numpy.__version__, "runtime": runtime.__version__}
    ck(all(value == P[name] for name, value in versions.items()), "Pinned SDK versions")
    return versions


def save_gzip(path, raw):
    path.write_bytes(gzip.compress(raw, mtime=0))


def frozen(archive):
    load_local("audit_archive").main(archive)
    diagnostic = load_local("build")
    with ZipFile(archive) as f:
        receipt = json.loads(f.read("receipt.json"))
        circuits = qpy.load(BytesIO(f.read("compact.qpy")))
    ck(ORDERS[0][::-1] == ORDERS[1] and [c.name for c in circuits] == ORDERS[0]
       and len(circuits) == 24 and receipt["shotsPerPub"] == SHOTS, "Frozen roster")
    ck([diagnostic.verify(c, row) for c, row in zip(circuits, P["roster"], strict=True)]
       == receipt["registry"], "Original QPY identities, ideal outcomes and measurement maps")
    return receipt, circuits


def check_target(backend, circuits):
    cfg = backend.configuration()
    status = backend.status()
    ck(status.operational and "dynamic_circuits" in cfg.supported_features
       and {"x", "measure", "reset", "if_else"} <= set(cfg.supported_instructions), "Fez dynamic instruction support")
    ck(cfg.max_shots >= SHOTS and (cfg.max_experiments is None or cfg.max_experiments >= len(ORDERS[0])),
       "Fez circuit or shot limits")
    properties = backend.properties()
    ck(not set(SITES).intersection(properties.faulty_qubits()), "Faulty frozen physical site")
    bad = {(row.gate, tuple(row.qubits)) for row in properties.faulty_gates()}
    req = {(op["op"], tuple(op["q"])) for c in circuits for op in walk(signature(c)["ops"])}
    ck(all(support(backend.target, op, qs, bad) for op, qs in req), "Recursive physical native support")
    validate_isa_circuits(circuits, backend.target)
    for c in circuits:
        backend.check_faulty(c)
    ck(finite(cfg.default_rep_delay) and finite(backend.dt), "Default repetition delay and timing unit")
    return properties, cfg.default_rep_delay, status


def embed(compact, width, path):
    ck(width > max(SITES), "Backend width")
    circuits = []
    for c in compact:
        physical = QuantumCircuit(width, c.num_clbits, name=c.name)
        physical.compose(c, qubits=SITES, clbits=list(range(c.num_clbits)), inplace=True)
        ck(signature(physical) == map_signature(signature(c), SITES, width),
           "Physical recursive signature, phase, condition and readout map " + c.name)
        circuits.append(physical)
    with path.open("wb") as f:
        qpy.dump(circuits, f)
    raw = path.read_bytes()
    restored = qpy.load(BytesIO(raw))
    ck([signature(c) for c in restored] == [signature(c) for c in circuits], "Physical QPY round trip")
    return restored, digest(raw)


def timing(backend, circuits, rep):
    target = backend.target
    calibrations = []
    for q in SITES:
        for op in ("x", "measure", "reset"):
            p = prop(target, op, (q,))
            calibrations.append({"site": q, "instruction": op, "durationSeconds": p.duration, "error": p.error})
    init = max(row["durationSeconds"] for row in calibrations if row["instruction"] == "reset")
    rows = []
    for circuit in circuits:
        sequence = list(walk(signature(circuit)["ops"]))
        counts = Counter(op["op"] for op in sequence)
        seconds = Counter()
        for op in sequence:
            name = op["op"]
            if name != "if_else":
                seconds[name] += prop(target, name, tuple(op["q"])).duration
        rows.append({"name": circuit.name, "instructions": dict(counts),
                     "instructionSeconds": dict(seconds), "serialAllBranchesSeconds": sum(seconds.values()),
                     "measurementMap": [[op["q"][0], op["c"][0]] for op in sequence if op["op"] == "measure"],
                     "feedbackBits": [op["condition"]["bits"][0] for op in sequence if op["op"] == "if_else"]})
    scenarios = []
    floor = H["historicalFloorSecondsPerShot"]
    for chunks in (1, 2, 3, 4):
        for feed, measure, reset in ((0, 0, 0), (5, 2, 2), (10, 5, 5), (20, 10, 10)):
            seconds = H["nominalChunkOverheadSeconds"] * chunks + H["modelContingencySeconds"]
            for row in rows:
                n = row["instructions"]
                padding = (n.get("if_else", 0) * feed + n["measure"] * measure + n["reset"] * reset) * 1e-6
                length = rep + init + row["serialAllBranchesSeconds"] + padding
                seconds += SHOTS * max(floor, length)
            scenarios.append({"chunks": chunks, "feedbackPadMicroseconds": feed, "measurementPadMicroseconds": measure,
                              "resetPadMicroseconds": reset, "modeledSeconds": seconds, "withinCap": seconds <= CAP})
    return {"defaultRepetitionDelaySeconds": rep, "initializationSeconds": init, "dtSeconds": backend.dt,
            "floorSecondsPerShot": floor, "overheadSecondsPerChunk": H["nominalChunkOverheadSeconds"],
            "modelContingencySeconds": H["modelContingencySeconds"], "instructionCalibrations": calibrations,
            "circuits": rows, "scenarios": scenarios, "providerConservativeBoundEstablished": False}


def review(archive, root):
    root.mkdir(parents=True, exist_ok=False)
    report = {"schema": "fez-copy01-live-admission-v1", "readOnly": True, "checkedAtUtc": now(),
              "executionAuthorized": False, "submittedJobs": 0, "qpuSeconds": 0,
              "capSecondsPerWindow": CAP, "contingencySeconds": H["proposedContingencySeconds"],
              "sites": SITES, "providerConservativeBoundEstablished": False}
    try:
        report["versions"] = versions()
        receipt, compact = frozen(archive)
        service = runtime.QiskitRuntimeService()
        backend = service.backend(H["backend"])
        balance = service.usage()["usage_remaining_seconds"]
        report.update({"remainingSeconds": balance,
                       "allocationSufficient": finite(balance) and balance >= H["requiredBalanceFirstSeconds"]})
        physical, physical_hash = embed(compact, backend.num_qubits, root / "physical.qpy")
        properties, rep, status = check_target(backend, physical)
        save_gzip(root / "backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
        report.update({"backend": backend.name, "deviceStatus": status.status_msg,
                       "calibrationTimestamp": properties.last_update_date.isoformat(),
                       "compactQpySha256": receipt["compactQpySha256"], "physicalQpySha256": physical_hash,
                       "archiveSha256": digest(archive.read_bytes()),
                       "physicalFingerprints": {c.name: fingerprint(c) for c in physical},
                       "shotsPerPub": SHOTS, "shotsPerWindow": P["shotsPerWindow"], "windows": []})
        estimate = timing(backend, physical, rep)
        write(root / "timing.json", estimate)
        for i, order in enumerate(ORDERS, 1):
            ordered = physical if i == 1 else physical[::-1]
            tag = f"{TAG}-{physical_hash[:16]}-w{i}"
            _, _, raw = prepare_wire(ordered, backend, rep, tags=[TAG, tag], shots=SHOTS, cap=CAP)
            envelope = json.loads(raw)
            ck([c.name for c in ordered] == order and envelope["cost"] == CAP, "Wire window contract")
            save_gzip(root / f"window{i}-envelope.json.gz", raw)
            report["windows"].append({"window": i, "tag": tag, "order": order,
                                      "sha256": digest(raw), "recursiveIdentities": len(ordered),
                                      "executionOptions": envelope["params"]["options"]})
        report.update({"liveIsaPassed": True, "localSerializationPassed": True, "timingOverrideRequired": True})
        if not report["allocationSufficient"]:
            report["blocker"] = "Live balance below 29 seconds"
    except Exception as e:
        report["blocker"] = f"{type(e).__name__}: {e}"
        raise
    finally:
        write(root / "admission.json", report)
    print(json.dumps({k: v for k, v in report.items() if k not in ("physicalFingerprints", "windows")}))
    return report


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archive", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    review(a.archive, a.out)
