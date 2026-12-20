"""CPU-capped pretraining and small conditional calibration."""

import json
import os
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import torch
from scipy.special import logsumexp, softmax
from torch.nn import functional as fn

from bpe import BOOKS
from model import ARMS, CACHE, LM, OUT, SEEDS, T, V, features, prior, split, table

clock = time.process_time


def calibrate(x, f, y):
    # logits = (x W) f, with f of shape N x K x V
    center = np.zeros((x.shape[1], f.shape[1]))
    center[0, 0] = 1.0
    w = center.copy()
    pen = 0.001
    idx = np.arange(len(y))

    def evaluate(w):
        z = np.einsum("nk,nkv->nv", x @ w, f)
        val = (logsumexp(z, axis=1) - z[idx, y]).mean() + 0.5 * pen * np.sum(
            (w - center) ** 2
        )
        return val, z

    value, z = evaluate(w)
    trace = []
    for it in range(20):
        p = softmax(z, axis=1)
        e = np.einsum("nv,nkv->nk", p, f)
        grad = x.T @ (e - f[idx, :, y]) / len(y) + pen * (w - center)
        trace.append([float(value), float(abs(grad).max())])
        if trace[-1][1] < 1e-7:
            break
        h = np.empty((len(w), f.shape[1], len(w), f.shape[1]))
        for i in range(f.shape[1]):
            for j in range(f.shape[1]):
                cov = (p * f[:, i] * f[:, j]).sum(1) - e[:, i] * e[:, j]
                h[:, i, :, j] = x.T @ (x * cov[:, None]) / len(y)
        step = np.linalg.solve(
            h.reshape(w.size, w.size) + pen * np.eye(w.size), grad.ravel()
        ).reshape(w.shape)
        s = 1.0
        while s > 1e-9:
            val, newz = evaluate(w - s * step)
            if val < value - 1e-4 * s * np.sum(grad * step) + 1e-13:
                break
            s *= 0.5
        if s <= 1e-9:
            raise ValueError("line search")
        w -= s * step
        value, z = val, newz
    if trace[-1][1] > 1e-6:
        raise ValueError(trace)
    return w, trace


@torch.inference_mode()
def calibration(m, arm):
    xs = []
    fs = []
    ys = []
    rng = np.random.default_rng(80117)
    for b in BOOKS:
        a, y = split(b, "cal")
        ids = rng.choice(len(a), 32, replace=False)
        scores = m(a[ids]).reshape(-1, V).numpy()
        if prior(arm):
            q = table(b, "cal").reshape(-1, T, V)[ids].reshape(-1, V)
            st = table(b, "cal", "st").reshape(-1, T, 3)[ids].reshape(-1, 3)
            xs.append(features(st))
            fs.append(np.stack([scores, q], 1))
        else:
            xs.append(np.ones((len(scores), 1)))
            fs.append(scores[:, None])
        ys.append(y[ids].numpy().ravel())
    return calibrate(np.vstack(xs), np.vstack(fs).astype("d"), np.concatenate(ys))


def cost(arm, meta):
    if not prior(arm):
        return 0.0
    return sum(
        (meta[b + "_build"] if arm == "late" else meta[b + "_train"]["cpu"])
        + meta[b + "_cal"]["cpu"]
        for b in BOOKS
    )


def optimize(m):
    return torch.optim.AdamW(
        m.parameters(), lr=0.003, betas=(0.9, 0.95), weight_decay=0.01
    )


def run(seed):
    meta = json.loads((CACHE / "prep.json").read_text())
    # Shared input tensors. Load the prior via mapped slices, without allocating a second copy.
    X, Y = (torch.cat(t) for t in zip(*(split(b, "train") for b in BOOKS)))
    tables = [torch.from_numpy(table(b, "train").reshape(-1, T, V)) for b in BOOKS]
    # Warm framework and optimizer on synthetic inputs.
    temp = LM("deep")
    opt = optimize(temp)
    temp(torch.zeros((16, T), dtype=torch.long)).mean().backward()
    opt.step()
    for j in range(4):
        arm = ARMS[(j + seed - SEEDS[0]) % 4]
        name = f"{arm}-{seed}"
        steps = 0
        saved = os.getenv("STEPS")
        fixed = json.loads(Path(saved).read_text())[name] if saved else None
        marks = set()
        if fixed and prior(arm) and os.getenv("CURVE"):
            marks = {250, 1000, 2000}
            if arm == "late":
                marks.add(json.loads(Path(saved).read_text())[f"residual-{seed}"])
        reserve = cost(arm, meta)
        start = clock()
        torch.manual_seed(seed)
        r = np.random.default_rng(seed + 17000)
        m = LM(arm)
        opt = optimize(m)
        history = []
        while steps < fixed if fixed is not None else clock() - start < 34.0 - reserve:
            ix = r.integers(len(X), size=16)
            z = m(X[ix])
            if arm == "residual":
                mid = len(tables[0])
                q = torch.stack(
                    [tables[0][i] if i < mid else tables[1][i - mid] for i in ix]
                )
                z = z + 0.55 * q
            loss = fn.cross_entropy(z.flatten(0, 1), Y[ix].flatten())
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(m.parameters(), 1.0, error_if_nonfinite=True)
            opt.param_groups[0]["lr"] = 0.003 * min(1.0, (steps + 1) / 75)
            opt.step()
            steps += 1
            if steps in marks:
                now = clock()
                torch.save(
                    {
                        "weights": m.state_dict(),
                        "cpu_train": now - start,
                        "preparation": reserve,
                    },
                    OUT / f"{name}-at{steps}.pt",
                )
                start += clock() - now
            if steps % 100 == 0:
                history.append([steps, float(loss.detach())])
        train = clock() - start
        st = clock()
        coef, trace = calibration(m.eval(), arm)
        cal = clock() - st
        row = {
            "arm": arm,
            "seed": seed,
            "steps": steps,
            "positions": steps * T * 16,
            "preparation": reserve,
            "cpu_train": train,
            "cpu_cal": cal,
            "cpu_total": reserve + train + cal,
            "parameters": sum(w.numel() for w in m.parameters()),
            "coef": coef.tolist(),
            "trace": trace,
            "history": history,
        }
        torch.save(m.state_dict(), OUT / (name + ".pt"))
        (OUT / (name + ".json")).write_text(json.dumps(row, indent=2))
        print(name, steps, round(row["cpu_total"], 2), trace[-1], flush=True)


if __name__ == "__main__":
    import multiprocessing as mp

    with ProcessPoolExecutor(3, mp_context=mp.get_context("spawn")) as pool:
        list(pool.map(run, SEEDS))
