"""Independent held-out-books evaluation and absolute numerical drift."""

import json
import multiprocessing as mp
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import torch
from bpe import BPE
from model import SEEDS, features, load
from projection import FirstProjection, finish
from torch.nn import functional as F

from index9 import CACHE, CUTS, NAMES, RES, Index, build_reference, dump, get


def tokenizer():
    return BPE(json.loads(Path("base/merges.json").read_text()))


def encode():
    stats = {}
    for b in NAMES:
        raw = Path("data/" + b + ".txt").read_bytes()
        times = []
        for _ in range(5):
            enc = tokenizer()
            t = time.perf_counter_ns()
            a = enc.encode(raw)
            times.append((time.perf_counter_ns() - t) * 0.001 / len(a))
        n = (len(a) - 1) // 64 * 64
        np.save(CACHE / (b + ".npy"), a)
        stats[b] = dict(
            raw_bytes=len(raw),
            ids=len(a),
            scored=n,
            bytes=len(enc.decode(a[1 : n + 1])),
            us_per_token=times,
            encode=float(np.median(times)),
        )
    dump("inputs", stats)


def data(b):
    saved = CACHE / (b + ".npy")
    ids = (
        np.load(saved)
        if saved.exists()
        else tokenizer().encode(Path("data/" + b + ".txt").read_bytes())
    )
    n = (len(ids) - 1) // 64 * 64
    return ids[:n].reshape(-1, 64), ids[1 : n + 1].reshape(-1, 64)


def full_parity():
    idx = Index(1)
    ref, meta = build_reference()
    out = {}
    for b in NAMES:
        x, y = data(b)
        for j in range(0, len(x), 128):
            a = x[j : j + 128]
            # Last ID only determines that the final input is scored, never inserted.
            ids = np.r_[a.ravel(), 0]
            for r, q in zip(ref.scan(ids), idx.query(a)):
                np.testing.assert_array_equal(r, q)
        out[b] = int(x.size)
    dump("parity", dict(exact_logq_and_context_rows=out, reference=meta))
    print("Exact lookup agreement", sum(out.values()), flush=True)


def combine(z, q, st, w):
    ab = torch.as_tensor((features(st) @ w).astype("f"))
    return ab[:, 0:1] * z + ab[:, 1:2] * q


def metrics(z, y):
    loss = F.cross_entropy(z, y, reduction="none").double() / np.log(2)
    hits = (z.argmax(1) == y).double()
    return torch.stack((loss, hits), 1).reshape(-1, 64, 2).sum(1).numpy()


def drift(z, u):
    z = z.reshape(-1, 512).double()
    u = u.reshape(-1, 512).double()
    a, b = z.log_softmax(1), u.log_softmax(1)
    p = a.exp()
    q = b.exp()
    return torch.stack(
        (
            (z - u).abs().amax(1),
            (z - u).square().mean(1),
            (z.argmax(1) != u.argmax(1)).double(),
            (p * (a - b)).sum(1),
            (p - q).abs().sum(1) * 0.5,
            (p - q).abs().amax(1),
        ),
        1,
    ).numpy()


def summarize_drift(d):
    return dict(
        n=len(d),
        maximum=float(d[:, 0].max()),
        rms=float(np.sqrt(d[:, 1].mean())),
        p99=float(np.quantile(d[:, 0], 0.99)),
        flips=int(d[:, 2].sum()),
        kl=float(d[:, 3].mean()),
        tv=float(d[:, 4].mean()),
        max_tv=float(d[:, 4].max()),
        max_prob=float(d[:, 5].max()),
    )


@torch.inference_mode()
def score(b):
    co = get("calibration")
    pool = json.loads(Path("base/results/pooled.json").read_text())
    x, y = data(b)
    lengths = np.array([len(w) for w in tokenizer().vocab])
    lib = {s: load("late", s)[0] for s in SEEDS}
    original = {s: load("residual", s) for s in SEEDS}
    projs = {s: FirstProjection(lib[s]) for s in SEEDS}
    heads = {s: np.array(pool["heads"][str(s)]) for s in SEEDS}
    idx = {c: Index(c) for c in CUTS}
    arrays = {}
    diff = {s: [] for s in SEEDS}
    for start in range(0, len(x), 32):
        a = torch.from_numpy(x[start : start + 32])
        target = torch.from_numpy(y[start : start + 32].ravel())

        def record(name, z, target=target):
            arrays.setdefault(name, []).append(metrics(z, target))

        neural = {s: m(a).reshape(-1, 512) for s, m in lib.items()}
        for s in SEEDS:
            record(f"network-{s}", neural[s] * co["neural"][str(s)]["scale"])
        for c in CUTS:
            nq, st = idx[c].query(a.numpy())
            q = torch.from_numpy(nq)
            record(f"raw-{c}", q)
            record(f"scalar-{c}", q * pool["inverse"])
            scale = features(st) @ np.array(co["table"][str(c)]["coef"])
            record(f"suffix-{c}", q * torch.as_tensor(scale.astype("f")[:, None]))
            for s in SEEDS:
                z = combine(neural[s], q, st, heads[s])
                record(f"hybrid-{c}-{s}", z)
                if c == 1:
                    net, w = original[s]
                    record(f"residual-{s}", combine(net(a).reshape(-1, 512), q, st, w))
                    fast = finish(*projs[s].all_positions(a), lib[s]).reshape(-1, 512)
                    diff[s].append(drift(z, combine(fast, q, st, heads[s])))
    blocks = {k: np.concatenate(v) for k, v in arrays.items()}
    blocks["bytes"] = lengths[y].sum(1)
    assert int(blocks["bytes"].sum()) == get("inputs")[b]["bytes"]
    np.savez_compressed(RES / (b + "-blocks.npz"), **blocks)
    ds = {str(s): np.concatenate(v) for s, v in diff.items()}
    np.savez_compressed(CACHE / (b + "-drift.npz"), **ds)
    return b, {k: summarize_drift(v) for k, v in ds.items()}


if __name__ == "__main__":
    encode()
    full_parity()
    with ProcessPoolExecutor(3, mp_context=mp.get_context("spawn")) as pool:
        runs = {}
        for b, rows in pool.map(score, NAMES):
            print("Scored", b, flush=True)
            runs[b] = rows
    vals = []
    for b in NAMES:
        with np.load(CACHE / (b + "-drift.npz")) as v:
            vals.extend(v.values())
    runs["all"] = summarize_drift(np.concatenate(vals))
    dump("drift", runs)
    print(runs["all"])
