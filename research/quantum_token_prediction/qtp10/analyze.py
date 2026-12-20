"""Paired, budget-matched effects from per-window sufficient statistics."""

import numpy as np

from common import SEEDS, R, S, codes, dump, get, windows
from select_gate import budget, raw_mask
from sources import TEST

METHODS = ["suffix", "always", "selective", "expected_random", "draw_mean", "unforced"]


def summarize(vals):
    return {k: v.tolist() for k, v in zip(METHODS, vals)}


def per_book(b, gate, tie):
    with np.load(S / f"{b}-scores.npz") as a:
        rows = a["rows"]
        sizes = a["sizes"]
        m = a["stats"]
    code = (gate[rows // 4] >> ((rows % 4) * 2)) & 3
    raw = raw_mask(code, tie, b)
    mask = budget(raw)
    bins = list(windows(len(mask)))
    rng = np.random.default_rng(107213 + int(b))
    sums = np.zeros((len(bins), 3, len(METHODS), 2))
    count = np.zeros((len(bins), 2))
    draws = np.zeros((64, 3, 2))
    forced = []
    take = []
    for i, sl in enumerate(bins):
        n = sl.stop - sl.start
        k = n // 10
        count[i] = sizes[sl].sum(), n
        base = m[0, sl].sum(0)
        diff = m[1:, sl] - m[0, sl]
        a = mask[sl]
        u = raw[sl]
        assert a.sum() == k
        # Uniform samples without replacement within the same complete or partial quota window.
        ix = np.array([rng.choice(n, k, replace=False) for _ in range(len(draws))])
        random = base + diff[:, ix, :].sum(2).transpose(1, 0, 2)
        draws += random
        sums[i, :, 0] = base
        sums[i, :, 1] = base + diff.sum(1)
        sums[i, :, 2] = base + diff[:, a].sum(1)
        sums[i, :, 3] = base + diff.sum(1) * (k / n)
        sums[i, :, 4] = random.mean(0)
        sums[i, :, 5] = base + diff[:, u].sum(1)
        forced.append([int((a & ~u).sum()), int((u & ~a).sum())])
        take.append(k)
    draws /= count.sum(0)
    scores = sums.sum(0) / count.sum(0)
    mean = scores.mean(0)
    info = dict(
        positions=len(rows),
        bytes=int(sizes.sum()),
        windows=len(bins),
        calls=int(mask.sum()),
        raw_rate=float(raw.mean()),
        rate=float(mask.mean()),
        added=int((mask & ~raw).sum()),
        dropped=int((raw & ~mask).sum()),
        means=summarize(mean),
        seed_scores={str(s): summarize(v) for s, v in zip(SEEDS, scores)},
        retained=float((mean[0, 0] - mean[2, 0]) / (mean[0, 0] - mean[1, 0])),
        gain_vs_random=float(mean[3, 0] - mean[2, 0]),
    )
    np.savez_compressed(
        R / f"windows-{b}.npz",
        counts=count,
        methods=METHODS,
        totals=sums,
        draws=draws,
        forced=forced,
        calls=take,
        mask=np.packbits(mask),
        raw=np.packbits(raw),
    )
    return sums, count, draws, info


def intervals(x, point):
    return dict(mean=float(point), ci=np.percentile(x, [2.5, 97.5]).tolist())


def run():
    gate = codes()
    tie = get("frozen")["tie"]
    rng = np.random.default_rng(101071)
    N = 10000
    B = len(TEST)
    books = rng.integers(B, size=(N, B))
    ss = rng.multinomial(3, [1 / 3] * 3, size=N) / 3
    reps = np.zeros((N, len(METHODS), 2))
    docs = {}
    est = []
    random = []
    for j, b in enumerate(TEST):
        sums, count, draws, docs[b] = per_book(b, gate, tie)
        est.append(sums.sum(0) / count.sum(0))
        random.append(draws)
        ix = np.where(books == j)[0]
        g = len(count)
        for q in range(0, len(ix), 1000):
            ids = ix[q : q + 1000]
            w = rng.multinomial(g, np.full(g, 1 / g), size=len(ids)).astype("d")
            partial = (w @ sums.reshape(g, -1)).reshape(
                len(ids), 3, len(METHODS), 2
            ) / (w @ count)[:, None, None, :]
            np.add.at(reps, ids, (partial * ss[ids, :, None, None]).sum(1) / B)
    mu = np.mean(est, axis=(0, 1))
    a = np.array(est).mean(0)
    compare = {}
    for i, k in [(2, 3), (2, 4), (2, 0), (1, 0), (2, 1), (5, 0)]:
        effect = (mu[i] - mu[k]) * [-1, 100]
        d = (reps[:, i] - reps[:, k]) * [-1, 100]
        compare[METHODS[i] + "_vs_" + METHODS[k]] = dict(
            gain=effect.tolist(),
            ci=np.percentile(d, [2.5, 97.5], axis=0).T.tolist(),
            starts=((a[:, i] - a[:, k]) * [-1, 100]).tolist(),
        )
    fraction = {}
    assert (reps[:, 0, 0] > reps[:, 1, 0]).all()
    for i in (2, 3, 4, 5):
        fraction[METHODS[i]] = intervals(
            (reps[:, 0, 0] - reps[:, i, 0]) / (reps[:, 0, 0] - reps[:, 1, 0]),
            (mu[0, 0] - mu[i, 0]) / (mu[0, 0] - mu[1, 0]),
        )
    trial = np.mean(random, axis=(0, 2))
    out = dict(
        books=docs,
        means=summarize(mu),
        contrasts=compare,
        retained=fraction,
        random_bpb_range=[float(trial[:, 0].min()), float(trial[:, 0].max())],
        random_wins=int((trial[:, 0] < mu[2, 0]).sum()),
        pass_primary=bool(compare["selective_vs_expected_random"]["ci"][0][0] > 0),
    )
    for k in ["calls", "positions", "added", "dropped", "bytes"]:
        out[k] = sum(row[k] for row in docs.values())
    dump("summary", out)
    print(
        "means",
        out["means"],
        "retained",
        fraction,
        "primary",
        compare["selective_vs_expected_random"],
    )
    for b, x in docs.items():
        print(b, x["rate"], x["raw_rate"], x["retained"], x["gain_vs_random"])


if __name__ == "__main__":
    run()
