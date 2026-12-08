"""Check the frozen confirmation roster and Fez admission without submitting jobs."""

import argparse
from datetime import datetime, timezone
import gzip
from io import BytesIO
import json
from math import isfinite
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.exceptions import IBMInputValueError
from qiskit_ibm_runtime.executor_sampler.prepare import prepare
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS
from qiskit_ibm_runtime.server_side import SamplerV2 as ServerSamplerV2
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

from confirm import HERE, NAMES, P, SHOTS, ck, payload_check


def instructions(circuit):
    return [
        {"op": item.operation.name, "q": [circuit.find_bit(q).index for q in item.qubits],
         "c": [circuit.find_bit(bit).index for bit in item.clbits],
         "params": [float(value) for value in item.operation.params]}
        for item in circuit.data
    ]


def frozen():
    verified = payload_check()
    with (HERE / P["payload"]["physicalQpy"]).open("rb") as stream:
        circuits = qpy.load(stream)
    with ZipFile(HERE.parent / "live_fez_gate" / "shor-final10-original.zip") as archive:
        receipt = json.loads(archive.read("receipt.json"))
        compact = qpy.load(BytesIO(archive.read("compact.qpy")))
    ck([c.name for c in circuits] == NAMES, "Physical PUB order")
    path = P["payload"]["path"]
    mapping = P["payload"]["readoutMap"]
    for physical, reference, row in zip(circuits, compact, receipt["registry"], strict=True):
        native = instructions(physical)
        ck(physical.name == reference.name == row["name"]
           and physical.num_clbits == reference.num_clbits and physical.cregs == reference.cregs
           and physical.global_phase == reference.global_phase and instructions(reference) == row["native"]
           and native == [{**op, "q": [path[i] for i in op["q"]]} for op in row["native"]],
           f"Frozen physical identity: {physical.name}")
        measurements = sorted((op["c"][0], op["q"][0]) for op in native if op["op"] == "measure")
        ck(measurements == list(enumerate(mapping)), f"Readout mapping: {physical.name}")
    return circuits, verified


def verify_shot_contract(circuits, backend, rep_delay):
    pubs = [(circuit, (), SHOTS[circuit.name]) for circuit in circuits]
    options = SamplerOptions(max_execution_time=P["hardware"]["proposedCapSeconds"])
    options.execution.init_qubits = True
    options.execution.rep_delay = rep_delay
    options.twirling.enable_gates = False
    options.twirling.enable_measure = False
    options.dynamical_decoupling.enable = False
    try:
        prepare(pubs, options, backend=backend)
    except IBMInputValueError as err:
        client_error = str(err)
        ck("All pubs must have the same number of shots" in client_error, "Unexpected client rejection")
    else:
        raise RuntimeError("Unexpected unequal-shot client behavior. Verify wire schema before proceeding.")

    # This guard makes network submission impossible even if the server-side validator changes.
    sampler = ServerSamplerV2(mode=backend)
    with patch.object(sampler, "_run", side_effect=AssertionError("Server-side transport forbidden")) as mock_run:
        try:
            sampler.run(pubs)
        except ValueError as err:
            server_error = str(err)
            ck("different 'shots' across pubs is not supported" in server_error, "Unexpected server-side rejection")
        ck(not mock_run.called, "Server-side rejection must precede transport")

    version = runtime.Executor._SCHEMA_VERSION
    definitions = QUANTUM_PROGRAM_PARAMS_CONVERTERS[version].model.model_json_schema()["$defs"]
    program_fields = sorted(definitions["QuantumProgramModel"]["properties"])
    item_fields = sorted(definitions["CircuitItemModel"]["properties"])
    ck("shots" in program_fields and "shots" not in item_fields, "Unexpected Executor shot semantics")
    return {
        "requested_shots_per_pub": SHOTS,
        "client_sampler_error": client_error, "server_sampler_error": server_error,
        "executor_schema_version": version, "executor_program_fields": program_fields,
        "executor_circuit_item_fields": item_fields,
        "frozen_wire_contract_supported": False, "execution_envelope_sha256": None,
        "rejected_before_serialization": True,
    }


def check(out):
    ck(qiskit.__version__ == P["payload"]["qiskit"] and runtime.__version__ == P["payload"]["runtime"],
       "Pinned SDK versions")
    circuits, verified = frozen()
    service = runtime.QiskitRuntimeService()
    backend = service.backend(P["hardware"]["backend"])
    status = backend.status()
    config = backend.configuration()
    props = backend.properties()
    usage = {k: v for k, v in service.usage().items() if k.endswith("_seconds")}
    instance = service.active_instance()
    plan = next((row["plan"] for row in service.instances() if row["crn"] == instance), None)
    ck(status.operational, "Backend unavailable")
    rep = config.default_rep_delay
    ck(rep is not None and isfinite(rep) and rep >= 0, "Default repetition delay")
    wire = verify_shot_contract(circuits, backend, rep)

    target = backend.target
    path = P["payload"]["path"]
    calibration = {}

    def duration(op, operands):
        ck(target.instruction_supported(operation_name=op, qargs=operands), f"Live operand {op}{operands}")
        item = target[op].get(operands)
        value = item.duration if item is not None else None
        if value is None and op == "rz":
            value = 0.0
        ck(value is not None and isfinite(value) and value >= 0, f"Calibration duration {op}{operands}")
        calibration[op, operands] = {"duration_s": value, "error": item.error if item is not None else None}
        return value

    for a, b in zip(path, path[1:]):
        duration("cz", (a, b))
        duration("cz", (b, a))
    init = max(duration("reset", (site,)) for site in path)
    validate_isa_circuits(circuits, target)
    rows = []
    for circuit in circuits:
        backend.check_faulty(circuit)
        serial = sum(duration(op["op"], tuple(op["q"])) for op in instructions(circuit))
        rows.append({"name": circuit.name, "shots": SHOTS[circuit.name], "serial_gate_and_readout_s": serial,
                     "cost_component_s": SHOTS[circuit.name] * max(0.00035, serial + init + rep)})
    floor_components = sum(row["cost_component_s"] for row in rows)
    cap = P["hardware"]["proposedCapSeconds"]
    reserve = json.loads((HERE / "ci-verification.json").read_bytes())["hardware"]["reserve"]
    remaining = usage["usage_remaining_seconds"]
    receipt = {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        "qiskit": qiskit.__version__, "runtime": runtime.__version__,
        "backend": backend.name, "plan": plan, "calibration_timestamp": props.last_update_date.isoformat(),
        "usage_seconds": usage, "proposed_cap_s": cap, "protected_reserve_s": reserve,
        "allocation_sufficient": remaining >= cap + reserve, "required_remaining_s": cap + reserve,
        "remaining_if_proposed_cap_billed_s": remaining - cap,
        "verified_payload": verified, "frozen_path": path, "readout_map": P["payload"]["readoutMap"],
        "exact_live_isa_and_fault_checks_passed": True,
        "default_rep_delay_s": rep, "init_reset_model_s": init,
        "pub_timing": rows, "one_subjob_model_s": floor_components + 2.5,
        "two_subjob_model_s": floor_components + 4.5,
        "conservative_provider_bound_established": False,
        "selected_calibration": [
            {"instruction": name, "operands": qargs, **details}
            for (name, qargs), details in sorted(calibration.items())
        ],
        "wire_contract": wire, "execution_authorized": False,
        "probe_jobs": 0, "submission_attempts": 0, "qpu_spend_seconds": 0,
    }
    out.mkdir(parents=True, exist_ok=False)
    (out / "live-gate-receipt.json").write_text(json.dumps(receipt, indent=2, sort_keys=True) + "\n",
                                                 encoding="utf-8", newline="\n")
    raw = json.dumps(props.to_dict(), sort_keys=True, default=str).encode()
    (out / "fez-backend-properties.json.gz").write_bytes(gzip.compress(raw, mtime=0))
    print(json.dumps({key: receipt[key] for key in (
        "usage_seconds", "calibration_timestamp", "allocation_sufficient", "wire_contract",
        "one_subjob_model_s", "two_subjob_model_s",
    )}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    check(parser.parse_args().out)
