"""Verify and time streaming dispatch, with the actual quota enforced live."""

import gc
import os
import sys
import time
from pathlib import Path

import numpy as np
import torch

from common import Index, R, S, W, codes, data, dump, tok
from sources import TEST
from streaming import Stream

clock = time.perf_counter_ns


def summarize(x):
    return dict(
        mean=float(np.mean(x)),
        median=float(np.median(x)),
        p95=float(np.percentile(x, 95)),
    )


def ratio(a, b):
    a = a.mean(-1).ravel()
    b = b.mean(-1).ravel()
    ids = np.random.default_rng(102031).integers(len(a), size=(10000, len(a)))
    return [
        float(a.mean() / b.mean()),
        *np.percentile(a[ids].mean(1) / b[ids].mean(1), [2.5, 97.5]).tolist(),
    ]


@torch.inference_mode()
def run(trial):
    os.sched_setaffinity(0, {min(os.sched_getaffinity(0))})
    rng = np.random.default_rng(80819 + trial)
    idx = Index()
    code = codes()
    names = ["suffix", "random", "selective", "always", "selective_fast", "always_fast"]
    streams = [Stream(idx, k.split("_")[0], reuse=k.endswith("_fast")) for k in names]
    encodes = []
    n = 5
    times = np.empty((len(names), n, len(TEST), W))
    use = np.zeros_like(times, dtype=bool)
    work = np.zeros(times.shape[:-1], int)
    errs = np.zeros_like(work, dtype=float)
    flips = np.zeros_like(work)
    ids = np.zeros((n, len(TEST)), int)
    warm = torch.from_numpy(data(TEST[0])[0][:1])
    for st in streams:
        for _ in range(6):
            st.begin(64)
            for j in range(64):
                st.step(warm, j)
    for bi, b in enumerate(TEST):
        raw = Path(f"inputs/{b}.txt").read_bytes()
        costs = []
        for _ in range(3):
            enc = tok()
            t = clock()
            ids0 = enc.encode(raw)
            costs.append((clock() - t) * 0.001 / len(ids0))
        encodes.append(float(np.median(costs)))
        x, y = data(b)
        with np.load(R / f"windows-{b}.npz") as a:
            target = np.unpackbits(a["mask"])[: x.size].astype(bool)
        with np.load(S / f"{b}-scores.npz") as a:
            rows = a["rows"]
            metrics = a["stats"][:2]
        ties = ((code[rows // 4] >> ((rows % 4) * 2)) & 3) == 2
        ids[:, bi] = rng.choice(x.size // W, n, replace=False)
        for r, ix in enumerate(ids[:, bi]):
            start = ix * W
            sl = slice(start, start + W)
            gold = y.ravel()[sl]
            pieces = torch.from_numpy(x[ix * 40 : (ix + 1) * 40]).view(40, 1, 64)
            probs = torch.empty(W, 512)
            tops = np.empty(W, int)
            for method in rng.permutation(len(names)):
                s = streams[method]
                s.reset(
                    10357 + int(b)
                    if s.mode != "random"
                    else 901214 + int(b) + ix * 1000 + trial * 100000
                )
                if s.mode == "selective":
                    s.rng.bit_generator.advance(int(ties[:start].sum()))
                s.begin(W)
                ts = times[method, r, bi]
                us = use[method, r, bi]
                gc.disable()
                try:
                    for j, w in enumerate(pieces):
                        for pos in range(64):
                            i = j * 64 + pos
                            t = clock()
                            p, top, yes = s.step(w, pos)
                            dt = clock() - t
                            ts[i] = dt * 0.001
                            us[i] = yes
                            probs[i].copy_(p)
                            tops[i] = top
                finally:
                    gc.enable()
                if s.mode == "selective":
                    np.testing.assert_array_equal(us, target[sl])
                if s.mode in ("selective", "random"):
                    assert us.sum() == W // 10
                ref = metrics[us.astype(int), np.arange(start, start + W)]
                flips[method, r, bi] = int(((tops == gold) != ref[:, 1]).sum())
                err = np.abs(
                    -np.log2(probs.numpy()[np.arange(W), gold].astype("d")) - ref[:, 0]
                )
                assert err.max() < 1e-4
                errs[method, r, bi] = err.max()
                work[method, r, bi] = s.work
        print("timed", trial, b, flush=True)
    full = times + np.array(encodes)[None, None, :, None]
    report = dict(
        trial=trial,
        windows=n * len(TEST),
        per_case=int(full[0].size),
        encoding_us=encodes,
        cpu=list(os.sched_getaffinity(0)),
        cases={},
    )
    for k, name in enumerate(names):
        a = full[k]
        u = use[k]
        e = dict(
            end_to_end=summarize(a),
            warm=summarize(times[k]),
            calls=int(u.sum()),
            projected=int(work[k].sum()),
            called_us=float(a[u].mean()) if u.any() else None,
            skip_us=float(a[~u].mean()) if not u.all() else None,
            max_target_error_bits=float(errs[k].max()),
            correctness_flips=int(flips[k].sum()),
        )
        report["cases"][name] = e
        print(name, e["end_to_end"], e["calls"], e["projected"], flush=True)
    report["always_over_selective"] = ratio(full[3], full[2])
    report["always_fast_over_selective_fast"] = ratio(full[5], full[4])
    report["naive_mixture"] = float(0.9 * full[0].mean() + 0.1 * full[3].mean())
    dump("timing" + str(trial), report)
    np.savez_compressed(
        R / f"times{trial}.npz",
        names=names,
        window_ids=ids,
        us=times,
        calls=use,
        projected=work,
        encoding=encodes,
    )


if __name__ == "__main__":
    run(int(sys.argv[1]))
