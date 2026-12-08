"""Frozen public toy order-finding CPU preparation; never submits hardware."""
import argparse, hashlib, importlib.util, json, math, time
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, qpy, transpile, __version__
from qiskit.transpiler import CouplingMap

HERE = Path(__file__).resolve().parent
P = json.loads((HERE / "protocol.json").read_text())
N, A, M = (P["case"][k] for k in ("modulus", "base", "phaseBits"))
Q = 1 << M
WIDTH = P["case"]["logicalQubits"]

def ck(ok, message):
    if not ok:
        raise ValueError(message)

def git_blob(path):
    data = path.read_bytes()
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def write(path, obj):
    path.write_text(json.dumps(obj, indent=2, allow_nan=False) + "\n")

def load_parent():
    p = HERE.parent / "shor01" / "build.py"
    ck(git_blob(p) == P["parent"]["gitBlob"], "parent source changed")
    spec = importlib.util.spec_from_file_location("shor01_pinned", p)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def fingerprint(c):
    return [{"op": i.operation.name, "q": [c.find_bit(x).index for x in i.qubits],
             "c": [c.find_bit(x).index for x in i.clbits],
             "params": [float(v) for v in i.operation.params]} for i in c.data]

def readmap(c):
    result = {}
    for i in c.data:
        if i.operation.name == "measure":
            b = c.find_bit(i.clbits[0]).index
            ck(b not in result, "duplicate classical measurement")
            result[b] = c.find_bit(i.qubits[0]).index
    ck(sorted(result) == list(range(M)) and len(set(result.values())) == M, "measurement map")
    return [result[j] for j in range(M)]

def resource(c):
    ops = c.count_ops()
    return {"cz": int(ops.get("cz", 0)), "depth": c.depth(),
            "sx": int(ops.get("sx", 0)), "rz": int(ops.get("rz", 0)), "x": int(ops.get("x", 0))}

def control(bit, mapping, name):
    c = QuantumCircuit(WIDTH, M, name=name)
    for j, q in enumerate(mapping):
        if bit:
            c.x(q)
        c.measure(q, j)
    return c

def build(out):
    ck(__version__ == P["qiskit"], "wrong Qiskit version")
    out.mkdir(parents=True, exist_ok=False)
    parent = load_parent()
    # The parent structured constructor receives N, multiplier and full table,
    # not evaluator order. Its wire permutation checks every basis encoding
    # and every controlled permutation matrix before use.
    logical = parent.logical(N, A, M, "structured_exact")
    ck(logical.num_qubits == WIDTH, "logical width")
    ref = parent.expected_dist(N, A, M)
    got = parent.marginal(logical)
    ck(np.max(np.abs(got-ref)) < 1e-10 and abs(float(ref.sum())-1) < 1e-10, "logical Fourier marginal")
    order = parent.order(N, A)
    bins = [y for y in range(Q) if parent.valid_order_sample(y,Q,N,A) == order]
    ck(order == 5 and bins == [6,7,13,19,25,26], "frozen evaluator bins")
    ideal = float(ref[bins].sum())
    ck(abs(ideal-0.6849552150719301)<1e-12, "independent CPU reference")
    coupling = CouplingMap([e for a,b in P["compactPath"] for e in [(a,b),(b,a)]])
    allowed = {frozenset(e) for e in P["compactPath"]}
    rows, circuits = [], {}
    for k, layout in enumerate(P["layouts"]):
        for seed in P["seeds"]:
            t = time.perf_counter()
            c = transpile(logical, basis_gates=P["basis"], coupling_map=coupling,
                          initial_layout=layout, optimization_level=P["optimizationLevel"], seed_transpiler=seed)
            ms = (time.perf_counter()-t)*1000
            ck(c.num_qubits == WIDTH, "compiled width")
            for inst in fingerprint(c):
                ck(inst["op"] in P["basis"]+["measure","barrier"], "native basis")
                if inst["op"] == "cz":
                    ck(frozenset(inst["q"]) in allowed, "native edge")
            err = float(np.max(np.abs(parent.marginal(c)-ref)))
            ck(err < 1e-9, "compiled Fourier marginal")
            key = f"layout{k}_seed{seed}"
            rows.append({"id":key,"layout":layout,"layoutIndex":k,"seed":seed,**resource(c),
                         "compileMs":ms,"maxMarginalError":err,"readoutMap":readmap(c)})
            circuits[key] = c
    baseline = rows[0]
    within = lambda x: x["cz"]<=P["maxCZ"] and x["depth"]<=P["maxDepth"]
    eligible = [x for x in rows if within(x)]
    selected = min(eligible,key=lambda x:(x["cz"],x["depth"],x["layoutIndex"],x["seed"])) if eligible else None
    paired = bool(selected and within(baseline) and selected["id"]!=baseline["id"] and
                  10*selected["cz"]<=9*baseline["cz"] and selected["depth"]<=baseline["depth"])
    mode = "paired" if paired else "single" if selected else "blocked"
    specs, payload = [], []
    if selected:
        arms = [("baseline",baseline),("selected",selected)] if paired else [("selected",selected)]
        for name,row in arms:
            c=circuits[row["id"]].copy(name=name)
            payload.append(c)
            specs.append({"name":name,"kind":"order","trial":row["id"],"readoutMap":readmap(c),
                          "native":fingerprint(c),**resource(c)})
        for bit,suffix in ((0,"zero"),(1,"one")):
            name="selected_readout_"+suffix
            c=control(bit,selected["readoutMap"],name)
            payload.append(c)
            specs.append({"name":name,"kind":"control","expected":str(bit)*M,
                          "readoutMap":readmap(c),"native":fingerprint(c),**resource(c)})
        # The compact payload is deliberately topology-relative, not a live ISA job.
        with (out/"compact.qpy").open("wb") as f:
            qpy.dump(payload,f)
        with (out/"compact.qpy").open("rb") as f:
            again=qpy.load(f)
        ck(len(again)==len(payload) and all(fingerprint(a)==fingerprint(b) and a.name==b.name
           for a,b in zip(payload,again,strict=True)), "QPY round trip")
    receipt={"schema":"shor-final10-cpu-v1","case":P["case"],"qiskit":__version__,
             "evaluatorOrder":order,"successBins":bins,"uniformRecovery":len(bins)/Q,
             "idealRecovery":ideal,"idealMarginal":ref.tolist(),"logicalMarginalError":float(np.max(np.abs(got-ref))),
             "trials":rows,"baseline":baseline,"selected":selected,"mode":mode,
             "cpuResourceGate":bool(selected),"pairedGate":paired,"hardwareAuthorized":False,"hardwareReady":False,
             "qpuSeconds":0,"shotsPerPub":P["shotsPerPub"],"totalShots":len(specs)*P["shotsPerPub"],
             "registry":specs,"compactQpySha256":sha(out/"compact.qpy") if selected else None,
             "protocolSha256":sha(HERE/"protocol.json")}
    write(out/"receipt.json",receipt)
    summary={k:receipt[k] for k in ("case","evaluatorOrder","successBins","uniformRecovery","idealRecovery",
        "baseline","selected","mode","pairedGate","totalShots","compactQpySha256","hardwareReady","qpuSeconds")}
    write(out/"summary.json",summary)
    print(json.dumps(summary,allow_nan=False))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    build(p.parse_args().out)
