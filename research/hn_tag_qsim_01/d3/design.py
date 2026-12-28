"""Frozen D3 experiment. Offline by default, never submits."""
import csv
import json
import math
import random
import sys
from collections import Counter
from pathlib import Path

from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister, qasm2
from qiskit.quantum_info import Operator, Statevector

HERE = Path(__file__).resolve().parent
STUDY = HERE.parent
sys.path.insert(0, str(STUDY))
from compiler import target
from d2.design import signature
from run import dump, require

N, BLOCKS, CAP, SEED = 3072, 4, 135, 73111
REF, LIMIT = 0.264465030316032, 0.12
PATHS = {"A": [0, 1, 2, 3], "B": [6, 7, 8, 9]}
ARMS = ("bare", "minus", "plus", "echo", "sham")
BASE = qasm2.loads((STUDY / "pilot/strong-4-2-X.qasm").read_text(),
                   custom_instructions=qasm2.LEGACY_CUSTOM_INSTRUCTIONS)
with (STUDY / "d2/models.csv").open() as f:
    ANGLES = {(int(r["target"]), r["edge"]): float(r["theta"]) for r in csv.DictReader(f)
              if r["classification"] == "rotation supported"}
require(set(ANGLES) == {(1,"L"), (1,"R"), (7,"L")}, "D2 coverage")


def schedule():
    rng = random.Random(SEED)
    for b in range(BLOCKS):
        if b % 2 == 0:
            order = [(p,a,f) for p in PATHS for a in (*ARMS,"basis") for f in (0,1)]
            rng.shuffle(order)
        else:
            order.reverse()
        for p,a,f in order:
            yield dict(key=f"{b}.{p}.{a}.{f}", block=b, layout=p, sites=PATHS[p],
                       arm=a, flip=f, shots=N)


def make(p, arm, flip=0, surrogate=False):
    qc = BASE.copy_empty_like()
    seen = Counter()
    if arm != "basis":
        for op in BASE.data:
            name = op.operation.name
            wires = [BASE.find_bit(q).index for q in op.qubits]
            if name in ("barrier","measure"):
                continue
            if name != "cz" or 1 not in wires:
                qc.append(op.operation, wires)
                continue
            peer = sum(wires)-1
            theta = ANGLES.get((PATHS[p][1], "L" if peer == 0 else "R"), 0)
            seen[peer] += 1
            pair = theta and seen[peer] % 2 == 0 and arm in ("echo","sham")
            if pair:
                qc.barrier(*wires)
                if arm == "echo":
                    qc.x(1)
            qc.append(op.operation, wires)
            if surrogate and theta:
                qc.rz(theta, 1)
            if theta and arm in ("minus","plus"):
                qc.rz(-theta if arm == "minus" else theta, 1)
            if pair:
                qc.x(1)
                if arm == "echo":
                    qc.rz(math.pi, peer)
                else:
                    qc.x(1)
                qc.barrier(*wires)
        require(seen == {0:4, 2:4}, "unexpected incident CZs")
    if flip:
        qc.x(range(4))
    qc.barrier()
    qc.measure(range(4), range(4))
    return qc


def predictions():
    def unitary(qc):
        return Operator(qc.remove_final_measurements(inplace=False))
    def sites(op):
        v = Statevector.from_int(0, 16).evolve(op)
        return [float(2*v.probabilities([j])[0]-1) for j in range(4)]
    ref = unitary(BASE)
    out = []
    for p in PATHS:
        require(signature(make(p,"bare")) == signature(BASE), "pilot mismatch")
        for arm in ARMS:
            row = dict(layout=p, arm=arm)
            for model in (False,True):
                op = unitary(make(p, arm, surrogate=model))
                if (not model and arm in ("bare","echo","sham")) or (model and arm=="minus"):
                    require(op.equiv(ref), "unitary mismatch")
                x = sites(op)
                flipped = sites(unitary(make(p,arm,1,model)))
                require(max(abs(i+j) for i,j in zip(x,flipped))<1e-10, "flip mismatch")
                key = "surrogate" if model else "ideal"
                row[key] = round(sum(x)/4, 12)
                row[key+"_sites"] = [round(i,12) for i in x]
            out.append(row)
    require(abs(sum(sites(ref))/4 - REF)<1e-10, "reference mismatch")
    return out


def group(row):
    arm = row["arm"]
    return row["layout"], row["flip"], ("pulse" if arm in ("echo","sham")
                                       else "phase" if arm in ARMS else "basis")


def build(backend, live=False):
    require(backend.num_qubits==156, "Fez size")
    circuits, rows, checks, durations = [], [], [], {}
    for r in schedule():
        qc = make(r["layout"], r["arm"], r["flip"])
        full = QuantumCircuit(QuantumRegister(156,"q"),ClassicalRegister(4,"meas"))
        full.compose(qc, qubits=r["sites"], inplace=True)
        for op in full.data:
            name = op.operation.name
            wires = tuple(full.find_bit(q).index for q in op.qubits)
            if name == "barrier":
                continue
            require(backend.target.instruction_supported(name,wires), "unsupported gate")
            if name == "measure":
                require(wires == (r["sites"][full.find_bit(op.clbits[0]).index],), "mapping")
            if live and name in ("x","cz"):
                ns = backend.target[name][wires].duration*1e9
                require(abs(ns - (24 if name=="x" else 68))<1e-5, "duration drift")
        ops = full.count_ops()
        extra = (8 if r["layout"]=="A" else 4) if r["arm"] in ("echo","sham") else 0
        require(ops.get("cz",0)==(0 if r["arm"]=="basis" else 12) and
                ops.get("x",0)==extra+4*r["flip"], "gate count")
        us = round(full.estimate_duration(backend.target,unit="s")*1e6,6)
        require(durations.setdefault(group(r),us)==us, "unmatched duration")
        rows.append(dict(**r,isa_sha256=signature(full)))
        checks.append(dict(key=r["key"],target_us=us))
        circuits.append(full)
    return circuits, rows, checks


def plan(rows):
    return dict(backend="ibm_fez",plan="open",max_jobs=1,cap_s=CAP,seed=SEED,
                angles={str(q)+edge:t for (q,edge),t in ANGLES.items()},
                reference=REF,tolerance=LIMIT,predictions=predictions(),
                shots=N*len(rows),quick_estimate_s=2+.00035*N*len(rows),schedule=rows)


if __name__=="__main__":
    _,rows,_ = build(target())
    f = HERE/"plan.json"
    p = plan(rows)
    if sys.argv[1:]==["--freeze"]:
        require(not f.exists(), "already frozen")
        dump(f,p)
    require(json.loads(f.read_bytes())==p, "schedule drift")
    print(p["shots"], "shots, quick estimate", p["quick_estimate_s"], "s")
    for r in p["predictions"]:
        print(r["layout"], r["arm"], r["ideal"], r["surrogate"])
