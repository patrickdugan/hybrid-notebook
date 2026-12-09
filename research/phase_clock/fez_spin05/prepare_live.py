"""Read-only admission of the original public spin-clock CPU artifact."""

import argparse
from bisect import insort
from collections import Counter
from datetime import datetime, timezone
from functools import cache
import gzip
import importlib.util
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import numpy as np
from qiskit import QuantumCircuit, __version__ as qiskit_version, qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

HERE = Path(__file__).resolve().parent
P = json.loads((HERE / "protocol.json").read_bytes())
H = P["hardware"]
CAP = H["requestedCapSeconds"]
SHOTS = P["shotsPerPub"]
ROSTER = P["roster"]
WIDTH = P["widths"]["coherent"]
TAG = "fez-spin05"
ARCHIVE_SHA256 = "9c375f6300201c4d48005c05f270f85ac8636c137543ab20cef6342869e43147"
sys.path.insert(0, str(HERE.parents[1] / "toy_ec_notebook/native04"))
from prepare_review import (ck, digest, finite, fingerprint, map_signature, prepare_wire, prop, signature,
                            support, verify_runtime_params, walk, write)

spec = importlib.util.spec_from_file_location("fez_spin05_build", HERE / "build.py")
spin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(spin)


def versions():
    sdk = {"qiskit": qiskit_version, "numpy": np.__version__, "runtime": runtime.__version__}
    ck(sdk == {"qiskit": P["qiskit"], "numpy": P["numpy"], "runtime": P["runtimeForReview"]}, "Pinned versions")
    return sdk


def now():
    return datetime.now(timezone.utc).isoformat()


def save_gzip(path, raw):
    path.write_bytes(gzip.compress(raw, mtime=0))


def frozen(archive):
    raw = archive.read_bytes()
    ck(digest(raw) == ARCHIVE_SHA256, "Original successful hosted archive SHA-256")
    with ZipFile(BytesIO(raw)) as z:
        ck(z.testzip() is None and sorted(z.namelist()) == ["compact.qpy", "receipt.json", "summary.json"], "ZIP members")
        receipt = json.loads(z.read("receipt.json"))
        compact_raw = z.read("compact.qpy")
    ck(receipt["schema"] == "fez-spin05-cpu-v1"
       and receipt["protocolSha256"] == digest((HERE / "protocol.json").read_bytes())
       and receipt["compactQpySha256"] == digest(compact_raw) and receipt["shotsPerPub"] == SHOTS
       and receipt["totalShots"] == P["totalShots"] and receipt["dataReplays"] == 4
       and receipt["serializedSignatures"] == 8 and receipt["qpuSeconds"] == 0, "Frozen CPU receipt")
    compact = qpy.load(BytesIO(compact_raw))
    ck([c.name for c in compact] == ROSTER, "Compact PUB order")
    _, ideal = spin.reference()
    ck(np.allclose(receipt["reference"]["histogram"], ideal, rtol=0, atol=1e-12), "Analytic reference")
    for circuit, row in zip(compact, receipt["registry"], strict=True):
        sig = spin.signature(circuit)
        metrics = spin.metrics(circuit)
        ck(sig == row["signature"] and spin.fingerprint(sig) == row["fingerprint"]
           and metrics == row["metrics"], "Compact signature and resource count " + circuit.name)
        if row["kind"] == "data":
            ck(metrics["entanglingSites"] == list(range(P["widths"][row["arm"]])) == metrics["activeSites"],
               "Every data wire participates in a native CZ")
            ck(np.sum(abs(np.asarray(row["ideal"]["histogram"]) - ideal)) / 2 < 1e-8,
               "Frozen ideal distribution")
        else:
            ck(spin.control_check(circuit, int(row["expected"][0])) == row["expected"], "Frozen deterministic control")
    return receipt, compact


def compare_local(bundle, receipt, compact):
    local = json.loads((bundle / "receipt.json").read_bytes())
    ck(local["schema"] == receipt["schema"] and local["protocolSha256"] == receipt["protocolSha256"]
       and local["dataReplays"] == 4 and local["serializedSignatures"] == 8, "Local replay receipt")
    raw = (bundle / "compact.qpy").read_bytes()
    ck(digest(raw) == local["compactQpySha256"], "Local QPY hash")
    regenerated = qpy.load(BytesIO(raw))
    ck([c.name for c in regenerated] == ROSTER, "Local PUB order")
    identical = 0
    differences = []
    for c, expected, a, b in zip(regenerated, compact, local["registry"], receipt["registry"], strict=True):
        sig = spin.signature(c)
        ck(sig == a["signature"] and spin.metrics(c) == a["metrics"], "Local frozen identity " + c.name)
        if sig == spin.signature(expected):
            identical += 1
        else:
            differences.append(c.name)
        if a["kind"] == "data":
            ck(a["metrics"]["entanglingSites"] == list(range(P["widths"][a["arm"]])), "Local CZ participation")
            ck(np.allclose(a["ideal"]["histogram"], b["ideal"]["histogram"], rtol=0, atol=1e-12),
               "Local and hosted exact replay " + c.name)
    return {"localCompactQpySha256": digest(raw), "byteIdenticalQpy": digest(raw) == receipt["compactQpySha256"],
            "identicalRecursiveSignatures": identical, "differingLocalCircuits": differences,
            "selectedPayload": "original hosted artifact", "dataReplays": local["dataReplays"],
            "maxLocalIdealTV": max(r["ideal"]["tv"] for r in local["registry"] if r["kind"] == "data")}


def check_backend(backend):
    status, cfg = backend.status(), backend.configuration()
    ck(status.operational and "dynamic_circuits" in cfg.supported_features
       and {"cz", "rz", "sx", "x", "if_else", "reset", "measure"} <= set(cfg.supported_instructions),
       "Live Fez native operations")
    ck(cfg.max_shots >= SHOTS and (cfg.max_experiments is None or cfg.max_experiments >= len(ROSTER)),
       "Fez job-size limit")
    ck(finite(cfg.default_rep_delay) and finite(backend.dt), "Fez default timing")
    return backend.properties(), cfg.default_rep_delay, status


def paths(target, properties, registry):
    required = {("reset", (i,)) for i in range(WIDTH)}
    weights = Counter()
    for row in registry:
        for op in spin.walk_rows(row["signature"]["ops"]):
            name, qs = op["op"], tuple(op["q"])
            if name == "barrier":
                continue
            required.add((name, qs))
            if row["kind"] == "data" and name in {"cz", "sx", "x", "measure"}:
                weights[name, qs] += 1
    ck(all(len(qs) == 1 or name == "cz" and len(qs) == 2 and abs(qs[0] - qs[1]) == 1
           for name, qs in required), "Path-local recursive operations")
    failures = {(r.gate, tuple(r.qubits)) for r in properties.faulty_gates()}
    vertices = set(range(target.num_qubits)) - set(properties.faulty_qubits())
    links = {q: set() for q in vertices}
    for a, b in target["cz"]:
        if a in vertices and b in vertices and support(target, "cz", (a, b), failures):
            links[a].add(b)
            links[b].add(a)
    groups = [sorted((name, qs) for name, qs in required if max(qs) == i) for i in range(WIDTH)]

    @cache
    def quote(index, previous, site):
        sites = {index - 1: previous, index: site}
        cost = worst = 0.0
        for name, qs in groups[index]:
            physical = tuple(sites[q] for q in qs)
            if not support(target, name, physical, failures):
                return None
            n = weights[name, qs]
            if n:
                error = prop(target, name, physical).error
                cost += n * error
                if name == "cz":
                    worst = max(worst, error)
        return cost, worst

    count = 0
    top = []

    def visit(path, cost, worst, used):
        nonlocal count
        index = len(path)
        if index == WIDTH:
            count += 1
            key = (cost, worst, path)
            if len(top) < 8 or key < top[-1]:
                insort(top, key)
                if len(top) > 8:
                    top.pop()
            return
        previous = path[-1] if index else None
        for site in sorted((links[previous] if index else vertices) - used):
            next_quote = quote(index, previous, site)
            if next_quote is not None:
                added, cz = next_quote
                visit((*path, site), cost + added, max(worst, cz), used | {site})

    visit((), 0., 0., set())
    return count, [{"sites": list(p), "weightedErrorQuote": c, "worstCZError": w} for c, w, p in top]


def validate_physical(backend, circuits, sites, properties):
    bad = {(r.gate, tuple(r.qubits)) for r in properties.faulty_gates()}
    ck(not set(sites).intersection(properties.faulty_qubits()), "Fault-free frozen path")
    ck(all(support(backend.target, op["op"], tuple(op["q"]), bad)
           for c in circuits for op in walk(signature(c)["ops"]) if op["op"] != "barrier"),
       "All recursive physical operands are live")
    ck(all(support(backend.target, "reset", (q,), bad) for q in sites), "Initialization on each frozen site")
    validate_isa_circuits(circuits, backend.target)
    for c in circuits:
        backend.check_faulty(c)


def embed(compact, backend, sites, properties, path):
    result = []
    for c in compact:
        d = QuantumCircuit(backend.num_qubits, c.num_clbits, name=c.name)
        d.compose(c, qubits=sites[:c.num_qubits], clbits=list(range(c.num_clbits)), inplace=True)
        ck(signature(d) == map_signature(signature(c), sites, backend.num_qubits),
           "Physical identity and measurement order " + c.name)
        result.append(d)
    validate_physical(backend, result, sites, properties)
    with path.open("wb") as f:
        qpy.dump(result, f)
    raw = path.read_bytes()
    restored = qpy.load(BytesIO(raw))
    ck([signature(c) for c in restored] == [signature(c) for c in result], "Physical QPY round trip")
    return restored, digest(raw)


def timing(backend, circuits, sites, rep):
    target = backend.target
    used = {}
    init = max(prop(target, "reset", (q,)).duration for q in sites)
    rows = []
    for c in circuits:
        counts, duration, cz = Counter(), Counter(), Counter()
        measurements = []
        for op in walk(signature(c)["ops"]):
            name, qs = op["op"], tuple(op["q"])
            if name == "barrier":
                continue
            counts[name] += 1
            if name == "cz":
                cz[qs] += 1
            if name == "measure":
                measurements.append({"site": qs[0], "bit": op["c"][0]})
            if name != "if_else":
                p = prop(target, name, qs)
                sec = 0. if name == "rz" and (p is None or p.duration is None) else p.duration
                ck(finite(sec), "Missing calibrated duration " + name)
                duration[name] += sec
                used[name, qs] = {"operation": name, "sites": list(qs), "durationSeconds": sec,
                                  "error": p.error if p is not None else None}
        rows.append({"name": c.name, "counts": dict(counts), "serialAllBranchesSeconds": sum(duration.values()),
                     "operationSeconds": dict(duration), "measurements": measurements,
                     "czLinks": [{"sites": list(qs), "count": n} for qs, n in sorted(cz.items())]})
    cases = []
    for chunks in range(1, 7):
        for feed, mr in ((0, 0), (5, 2), (10, 5), (20, 10)):
            modeled = chunks * H["nominalChunkSeconds"] + H["contingencySeconds"]
            for row in rows:
                n = row["counts"]
                pad = 0.
                if n.get("reset") or n.get("if_else"):
                    pad = (feed * n.get("if_else", 0) + mr * (n["measure"] + n.get("reset", 0))) * 1e-6
                modeled += SHOTS * max(H["historicalFloorSecondsPerShot"],
                                       row["serialAllBranchesSeconds"] + rep + init + pad)
            cases.append({"chunks": chunks, "feedbackMicroseconds": feed, "measureResetPadMicroseconds": mr,
                          "modeledSeconds": modeled, "withinCap": modeled <= CAP})
    return {"repetitionDelaySeconds": rep, "initializationSeconds": init, "dtSeconds": backend.dt,
            "serialComponents": rows, "nativeCalibrations": list(used.values()), "scenarios": cases,
            "providerConservativeBoundEstablished": False}


def review(archive, local, root):
    root.mkdir(parents=True, exist_ok=False)
    record = {"schema": "fez-spin05-live-admission-v1", "readOnly": True, "checkedAtUtc": now(),
              "executionAuthorized": False, "submittedJobs": 0, "qpuSeconds": 0, "capSeconds": CAP,
              "providerConservativeBoundEstablished": False}
    try:
        record["sdk"] = versions()
        receipt, compact = frozen(archive)
        record["localReplay"] = compare_local(local, receipt, compact)
        service = runtime.QiskitRuntimeService()
        backend = service.backend(H["backend"])
        bal = service.usage()["usage_remaining_seconds"]
        record.update({"backend": backend.name, "remainingSeconds": bal,
                       "allocationSufficient": bal >= H["requiredLiveBalanceSeconds"]})
        props, rep, status = check_backend(backend)
        save_gzip(root / "backend-properties.json.gz", json.dumps(props.to_dict(), default=str).encode())
        record.update({"deviceStatus": status.status_msg, "calibrationTimestamp": props.last_update_date.isoformat(),
                       "archiveSha256": ARCHIVE_SHA256, "compactQpySha256": receipt["compactQpySha256"]})
        count, top = paths(backend.target, props, receipt["registry"])
        ck(top, "No compatible live 20-site path")
        sites = top[0]["sites"]
        record.update({"physicalSites": sites, "eligiblePaths": count, "topCalibrationPaths": top})
        physical, sha = embed(compact, backend, sites, props, root / "physical.qpy")
        tag = f"{TAG}-{sha[:16]}"
        _, _, wire = prepare_wire(physical, backend, rep, tags=[TAG, tag], shots=SHOTS, cap=CAP)
        save_gzip(root / "runtime-envelope.json.gz", wire)
        write(root / "timing.json", timing(backend, physical, sites, rep))
        record.update({"physicalQpySha256": sha, "physicalFingerprints": {c.name: fingerprint(c) for c in physical},
                       "wireEnvelopeSha256": digest(wire), "jobTag": tag, "pubOrder": ROSTER,
                       "shotsPerPub": SHOTS, "totalShots": P["totalShots"],
                       "executionOptions": json.loads(wire)["params"]["options"],
                       "liveIsaPassed": True, "localSerializationPassed": True, "timingOverrideRequired": True})
        if not record["allocationSufficient"]:
            record["blocker"] = "Live allocation below the registered 15-second admission requirement"
    except Exception as err:
        record["blocker"] = f"{type(err).__name__}: {err}"
        raise
    finally:
        write(root / "admission.json", record)
    print(json.dumps({k: v for k, v in record.items() if k not in {"physicalFingerprints", "topCalibrationPaths"}}))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archive", type=Path, required=True)
    p.add_argument("--local-cpu", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    review(a.archive, a.local_cpu, a.out)
