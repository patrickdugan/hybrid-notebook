import json
import math
import time

import numpy as np
import torch
from torch.nn import functional as fn

from bpe import BOOKS
from evaluate import analyze, batches, blend, lengths, record, table_cal
from model import OUT, SEEDS, features, load, split, table
from notebook import Book, Gate, Head


@torch.inference_mode()
def run():
    stats = dict(np.load(OUT / "blocks.npz"))
    with np.load("tokens.npz") as tokens:
        tables = {b: Book() for b in BOOKS}
        for b in BOOKS:
            tables[b].build(tokens[b + "_train"])
    start = time.process_time()
    inverse = table_cal()
    scale_time = time.process_time() - start
    thresholds = np.arange(21) / 20
    summary = {"inverse": inverse, "temperature_cpu": scale_time}
    for seed in SEEDS:
        m, c = load("residual", seed)
        heads = {b: Head(tables[b], c) for b in BOOKS}
        gates = {b: Gate(heads[b], inverse) for b in BOOKS}
        t = time.process_time()
        deltas = []
        skips = {}
        for b in BOOKS:
            a, y = split(b, "cal")
            conf = gates[b].confidence(a.numpy())
            q = torch.from_numpy(table(b, "cal"))
            z = blend(batches(m, a), q, features(table(b, "cal", "st")), c)
            diff = (
                (
                    fn.cross_entropy(q * inverse, y.flatten(), reduction="none")
                    - fn.cross_entropy(z, y.flatten(), reduction="none")
                )
                .double()
                .numpy()
            )
            nb = lengths[y.numpy()].sum()
            deltas.append(
                [
                    float(diff[conf >= cut].sum() / math.log(2) / nb)
                    for cut in thresholds
                ]
            )
        penalties = np.mean(deltas, 0)
        cutoff = float(thresholds[np.flatnonzero(penalties <= 0.005)[0]])
        cpu = time.process_time() - t
        for b in BOOKS:
            a, y = split(b, "test")
            conf = gates[b].confidence(a.numpy())
            ids = conf >= cutoff
            skips[b] = {
                "skipped": int(ids.sum()),
                "total": len(ids),
                "fraction": ids.mean(),
                "hit": (conf >= 0).mean(),
            }
            q = torch.from_numpy(table(b, "test"))
            z = blend(batches(m, a), q, features(table(b, "test", "st")), c)
            key = "test_" + b + "_"
            np.testing.assert_array_equal(
                record(z, y.flatten()), stats[key + "residual_" + str(seed)]
            )
            z[ids] = q[ids] * inverse
            stats[key + "gated_" + str(seed)] = record(z, y.flatten())
        summary[str(seed)] = {
            "cutoff": cutoff,
            "cal_change": penalties.tolist(),
            "test": skips,
            "cal_cpu": cpu,
        }
        print(seed, cutoff, skips, flush=True)
    result = analyze(
        stats,
        "test",
        ["residual", "gated", "deep", "late"],
        [("gated", a) for a in ("residual", "deep", "late")],
    )
    result["selection"] = summary
    (OUT / "gate.json").write_text(json.dumps(result, indent=2))
    np.savez_compressed(
        OUT / "gate_blocks.npz", **{k: v for k, v in stats.items() if "_gated_" in k}
    )
    print(result["means"], result["pairs"]["gated_vs_residual"])


if __name__ == "__main__":
    run()
