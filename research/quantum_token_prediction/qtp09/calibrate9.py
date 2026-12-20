"""Baseline-only calibration. No held-out inputs or model updates."""

import json
import time
from pathlib import Path

import numpy as np
import torch
from bpe import BOOKS
from fit import calibrate
from model import SEEDS, features, load

from index9 import CUTS, Index, dump


def source():
    rng = np.random.default_rng(80117)
    xs = []
    ys = []
    for b in BOOKS:
        with np.load("base/tokens.npz") as z:
            a = z[b + "_cal"]
        n = (len(a) - 1) // 64 * 64
        x = torch.from_numpy(a[:n].reshape(-1, 64))
        y = torch.from_numpy(a[1 : n + 1].reshape(-1, 64))
        ids = rng.choice(len(x), 32, replace=False)
        xs.append(x[ids])
        ys.append(y[ids])
    return torch.cat(xs), torch.cat(ys).flatten().numpy()


def fit_heads():
    x, y = source()
    results = {"neural": {}, "table": {}}
    for seed in SEEDS:
        m, _ = load("late", seed)
        start = time.process_time()
        with torch.inference_mode():
            z = m(x).reshape(-1, 1, 512).numpy().astype("d")
        w, trace = calibrate(np.ones((len(y), 1)), z, y)
        results["neural"][seed] = dict(
            scale=w.item(), trace=trace, cpu=time.process_time() - start
        )
    for cut in CUTS:
        idx = Index(cut)
        start = time.process_time()
        q, st = idx.query(x.numpy())
        w, trace = calibrate(features(st), q[:, None].astype("d"), y)
        results["table"][cut] = dict(
            coef=w.ravel().tolist(), trace=trace, cpu=time.process_time() - start
        )
        if cut == 1:
            # Reconstruct the original pooled QTP-08 calibration independently.
            original = json.loads(Path("base/results/pooled.json").read_text())
            inv, _ = calibrate(np.ones((len(y), 1)), q[:, None].astype("d"), y)
            diff = [abs(inv.item() - original["inverse"])]
            for seed in SEEDS:
                m, _ = load("late", seed)
                with torch.inference_mode():
                    s = torch.cat([m(v) for v in x.split(32)]).reshape(-1, 512).numpy()
                est, _ = calibrate(features(st), np.stack([s, q], 1).astype("d"), y)
                diff.append(
                    float(np.max(abs(est - np.array(original["heads"][str(seed)]))))
                )
            results["original_fit_max_diff"] = max(diff)
            print("QTP-08 pooled readout recovery", diff)
            assert max(diff) < 1e-7
    dump("calibration", results)


if __name__ == "__main__":
    fit_heads()
