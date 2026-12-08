"""Reproduce archive checks and rank ten-site paths using read-only Fez calibration."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
from zipfile import ZipFile

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime as runtime

from build import fingerprint
from prepare_live import P, ck, write

HERE = Path(__file__).resolve().parent


def digest(data):
    return sha256(data).hexdigest()


def verify_archive(path, bundle):
    pinned = json.loads((HERE / "ci" / "verification.json").read_text())
    data = path.read_bytes()
    expected = pinned["artifact"]
    ck(len(data) == expected["sizeBytes"] and digest(data) == expected["sha256"], "Original ZIP identity")
    members = {item["name"]: item for item in expected["members"]}
    with ZipFile(path) as archive:
        ck(len(archive.namelist()) == len(members) and set(archive.namelist()) == set(members)
           and archive.testzip() is None, "ZIP members or CRC")
        bundle.mkdir(parents=True, exist_ok=False)
        for name, item in members.items():
            contents = archive.read(name)
            ck(len(contents) == item["bytes"] and digest(contents) == item["sha256"], name)
            (bundle / name).write_bytes(contents)
    receipt = json.loads((bundle / "receipt.json").read_bytes())
    summary = json.loads((bundle / "summary.json").read_bytes())
    ck(summary == json.loads((HERE / "ci" / "summary.json").read_bytes()), "Pinned summary")
    ck(receipt["mode"] == "single" and receipt["pairedGate"] is False and receipt["cpuResourceGate"],
       "Single-arm fallback")
    ck(receipt["protocolSha256"] == pinned["protocolSha256"] == digest((HERE / "protocol.json").read_bytes())
       and receipt["compactQpySha256"] == members["compact.qpy"]["sha256"], "Receipt and protocol digests")
    with (bundle / "compact.qpy").open("rb") as stream:
        circuits = qpy.load(stream)
    order = ["selected", "selected_readout_zero", "selected_readout_one"]
    ck([c.name for c in circuits] == order == [r["name"] for r in receipt["registry"]], "Frozen job order")
    for circuit, registered in zip(circuits, receipt["registry"], strict=True):
        ck(fingerprint(circuit) == registered["native"], f"Frozen instruction registry: {circuit.name}")
    ck(circuits[0].count_ops()["cz"] == 372 and circuits[0].depth() == 746, "Frozen resources")
    return receipt, {"zip_sha256": digest(data), "members": members, "roster": order}


def rank_paths(receipt, backend, properties):
    target = backend.target
    faulty_sites = set(properties.faulty_qubits())
    faulty_gates = {(gate.gate, tuple(gate.qubits)) for gate in properties.faulty_gates()}
    required = [set() for _ in range(10)]
    selected = Counter((op["op"], tuple(op["q"])) for op in receipt["registry"][0]["native"])
    for row in receipt["registry"]:
        for op in row["native"]:
            if len(op["q"]) == 1:
                required[op["q"][0]].add(op["op"])
    usable = set(range(backend.num_qubits)) - faulty_sites

    def available(name, args, *, with_error=False):
        if (name, args) in faulty_gates or not target.instruction_supported(operation_name=name, qargs=args):
            return False
        item = target[name].get(args)
        if name == "rz":
            return True
        return (item is not None and item.duration is not None and isfinite(item.duration)
                and (not with_error or (item.error is not None and isfinite(item.error))))

    neighbors = {site: [] for site in usable}
    for a, b in target["cz"]:
        if a in usable and b in usable and available("cz", (a, b), with_error=True) and available("cz", (b, a), with_error=True):
            neighbors[a].append(b)
    site_allowed = [
        {site for site in usable if available("reset", (site,))
         and all(available(op, (site,), with_error=True) for op in ops)}
        for ops in required
    ]

    def paths(trace):
        index = len(trace)
        if index == len(site_allowed):
            yield trace
            return
        for site in neighbors[trace[-1]]:
            if site not in trace and site in site_allowed[index]:
                yield from paths(trace + (site,))

    def scored(trace):
        error = Counter()
        max_cz_error = 0.0
        for (op, operands), count in selected.items():
            if op == "rz":
                continue
            args = tuple(trace[q] for q in operands)
            prop = target[op][args]
            error[op] += count * prop.error
            if op == "cz":
                max_cz_error = max(max_cz_error, prop.error)
        return {"path": trace, "weighted_gate_error": sum(error.values()),
                "weighted_error_by_operation": dict(error), "max_used_cz_error": max_cz_error}

    ranked = sorted(
        (scored(trace) for site in sorted(site_allowed[0]) for trace in paths((site,))),
        key=lambda item: (item["weighted_gate_error"], item["max_used_cz_error"], item["path"]),
    )
    ck(ranked, "No calibrated supported ten-site path")
    return ranked


def select(archive, bundle, out):
    ck(qiskit.__version__ == P["qiskit"] and runtime.__version__ == P["runtime"], "Pinned SDK versions")
    receipt, verified = verify_archive(archive, bundle)
    service = runtime.QiskitRuntimeService()
    backend = service.backend(P["hardware"]["backend"])
    ck(backend.status().operational, "Fez is not operational")
    properties = backend.properties()
    candidates = rank_paths(receipt, backend, properties)
    usage = {key: val for key, val in service.usage().items() if key.endswith("_seconds")}
    instance = service.active_instance()
    plan = next((row["plan"] for row in service.instances() if row["crn"] == instance), None)
    out.mkdir(parents=True, exist_ok=False)
    result = {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(), "backend": backend.name, "plan": plan,
        "calibration_timestamp": properties.last_update_date.isoformat(),
        "usage_seconds": usage, "verified_artifact": verified, "paths_scored": len(candidates),
        "ranking": "selected instruction counts times calibrated errors for CZ, SX, X and measurement, summed; "
                   "ties use maximum used CZ error then lexicographic site order",
        "eligible_paths": "distinct, nonfaulty sites with calibrated reset, exact single-site native support "
                          "across all three PUBs, and bidirectional calibrated CZ on every path edge",
        "selected_path": candidates[0]["path"], "top_10_candidates": candidates[:10],
        "outcomes_accessed": 0, "probe_jobs": 0, "execution_jobs": 0,
    }
    write(out / "path-selection.json", result)
    raw = json.dumps(properties.to_dict(), sort_keys=True, default=str).encode()
    (out / "fez-backend-properties.json.gz").write_bytes(gzip.compress(raw, mtime=0))
    print(json.dumps({k: result[k] for k in ("calibration_timestamp", "usage_seconds", "paths_scored", "selected_path")}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, required=True)
    parser.add_argument("--bundle", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    select(args.archive, args.bundle, args.out)
