"""Standalone exploratory pilot over the prior QTP-09 books. Run with python pilot.py /path/to/QTP-09."""

from pathlib import Path
import sys, os, json

for k in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[k] = "1"
sys.dont_write_bytecode = True
root = Path(sys.argv[1]).resolve()
here = Path(__file__).resolve().parent
os.environ.update(
    S=str(root / "indexes"), R9=str(root / "results"), OUT=str(root / "base/results")
)
sys.path[:0] = [str(root), str(root / "base")]
os.chdir(root)

import torch
import torch.nn.functional as F
import numpy as np
from model import SEEDS, load
from index9 import NAMES, Index
from study import data, combine, tokenizer
from time import perf_counter

RULES = [
    "entropy",
    "negative_max",
    "negative_margin",
    "js_disagreement",
    "rare_confidence",
]
R = 64
rng = np.random.default_rng
tie_seed = 43171
random_seed = 76103
pool = json.loads(Path("base/results/pooled.json").read_text())
start = perf_counter()
lengths = np.array([len(tok) for tok in tokenizer().vocab])
full = Index(1)
prune = Index(4)
nets = [load("late", s)[0] for s in SEEDS]
heads = [np.asarray(pool["heads"][str(s)]) for s in SEEDS]


def metrics(z, y):
    bits = F.cross_entropy(z, y, reduction="none").double() / np.log(2)
    return torch.stack((bits, (z.argmax(1) == y).double()), 1).numpy()


@torch.inference_mode()
def collect(b):
    x, y = data(b)
    rows = []
    for i in range(0, len(x), 32):
        a = torch.from_numpy(x[i : i + 32])
        target = torch.from_numpy(y[i : i + 32].ravel())
        q, st = full.query(a.numpy())
        q = torch.from_numpy(q)
        z = q * pool["inverse"]
        s = z.log_softmax(1)
        p = s.exp()
        top = p.topk(2, 1).values
        q4 = torch.from_numpy(prune.query(a.numpy())[0])
        t = (q4 * pool["inverse"]).log_softmax(1)
        v = t.exp()
        m = ((p + v) * 0.5).log()
        features = np.column_stack(
            [
                -(p * s).sum(1),
                -top[:, 0],
                top[:, 1] - top[:, 0],
                0.5 * ((p * (s - m)).sum(1) + (v * (t - m)).sum(1)),
                top[:, 0].numpy() / (1 + st[:, 1]),
            ]
        )
        losses = [metrics(z, target)]
        for net, w in zip(nets, heads):
            losses.append(metrics(combine(net(a).view(-1, 512), q, st, w), target))
        rows.append((features, np.stack(losses, axis=1)))
    f, v = (np.concatenate(items) for items in zip(*rows))
    # Reconcile the two experts to their original stored 64-target scores.
    with np.load(root / "results" / (b + "-blocks.npz")) as old:
        for j, name in enumerate(["scalar-1"] + [f"hybrid-1-{s}" for s in SEEDS]):
            np.testing.assert_allclose(
                v[:, j].reshape(-1, 64, 2).sum(1), old[name], rtol=1e-10, atol=1e-10
            )
    # Mean over frozen starts. No time claim from this full-information replay.
    return (
        f,
        v[:, 0, :],
        v[:, 1:, :].mean(1),
        np.array([lengths[y].sum(), y.size]),
        rng(tie_seed + NAMES.index(b)).random(y.size),
    )


def thresholds(dev):
    scores = np.concatenate([d[0] for d in dev])
    ties = np.concatenate([d[-1] for d in dev])
    k = round(0.1 * len(scores))
    rules = {}
    for name, col in zip(RULES, scores.T):
        j = np.lexsort((ties, col))[-k]
        rules[name] = (float(col[j]), float(ties[j]))
    return rules


def result(a, name, threshold, bn):
    f, baseline, hybrid, den, keys = a
    col = f[:, RULES.index(name)]
    value, tie = threshold
    mask = (col > value) | ((col == value) & (keys >= tie))
    n = mask.sum()
    base = baseline.sum(0) / den
    all_h = hybrid.sum(0) / den
    dif = hybrid - baseline
    routed = base + dif[mask].sum(0) / den
    random = rng(random_seed + bn)
    actual = np.asarray(
        [
            base + dif[random.choice(len(mask), n, replace=False)].sum(0) / den
            for _ in range(R)
        ]
    )
    expectation = base + mask.mean() * (all_h - base)
    return dict(
        n=int(den[1]),
        bytes=int(den[0]),
        calls=int(n),
        base=base.tolist(),
        hybrid=all_h.tolist(),
        routed=routed.tolist(),
        random=actual.tolist(),
        expected=expectation.tolist(),
    )


def aggregate(objs):
    total = sum(d["n"] for d in objs)
    calls = sum(d["calls"] for d in objs)
    means = {
        k: np.mean([d[k] for d in objs], 0)
        for k in ("base", "hybrid", "routed", "random", "expected")
    }
    a, h, c, r, e = [
        means[k] for k in ("base", "hybrid", "routed", "random", "expected")
    ]
    saved = a[0] - c[0]
    return dict(
        targets=total,
        calls=calls,
        rate=calls / total,
        baseline=a.tolist(),
        hybrid=h.tolist(),
        selective=c.tolist(),
        random_mean=r.mean(0).tolist(),
        random_expectation=e.tolist(),
        random_bpb_central95=np.percentile(r[:, 0], [2.5, 97.5]).tolist(),
        saved_bpb=float(saved),
        fraction=float(saved / (a[0] - h[0])),
        lead_vs_random_bpb=float(r[:, 0].mean() - c[0]),
        lead_vs_random_top1_pp=float((c[1] - r[:, 1].mean()) * 100),
    )


dev = [collect(b) for b in NAMES[:2]]
thresh = thresholds(dev)
dev_summary = {
    k: aggregate([result(o, k, t, i) for i, o in enumerate(dev)])
    for k, t in thresh.items()
}
best = min(RULES, key=lambda k: dev_summary[k]["selective"][0])
config = dict(
    dev=NAMES[:2],
    checks=NAMES[2:],
    thresholds=thresh,
    tie_seed=tie_seed,
    random_seed=random_seed,
    draws=R,
    chosen_on_dev=best,
    dev_summary=dev_summary,
)
(here / "pilot_freeze.json").write_text(json.dumps(config, indent=2) + "\n")
print(
    "dev",
    best,
    [(k, round(d["fraction"], 4)) for k, d in dev_summary.items()],
    flush=True,
)
checks = [collect(b) for b in NAMES[2:]]
results = {
    k: {NAMES[i + 2]: result(o, k, t, i + 2) for i, o in enumerate(checks)}
    for k, t in thresh.items()
}
summary = {k: aggregate(list(book.values())) for k, book in results.items()}
(here / "pilot_draws.json").write_text(json.dumps(results, indent=2) + "\n")
(here / "pilot_summary.json").write_text(json.dumps(summary, indent=2) + "\n")
for k, d in summary.items():
    print(
        k,
        *(
            round(d[f], 6)
            for f in (
                "rate",
                "saved_bpb",
                "fraction",
                "lead_vs_random_bpb",
                "lead_vs_random_top1_pp",
            )
        ),
    )
print("seconds", perf_counter() - start)
