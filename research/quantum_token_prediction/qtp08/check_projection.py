import gc
import json
import math

import numpy as np
import torch
from torch.nn import functional as fn

from bench import clock, paired_ratio, summarize
from bpe import BOOKS
from decoder import Stream, training_index
from evaluate import blend
from model import OUT, SEEDS, T, V, features, load, split, table
from projection import FastStream, FirstProjection, finish

arms = ("small", "residual", "deep")
modes = ("standard", "manual", "reuse")


@torch.inference_mode()
def timed(b):
    index = training_index(b)
    streams = {
        (a, k): Stream(a, index) if k == "standard" else FastStream(a, index, mode=k)
        for a in arms
        for k in modes
    }
    rng = np.random.default_rng(8409)
    x, _ = split(b, "test")
    warm, _ = split(b, "dev")
    ix = rng.choice(len(x), 64, replace=False)
    times = np.zeros((len(arms), len(modes), len(ix), T))
    outs = torch.zeros(*times.shape, V)
    order = [(i, j) for i in range(len(arms)) for j in range(len(modes))]
    for stream in streams.values():
        for block in warm[:3]:
            for pos in range(T):
                stream.step(block.view(1, T), pos)
    gc.disable()
    try:
        for r, block in enumerate(x[ix]):
            w = block.view(1, T)
            rng.shuffle(order)
            for i, j in order:
                s = streams[arms[i], modes[j]]
                for pos in range(T):
                    t = clock()
                    p, _ = s.step(w, pos)
                    times[i, j, r, pos] = (clock() - t) / 1000.0
                    outs[i, j, r, pos] = p
    finally:
        gc.enable()
    result = {}
    for i, arm in enumerate(arms):
        c = streams[arm, "reuse"]
        dif = (outs[i, 0] - outs[i, 2]).abs()
        flips = int((outs[i, 0].argmax(-1) != outs[i, 2].argmax(-1)).sum())
        assert dif.max() < 1e-5
        result[arm] = {
            "setup": c.setup,
            "payload": c.first.payload,
            "step_err": float(dif.max()),
            "step_flips": flips,
            "times": {m: summarize(times[i, j]) for j, m in enumerate(modes)},
            "standard_over_reuse": paired_ratio(times[i, 0], times[i, 2], rng),
            "manual_over_reuse": paired_ratio(times[i, 1], times[i, 2], rng),
        }
    np.savez_compressed(
        OUT / ("proj-time-" + b + ".npz"),
        blocks=ix,
        arms=arms,
        modes=modes,
        times=times,
    )
    result["deep_over_residual"] = paired_ratio(times[2, 2], times[1, 2], rng)
    return result


@torch.inference_mode()
def verify(b):
    checks = {}
    x, y = split(b, "test")
    q = torch.from_numpy(table(b, "test"))
    st = features(table(b, "test", "st"))
    for seed in SEEDS:
        m, c = load("residual", seed)
        r = FirstProjection(m)
        ref = torch.cat([m(a) for a in x.split(32)]).reshape(-1, V)
        opt = torch.cat([finish(*r.all_positions(a), m) for a in x.split(32)]).reshape(
            -1, V
        )
        p, s = [fn.log_softmax(blend(z, q, st, c), dim=1) for z in (ref, opt)]
        err = float((p.exp() - s.exp()).abs().max())
        flips = int((p.argmax(1) != s.argmax(1)).sum())
        diff = (s - p).gather(1, y.flatten()[:, None]).double().mean()
        assert err < 1e-5
        checks[str(seed)] = {
            "error": err,
            "flips": flips,
            "delta_bits_token": -float(diff) / math.log(2),
        }
    return checks


if __name__ == "__main__":
    out = {b: timed(b) for b in BOOKS}
    for b in BOOKS:
        out[b]["full_test"] = verify(b)
        print(b, out[b], flush=True)
    (OUT / "proj.json").write_text(json.dumps(out, indent=2))
