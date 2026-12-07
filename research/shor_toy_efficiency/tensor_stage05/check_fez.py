"""Check the frozen TG-SHOR-05 workload against Fez with read-only service calls."""

import argparse
from datetime import datetime, timezone
import gzip
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime as runtime

from verify_payload import verify

# Reuse the Stage 04 recursive target check and timing sensitivity model.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tensor_stage04"))
from live_gate import estimate_group, inspect_circuit, write_json


def check(zip_path, out):
    verification = verify(zip_path)
    with ZipFile(zip_path) as archive:
        registry = json.loads(archive.read("registry.json"))
        circuits = qpy.load(BytesIO(archive.read("job1.qpy")))
    if [circuit.name for circuit in circuits] != registry["order"]:
        raise ValueError("Frozen QPY PUB order mismatch")

    service = runtime.QiskitRuntimeService()
    backend = service.backend("ibm_fez")
    config = backend.configuration()
    status = backend.status()
    properties = backend.properties()
    usage = service.usage()
    instance = service.active_instance()
    plan = next((item["plan"] for item in service.instances() if item["crn"] == instance), None)
    dynamic_listed = bool(service.backends(name=backend.name, instance=instance, dynamic_circuits=True))
    prior_jobs = {
        job.job_id(): str(job.status())
        for tag in ("tg-shor05", "tg-shor-05")
        for job in service.jobs(backend_name=backend.name, job_tags=[tag], limit=4)
    }

    calibration = {}
    rows = []
    for circuit, row in zip(circuits, registry["registry_rows"], strict=True):
        # The parent helper expects the Stage 04 resource record shape.
        spec = {
            **row,
            "arm": row["mode"],
            "metrics": {"physical_sites": row["physical_sites"], "native_ops_worst_path": row["ops"]},
        }
        review = inspect_circuit(circuit, spec, backend, calibration)
        review["physical_measurement_map"] = [
            {"physical_qubit": item["q"][0], "classical_bit": item["c"][0]}
            for item in row["ordered_native"] if item["op"] == "measure"
        ]
        if review["physical_measurement_map"] != [
            {"physical_qubit": 123, "classical_bit": 0},
            {"physical_qubit": 136, "classical_bit": 1},
            {"physical_qubit": 136, "classical_bit": 2},
        ]:
            raise ValueError(f"Unexpected frozen measurement map in {circuit.name}")
        rows.append(review)

    cap = registry["conditional_qpu_cap_s"]
    reserve = registry["minimum_reserve_seconds"]
    remaining = usage.get("usage_remaining_seconds")
    timings = estimate_group(rows, {
        "job": 1, "sha256": registry["qpy_sha256"], "order": registry["order"],
        "conditional_qpu_cap_s": cap, "shots_per_pub": registry["shots_per_pub"],
    }, config.default_rep_delay)
    flags = {
        key: getattr(config, key, None)
        for key in (
            "backend_version", "supported_features", "supported_instructions", "conditional",
            "default_rep_delay", "rep_delay_range", "conditional_latency", "clbit_write_latency",
            "feedback_latency", "mid_circuit_measurement_latency", "max_shots", "max_experiments",
        )
    }
    needed = {"measure", "reset", "if_else"}
    operand_gate = (
        status.operational and dynamic_listed and needed <= set(flags["supported_instructions"])
        and not any(row["issues"] for row in rows)
    )
    budget_gate = remaining is not None and remaining >= reserve + cap
    receipt = {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        "software": {"qiskit": qiskit.__version__, "qiskit_ibm_runtime": runtime.__version__},
        "backend": backend.name, "backend_operational": status.operational,
        "live_dynamic_backend_filter": dynamic_listed, "live_configuration": flags,
        "provider_plan": plan, "calibration_last_update": properties.last_update_date.isoformat(),
        "compatibility_gate_passed_locally": operand_gate,
        "usage_seconds": {k: v for k, v in usage.items() if k.endswith("_seconds")},
        "budget_gate_passed": budget_gate, "minimum_reserve_seconds": reserve,
        "remaining_if_full_cap_billed": remaining - cap if remaining is not None else None,
        "existing_tagged_jobs": prior_jobs,
        "artifact_verification": verification, "circuits": rows, "job_timing": timings,
        "checked_native_properties": [
            {"instruction": name, "physical_qubits": operands, **data}
            for (name, operands), data in sorted(calibration.items())
        ],
        "tg_shor04_timing_override_applied": False,
        "submission_attempts": 0, "qpu_seconds_spent": 0,
    }
    out.mkdir(parents=True, exist_ok=True)
    (out / "fez-backend-properties.json.gz").write_bytes(gzip.compress(
        (json.dumps(properties.to_dict(), sort_keys=True, default=str) + "\n").encode(), mtime=0
    ))
    write_json(out / "live-gate-receipt.json", receipt)
    print(json.dumps({
        "plan": plan, "remaining_s": remaining, "compatibility_gate_passed_locally": operand_gate,
        "budget_gate_passed": budget_gate, "job_timing": timings, "existing_tagged_jobs": prior_jobs,
        "calibration_last_update": receipt["calibration_last_update"],
    }, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    check(args.zip, args.output)
