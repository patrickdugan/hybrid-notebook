"""Replay top-token discrepancies with the original batch shape and report sampling impact."""

import json
from pathlib import Path

import numpy as np
import torch
from model import SEEDS, load
from projection import FirstProjection, finish

from index9 import CACHE, NAMES, Index, dump
from serve import Stream
from study import combine, data, tokenizer


@torch.inference_mode()
def run():
    enc = tokenizer()
    out = []
    idx = Index(1)
    pool = json.loads(Path("base/results/pooled.json").read_text())
    for b in NAMES:
        with np.load(CACHE / (b + "-drift.npz")) as d:
            for seed in SEEDS:
                for i in np.flatnonzero(d[str(seed)][:, 2]):
                    block, pos = divmod(int(i), 64)
                    x, y = data(b)
                    first = block // 32 * 32
                    a = torch.from_numpy(x[first : first + 32])
                    m, _ = load("late", seed)
                    f = FirstProjection(m)
                    nq, st = idx.query(a.numpy())
                    w = np.array(pool["heads"][str(seed)])

                    def describe(z):
                        vals, ix = z.topk(2)
                        return dict(
                            winner=int(z.argmax()),
                            top_ids=ix.tolist(),
                            gap=float(vals[0] - vals[1]),
                            tokens=[repr(enc.vocab[int(t)]) for t in ix],
                            logits=vals.tolist(),
                        )

                    row = {
                        "book": b,
                        "seed": seed,
                        "block": block,
                        "position": pos,
                        "target": int(y[block, pos]),
                    }
                    for name, logits in [
                        ("standard", m(a)),
                        ("reuse", finish(*f.all_positions(a), m)),
                    ]:
                        z = combine(
                            logits.reshape(-1, 512), torch.from_numpy(nq), st, w
                        )
                        row[name] = describe(z[i - first * 64])
                        stream = Stream("hybrid", idx, seed, name)
                        for j in range(pos + 1):
                            zs, _, _ = stream.step(
                                a[block - first : block - first + 1], j
                            )
                        row["stream_" + name] = describe(zs)
                    out.append(row)
    dump("flips", out)
    print(out)


if __name__ == "__main__":
    run()
