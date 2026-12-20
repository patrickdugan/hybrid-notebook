"""A frozen streaming reader for QTP-09. Use the same step for serving and timing."""

import argparse
import json
import time
from pathlib import Path

import numpy as np
import torch
from model import SEEDS, load
from projection import FirstProjection, finish

from index9 import CUTS, Index, get, lib
from study import tokenizer


class Stream:
    def __init__(self, kind, idx=None, seed=8101, projection="standard"):
        self.kind = kind
        self.idx = idx
        self.projection = projection
        self.network = kind not in ("suffix", "scalar")
        self.reference = idx is not None and not isinstance(idx, Index)
        self.buf = torch.empty(512)
        self.state_bytes = 0
        if self.network:
            self.m, w = load("residual" if kind == "residual" else "late", seed)
            self.kv = self.m.kv()
            self.state_bytes = sum(
                p.numel() * p.element_size()
                for p in list(self.m.parameters())
                + [t for layer in self.kv for t in layer]
            )
            if projection == "reuse":
                t = time.perf_counter()
                self.first = FirstProjection(self.m)
                self.setup = time.perf_counter() - t
                self.state_bytes += self.first.payload
        if kind == "network":
            self.scale = get("calibration")["neural"][str(seed)]["scale"]
            self.state_bytes += 8
            return
        if kind == "scalar":
            w = np.zeros((5, 2))
            w[0, 1] = json.loads(Path("base/results/pooled.json").read_text())[
                "inverse"
            ]
        if kind == "suffix":
            w = np.zeros((5, 2))
            w[:, 1] = get("calibration")["table"][
                str(1 if self.reference else idx.cut)
            ]["coef"]
        if kind == "hybrid":
            w = json.loads(Path("base/results/pooled.json").read_text())["heads"][
                str(seed)
            ]
        self.coef = np.ascontiguousarray(w, dtype="d")
        self.pointer = self.coef.ctypes.data
        self.state_bytes += self.coef.nbytes

    def step(self, block, pos):
        # Internal path assumes 1 x n contiguous int64 CPU, 0<=pos<n<=64.
        if not self.network:
            z = self.buf
        elif self.projection == "standard":
            z = self.m(block[:, pos : pos + 1], self.kv, pos).view(-1)
        else:
            if self.projection == "reuse":
                h, q = self.first.at(block[0, pos].item(), pos)
            else:
                h = self.m.emb(block[:, pos : pos + 1]) + self.m.pos[pos : pos + 1]
                layer = self.m.blocks[0]
                q = layer.qkv(layer.ln(h))
            z = finish(h, q, self.m, self.kv, pos).view(-1)
        if self.idx is None:
            z.mul_(self.scale)
        else:
            lib.fused(
                self.idx.p,
                self.reference,
                block.data_ptr(),
                pos + 1,
                self.pointer,
                z.data_ptr(),
                self.network,
            )
        p = z.softmax(0)
        return z, p, p.argmax().item()


@torch.inference_mode()
def predict(text, kind="hybrid", cut=1, seed=8101, reuse=False):
    enc = tokenizer()
    ids = enc.encode(text.encode("utf-8"))[-64:]
    if not len(ids):
        raise ValueError("empty prompt")
    if kind == "residual" and cut != 1:
        raise ValueError("residual control uses the full index")
    idx = Index(cut) if kind != "network" else None
    s = Stream(kind, idx, seed, "reuse" if reuse else "standard")
    w = torch.from_numpy(ids).view(1, -1)
    for i in range(len(ids)):
        _, p, _ = s.step(w, i)
    vals, which = p.topk(5)
    return [(enc.vocab[int(j)], float(v)) for j, v in zip(which, vals)]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("text")
    parser.add_argument(
        "--kind",
        choices=["suffix", "scalar", "hybrid", "network", "residual"],
        default="hybrid",
    )
    parser.add_argument("--cut", type=int, choices=CUTS, default=1)
    parser.add_argument("--seed", type=int, choices=SEEDS, default=8101)
    parser.add_argument("--reuse", action="store_true")
    for token, p in predict(**vars(parser.parse_args())):
        print(f"{p:.6f}   {token!r}")
