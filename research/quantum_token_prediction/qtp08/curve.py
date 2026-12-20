"""Compare fixed-step replay of all models and analyze supplementary checkpoints."""

import json
import sys
import time
from pathlib import Path

import numpy as np
import torch

from bpe import BOOKS
from evaluate import analyze, batches, blend, calibration, record
from model import (
    ARMS,
    LM,
    OUT,
    SEEDS,
    features,
    load,
    split,
    table,
)


@torch.inference_mode()
def run(replay):
    stats = dict(np.load(OUT / "blocks.npz"))
    replay_times = {}
    timing = {}
    methods = ["deep", "small", "late", "residual", "table_temp"]
    pairs = [("residual", "late_matched")]
    for seed in SEEDS:
        for arm in ARMS:
            tag = f"{arm}-{seed}"
            train = load(arm, seed)[0]
            replayed = torch.load(replay / (tag + ".pt"), weights_only=True)
            for k, param in train.state_dict().items():
                if not torch.equal(replayed[k], param):
                    raise AssertionError((tag, k))
            a, b = [
                json.loads((root / (tag + ".json")).read_text())
                for root in (OUT, replay)
            ]
            for key in ("steps", "history", "trace", "coef"):
                assert a[key] == b[key], (tag, key)
            replay_times[tag] = b["cpu_total"]
    (OUT / "replication.json").write_text(
        json.dumps(
            {"exact_weights_calibrations_and_traces": True, "replay_cpu": replay_times},
            indent=2,
        )
    )
    print(
        "Verified all 12 checkpoints, calibration coefficients and traces", flush=True
    )
    steps = json.loads((OUT / "steps.json").read_text())
    for arm in ("late", "residual"):
        for mark in (
            [250, 1000, 2000, "matched"] if arm == "late" else [250, 1000, 2000]
        ):
            name = f"{arm}_{mark}"
            methods.append(name)
            if mark != "matched":
                pairs.append((name, "deep"))
                if arm == "residual":
                    pairs.append((name, "late_" + str(mark)))
            timing[name] = {}
            for seed in SEEDS:
                n = steps[f"residual-{seed}"] if mark == "matched" else mark
                ck = torch.load(replay / f"{arm}-{seed}-at{n}.pt", weights_only=True)
                m = LM(arm)
                m.load_state_dict(ck["weights"])
                m.eval()
                t = time.process_time()
                c, _ = calibration(m, arm)
                cpu = time.process_time() - t
                timing[name][seed] = {
                    "steps": n,
                    "cal": cpu,
                    "coef": c.tolist(),
                    "train": ck["cpu_train"],
                    "total": ck["cpu_train"] + ck["preparation"] + cpu,
                }
                for b in BOOKS:
                    a, y = split(b, "test")
                    z = blend(
                        batches(m, a),
                        torch.from_numpy(table(b, "test")),
                        features(table(b, "test", "st")),
                        c,
                    )
                    stats["test_" + b + "_" + name + "_" + str(seed)] = record(
                        z, y.flatten()
                    )
    res = analyze(stats, "test", methods, pairs)
    res["times"] = timing
    (OUT / "curve.json").write_text(json.dumps(res, indent=2))
    np.savez_compressed(
        OUT / "curve_blocks.npz",
        **{
            k: v
            for k, v in stats.items()
            if "_at" in k
            or "_matched" in k
            or any("_" + str(j) + "_" in k for j in (250, 1000, 2000))
        },
    )
    for k, v in timing.items():
        print(k, round(np.mean([x["total"] for x in v.values()]), 3), res["means"][k])
    print(res["pairs"]["residual_vs_late_matched"])


if __name__ == "__main__":
    run(Path(sys.argv[1]))
