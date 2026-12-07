"""Independent Qiskit verification and synthetic linear-layout resource replay. No IBM access."""
import argparse
import json
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import HGate, XGate, YGate, RYGate, PhaseGate
from qiskit.quantum_info import Operator, Statevector
from qiskit.transpiler import CouplingMap

HERE = Path(__file__).resolve().parent

def build(n, gates):
    qc = QuantumCircuit(n)
    for row in gates:
        g, q, t = row["g"], row["q"], row["theta"]
        cs = row["controls"]
        ws = [i for i, _ in cs]
        neg = [i for i, b in cs if not b]
        for i in neg:
            qc.x(i)
        if g == "phase":
            if not ws:
                qc.global_phase += t
            elif len(ws) == 1:
                qc.p(t, ws[0])
            else:
                qc.append(PhaseGate(t).control(len(ws)-1), ws)
        else:
            gate = {"h": HGate, "x": XGate, "y": YGate, "ry": lambda: RYGate(t), "p": lambda: PhaseGate(t)}[g]()
            if ws:
                qc.append(gate.control(len(ws)), ws + [q])
            else:
                qc.append(gate, [q])
        for i in reversed(neg):
            qc.x(i)
    return qc

def amplify(prep, flag, k):
    n = prep.num_qubits
    qc = prep.copy()
    good = build(n, [{"g":"phase","q":-1,"theta":np.pi,"controls":[[flag,0]]}])
    zero = build(n, [{"g":"phase","q":-1,"theta":np.pi,"controls":[[i,0] for i in range(n)]}])
    for _ in range(k):
        for block in (good, prep.inverse(), zero, prep):
            qc.compose(block, inplace=True)
    return qc

def probability(qc, flag):
    return float(Statevector.from_instruction(qc).probabilities([flag])[0])

def native(qc, flag):
    n = qc.num_qubits
    measured = QuantumCircuit(n, 1)
    measured.compose(qc, inplace=True)
    measured.measure(flag, 0)
    route = transpile(measured, basis_gates=["rz","sx","x","cz"], coupling_map=CouplingMap.from_line(n), initial_layout=list(range(n)), optimization_level=3, seed_transpiler=2501)
    final = [route.find_bit(inst.qubits[0]).index for inst in route.data if inst.operation.name=="measure"]
    assert len(final)==1
    ideal = probability(route.remove_final_measurements(inplace=False), final[0])
    assert abs(ideal-probability(qc,flag))<1e-9
    return {"active_logical_width":n,"native_cz":int(route.count_ops().get("cz",0)), "depth":int(route.depth()),"ops":dict(route.count_ops()),"flag_physical":final[0],"seed":2501}

def campaign():
    rows = json.loads((HERE/"results.json").read_text())
    nchecks = 0
    report = []
    for case in rows["cases"]:
        for a in case["arms"]:
            prep=build(a["n"],a["preparation"])
            raw=np.asarray(a["columns"],dtype=float)
            expected=(raw[:,:,0]+1j*raw[:,:,1]).T
            np.testing.assert_allclose(Operator(prep).data,expected,atol=2e-10,rtol=0)
            np.testing.assert_allclose(Operator(prep.inverse()).data@expected,np.eye(2**a["n"]),atol=2e-10,rtol=0)
            nchecks+=2
            for row in a["perPower"]:
                qc=amplify(prep,a["flag"],row["k"])
                p=probability(qc,a["flag"])
                assert abs(p-row["flagProbability"])<2e-10
                nchecks+=1
                if case["label"]=="plus_pi_over_8":
                    report.append({"arm":a["name"],"k":row["k"],"flag_probability":p,**native(qc,a["flag"])})
        for a in case.get("separateBranches",{}).get("arms",[]):
            prep=build(a["n"],a["preparation"])
            assert abs(probability(prep,a["flag"])-a["expectedFlag"])<2e-10
            nchecks+=1
            if case["label"]=="plus_pi_over_8":
                report.append({"arm":"separate_"+a["name"],"k":0,"flag_probability":a["expectedFlag"],**native(prep,a["flag"])})
    print(json.dumps({"qpu_seconds":0,"scope":"generic bidirectional linear coupling map, no device calibration or duration","checks":nchecks,"native":report},indent=2,sort_keys=True))

if __name__=="__main__":
    campaign()
