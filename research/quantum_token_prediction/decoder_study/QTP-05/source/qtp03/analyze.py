"""Evaluate each frozen fit on every panel, preserving the two crossed sampling units."""

import argparse
import csv
import json
from pathlib import Path

import numpy as np
from scipy.stats import t
from threadpoolctl import threadpool_limits

import fixture as f
import models as m

from . import panels, train

DRAWS = 10000
BOOT_SEED = 33091
REQUIRED = ("mixer", "sine", "refit")


def evaluate(fits, data, fresh):
    """Return a seed × split × root × continuation × head hit array and audit rows."""
    n, r, c = len(panels.SEEDS), panels.ROOTS, panels.SIBLINGS
    hits = np.empty((n, len(panels.PANELS), r, c, len(train.HEADS)), dtype=bool)
    rows = []
    for i, seed in enumerate(panels.SEEDS):
        weights = {k: np.array(fits[seed, k]["weights"]) for k in train.TRAINED}
        weights["removed"] = m.strip(weights["phase"])
        for j, head in enumerate(train.HEADS):
            w = weights[head]
            record = {"seed": seed, "head": head}
            for split in ("train", "dev"):
                x, y = data[split][:2]
                p = train.predict(head, w, x)
                record[split] = int((p.argmax(1) == y).sum())
                if split == "dev":
                    record["dev_nll"] = float(m.nll(p, y))
            for k, name in enumerate(panels.PANELS):
                x, y, prefixes = fresh[name]
                if any(a[:6] != b[:6] for a, b in zip(prefixes[::2], prefixes[1::2], strict=True)):
                    raise ValueError("Separated root pair")
                correct = train.predict(head, w, x).argmax(1) == y
                hits[i, k, :, :, j] = correct.reshape(r, c)
                record[name] = int(correct.sum())
            record["pooled"] = int(hits[i, ..., j].sum())
            rows.append(record)
    return hits, rows


def choose_dev(rows):
    def best(name):
        return min(
            (r for r in rows if r["head"] == name),
            key=lambda r: (-r["dev"], r["dev_nll"], r["seed"]),
        )["seed"]

    selected = {k: best(k) for k in train.TRAINED}
    selected["removed"] = selected["phase"]
    return selected


def cross_means(root_scores, seed_counts, root_counts):
    """Apply each paired set of bootstrap multiplicities to the same root means."""
    s, p, r, h = root_scores.shape
    b = len(seed_counts)
    out = np.empty((b, p, h))
    for j in range(p):
        matrix = root_scores[:, j].transpose(1, 0, 2).reshape(r, s * h)
        by_seed = (root_counts[:, j] @ matrix).reshape(b, s, h)
        out[:, j] = np.einsum("bs,bsh->bh", seed_counts, by_seed) / (s * r)
    return out


def bootstrap(hits, draws=DRAWS):
    scores = hits.mean(axis=3)
    s, p, r, h = scores.shape
    rng = np.random.default_rng(BOOT_SEED)
    out = np.empty((draws, p, h))
    for i in range(0, draws, 200):
        b = min(200, draws - i)
        seeds = rng.multinomial(s, np.full(s, 1 / s), size=b)
        roots = rng.multinomial(r, np.full(r, 1 / r), size=(b, p))
        out[i : i + b] = cross_means(scores, seeds, roots)
    return out


def ci(values):
    return np.percentile(values, [2.5, 97.5]).tolist()


def compare(deltas, boot):
    """Differences are in proportion units. Each seed is one paired observation."""
    d = deltas.mean(axis=1)
    mean = float(d.mean())
    half = float(t.ppf(0.975, len(d) - 1) * d.std(ddof=1) / np.sqrt(len(d)))
    return {
        "delta": mean,
        "crossed_ci": ci(boot.mean(axis=1)),
        "seed_only_t_ci": [mean - half, mean + half],
        "seed_sd": float(d.std(ddof=1)),
        "median": float(np.median(d)),
        "wins_ties_losses": [int((d > 0).sum()), int((d == 0).sum()), int((d < 0).sum())],
        "splits": {
            name: {"delta": float(deltas[:, i].mean()), "ci": ci(boot[:, i])}
            for i, name in enumerate(panels.PANELS)
        },
        "passed": bool(ci(boot.mean(axis=1))[0] > 0 and (deltas.mean(axis=0) > 0).all()),
    }


def summarize(hits, rows, fits):
    boot = bootstrap(hits)
    acc = hits.mean(axis=(2, 3))
    selected = choose_dev(rows)
    stats, pairs = {}, {}
    for j, head in enumerate(train.HEADS):
        by_seed = acc[:, :, j].mean(axis=1)
        dev_ix = panels.SEEDS.index(selected[head])
        stats[head] = {
            "accuracy": float(by_seed.mean()),
            "crossed_ci": ci(boot[:, :, j].mean(axis=1)),
            "splits": dict(zip(panels.PANELS, acc[:, :, j].mean(axis=0).tolist())),
            "pooled_range": [float(by_seed.min()), float(by_seed.max())],
            "dev_seed": selected[head],
            "dev_selected_accuracy": float(by_seed[dev_ix]),
            "nonconverged": [
                seed for (seed, k), fit in fits.items() if head == k and not fit["converged"]
            ],
        }
        if j:
            pairs[head] = compare(acc[:, :, 0] - acc[:, :, j], boot[:, :, 0] - boot[:, :, j])
    return {
        "training_file_sha256": f.digest(),
        "fresh_sha256": f.digest(panels.FILE),
        "seeds": list(panels.SEEDS),
        "draws": DRAWS,
        "bootstrap_seed": BOOT_SEED,
        "heads": stats,
        "phase_minus": pairs,
        "required": list(REQUIRED),
        "replicated": all(pairs[k]["passed"] for k in REQUIRED),
    }


def analyze(out):
    fits = train.load_fits(out / "fits.jsonl")
    hits, rows = evaluate(fits, f.load(), panels.load())
    result = summarize(hits, rows, fits)
    with (out / "hits.csv").open("w", newline="", encoding="utf8") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    (out / "summary.json").write_text(
        json.dumps(result, allow_nan=False, indent=2) + "\n", encoding="utf8", newline="\n"
    )
    print("Replicated:", result["replicated"])
    for name, stats in result["heads"].items():
        print(name, stats["accuracy"], result["phase_minus"].get(name, {}).get("crossed_ci"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    with threadpool_limits(limits=1):
        analyze(args.out)
