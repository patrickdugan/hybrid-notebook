import gc
import json
import time

import numpy as np
import torch
from torch.nn import functional as fn

from bpe import BOOKS
from decoder import Stream
from evaluate import blend
from model import OUT, T, V, features, load, prior, split, table
from notebook import Book, Gate, Head, lib

clock = time.perf_counter_ns
arms = ("deep", "small", "late", "uncached", "residual", "gated", "table")


def summarize(t):
    return {
        "median": float(np.median(t)),
        "mean": float(t.mean()),
        "p95": float(np.percentile(t, 95)),
    }


def paired_ratio(ref, new, rng):
    # Ratio of means, paired bootstrap of measured blocks.
    n = len(ref)
    draws = rng.integers(n, size=(5000, n))
    samples = ref.mean(1)[draws].mean(1) / new.mean(1)[draws].mean(1)
    return [
        float(ref.mean() / new.mean()),
        *np.percentile(samples, [2.5, 97.5]).tolist(),
    ]


def fuse_cost(head, a):
    times = np.zeros((2, len(a), T))
    hits = 0
    z = torch.zeros(V)
    for j, block in enumerate(a):
        for flag in (j % 2, 1 - j % 2):
            for i in range(T):
                z.zero_()
                t = clock()
                hit = lib.fuse(head.p, block.data_ptr(), i + 1, z.data_ptr(), flag)
                times[flag, j, i] = (clock() - t) / 1000
                hits += hit
    return {
        "hit": hits / a.numel(),
        "uncached": summarize(times[0]),
        "compiled": summarize(times[1]),
    }


@torch.inference_mode()
def benchmark(b, seed=8101):
    rng = np.random.default_rng(8140)
    with np.load("tokens.npz") as z:
        ids = z[b + "_train"]
    start = clock()
    index = Book()
    index.build(ids)
    build = (clock() - start) / 1e9
    streams = {k: Stream(k, index, seed) for k in arms}
    coef = load("residual", seed)[1]
    start = clock()
    h = Head(index, coef)
    compile_time = (clock() - start) / 1e9
    start = clock()
    g = Gate(h, streams["gated"].inverse)
    gate_time = (clock() - start) / 1e9
    a, _ = split(b, "test")
    warm, _ = split(b, "dev")
    ix = rng.choice(len(a), 64, replace=False)
    x = a[ix].contiguous()
    timed = {k: np.zeros((len(x), T)) for k in arms}
    outputs = {k: torch.empty(len(x), T, V) for k in arms}
    argmax = {k: torch.empty(len(x), T, dtype=torch.long) for k in arms}
    for block in warm[:4]:
        for s in streams.values():
            w = block.view(1, T)
            for i in range(T):
                s.step(w, i)
    gc.disable()
    try:
        # Interleave by block. Copy and compare outputs outside each timed interval.
        for j, block in enumerate(x):
            w = block.view(1, T)
            for k in rng.permutation(arms):
                s = streams[k]
                for i in range(T):
                    start = clock()
                    prob, top = s.step(w, i)
                    elapsed = clock() - start
                    timed[k][j, i] = elapsed / 1000.0
                    outputs[k][j, i] = prob
                    argmax[k][j, i] = top
    finally:
        gc.enable()
    q = torch.from_numpy(table(b, "test").reshape(-1, T, V)[ix].reshape(-1, V))
    st = features(table(b, "test", "st").reshape(-1, T, 3)[ix].reshape(-1, 3))
    inverse = streams["gated"].inverse
    skip = g.confidence(x.numpy()) >= streams["gated"].cut
    report = {}
    for arm in arms:
        if arm == "table":
            z = q * inverse
        else:
            name = "residual" if arm in ("uncached", "gated") else arm
            m, c = load(name, seed)
            logits = m(x).reshape(-1, V)
            z = blend(logits, q, st, c) if prior(name) else logits * c.item()
            if arm == "gated":
                z[skip] = q[skip] * inverse
        expected = fn.softmax(z, 1)
        err = (outputs[arm].view(-1, V) - expected).abs().max().item()
        flips = int((argmax[arm].flatten() != expected.argmax(1)).sum())
        assert err < 1e-5, (arm, err)
        report[arm] = dict(
            **summarize(timed[arm]), max_probability_error=err, flips=flips
        )
    assert torch.equal(outputs["residual"], outputs["uncached"])
    ratios = {
        k + "_over_" + j: paired_ratio(timed[k], timed[j], rng)
        for k, j in [
            ("deep", "residual"),
            ("uncached", "residual"),
            ("residual", "gated"),
            ("residual", "small"),
        ]
    }
    np.savez_compressed(OUT / ("timing-" + b + ".npz"), blocks=ix, **timed)
    return {
        "methods": report,
        "ratios": ratios,
        "build_s": build,
        "compile_s": compile_time,
        "gate_s": gate_time,
        "compiled_payload": h.payload,
        "gate_payload": g.payload,
        "skipped": int(skip.sum()),
        "fusion": fuse_cost(h, x),
    }


if __name__ == "__main__":
    obj = {}
    for b in BOOKS:
        obj[b] = benchmark(b)
        print(b, json.dumps(obj[b], indent=2), flush=True)
    (OUT / "bench.json").write_text(json.dumps(obj, indent=2))
