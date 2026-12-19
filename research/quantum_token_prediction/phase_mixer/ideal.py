"""Fit on train only, select on dev, then evaluate all frozen splits. CPU only."""

import argparse
import json
from pathlib import Path
from time import perf_counter

import numpy as np
from threadpoolctl import threadpool_limits

import fixture as f
import models as m

CONTROLS = ("removed", "refit")
HEADS = (*m.SIZES, "removed")


def save(path, obj):
    path.write_text(
        json.dumps(obj, indent=2, allow_nan=False) + "\n", encoding="utf8", newline="\n"
    )


def train(train_data, dev_data):
    x, y = train_data[:2]
    dx, dy = dev_data[:2]
    models, fit_times = {}, {}
    for name in m.SIZES:
        models[name] = {}
        fit_times[name] = {}
        for seed in m.SEEDS:
            start = perf_counter()
            fit = m.fit(name, seed, x, y)
            fit_times[name][seed] = perf_counter() - start
            p = m.predict(name, fit.x, dx)
            models[name][seed] = {
                "weights": fit.x.tolist(),
                "iterations": fit.nit,
                "evaluations": fit.nfev,
                "status": str(fit.message),
                "converged": bool(fit.success),
                "loss": float(fit.fun),
                "dev_hits": int((p.argmax(1) == dy).sum()),
                "dev_nll": float(m.nll(p, dy)),
            }
        print(name, "complete", flush=True)
    return models, fit_times


def select(models):
    def best(runs):
        return min(runs, key=lambda s: (-runs[s]["dev_hits"], runs[s]["dev_nll"], int(s)))

    selection = {k: best(runs) for k, runs in models.items()}
    selection["removed"] = selection["phase"]
    return selection


def weights(models, selection):
    w = {k: np.array(models[k][selection[k]]["weights"]) for k in m.SIZES}
    w["removed"] = m.strip(w["phase"])
    return w


def interval(values):
    return np.percentile(values, [2.5, 97.5]).tolist()


def bootstrap(hits):
    """Paired resampling for accuracy and differences, chunked for memory."""
    rng = np.random.default_rng(1703)
    n = hits.shape[0]
    return np.concatenate([hits[rng.integers(n, size=(200, n))].mean(axis=1) for _ in range(50)])


def margins(p, y):
    top = np.sort(p, axis=1)[:, -2:]
    other = p.copy()
    idx = np.arange(len(y)), y
    other[idx] = -np.inf
    return p[idx] - other.max(axis=1), top[:, 1] - top[:, 0]


def disagreement(p, q, y, gap):
    a, b = p.argmax(1), q.argmax(1)
    d = a != b
    if not d.any():
        return {"n": 0}
    da, ga = margins(p[d], y[d])
    db, gb = margins(q[d], y[d])
    return {
        "n": int(d.sum()),
        "phase_wins": int((a[d] == y[d]).sum()),
        "other_wins": int((b[d] == y[d]).sum()),
        "both_wrong": int(((a[d] != y[d]) & (b[d] != y[d])).sum()),
        "phase_margin": float(da.mean()),
        "other_margin": float(db.mean()),
        "phase_top_gap": float(ga.mean()),
        "other_top_gap": float(gb.mean()),
        "teacher_gap": float(gap[d].mean()),
        "teacher_ties": int((gap[d] == 0).sum()),
    }


def evaluate(data, w, uncertainty=False):
    x, y, gap, _ = data
    probs = {k: m.predict(k, w[k], x) for k in HEADS}
    hits = np.column_stack([p.argmax(1) == y for p in probs.values()])
    slices = {"tie": gap == 0, "low": (gap > 0) & (gap <= 8), "high": gap > 8}
    out = {"n": len(x), "hits": {}, "accuracy": {}, "slices": {}, "comparisons": {}}
    for label, mask in slices.items():
        out["slices"][label] = {
            "n": int(mask.sum()),
            "hits": dict(zip(HEADS, hits[mask].sum(axis=0).tolist())),
        }
    if uncertainty:
        boot = bootstrap(hits)
        out["accuracy_ci"] = {}
    for i, name in enumerate(HEADS):
        out["hits"][name] = int(hits[:, i].sum())
        out["accuracy"][name] = float(hits[:, i].mean())
        if uncertainty:
            out["accuracy_ci"][name] = interval(boot[:, i])
        if i:
            comp = {
                "delta": float(hits[:, 0].mean() - hits[:, i].mean()),
                "disagreements": disagreement(probs["phase"], probs[name], y, gap),
            }
            if uncertainty:
                comp["ci"] = interval(boot[:, 0] - boot[:, i])
            out["comparisons"][name] = comp
    return out


def decision(dev, confirmation, seed_hits):
    tests = confirmation["comparisons"]
    primary = all(tests[k]["ci"][0] > 0 for k in ("mixer", "cheap", "refit"))
    controls = {}
    for k in CONTROLS:
        direction = int(np.sign(tests[k]["delta"]))
        count = sum(int((h["phase"] - h[k]) * direction > 0) for h in seed_hits.values())
        good = (
            dev["comparisons"][k]["delta"] * direction > 0
            and min(v * direction for v in tests[k]["ci"]) > 0
            and count >= 6
        )
        controls[k] = {"direction": direction, "seeds_in_direction": count, "passed": good}
    trigger = next((k for k in CONTROLS if controls[k]["passed"]), None)
    return {"predictive_win": primary, "controls": controls, "hardware_trigger": trigger}


def analyze(data, models):
    selection = select(models)
    w = weights(models, selection)
    metrics = {s: evaluate(d, w, s == "confirmation") for s, d in data.items()}
    x, y = data["confirmation"][:2]
    seed_hits = {}
    for seed in models["phase"]:
        trial = weights(models, dict.fromkeys(HEADS, seed))
        seed_hits[seed] = {
            k: int((m.predict(k, v, x).argmax(1) == y).sum()) for k, v in trial.items()
        }
    gate = decision(metrics["dev"], metrics["confirmation"], seed_hits)
    return {
        "fixture_sha256": f.digest(),
        "selection": selection,
        "metrics": metrics,
        "confirmation_hits_by_seed": seed_hits,
        "decision": gate,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    out = parser.parse_args().out
    out.mkdir(parents=True, exist_ok=True)
    data = f.load()
    with threadpool_limits(limits=1):
        models, times = train(data["train"], data["dev"])
        save(out / "fits.json", models)
        save(out / "fit_seconds.json", times)
        results = analyze(data, models)
        save(out / "ideal.json", results)
        print(results["selection"], results["decision"])
        print(results["metrics"]["confirmation"])


if __name__ == "__main__":
    main()
