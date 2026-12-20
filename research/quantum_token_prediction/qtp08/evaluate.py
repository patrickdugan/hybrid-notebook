"""Bits and successes per 64-token block, plus paired interval estimates."""

import json
import math
from pathlib import Path

import numpy as np
import torch
from torch.nn import functional as fn

from bpe import BOOKS, BPE
from fit import calibrate, calibration
from model import ARMS, OUT, SEEDS, T, V, features, load, prior, split, table

lengths = np.array(
    [len(v) for v in BPE(json.loads(Path("merges.json").read_text())).vocab]
)


def record(z, target):
    bits = fn.cross_entropy(z, target, reduction="none").double() / math.log(2)
    hits = (z.argmax(1) == target).double()
    return torch.stack([bits, hits], 1).view(-1, T, 2).sum(1).numpy()


def blend(s, q, x, coef):
    ab = torch.from_numpy((x @ coef).astype("f"))
    return ab[:, 0:1] * s + ab[:, 1:2] * q


def table_cal():
    rng = np.random.default_rng(80117)
    qs = []
    ys = []
    for b in BOOKS:
        a, y = split(b, "cal")
        ix = rng.choice(len(a), 32, replace=False)
        qs.append(table(b, "cal").reshape(-1, T, V)[ix].reshape(-1, 1, V))
        ys.extend(y[ix].flatten().tolist())
    return calibrate(
        np.ones((len(ys), 1)), np.concatenate(qs).astype("d"), np.array(ys)
    )[0][0, 0]


def batches(m, x):
    return torch.cat([m(t) for t in x.split(32)], 0).view(-1, V)


@torch.inference_mode()
def score():
    table_coef = table_cal()
    extra = {"table_temperature_inverse": table_coef}
    stats = {}
    for seed in SEEDS:
        for arm in ARMS:
            m, c = load(arm, seed)
            if not prior(arm):
                ex = calibration(m, "late")[0]
                extra[f"{arm}-{seed}"] = ex.tolist()
            for part in ("dev", "test"):
                for b in BOOKS:
                    prefix = part + "_" + b + "_"
                    a, y = split(b, part)
                    stats[prefix + "bytes"] = lengths[y.numpy()].sum(1)
                    y = y.flatten()
                    s = batches(m, a)
                    q = torch.from_numpy(table(b, part))
                    x = features(table(b, part, "st"))

                    def save(method, z, prefix=prefix, seed=seed, y=y):
                        stats[prefix + method + "_" + str(seed)] = record(z, y)

                    if arm == "deep":
                        save("table", q)
                        save("table_temp", q * table_coef)
                    if prior(arm):
                        save(arm, blend(s, q, x, c))
                    else:
                        save(arm, s * c.item())
                        save(arm + "_plus", blend(s, q, x, ex))
                    if arm == "residual":
                        save("raw", s + 0.55 * q)
                        save("delete", s)
                    if arm == "late":
                        save("late_plain", s)
    np.savez_compressed(OUT / "blocks.npz", **stats)
    (OUT / "supplement.json").write_text(json.dumps(extra, indent=2))
    return stats


def interval(d):
    return np.percentile(d, [2.5, 97.5]).tolist()


def analyze(stats, part, methods, pairs):
    # Per group sufficient statistics. Same seed draw across books and same
    # group draw across all models and seeds in a particular book.
    rng = np.random.default_rng(808017)
    R = 10000
    S = len(SEEDS)
    init = rng.multinomial(S, np.ones(S) / S, size=R) / S
    samples = np.zeros((R, len(methods), 2))
    books = {}
    means = []
    for b in BOOKS:
        prefix = part + "_" + b + "_"
        n = stats[prefix + "bytes"]
        blocks = np.array(
            [[stats[prefix + a + "_" + str(seed)] for a in methods] for seed in SEEDS]
        )
        denom = np.stack([n, np.full_like(n, T)], axis=1)
        point = blocks.sum(axis=2) / denom.sum(axis=0)
        means.append(point)
        g = np.arange(0, len(n), 16)
        numer = np.add.reduceat(blocks, g, axis=2)
        den = np.add.reduceat(denom, g)
        w = rng.multinomial(len(g), np.ones(len(g)) / len(g), size=R)
        for j in range(S):
            samples += (
                init[:, j, None, None]
                * np.einsum("rg,mgc->rmc", w, numer[j], optimize=True)
                / (w @ den)[:, None, :]
                / len(BOOKS)
            )
        books[b] = {
            "bytes": int(n.sum()),
            "tokens": int(len(n) * T),
            "groups": len(g),
            "seeds": {a: point[:, i].tolist() for i, a in enumerate(methods)},
            "mean": dict(zip(methods, point.mean(0).tolist())),
        }
    out = {
        "books": books,
        "means": dict(zip(methods, np.mean(means, axis=(0, 1)).tolist())),
        "pairs": {},
    }
    for a, b in pairs:
        i = methods.index(a)
        j = methods.index(b)
        # First named method vs second. Positive values always favor first.
        d = (np.array(means)[:, :, i] - np.array(means)[:, :, j]) * [-1, 100]
        reps = (samples[:, i] - samples[:, j]) * [-1, 100]
        out["pairs"][f"{a}_vs_{b}"] = {
            "delta": d.mean((0, 1)).tolist(),
            "seed_means": d.mean(0).tolist(),
            "by_book": d.mean(1).tolist(),
            "bpb_ci": interval(reps[:, 0]),
            "pp_ci": interval(reps[:, 1]),
        }
    return out


if __name__ == "__main__":
    stats = score()
    methods = list(ARMS) + [
        "raw",
        "delete",
        "late_plain",
        "table",
        "table_temp",
        "small_plus",
        "deep_plus",
    ]
    pairs = [("residual", a) for a in methods if a != "residual"] + [
        ("late", a)
        for a in (
            "deep",
            "small",
            "late_plain",
            "table_temp",
            "deep_plus",
            "small_plus",
        )
    ]
    res = {part: analyze(stats, part, methods, pairs) for part in ("dev", "test")}
    (OUT / "summary.json").write_text(json.dumps(res, indent=2))
    print(res["test"]["means"])
    for k, d in res["test"]["pairs"].items():
        print(k, np.round(d["delta"], 6), np.round(d["bpb_ci"], 6))
