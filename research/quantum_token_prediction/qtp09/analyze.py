"""Paired hierarchical bootstrap across books, starts and contiguous text groups."""

import numpy as np
from model import SEEDS

from index9 import CUTS, NAMES, RES, dump

METHODS = ["network", "residual"] + [
    f"{m}-{c}" for m in ("hybrid", "suffix", "scalar", "raw") for c in CUTS
]


def read(book):
    with np.load(RES / (book + "-blocks.npz")) as data:
        counts = data["bytes"]
        records = {k: data[k] for k in data.files if k != "bytes"}
    denom = np.stack((counts, np.full_like(counts, 64)), axis=1)
    stats = np.array(
        [
            [records[m] if m in records else records[f"{m}-{s}"] for m in METHODS]
            for s in SEEDS
        ]
    )
    return stats, denom


def run():
    rng = np.random.default_rng(909171)
    n = 10000
    ns = len(SEEDS)
    nb = len(NAMES)
    draws = rng.integers(nb, size=(n, nb))
    seeds = rng.multinomial(ns, np.ones(ns) / ns, size=n) / ns
    reps = np.zeros((n, len(METHODS), 2))
    points = []
    docs = {}
    nums = []
    dens = []
    for j, b in enumerate(NAMES):
        stats, denom = read(b)
        nums.append(stats.sum(2))
        dens.append(denom.sum(0))
        value = nums[-1] / dens[-1]
        points.append(value)
        groups = np.arange(0, len(denom), 16)
        g = np.add.reduceat(stats, groups, axis=2)
        d = np.add.reduceat(denom, groups)
        docs[b] = dict(
            bytes=int(d[:, 0].sum()),
            targets=int(d[:, 1].sum()),
            groups=len(g[0, 0]),
            avg=dict(zip(METHODS, value.mean(0).tolist())),
            seeds={m: v.tolist() for m, v in zip(METHODS, value.transpose(1, 0, 2))},
        )
        # A book appearing twice gets independently drawn text groups, but the same paired seeds.
        ix = np.where(draws == j)[0]
        ng = len(groups)
        w = rng.multinomial(ng, np.full(ng, 1.0 / ng), size=len(ix)).astype("d")
        den = w @ d
        summed = np.zeros((len(ix), len(METHODS), 2))
        for k in range(ns):
            selected = (w @ g[k].transpose(1, 0, 2).reshape(ng, -1)).reshape(
                summed.shape
            )
            summed += selected / den[:, None, :] * seeds[ix, k, None, None]
        np.add.at(reps, ix, summed / nb)
    pt = np.array(points)
    mu = pt.mean((0, 1))
    all_pooled = np.sum(nums, axis=0).mean(0) / np.sum(dens, axis=0)
    out = dict(
        means=dict(zip(METHODS, mu.tolist())),
        pooled=dict(zip(METHODS, all_pooled.tolist())),
        books=docs,
        pairs={},
        memory={},
    )
    pairs = [
        ("hybrid-1", "network"),
        ("hybrid-1", "residual"),
        ("hybrid-1", "scalar-1"),
        ("hybrid-1", "raw-1"),
    ] + [(f"hybrid-{c}", f"suffix-{c}") for c in CUTS]
    for a, b in pairs:
        i = METHODS.index(a)
        j = METHODS.index(b)
        d = (pt[:, :, i] - pt[:, :, j]) * [-1, 100]
        dist = (reps[:, i] - reps[:, j]) * [-1, 100]
        out["pairs"][a + "_vs_" + b] = dict(
            gain=d.mean((0, 1)).tolist(),
            by_book=d.mean(1).tolist(),
            by_seed=d.mean(0).tolist(),
            interval=np.percentile(dist, [2.5, 97.5], axis=0).T.tolist(),
        )
    for family in ("hybrid", "suffix"):
        idx = [METHODS.index(f"{family}-{c}") for c in CUTS]
        ex = mu[idx, 0] - mu[idx[-1], 0]
        dist = reps[:, idx, 0] - reps[:, idx[-1], 0, None]
        margin = float(np.quantile(np.max(ex[:-1] - dist[:, :-1], axis=1), 0.95))
        upper = ex + margin
        upper[-1] = 0.0
        chosen = CUTS[int(np.flatnonzero(upper < 0.01)[0])]
        out["memory"][family] = dict(
            excess=ex.tolist(),
            upper=upper.tolist(),
            margin=margin,
            chosen=chosen,
            worst_per_book=(
                pt[:, :, idx, 0].mean(1) - pt[:, :, idx[-1], 0].mean(1)[:, None]
            )
            .max(0)
            .tolist(),
        )
    main = out["pairs"]["hybrid-1_vs_suffix-1"]
    out["pass"] = bool(
        main["gain"][0] > 0.01
        and main["interval"][0][0] > 0
        and sum(a[0] > 0 for a in main["by_book"]) >= 4
    )
    # Post hoc. A per-comparison Bonferroni bound avoids imposing the root-only
    # arm's much larger absolute sampling noise on the near-full sizes.
    follow = {"bounds": {}, "comparisons": {}}
    for family in ("hybrid", "scalar", "suffix"):
        idx = [METHODS.index(f"{family}-{c}") for c in CUTS]
        ex = mu[idx, 0] - mu[idx[-1], 0]
        dist = reps[:, idx, 0] - reps[:, idx[-1], 0, None]
        upper = ex + np.quantile(ex - dist, 1 - 0.05 / 7, axis=0)
        follow["bounds"][family] = dict(
            excess=ex.tolist(),
            upper=upper.tolist(),
            pairwise95=np.quantile(dist, [0.025, 0.975], axis=0).T.tolist(),
        )
    for a, b in [
        ("hybrid-1", "scalar-4"),
        ("hybrid-2", "scalar-4"),
        ("hybrid-2", "network"),
        ("hybrid-2", "scalar-2"),
        ("scalar-4", "network"),
    ]:
        i = METHODS.index(a)
        j = METHODS.index(b)
        draws = (reps[:, i] - reps[:, j]) * [-1, 100]
        follow["comparisons"][a + "_vs_" + b] = dict(
            delta=((mu[i] - mu[j]) * [-1, 100]).tolist(),
            ci=np.percentile(draws, [2.5, 97.5], axis=0).T.tolist(),
        )
    dump("supplement", follow)
    dump("accuracy", out)
    print("primary", main, "pass", out["pass"])
    for key in out["memory"]:
        print(key, out["memory"][key])
    for key, row in out["means"].items():
        print(key, np.round(row, 6))


if __name__ == "__main__":
    run()
