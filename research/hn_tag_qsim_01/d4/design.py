"""D4 circuit freeze and offline verification. No submission code."""
import json
import random
import sys
from pathlib import Path

from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from d3 import design as parent
from compiler import target
from run import dump, require

N, BLOCKS, CAP, SEED = 3072, 4, 135, 73112
PATHS, REF, LIMIT = parent.PATHS, parent.REF, parent.LIMIT
ARMS = ("bare", "minus", "plus")
MODES = ("direct", "sym")
CELLS = [a+"."+m for a in ARMS for m in MODES]


def schedule():
    rng = random.Random(SEED)
    for b in range(BLOCKS):
        if b % 2 == 0:
            order = [(p,c,i) for p in PATHS for c in CELLS+["basis"] for i in (0,1)]
            rng.shuffle(order)
        else:
            order.reverse()
        for p,c,i in order:
            flip = i if c=="basis" or c.endswith(".sym") else 0
            yield dict(key=f"{b}.{p}.{c}.{i}", block=b, layout=p, cell=c, part=i,
                       arm=c.split(".")[0], flip=flip, sites=PATHS[p], shots=N)


def group(r):
    return r["layout"], r["arm"]=="basis", r["flip"]


def build(backend, live=False):
    require(backend.num_qubits==156, "Fez size")
    circuits, rows, checks, durations = [], [], [], {}
    locked = json.loads((parent.HERE/"plan.json").read_bytes())
    hashes = {(r["layout"],r["arm"],r["flip"]):r["isa_sha256"] for r in locked["schedule"]}
    for r in schedule():
        qc = parent.make(r["layout"],r["arm"],r["flip"])
        full = QuantumCircuit(QuantumRegister(156,"q"),ClassicalRegister(4,"meas"))
        full.compose(qc, qubits=r["sites"], inplace=True)
        digest = parent.signature(full)
        require(hashes[r["layout"],r["arm"],r["flip"]]==digest,"D3 signature drift")
        for op in full.data:
            name = op.operation.name
            wires = tuple(full.find_bit(q).index for q in op.qubits)
            if name=="barrier":
                continue
            require(backend.target.instruction_supported(name,wires), "gate support")
            if live and name in ("x","cz"):
                ns = backend.target[name][wires].duration*1e9
                require(abs(ns-(24 if name=="x" else 68))<1e-5,"timing drift")
        us = round(full.estimate_duration(backend.target,unit="s")*1e6,6)
        require(durations.setdefault(group(r),us)==us,"unmatched duration")
        rows.append(dict(**r,isa_sha256=digest))
        checks.append(dict(key=r["key"],target_us=us))
        circuits.append(full)
    return circuits,rows,checks


def plan(rows):
    prior = json.loads((parent.HERE/"analysis.json").read_bytes())
    model = {(r["layout"],r["arm"]):r for r in parent.predictions()}
    predictions = []
    for r in prior["results"]:
        if r["arm"] not in ARMS:
            continue
        m = model[r["layout"],r["arm"]]
        for mode in MODES:
            predictions.append(dict(layout=r["layout"],cell=r["arm"]+"."+mode,
                                    ideal=m["ideal"],surrogate=m["surrogate"],d3=r[mode]))
    return dict(backend="ibm_fez",plan="open",max_jobs=1,cap_s=CAP,seed=SEED,
                angles={str(q)+e:v for (q,e),v in parent.ANGLES.items()},
                reference=REF,tolerance=LIMIT,predictions=predictions,
                shots=N*len(rows),quick_estimate_s=2+.00035*N*len(rows),schedule=rows)


if __name__=="__main__":
    _,rows,_ = build(target())
    p = plan(rows)
    f = HERE/"plan.json"
    if sys.argv[1:]==["--freeze"]:
        require(not f.exists(), "already frozen")
        dump(f,p)
    require(json.loads(f.read_bytes())==p,"schedule drift")
    print(len(rows), "circuits,", p["shots"], "shots, quick estimate",p["quick_estimate_s"],"s")
