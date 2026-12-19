"""Offline measurement of selected readouts and ideal multinomial sampling error."""

import argparse
import json
import platform
import sys
from importlib.metadata import version
from pathlib import Path
from time import perf_counter_ns as clock

import numpy as np
from threadpoolctl import threadpool_limits

import fixture as f
import ideal
import models as m
import probe

REPS = 256
SHOTS = probe.SHOTS
QUANTUM = ("phase", "removed", "refit")


def describe(a):
    return {"mean": float(a.mean()), "interval": ideal.interval(a), "sd": float(a.std(ddof=1))}


def sampling(w, results, data):
    rng = np.random.default_rng(1207)
    x, y = data[:2]
    out = {"shots": SHOTS, "repetitions": REPS, "seed": 1207, "heads": {}}
    acc = {}
    for name in QUANTUM:
        p = m.predict(name, w[name], x)
        counts = rng.multinomial(SHOTS, p, size=(REPS, len(x)))
        top = counts.argmax(axis=2)
        acc[name] = (top == y).mean(axis=1)
        out["heads"][name] = {
            "accuracy": describe(acc[name]),
            "flip_rate": describe((top != p.argmax(1)).mean(axis=1)),
        }
    out["phase_minus"] = {k: describe(acc["phase"] - acc[k]) for k in QUANTUM[1:]}
    if results["decision"]["hardware_trigger"]:
        rows = probe.probe_rows(w, results, data)[:-4]
        t = np.array([r["probabilities"][r["target"]] for r, _ in rows]).reshape(-1, 2)
        samples = rng.binomial(SHOTS, t, size=(10000, *t.shape)) / SHOTS
        out["probe"] = {
            "indices": [r["index"] for r, _ in rows[::2]],
            "mean_target_probability": t.mean(axis=0).tolist(),
            "delta": float((t[:, 0] - t[:, 1]).mean()),
            "shot_only": describe((samples[:, :, 0] - samples[:, :, 1]).mean(1)),
        }
    return out


def percentiles(ns):
    return dict(zip(("p50", "p95"), (np.percentile(ns, [50, 95]) / 1000).tolist()))


def trial(prefix, name, weights, rng, sampled):
    """Single item, warm process. Include preparation and final top-1 decision."""
    start = clock()
    state = f.state(prefix)
    t1 = clock()
    if name == "teacher":
        t2 = t1
        p = f.scores(state)
    else:
        x = (np.asarray(state) / f.SCALE)[None]
        if name in QUANTUM:
            a = m.encode(name, weights, x)
            t2 = clock()
            p = m.score(name, weights, a)[0][0]
        else:
            t2 = clock()
            p = m.predict(name, weights, x)[0]
    t3 = clock()
    if sampled:
        p = rng.multinomial(SHOTS, p)
    t4 = clock() if sampled else t3
    guess = p.index(max(p)) if name == "teacher" else int(p.argmax())
    end = clock()
    return guess, (t1 - start, t2 - t1, t3 - t2, t4 - t3, end - t4, end - start)


def benchmark(w, data, results):
    _, y, _, prefixes = data
    rng = np.random.default_rng(9401)
    arms = [(k, False) for k in ("teacher", *ideal.HEADS)] + [(k, True) for k in QUANTUM]
    keys = ("recurrence", "encoding", "scoring", "draw", "choice", "total")
    timings = {}
    logs = {arm: ([], []) for arm in arms}
    for name, sampled in arms:
        for prefix in prefixes[:64]:
            trial(prefix, name, w.get(name), rng, sampled)
    for _ in range(3):
        for i in rng.permutation(len(y)):
            for j in rng.permutation(len(arms)):
                name, sampled = arms[j]
                samples, hit = logs[name, sampled]
                pred, elapsed = trial(prefixes[i], name, w.get(name), rng, sampled)
                samples.append(elapsed)
                hit.append(pred == y[i])
    for (name, sampled), (samples, hit) in logs.items():
        if not sampled:
            exact = results["metrics"]["confirmation"]["hits"].get(name, len(y))
            if sum(hit) != 3 * exact:
                raise AssertionError("Single-row and vectorized accuracy differ")
        elapsed = np.array(samples)
        record = {key: percentiles(t) for key, t in zip(keys, elapsed.T)}
        record["correct_only_total"] = percentiles(elapsed[hit, -1])
        record["total_per_hit_us"] = float(elapsed[:, -1].sum() / sum(hit) / 1000)
        record["hits"] = int(sum(hit))
        timings[name + ("_shots" if sampled else "")] = record
    return {
        "warmups": 64,
        "calls_per_arm": 3 * len(y),
        "seed": 9401,
        "interleaved": True,
        "times_us": timings,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    out = parser.parse_args().out
    with threadpool_limits(limits=1):
        w, results, data = probe.selected(out)
        shots = sampling(w, results, data)
        ideal.save(out / "shots.json", shots)
        costs = benchmark(w, data, results)
    costs["environment"] = {
        "platform": platform.platform(),
        "cpu": platform.processor(),
        "python": sys.version,
        "blas_threads": 1,
        "packages": {
            k: version(k)
            for k in ("qiskit", "qiskit-ibm-runtime", "numpy", "scipy", "threadpoolctl")
        },
    }
    fit_seconds = json.loads((out / "fit_seconds.json").read_text())
    costs["training_s"] = {k: sum(d.values()) for k, d in fit_seconds.items()}
    ideal.save(out / "costs.json", costs)
    print(shots)
    print(costs["training_s"])
    for k, d in costs["times_us"].items():
        print(
            k,
            [t["p50"] for t in d.values() if isinstance(t, dict)],
            d["total"]["p95"],
            d["correct_only_total"]["p95"],
            d["total_per_hit_us"],
        )


if __name__ == "__main__":
    main()
