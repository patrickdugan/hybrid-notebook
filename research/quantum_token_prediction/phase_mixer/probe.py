"""Prepare a single paired probe locally. There is deliberately no submission path."""

import argparse
import json
import logging
import warnings
from pathlib import Path
from time import perf_counter

import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import Statevector

import fixture as f
import ideal
import models as m

SHOTS = 512


def selected(out):
    runs = json.loads((out / "fits.json").read_text())
    results = json.loads((out / "ideal.json").read_text())
    data = f.load()
    check = ideal.analyze(data, runs)
    # JSON keys in the saved fits are strings.
    check["selection"] = {k: int(v) for k, v in check["selection"].items()}
    # A different BLAS can move a mean margin by a few ulps. Decisions,
    # the split digest, all seed counts and selected accuracies must match.
    fields = ("selection", "decision", "fixture_sha256", "confirmation_hits_by_seed")
    if any(check[k] != results[k] for k in fields) or any(
        values["hits"] != results["metrics"][split]["hits"]
        for split, values in check["metrics"].items()
    ):
        raise ValueError("Ideal analysis does not reproduce")
    w = ideal.weights(runs, ideal.select(runs))
    return w, results, data["confirmation"]


def probe_rows(w, result, data):
    control = result["decision"]["hardware_trigger"]
    if control is None:
        raise ValueError("Physical contrast did not replicate")
    x, y, _, prefixes = data
    p, q = (m.predict(k, w[k], x) for k in ("phase", control))
    indices = np.flatnonzero(p.argmax(1) != q.argmax(1))[:16]
    rows = []
    for i in indices:
        for name, probs in (("phase", p), (control, q)):
            rows.append(
                (
                    {
                        "kind": name,
                        "index": int(i),
                        "prefix": prefixes[i],
                        "target": int(y[i]),
                        "probabilities": probs[i].tolist(),
                    },
                    m.circuit(w[name], x[i], True),
                )
            )
    for j in range(4):
        qc = QuantumCircuit(2)
        for bit in (0, 1):
            if j & (1 << bit):
                qc.x(bit)
        qc.measure_all()
        rows.append(
            ({"kind": "readout", "prepared": j, "probabilities": np.eye(4)[j].tolist()}, qc)
        )
    return rows


def choose_pair(target):
    def quality(pair):
        return 2 * target["cz"][pair].error + sum(target["measure"][(q,)].error for q in pair)

    eligible = [
        pair
        for pair, props in target["cz"].items()
        if props
        and props.error is not None
        and props.error < 1
        and all(
            target["measure"].get((q,))
            and target["measure"][(q,)].error is not None
            and target["measure"][(q,)].error < 1
            for q in pair
        )
    ]
    return list(min(eligible, key=lambda pair: (quality(pair), pair)))


def unpack(ops, pair):
    """Replay physical operations on two compact wires, retaining bit order."""
    compact = QuantumCircuit(2)
    ports = []
    for name, physical, params, bits in ops:
        qs = [pair.index(i) for i in physical]
        if name == "measure":
            ports.append((qs[0], bits[0]))
        else:
            if name not in ("cz", "rz", "x", "sx", "id") or ports:
                raise ValueError("Unexpected instruction or nonterminal measurement")
            getattr(compact, name)(*params, *qs)
    if sorted(ports) != [(0, 0), (1, 1)]:
        raise ValueError("Readout order changed")
    return Statevector.from_instruction(compact).probabilities()


def compile_batch(rows, backend, pair):
    start = perf_counter()
    circuits = transpile(
        [qc for _, qc in rows],
        backend=backend,
        initial_layout=pair,
        optimization_level=1,
        seed_transpiler=17,
        num_processes=1,
    )
    compile_seconds = perf_counter() - start
    entries = []
    for (meta, _), qc in zip(rows, circuits, strict=True):
        if qc.layout.final_index_layout() != pair:
            raise ValueError("Unexpected routing")
        ops = []
        for ins in qc.data:
            if ins.operation.name == "barrier":
                continue
            ops.append(
                [
                    ins.operation.name,
                    [qc.find_bit(q).index for q in ins.qubits],
                    list(map(float, ins.operation.params)),
                    [qc.find_bit(c).index for c in ins.clbits],
                ]
            )
        err = float(np.max(abs(unpack(ops, pair) - meta["probabilities"])))
        if err > 1e-10:
            raise ValueError("Compilation changed distribution")
        entries.append(
            dict(
                **meta,
                depth=qc.depth(),
                cz=qc.count_ops().get("cz", 0),
                schedule_seconds=float(qc.estimate_duration(backend.target)),
                max_abs_error=err,
                ops=ops,
            )
        )
    return entries, compile_seconds


def budget(usage, upper_seconds):
    sec = usage.get("usage_remaining_seconds")
    ru = usage.get("usage_remaining_ru")
    if sec is None or usage.get("usage_limit_reached", True):
        return 0.0, False
    remaining = min(sec, 60 * ru) if ru is not None else sec
    cap = min(30.0, 0.8 * max(0, remaining))
    return cap, upper_seconds is not None and 0 < upper_seconds <= cap


def plan(out, name):
    from live import discover, now

    rows = probe_rows(*selected(out))
    backend, snapshot = discover(name)
    target = backend.target
    pair = choose_pair(target)
    print(backend.name, pair, flush=True)
    entries, seconds = compile_batch(rows, backend, pair)
    props = backend.properties()
    calibration = {
        "updated": props.last_update_date.isoformat(),
        "cz_error": target["cz"][tuple(pair)].error,
        "readout_errors": [target["measure"][(q,)].error for q in pair],
    }
    rep = backend.configuration().default_rep_delay
    reset = max(target["reset"][(q,)].duration for q in pair)
    point = 2 + SHOTS * sum(e["schedule_seconds"] + rep + reset for e in entries)
    cap, passed = budget(snapshot["usage"], None)
    snapshot.update(
        calibration=calibration,
        prepared_utc=now(),
        layout=pair,
        bit_order="q0->c0, q1->c1",
        shots_per_circuit=SHOTS,
        planned_shots=SHOTS * len(rows),
        rep_delay_s=rep,
        init_s=reset,
        approximate_one_subjob_s=point,
        upper_estimate_s=None,
        cap_with_headroom_s=cap,
        budget_passed=passed,
        reason="No verified total upper estimate. Do not submit.",
        submitted=False,
        job_ids=[],
        executed_shots=0,
        qpu_seconds_spent=0,
        provider_measured_usage=None,
        hardware_uncertainty=None,
        local_compile_s=seconds,
        circuits=entries,
    )
    ideal.save(out / "probe.json", snapshot)
    print({k: v for k, v in snapshot.items() if k != "circuits"})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--backend")
    args = parser.parse_args()
    logging.disable(logging.CRITICAL)
    warnings.filterwarnings("ignore")
    plan(args.out, args.backend)
