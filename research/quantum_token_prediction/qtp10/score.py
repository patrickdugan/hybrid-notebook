"""Batch counterfactual scoring only. Live routing is timed separately."""

import multiprocessing as mp
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import torch
from model import features, load
from torch.nn import functional as F

from common import INV, POOL, SEEDS, Index, S, codes, dump, tok
from sources import DEV, TEST


def metrics(z, y):
    return torch.stack(
        (
            F.cross_entropy(z, y, reduction="none").double() / np.log(2),
            (z.argmax(1) == y).double(),
        ),
        -1,
    ).numpy()


@torch.inference_mode()
def score(book):
    raw = Path(f"inputs/{book}.txt").read_bytes()
    enc = tok()
    a = enc.encode(raw)
    np.save(S / (book + ".npy"), a)
    n = (len(a) - 1) // 64 * 64
    sizes = np.array([len(v) for v in enc.vocab], dtype="u1")[a[1 : n + 1]]
    x = a[:n].reshape(-1, 64)
    y = a[1 : n + 1]
    idx = Index()
    ids = idx.ids(x)
    models = [load("late", seed)[0] for seed in SEEDS]
    heads = [np.array(POOL["heads"][str(seed)]) for seed in SEEDS]
    out = np.empty((4, n, 2), "d")
    for j in range(0, len(x), 32):
        chunk = x[j : j + 32]
        sl = slice(j * 64, j * 64 + chunk.size)
        q, st = idx.query(chunk)
        q = torch.from_numpy(q)
        f = features(st)
        target = torch.from_numpy(y[sl])
        out[0, sl] = metrics(q * INV, target)
        for i, (m, coef) in enumerate(zip(models, heads)):
            logits = m(torch.from_numpy(chunk)).reshape(-1, 512)
            ab = torch.from_numpy((f @ coef).astype("f"))
            z = ab[:, :1] * logits + ab[:, 1:] * q
            out[i + 1, sl] = metrics(z, target)
    np.savez(S / f"{book}-scores.npz", stats=out, rows=ids, sizes=sizes)
    op = dict(tokens=n, bytes=int(sizes.sum()), blocks=len(x))
    print(book, op, flush=True)
    return book, op


if __name__ == "__main__":
    role = sys.argv[1]
    assert role in ("dev", "test")
    if role == "test":
        codes()
    t = time.perf_counter()
    with ProcessPoolExecutor(3, mp_context=mp.get_context("spawn")) as p:
        docs = dict(p.map(score, DEV if role == "dev" else TEST))
    dump(role + "-docs", docs)
    print("seconds", time.perf_counter() - t)
