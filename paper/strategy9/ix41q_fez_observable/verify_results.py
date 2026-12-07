"""Replay the complete IX-41q receipt offline, without an IBM service."""

import argparse
import hashlib
import io
import json
import math
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, qpy
from qiskit.quantum_info import Statevector

from diagnostics import diagnostics
from run import analyze, load
from verify_cpu import HERE, require, verify


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def compare(actual,saved):
    require(type(actual) is type(saved),"report type differs")
    if isinstance(actual,dict):
        require(actual.keys()==saved.keys(),"report fields differ")
        for k in actual:
            compare(actual[k],saved[k])
    elif isinstance(actual,list):
        for a,b in zip(actual,saved,strict=True):
            compare(a,b)
    elif isinstance(actual,float):
        require(math.isclose(actual,saved,rel_tol=0,abs_tol=2e-13),"numeric report differs")
    else:
        require(actual==saved,"report value differs")


def compact(circuit, layout, row):
    c=QuantumCircuit(7,circuit.num_clbits)
    measured={}
    for inst in circuit.data:
        qs=[circuit.find_bit(q).index for q in inst.qubits]
        cs=[circuit.find_bit(b).index for b in inst.clbits]
        require(set(qs)<=set(layout),"instruction escapes layout")
        if inst.operation.name=="measure":
            measured[cs[0]]=qs[0]
        c.append(inst.operation,[layout.index(q) for q in qs],cs)
    readout=[measured[i] for i in range(c.num_clbits)]
    require(readout==row["readout_physical_by_cbit"],"readout differs from receipt")
    expected=layout[:6] if c.num_clbits==6 else [layout[6]]
    require(readout==expected,"readout is not matched")
    require(dict(c.count_ops())==row["native_gate_counts"] and c.depth()==row["depth"],"native count or depth differs")
    state=Statevector.from_instruction(c.remove_final_measurements(inplace=False))
    return state.probabilities(qargs=[layout.index(q) for q in readout])


def replay(root):
    for name,sha in read(root/"receipt-sha256.json").items():
        require(digest((root/name).read_bytes())==sha,name)
    frozen=root/"frozen"
    transpilation=read(frozen/"transpilation.json")
    for name,sha in transpilation["source_sha256"].items():
        local=(HERE/name).read_bytes()
        lf=local.replace(b"\r\n",b"\n")
        require(sha in {digest(local),digest(lf),digest(lf.replace(b"\n",b"\r\n"))},name)
    cpu=verify(root/"logical")
    saved=read(root/"independent-cpu.json")
    require(saved.pop("manifest_sha256")==transpilation["source_sha256"]["manifest.json"],"CPU source commitment")
    del cpu["manifest_sha256"]
    compare(cpu,saved)
    count=read(root/"counts.json")
    run=analyze(load(),count)
    compare(run,read(root/"analysis.json"))
    compare(diagnostics(count,transpilation),read(root/"diagnostics.json"))
    bundle=frozen/"selected.qpy"
    require(digest(bundle.read_bytes())==transpilation["selected_sha256"],"selected QPY digest")
    require(digest((frozen/"calibration.json").read_bytes())==transpilation["calibration_receipt_sha256"],
            "calibration digest")
    with bundle.open("rb") as handle:
        circuits=qpy.load(handle)
    require(list(count)==transpilation["ordered_names"]==[c.name for c in circuits],"submitted names and order")
    for c,row in zip(circuits,transpilation["circuit_details"],strict=True):
        binary=io.BytesIO()
        qpy.dump([c],binary)
        require(digest(binary.getvalue())==row["qpy_sha256"],"per-circuit QPY hash")
        p=compact(c,transpilation["matched_initial_layout"],row)
        np.testing.assert_allclose(p,row["ideal_probabilities"],rtol=0,atol=1e-10,err_msg=c.name)
    usage,job=read(root/"usage.json"),read(root/"job.json")
    require(usage["status"]=="DONE" and usage["job_metrics"]["usage"]["status"]=="complete"
            and usage["job_id"]==job["job_id"] and job["batch_sha256"]==transpilation["selected_sha256"]
            and job["transpilation_receipt_sha256"]==digest((frozen/"transpilation.json").read_bytes())
            and usage["actual_billed_qpu_seconds"]==usage["job_metrics"]["usage"]["qpu_charge_time_seconds"]
            and usage["actual_billed_qpu_seconds"]<=job["max_execution_time_seconds"],"final job and billing")
    print(json.dumps({"circuits":len(circuits),"shots":run["counts"],"registered_tests":run["registered_tests"],
                      "actual_billed_qpu_seconds":usage["actual_billed_qpu_seconds"],"replay":"passed"}))


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("results",type=Path)
    replay(parser.parse_args().results)
