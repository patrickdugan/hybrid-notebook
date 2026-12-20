import json
import os
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as fn

torch.set_num_threads(1)
T = 64
V = 512
D = 64
SEEDS = (8101, 8102, 8103)
ARMS = ("deep", "small", "late", "residual")
CACHE = Path(os.environ.get("CACHE", "cache"))
OUT = Path(os.environ.get("OUT", "results"))
OUT.mkdir(exist_ok=True)


def prior(arm):
    return arm in ("residual", "late")


def split(book, part):
    key = book + "_" + part
    with np.load("tokens.npz") as z:
        a = z[key]
    n = (len(a) - 1) // T * T
    return torch.from_numpy(a[:n].reshape(-1, T)), torch.from_numpy(
        a[1 : n + 1].reshape(-1, T)
    )


def table(book, part, kind="q"):
    return np.load(CACHE / (book + "_" + part + "-" + kind + ".npy"), mmap_mode="c")


def features(st):
    k, n, d = np.asarray(st, dtype=np.float64).T
    return np.stack(
        [
            np.ones_like(k),
            k / 5,
            np.log1p(n) / 10,
            np.log1p(d) / 6,
            n / np.maximum(n + d, 1),
        ],
        axis=-1,
    )


class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.ln = nn.LayerNorm(D)
        self.qkv = nn.Linear(D, D * 3)
        self.proj = nn.Linear(D, D)
        self.ff = nn.Sequential(
            nn.LayerNorm(D), nn.Linear(D, 2 * D), nn.GELU(), nn.Linear(2 * D, D)
        )

    def forward(self, h, cache=None, pos=0):
        b, t, _ = h.shape
        q, k, v = (
            self.qkv(self.ln(h))
            .view(b, t, 3, 4, D // 4)
            .permute(2, 0, 3, 1, 4)
            .unbind(0)
        )
        if cache is not None:
            cache[0][:, :, pos : pos + 1].copy_(k)
            cache[1][:, :, pos : pos + 1].copy_(v)
            k, v = cache[0][:, :, : pos + 1], cache[1][:, :, : pos + 1]
        z = fn.scaled_dot_product_attention(q, k, v, is_causal=cache is None)
        h = h + self.proj(z.transpose(1, 2).reshape(b, t, D))
        return h + self.ff(h)


class LM(nn.Module):
    def __init__(self, arm):
        super().__init__()
        self.emb = nn.Embedding(V, D)
        self.pos = nn.Parameter(torch.randn(T, D) * 0.02)
        self.blocks = nn.ModuleList(Block() for _ in range(3 if arm == "deep" else 1))
        self.norm = nn.LayerNorm(D)
        nn.init.normal_(self.emb.weight, std=0.025)

    def kv(self):
        return [
            (torch.empty(1, 4, T, D // 4), torch.empty(1, 4, T, D // 4))
            for _ in self.blocks
        ]

    def forward(self, x, kv=None, pos=0):
        h = self.emb(x) + self.pos[pos : pos + x.shape[1]]
        for i, layer in enumerate(self.blocks):
            h = layer(h, None if kv is None else kv[i], pos)
        return fn.linear(self.norm(h), self.emb.weight)


def load(arm, seed):
    name = f"{arm}-{seed}"
    m = LM(arm)
    m.load_state_dict(
        torch.load(OUT / (name + ".pt"), weights_only=True, map_location="cpu")
    )
    meta = json.loads((OUT / (name + ".json")).read_text())
    return m.eval(), np.array(meta["coef"])
