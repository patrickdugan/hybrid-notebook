"""Offline construction and locked analysis. No network or job submission."""
import json
import math
import sys
from hashlib import sha256
from pathlib import Path

HERE = Path(__file__).resolve().parent
STUDY = HERE.parent
sys.path.insert(0, str(STUDY))
from qiskit import QuantumCircuit, qasm2, transpile
from qiskit_aer import AerSimulator
import numpy as np
import pilot
import compiler
from models import exact, aligned_error, aer_vector
from run import require, dump

N = 2048
ARMS = {"A": 0, "B": 6}


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def specs():
    for idx, (case, basis, key) in enumerate(pilot.pubs()):
        for arm in ("AB" if idx % 2 == 0 else "BA"):
            sites = list(range(ARMS[arm], ARMS[arm]+case.n))
            yield arm+"-"+key, sites, case.circuit(basis=basis), pilot.ROOT/(key+".qasm")
    for bit in (0, 1):
        test = QuantumCircuit(12)
        if bit:
            test.x(range(12))
        test.measure_all()
        yield f"control-{bit}", list(range(12)), test, None


def compact(qc, sites, target):
    small = QuantumCircuit(len(sites))
    measured = []
    for item in qc.data:
        gate = item.operation.name
        if gate == "barrier":
            continue
        wires = tuple(qc.find_bit(q).index for q in item.qubits)
        require(target.instruction_supported(gate, wires), "unsupported instruction")
        logical = [sites.index(i) for i in wires]
        if gate == "measure":
            measured.append((logical[0], qc.find_bit(item.clbits[0]).index))
        else:
            require(not measured, "gate after measurement")
            small.append(item.operation, logical)
    require(sorted(measured) == [(i, i) for i in range(len(sites))], "changed readout")
    small.measure_all()
    return small


def build(backend):
    sim = AerSimulator(method="statevector", max_parallel_threads=1)
    circuits, schedule, checks = [], [], []
    for key, sites, logical, source in specs():
        qc = transpile(logical, backend=backend, initial_layout=sites,
                       routing_method="none", optimization_level=0, seed_transpiler=731)
        require(qc.num_qubits == backend.num_qubits == 156, "width")
        small = compact(qc, sites, backend.target)
        src = (qasm2.dumps(small)+"\n").encode()
        if source:
            require(src == source.read_bytes(), "pilot circuit changed")
        else:
            require(src == (qasm2.dumps(logical)+"\n").encode(), "control changed")
        err = aligned_error(aer_vector(logical.remove_final_measurements(inplace=False), sim),
                            aer_vector(small.remove_final_measurements(inplace=False), sim))
        require(err < 1e-10, "state check")
        schedule.append(dict(key=key, sites=sites, shots=N, sha256=sha256(src).hexdigest(),
                             cz=int(qc.count_ops().get("cz", 0)),
                             cz_depth=qc.depth(lambda item: item.operation.name == "cz"),
                             isa_depth=qc.depth()))
        checks.append(dict(key=key, l2=err,
                           target_us=round(qc.estimate_duration(backend.target, unit="s")*1e6, 6)))
        circuits.append(qc)
    return circuits, schedule, checks


def site_refs():
    refs = {}
    for c, basis, key in pilot.pubs():
        a, b = exact(c)
        p = a*a+b*b
        x = np.arange(len(a))
        values = []
        for i in range(c.n):
            flip = x ^ (1 << i)
            num = p*(1-2*((x >> i) & 1)) if basis == "Z" else a*a[flip]+b*b[flip]
            values.append(int(num.sum())/int(p.sum()))
        refs[key] = values
        require(abs(sum(values)/c.n-pilot.reference(c)[basis]["value"]) < 1e-14, "site means")
    return refs


def plan(schedule):
    return dict(backend="ibm_fez", free_plan="open", max_jobs=1, cap_s=15,
                total_shots=18*N, quick_estimate_s=2+0.00035*18*N,
                historical_counts=digest(STUDY/"hardware/counts.json"),
                pilot_plan=digest(pilot.ROOT/"plan.json"),
                site_references=site_refs(), schedule=schedule)


def sites_mean(hist, n):
    require(all(len(bits) == n and not set(bits)-set("01") and type(m) is int and m >= 0
                for bits, m in hist.items()) and sum(hist.values()) == N, "invalid counts")
    return [sum((1-2*int(bits[-1-i]))*m for bits, m in hist.items())/N for i in range(n)]


def analyze(hist):
    keys = [k for _, _, k in pilot.pubs()]
    require(set(hist) == {arm+"-"+k for arm in ARMS for k in keys} |
            {"control-0", "control-1"}, "wrong PUB set")
    counts = {"original": json.loads((STUDY/"hardware/counts.json").read_bytes())}
    for arm in ARMS:
        counts[arm] = {k: hist[arm+"-"+k] for k in keys}
    scores = {arm: pilot.analyze(c) for arm, c in counts.items()}
    refs = site_refs()
    site = {arm: {k: sites_mean(c[k], len(refs[k])) for k in keys} for arm,c in counts.items()}
    controls = [sites_mean(hist[f"control-{i}"], 12) for i in (0, 1)]
    def outcomes(arm):
        x = site[arm]["strong-4-2-X"]
        return [(site[arm]["strong-4-1-Z"][1]+site[arm]["strong-6-1-Z"][1])/2,
                sum(x)/4, x[1]]
    contrasts = {}
    for i, label in enumerate(("pooled_Z1", "mean_X", "X1")):
        a, b = outcomes("A")[i], outcomes("B")[i]
        radius = math.sqrt((2 if i == 0 else 4)*math.log(120)/N)
        contrasts[label] = dict(A=a,B=b,delta=b-a,lo=b-a-radius,hi=b-a+radius,
                                decision="positive" if b-a > radius else
                                "negative" if a-b > radius else "unresolved")
    return dict(scores=scores, site_means=site, controls=controls, contrasts=contrasts)


if __name__ == "__main__":
    _, schedule, _ = build(compiler.target())
    result = plan(schedule)
    if sys.argv[1:] == ["--freeze"]:
        require(not (HERE/"plan.json").exists(), "already frozen")
        dump(HERE/"plan.json", result)
    require(json.loads((HERE/"plan.json").read_bytes()) == result, "frozen design drift")
    print("Verified", len(schedule), "PUBs and", result["total_shots"], "shots")
