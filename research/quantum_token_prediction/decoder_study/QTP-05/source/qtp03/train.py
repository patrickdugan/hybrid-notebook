"""QTP-03 CPU fits. Fresh confirmation data never enter this step."""

import argparse
import json
from pathlib import Path

import numpy as np
from scipy.optimize import minimize
from scipy.special import softmax
from threadpoolctl import threadpool_limits

import fixture as f
import models as m

from .panels import SEEDS

TRAINED = ("phase", "mixer", "sine", "cheap", "refit")
HEADS = (*TRAINED, "removed")


def sine_forward(w, x):
    a = m.affine(x, w[:15].reshape(3, 5))
    hidden = np.sin(a)
    return softmax(m.affine(hidden, w[15:].reshape(4, 4)), axis=1), a, hidden


def sine_objective(w, x, y):
    p, a, h = sine_forward(w, x)
    i = np.arange(len(y))
    target = p[i, y]
    dz = p.copy()
    dz[i, y] -= 1
    dz *= (target / (target + m.EPS))[:, None] / len(y)
    da = (dz @ w[15:].reshape(4, 4)[:, :3]) * np.cos(a)
    grad = np.r_[m.pullback(x, da), m.pullback(h, dz)]
    return m.nll(p, y) + 0.5 * m.L2 * (w @ w), grad + m.L2 * w


def predict(name, w, x):
    p = sine_forward(w, x)[0] if name == "sine" else m.predict(name, w, x)
    if not np.isfinite(p).all() or not np.allclose(p.sum(axis=1), 1.0, atol=1e-12, rtol=0):
        raise ValueError("Invalid probabilities")
    return p


def fit(name, seed, x, y):
    if name != "sine":
        return m.fit(name, seed, x, y)
    return minimize(
        sine_objective,
        m.initial("mixer", seed),
        args=(x, y),
        method="L-BFGS-B",
        jac=True,
        options={"maxiter": 200},
    )


def train(out):
    data = f.load()
    x, y = data["train"][:2]
    out.mkdir(parents=True, exist_ok=True)
    with (out / "fits.jsonl").open("w", encoding="utf8", newline="\n") as stream:
        for j, seed in enumerate(SEEDS, 1):
            for name in TRAINED:
                r = fit(name, seed, x, y)
                if not np.isfinite(r.jac).all():
                    raise ValueError("Nonfinite gradient")
                record = {
                    "seed": seed,
                    "head": name,
                    "converged": bool(r.success),
                    "status": str(r.message),
                    "iterations": r.nit,
                    "evaluations": r.nfev,
                    "train_loss": float(r.fun),
                    "weights": r.x.tolist(),
                }
                stream.write(json.dumps(record, allow_nan=False) + "\n")
            if j % 4 == 0:
                stream.flush()
                print(f"{j}/{len(SEEDS)} paired initializations complete", flush=True)


def load_fits(path):
    with path.open(encoding="utf8") as stream:
        records = [json.loads(line) for line in stream]
    by_key = {(r["seed"], r["head"]): r for r in records}
    if len(records) != len(by_key) or set(by_key) != {
        (seed, name) for seed in SEEDS for name in TRAINED
    }:
        raise ValueError("Missing, duplicate or unexpected fit")
    return by_key


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    with threadpool_limits(limits=1):
        train(args.out)
