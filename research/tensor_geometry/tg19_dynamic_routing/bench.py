"""Offline Qiskit comparison. Write one atomic result per job for resumability."""

import os

for key, value in {
    "RAYON_NUM_THREADS": "4",
    "QISKIT_PARALLEL": "FALSE",
    "OPENBLAS_NUM_THREADS": "1",
    "OMP_NUM_THREADS": "1",
}.items():
    os.environ[key] = value

import argparse
import json
import time
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import qiskit
from qiskit import QuantumCircuit, transpile

from rewrite import corpus, graph, lower, prepare

BASIS = ["rz", "sx", "x", "cz"]
NS = {
    "rz": 0,
    "sx": 24,
    "x": 24,
    "cz": 68,
    "measure": 1660,
    "reset": 1660,
    "barrier": 0,
}
LARGE = ("point", "readout")
SMALL = (
    "adder",
    "probe",
    "range",
    "fusion",
    *(f"mirror{k}" for k in range(17)),
    *(f"row{k}" for k in range(17)),
)
ALL = LARGE + SMALL
SEEDS = (1901, 1902, 1903, 1904, 1905)


def circuit(n, gates):
    # Classical bit i is always the ith logical measurement in the source.
    qc = QuantumCircuit(n, sum(g[0] == "M" for g in gates))
    prev = None
    i = 0
    for op, *ws in gates:
        if op == "M":
            if prev != "M":
                qc.barrier()
            qc.measure(ws[0], i)
            i += 1
        elif op == "Reset":
            qc.reset(ws[0])
            qc.barrier()
        else:
            getattr(qc, op.lower())(*ws)
        prev = op
    return qc


def compile_one(name, method, seed):
    assert qiskit.__version__ == "2.6.2"
    front = {
        "route": "raw",
        "both": "joint",
        "expanded": "raw",
        "lowered": "joint",
    }.get(method, method)
    n, _locked, gates, _stats = prepare(name, front)
    kwargs = {}
    swaps = None
    if method in ("route", "both"):
        from router import route

        placed, start, end, swaps = route(n, list(lower(gates)), seed)
        qc = circuit(n, placed)
        kwargs = {"initial_layout": list(range(n)), "routing_method": "none"}
    else:
        qc = circuit(
            n, list(lower(gates)) if method in ("expanded", "lowered") else gates
        )
    out = transpile(
        qc,
        basis_gates=BASIS,
        coupling_map=[list(e) for e in graph(n)],
        seed_transpiler=seed,
        optimization_level=3,
        approximation_degree=1.0,
        qubits_initially_zero=False,
        **kwargs,
    )
    initial = out.layout.initial_index_layout()
    final = out.layout.final_index_layout()
    if swaps is not None:
        assert initial == final == list(range(n))
        initial, final = start, end
    assert sorted(initial) == sorted(final) == list(range(n))
    assert out.num_qubits == n
    assert out.num_clbits == sum(g[0] == "M" for g in gates)
    return out, initial, final, swaps


def score(qc, locked=0):
    n = qc.num_qubits
    ready = [0] * n
    layers = [0] * n
    ids = {q: i for i, q in enumerate(qc.qubits)}
    edges = set(graph(n))
    counts = Counter()
    read = []
    for inst in qc.data:
        op = inst.operation.name
        wires = [ids[q] for q in inst.qubits]
        counts[op] += 1
        if op == "cz":
            assert tuple(wires) in edges
        if op == "measure":
            read.append((qc.find_bit(inst.clbits[0]).index, wires[0]))
        if len(wires) == 1:
            ready[wires[0]] += NS[op]
        elif op == "cz":
            a, b = wires
            ready[a] = ready[b] = max(ready[a], ready[b]) + NS[op]
            layers[a] = layers[b] = max(layers[a], layers[b]) + 1
        else:
            assert op == "barrier" and len(wires) == n
            ready = [max(ready)] * n
            layers = [max(layers)] * n
    assert sorted(i for i, w in read) == list(range(qc.num_clbits))
    # The five remote readouts on a reflection start at the same terminal fence.
    if locked:
        assert counts["measure"] == 6 and counts["barrier"] == 1
        counts["measure"] += locked
    makespan = max(ready)
    return {
        **{op: counts[op] for op in NS},
        "ns": makespan,
        "cz_depth": max(layers),
        "serial_ns": sum(NS[k] * v for k, v in counts.items()),
        "wire_ns": makespan * (n + locked),
        "read": sorted(read),
    }


def measure(name, method, seed):
    n, locked, gates, _ = prepare(name, "raw")
    out, start, end, swaps = compile_one(name, method, seed)
    result = score(out, locked)
    assert result["measure"] == sum(g[0] == "M" for g in gates) + locked
    assert result["reset"] == sum(g[0] == "Reset" for g in gates)
    if result["measure"] and not result["reset"]:
        assert [q for i, q in result["read"]] == [
            end[g[1]] for g in gates if g[0] == "M"
        ]
    return dict(
        case=name,
        method=method,
        seed=seed,
        width=n + locked,
        locked=locked,
        initial=start,
        final=end,
        swaps=swaps,
        **result,
    )


def jobs(names=ALL, methods=None, seeds=None):
    for name in names:
        for seed in seeds or (SEEDS[:3] if name in LARGE else SEEDS):
            for method in methods or (
                "raw",
                "clean",
                "joint",
                "route",
                "both",
                "local",
                "expanded",
                "lowered",
            ):
                if method == "local" and len(corpus()[0][name][1]) == 1:
                    continue
                yield name, method, seed


def path(root, job):
    return root / ("-".join(map(str, job)) + ".json")


def work(root, job):
    target = path(root, job)
    t = time.perf_counter()
    data = measure(*job)
    temp = target.with_suffix(".tmp")
    temp.write_bytes((json.dumps(data, sort_keys=True) + "\n").encode())
    for i in range(8):
        try:
            temp.replace(target)
            break
        except PermissionError:
            if i == 7:
                raise
            time.sleep(0.05 * 2**i)
    return (*job, data["cz"], data["ns"], round(time.perf_counter() - t, 2))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--names", nargs="+", default=ALL, choices=ALL)
    parser.add_argument("--methods", nargs="+")
    parser.add_argument("--seeds", type=int, nargs="+")
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True, parents=True)
    pending = [
        j
        for j in jobs(args.names, args.methods, args.seeds)
        if not path(args.output, j).exists()
    ]
    print("pending", len(pending), flush=True)
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(work, args.output, j) for j in pending]
        for f in futures:
            print(*f.result(), flush=True)


if __name__ == "__main__":
    main()
