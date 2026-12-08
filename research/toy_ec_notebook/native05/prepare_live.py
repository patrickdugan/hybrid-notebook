"""Freeze the two NATIVE05 Fez envelopes using read-only live target data."""

import argparse
from collections import Counter
from datetime import datetime, timezone
from functools import cache
import gzip
import json
from pathlib import Path
import sys

import numpy
from qiskit import QuantumCircuit, __version__ as qiskit_version, qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

HERE = Path(__file__).resolve().parent
P = json.loads((HERE / "protocol.json").read_bytes())
H = P["hardware"]
SHOTS = P["shotsPerPub"]
ORDERS = (P["window1"], P["window2"])
SOURCE = HERE.parent / "native04"
sys.path.insert(0, str(SOURCE))
from prepare_review import (ck, digest, finite, fingerprint, load_frozen, map_signature,
                            prepare_wire, prop, signature, support, walk, write)


def gzip_file(path, data):
    path.write_bytes(gzip.compress(data, mtime=0))


def load_cpu(bundle):
    receipt = json.loads((bundle / "receipt.json").read_bytes())
    ck(receipt["schema"] == "toy-ec-native05-cpu-v1"
       and receipt["protocolSha256"] == digest((HERE / "protocol.json").read_bytes())
       and receipt["widerTrials"] == 108 and receipt["windows"] == list(ORDERS)
       and receipt["shotsPerPub"] == SHOTS and receipt["qpuSeconds"] == 0, "CPU receipt")
    ck(ORDERS[1] == ORDERS[0][::-1] and len(set(ORDERS[0])) == 30, "Frozen window order")
    path = bundle / "compact.qpy"
    ck(digest(path.read_bytes()) == receipt["compactQpySha256"], "Compact QPY hash")
    with path.open("rb") as stream:
        circuits = qpy.load(stream)
    _, old = load_frozen((HERE / P["parent"]["native04Archive"]).resolve())
    source = {fingerprint(c): signature(c) for c in old}
    ck([c.name for c in circuits] == ORDERS[0], "CPU circuit roster")
    copied = set()
    trial_count = 0
    registry = receipt["registry"]
    for circuit, row in zip(circuits, registry, strict=True):
        sig = signature(circuit)
        ck(row["signature"] == sig and fingerprint(circuit) == row["fingerprint"]
           and 0 <= row["idealTV"] < 1e-9, "CPU registry " + circuit.name)
        if circuit.num_qubits == 4:
            old_sig = source[row["sourceFingerprint"]]
            ck({**sig, "name": old_sig["name"]} == old_sig, "Original four-wire circuit")
            copied.add(row["sourceFingerprint"])
        if row.get("arm") in {"sequential7", "coherent11"}:
            trials = row["trials"]
            ck(len(trials) == 9 and all(0 <= t["idealTV"] < 1e-9 for t in trials)
               and {(t["policy"], t["seed"]) for t in trials}
               == {(p, s) for p in P["synthesis"] for s in P["seeds"]}, "Wider trial roster")
            keys = ("cz", "depth", "seed", "policy")
            ck(tuple(row["selected"][k] for k in keys) == min(tuple(t[k] for k in keys) for t in trials),
               "Frozen wider candidate rank")
            trial_count += len(trials)
    ck(copied == set(source) and trial_count == 108, "CPU checks complete")
    return receipt, circuits


def operands(registry):
    required = {("reset", (i,)) for i in range(11)}
    weights = Counter()
    for row in registry:
        for op in walk(row["signature"]["ops"]):
            name, qubits = op["op"], tuple(op["q"])
            if name == "barrier":
                continue
            ck(name in {"x", "sx", "rz", "cz", "measure", "reset", "if_else"}, "Frozen instruction " + name)
            required.add((name, qubits))
            if row["kind"] == "synthetic" and name in {"x", "sx", "cz", "measure"}:
                weights[name, qubits] += 1
    return required, weights


def rank_mappings(target, properties, required, weights, prior_star):
    fault_sites = set(properties.faulty_qubits())
    fault_gates = {(entry.gate, tuple(entry.qubits)) for entry in properties.faulty_gates()}

    @cache
    def allowed(name, qubits):
        return support(target, name, qubits, fault_gates)

    sites = set(range(target.num_qubits)) - fault_sites
    neighbors = {q: set() for q in sites}
    for qargs in target["cz"]:
        a, b = qargs
        if a in sites and b in sites and allowed("cz", (a, b)) and allowed("cz", (b, a)):
            neighbors[a].add(b)
            neighbors[b].add(a)
    parent = {b: a for a, b in P["graphs"]["11"]}
    by_index = [(sorted((op, qs) for op, qs in required if max(qs) == i)) for i in range(11)]
    candidates = []

    def visit(mapping):
        i = len(mapping)
        if i == 11:
            errors = [(op, count, prop(target, op, tuple(mapping[q] for q in qs)).error)
                      for (op, qs), count in sorted(weights.items())]
            candidates.append({
                "sites": list(mapping), "extendsPriorStar": list(mapping[:4]) == prior_star,
                "weightedErrorQuote": sum(count * error for _, count, error in errors),
                "worstUsedCZError": max(error for op, _, error in errors if op == "cz"),
            })
            return
        next_sites = neighbors[mapping[parent[i]]] - set(mapping) if i else sites
        for site in sorted(next_sites):
            trial = (*mapping, site)
            if all(allowed(op, tuple(trial[q] for q in qs)) for op, qs in by_index[i]):
                visit(trial)

    visit(())
    return sorted(candidates, key=lambda c: (
        not c["extendsPriorStar"], c["weightedErrorQuote"], c["worstUsedCZError"], c["sites"]
    ))


def physical_qpy(circuits, registry, backend, mapping, path):
    physical = []
    for c, row in zip(circuits, registry, strict=True):
        sites = mapping[:c.num_qubits]
        d = QuantumCircuit(backend.num_qubits, c.num_clbits, name=c.name)
        d.compose(c, qubits=sites, clbits=list(range(c.num_clbits)), inplace=True)
        ck(signature(d) == map_signature(row["signature"], sites, backend.num_qubits),
           "Physical mapping changed operation, phase, condition, register or measurement for " + c.name)
        backend.check_faulty(d)
        physical.append(d)
    validate_isa_circuits(physical, backend.target)
    with path.open("wb") as stream:
        qpy.dump(physical, stream)
    with path.open("rb") as stream:
        restored = qpy.load(stream)
    ck(all(signature(a) == signature(b) for a, b in zip(physical, restored, strict=True)), "Physical QPY round trip")
    return restored, digest(path.read_bytes())


def timing(circuits, registry, target, sites, rep):
    rows = []
    calibrated = {}
    for c, entry in zip(circuits, registry, strict=True):
        active = set()
        by_op = Counter()
        duration = Counter()
        cz_links = Counter()
        measurements = []
        for op in walk(signature(c)["ops"]):
            name, qs = op["op"], tuple(op["q"])
            if name == "barrier":
                continue
            active.update(qs)
            by_op[name] += 1
            if name == "measure":
                measurements.append({"qubit": qs[0], "bit": op["c"][0]})
            if name == "cz":
                cz_links[qs] += 1
            if name == "if_else":
                continue
            p = prop(target, name, qs)
            seconds = (0.0 if p is None or p.duration is None else p.duration) if name == "rz" else p.duration
            ck(finite(seconds), "Missing duration " + name)
            duration[name] += seconds
            calibrated[name, qs] = {"operation": name, "sites": list(qs), "seconds": seconds,
                                    "error": p.error if p is not None else None}
        reset = {q: prop(target, "reset", (q,)).duration for q in sites[:entry["metrics"]["width"]]}
        for q, seconds in reset.items():
            p = prop(target, "reset", (q,))
            calibrated["reset", (q,)] = {"operation": "reset", "sites": [q], "seconds": seconds, "error": p.error}
        rows.append({"name": c.name, "activeSites": sorted(active), "compactMetrics": entry["metrics"],
                     "nativeCounts": dict(by_op),
                     "czLinks": [{"qargs": list(q), "count": n} for q, n in sorted(cz_links.items())],
                     "measurementMap": measurements, "perOperationSeconds": dict(duration),
                     "serialAllBranchesSeconds": sum(duration.values()), "initSeconds": max(reset.values())})
    scenarios = []
    for chunks in (1, 2, 3, 4, 5):
        for condition_us, measure_pad_us in ((0, 0), (1, 0), (5, 2), (10, 5), (20, 10)):
            seconds = 2 * chunks + 0.5
            for row in rows:
                counts = row["nativeCounts"]
                dynamic = counts.get("if_else", 0) * condition_us
                dynamic += counts.get("measure", 0) * measure_pad_us if counts.get("reset") else 0
                serial = row["serialAllBranchesSeconds"] + row["initSeconds"] + rep + dynamic * 1e-6
                seconds += SHOTS * max(.00035, serial)
            scenarios.append({"chunks": chunks, "conditionMicroseconds": condition_us,
                              "measurementPadMicroseconds": measure_pad_us, "modeledSeconds": seconds,
                              "withinRequestedLimit": seconds <= H["capEachSeconds"]})
    return {"repDelaySeconds": rep, "floorSecondsPerShot": .00035, "nominalChunkOverheadSeconds": 2,
            "additionalModelContingencySeconds": .5, "rows": rows,
            "nativeCalibrations": list(calibrated.values()), "scenarios": scenarios,
            "maxConditionalCountPerPub": max(row["nativeCounts"].get("if_else", 0) for row in rows),
            "totalConditionalCountPerWindow": sum(row["nativeCounts"].get("if_else", 0) for row in rows),
            "providerConservativeBoundEstablished": False}


def review(bundle, out):
    out.mkdir(parents=True, exist_ok=False)
    record = {"schema": "toy-ec-native05-live-admission-v1", "mode": "read_only",
              "checkedAtUtc": datetime.now(timezone.utc).isoformat(), "sdk": {
                  "qiskit": qiskit_version, "numpy": numpy.__version__, "runtime": runtime.__version__},
              "executionAuthorized": False, "submissions": 0, "qpuSeconds": 0, "backend": H["backend"],
              "balanceRequiredSeconds": H["requiredInitialBalance"], "hardwareReady": False,
              "providerConservativeBoundEstablished": False}
    try:
        ck((qiskit_version, numpy.__version__, runtime.__version__) == (P["qiskit"], P["numpy"], P["runtime"]), "SDK pin")
        receipt, circuits = load_cpu(bundle)
        service = runtime.QiskitRuntimeService()
        backend = service.backend(H["backend"])
        cfg = backend.configuration()
        remaining = service.usage()["usage_remaining_seconds"]
        record.update({"remainingSeconds": remaining, "allocationSufficient": remaining >= H["requiredInitialBalance"],
                       "backendOperational": bool(backend.status().operational), "dtSeconds": backend.dt})
        ck(record["backendOperational"] and "dynamic_circuits" in cfg.supported_features
           and {"if_else", "measure", "reset"} <= set(cfg.supported_instructions), "Fez dynamic support")
        ck(cfg.max_shots >= SHOTS and (cfg.max_experiments is None or cfg.max_experiments >= 30),
           "Backend shot or circuit limit")
        rep = cfg.default_rep_delay
        ck(finite(rep), "Missing default repetition delay")
        properties = backend.properties()
        record["calibrationTimestamp"] = properties.last_update_date.isoformat()
        gzip_file(out / "backend-properties.json.gz", json.dumps(properties.to_dict(), default=str).encode())
        prior_star = json.loads((SOURCE / "hardware_execution/execution.json").read_bytes())["physical_sites"]
        required, weights = operands(receipt["registry"])
        mappings = rank_mappings(backend.target, properties, required, weights, prior_star)
        ck(mappings, "No common supported 11-site mapping on live Fez")
        selected = mappings[0]["sites"]
        record.update({"selectedSites": selected, "eligibleMappings": len(mappings),
                       "priorStarExtensions": sum(m["extendsPriorStar"] for m in mappings),
                       "topCandidates": mappings[:10], "shotsPerPub": SHOTS, "pubsPerWindow": 30,
                       "shotsPerWindow": P["shotsPerWindow"], "requestedLimitPerWindow": H["capEachSeconds"],
                       "compactQpySha256": receipt["compactQpySha256"]})
        physical, physical_hash = physical_qpy(circuits, receipt["registry"], backend, selected, out / "physical.qpy")
        record["physicalQpySha256"] = physical_hash
        record["physicalSignatures"] = {c.name: fingerprint(c) for c in physical}
        baseline = timing(physical, receipt["registry"], backend.target, selected, rep)
        write(out / "timing.json", baseline)
        by_name = {c.name: c for c in physical}
        record["windows"] = []
        for i, order in enumerate(ORDERS, 1):
            ordered = [by_name[name] for name in order]
            tag = f"native05-{physical_hash[:16]}-w{i}"
            _, _, raw = prepare_wire(ordered, backend, rep, tags=["native05-fez", tag],
                                     shots=SHOTS, cap=H["capEachSeconds"])
            gzip_file(out / f"window{i}-envelope.json.gz", raw)
            envelope = json.loads(raw)
            opts = envelope["params"]["options"]
            record["windows"].append({"window": i, "order": order, "tag": tag, "envelopeSha256": digest(raw),
                                      "envelopeBytes": len(raw), "recursiveSignaturesVerified": len(ordered),
                                      "executionOptions": {k: v for k, v in opts.items() if k != "experimental"}})
        record["liveIsaPassed"] = True
        record["localSerializationPassed"] = True
        record["timingOverrideRequired"] = True
        if not record["allocationSufficient"]:
            record["blocker"] = "Allocation below frozen initial admission threshold"
    except Exception as err:
        record["blocker"] = f"{type(err).__name__}: {err}"
        raise
    finally:
        write(out / "admission.json", record)
    print(json.dumps({k: v for k, v in record.items() if k not in {"topCandidates", "physicalSignatures", "windows"}}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bundle", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    review(args.bundle, args.out)
