"""Exploratory control for test-time book identity. The late model never trained with a prior."""

import json
import time
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import torch

import model
from bpe import BOOKS
from evaluate import analyze, batches, blend, record, table_cal
from fit import calibration
from model import OUT, SEEDS, load, split, table
from notebook import Book


@torch.inference_mode()
def run(tmp):
    stats = dict(np.load(OUT / "blocks.npz"))
    heads = {}
    model.CACHE = Path(tmp)
    with np.load("tokens.npz") as tok:
        index = Book()
        start = time.process_time()
        for b in BOOKS:
            index.build(tok[b + "_train"])
        cpu = time.process_time() - start
        for b in BOOKS:
            for p in ("cal", "test"):
                tag = b + "_" + p
                q, st = index.scan(tok[tag])
                np.save(model.CACHE / (tag + "-q.npy"), q)
                np.save(model.CACHE / (tag + "-st.npy"), st)
                del q, st
    inv = table_cal()
    for seed in SEEDS:
        m, _ = load("late", seed)
        c, _ = calibration(m, "late")
        heads[seed] = c.tolist()
        for b in BOOKS:
            x, y = split(b, "test")
            q = torch.from_numpy(table(b, "test"))
            z = blend(batches(m, x), q, model.features(table(b, "test", "st")), c)
            stats["test_" + b + "_pooled_" + str(seed)] = record(z, y.flatten())
            stats["test_" + b + "_pooled_table_" + str(seed)] = record(
                q * inv, y.flatten()
            )
    result = analyze(
        stats,
        "test",
        ["late", "pooled", "small", "deep", "pooled_table"],
        [("pooled", ref) for ref in ("late", "deep", "small", "pooled_table")],
    )
    result["heads"] = heads
    result["build_cpu"] = cpu
    result["index"] = index.size()
    result["inverse"] = inv
    (OUT / "pooled.json").write_text(json.dumps(result, indent=2))
    np.savez_compressed(
        OUT / "pooled_blocks.npz", **{k: v for k, v in stats.items() if "_pooled" in k}
    )
    print(result["means"], result["pairs"]["pooled_vs_late"])


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        run(tmp)
