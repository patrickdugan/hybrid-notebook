"""Single-thread batch-one timings. Interleave by block and retain all samples."""

import gc
import os
import platform
import sys
import time

import numpy as np
import torch

from index9 import CUTS, NAMES, RES, Index, build_reference, dump, get, rss
from serve import Stream
from study import data, drift, summarize_drift


def profile(a):
    return dict(
        mean=float(a.mean()),
        median=float(np.median(a)),
        p95=float(np.percentile(a, 95)),
    )


def ratio(base, other, seed):
    rng = np.random.default_rng(seed)
    a = base.mean((1, 2, 3))
    b = other.mean((1, 2, 3))
    ix = rng.integers(len(a), size=(20000, len(a)))
    d = a[ix].mean(1) / b[ix].mean(1)
    return dict(
        means=float(a.mean() / b.mean()),
        rounds=(a / b).tolist(),
        ci=np.percentile(d, [2.5, 97.5]).tolist(),
        wins=int((a > b).sum()),
    )


@torch.inference_mode()
def run(which):
    os.sched_setaffinity(0, {min(os.sched_getaffinity(0))})
    rng = np.random.default_rng(902140 + which)
    counts = get("sizes")
    encoded = get("inputs")
    enc = np.array([encoded[b]["encode"] for b in NAMES])
    blocks = [torch.from_numpy(data(b)[0]) for b in NAMES]
    meta = dict(
        cpu=list(os.sched_getaffinity(0)),
        threads=torch.get_num_threads(),
        torch=str(torch.__version__),
        python=platform.python_version(),
        initial_rss=rss(),
        encoding_us=float(enc.mean()),
    )
    if which == 0:
        streams = {"network": Stream("network")}
        memory = {"network": 0}
        original, meta["reference"] = build_reference()
        for c in CUTS:
            index = Index(c)
            for family in ("suffix", "hybrid", "scalar"):
                name = f"{family}-{c}"
                streams[name] = Stream(family, index)
                memory[name] = counts[str(c)]["resident"]
        streams["residual"] = Stream("residual", index)
        memory["residual"] = counts["1"]["resident"]
        for family in ("suffix", "hybrid", "scalar"):
            name = family + "-original"
            streams[name] = Stream(family, original)
            memory[name] = counts["original"]["rss_delta"]
        rounds = 5
    else:
        index = Index(1)
        streams = {
            kind: Stream("hybrid", index, projection=kind)
            for kind in ["standard", "manual", "reuse"]
        }
        meta["setup_s"] = streams["reuse"].setup
        memory = {k: counts["1"]["resident"] for k in streams}
        rounds = 8
    names = list(streams)
    n = len(NAMES)
    samples = np.zeros((len(names), rounds, n, 4, 64))
    ids = np.array(
        [
            rng.choice(len(x), size=rounds * 4, replace=False).reshape(rounds, 4)
            for x in blocks
        ]
    ).transpose(1, 0, 2)
    if which:
        logits = torch.empty(3, 64, 512)
        diff = []
        scores = []
    for st in streams.values():
        for w in blocks[0][:3]:
            a = w.view(1, -1)
            for pos in range(64):
                st.step(a, pos)
    clock = time.perf_counter_ns
    gc.disable()
    try:
        for r in range(rounds):
            for j, b in enumerate(NAMES):
                for jj in range(4):
                    w = blocks[j][ids[r, j, jj]].view(1, -1)
                    for i in rng.permutation(len(names)):
                        stream = streams[names[i]]
                        tarr = samples[i, r, j, jj]
                        for pos in range(64):
                            t = clock()
                            z, p, top = stream.step(w, pos)
                            dt = clock() - t
                            tarr[pos] = dt / 1e3
                            if which:
                                logits[i, pos].copy_(z)
                    if which:
                        diff.append(drift(logits[0], logits[2]))
                        scores.append(drift(logits[0], logits[1]))
            print("Timing", which, "round", r + 1, flush=True)
    finally:
        gc.enable()
    meta["cases"] = {}
    for i, name in enumerate(names):
        a = samples[i]
        full = a + enc[None, :, None, None]
        meta["cases"][name] = dict(
            warm=profile(a),
            end=profile(full),
            rounds=full.mean((1, 2, 3)).tolist(),
            per_book=full.mean((0, 2, 3)).tolist(),
            index_bytes=memory[name],
            state_bytes=streams[name].state_bytes,
            total_mib=(memory[name] + streams[name].state_bytes) / 2**20,
        )
    if which:
        meta["drift"] = summarize_drift(np.concatenate(diff))
        meta["manual_drift"] = summarize_drift(np.concatenate(scores))
        for j in range(2):
            meta[names[j] + "_ratio"] = ratio(
                samples[j] + enc[None, :, None, None],
                samples[2] + enc[None, :, None, None],
                909301 + j + which * 10,
            )
    else:
        for a, b in [
            ("hybrid-1", "suffix-1"),
            ("hybrid-1", "scalar-1"),
            ("hybrid-1", "network"),
            ("hybrid-original", "hybrid-1"),
        ]:
            meta[a + "_over_" + b] = ratio(
                samples[names.index(a)] + enc[None, :, None, None],
                samples[names.index(b)] + enc[None, :, None, None],
                909303,
            )
    np.savez_compressed(
        RES / f"times-{which}.npz", names=names, indices=ids, us=samples, encode=enc
    )
    dump("timing-" + str(which), meta)


if __name__ == "__main__":
    run(int(sys.argv[1]))
