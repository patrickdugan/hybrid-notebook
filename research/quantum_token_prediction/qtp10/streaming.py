"""One-layer, batch-one serving with causal window quotas."""

import argparse
import ctypes as ct

import numpy as np
import torch
from model import load
from projection import FirstProjection
from torch.nn import functional as F

from common import INV, POOL, SEEDS, Index, W, codes, fn, get, lib, ptr, tok

fn("prefix", [ptr, ptr, ct.c_int, ptr, ct.c_float, ptr, ptr, ptr], ct.c_int)
fn("fuse_readout", [ptr, ptr, ptr, ptr])
fn("project", [ptr, ptr, ct.c_int, ct.c_int])


class Stream:
    def __init__(self, idx, mode="selective", seed=8101, reuse=False):
        self.idx = idx
        self.mode = mode
        self.reuse = reuse
        self.raw = torch.empty(512)
        self.buf = torch.empty(512)
        self.stat = torch.empty(3)
        self.rawp = self.raw.data_ptr()
        self.bufp = self.buf.data_ptr()
        self.stp = self.stat.data_ptr()
        self.codeptr = None
        if mode in ("selective", "threshold"):
            self.table = codes()
            self.codeptr = self.table.ctypes.data
            self.tie = get("frozen")["tie"]
        if mode != "suffix":
            self.net = load("late", seed)[0]
            self.layer = self.net.blocks[0]
            self.w = np.array(POOL["heads"][str(seed)], dtype="d")
            self.wp = self.w.ctypes.data
            self.k, self.v = self.net.kv()[0]
            if reuse:
                p = self.proj = FirstProjection(self.net)
                self.h = torch.empty(1, 1, 64)
                self.q = torch.empty(1, 4, 1, 16)
                ten = (
                    p.token,
                    p.position,
                    p.shift,
                    p.invstd,
                    self.net.emb.weight,
                    self.net.pos,
                    self.h,
                    self.q,
                    self.k,
                    self.v,
                )
                assert all(t.is_contiguous() and t.dtype == torch.float32 for t in ten)
                self.struct = (ptr * 10)(*[t.data_ptr() for t in ten])
        self.reset(0)

    def reset(self, seed):
        self.rng = np.random.default_rng(seed)
        self.total = 0
        self.work = 0
        self.start = 0

    def begin(self, length):
        if length <= 0 or length > W:
            raise ValueError("invalid quota window")
        self.left = length
        self.credits = length // 10

    def route(self, code):
        if self.mode == "suffix":
            return False
        if self.mode == "always":
            return True
        if self.mode == "random":
            ask = self.rng.random() * self.left < self.credits
        else:
            ask = code == 1 or (code == 2 and self.rng.random() < self.tie)
            if self.mode == "threshold":
                return ask
        use = self.credits > 0 and (self.credits == self.left or ask)
        self.left -= 1
        self.credits -= int(use)
        return use

    def hidden(self, w, xp, pos):
        layer = self.layer
        if self.reuse:
            lib.project(self.struct, xp, self.start, pos)
            q = self.q
            h = self.h
        else:
            # At the first query after a gap compute all missing local projections as one batch.
            a = (
                self.net.emb(w[:, self.start : pos + 1])
                + self.net.pos[self.start : pos + 1]
            )
            q, k, v = (
                layer.qkv(layer.ln(a))
                .view(1, -1, 3, 4, 16)
                .permute(2, 0, 3, 1, 4)
                .unbind(0)
            )
            self.k[:, :, self.start : pos + 1].copy_(k)
            self.v[:, :, self.start : pos + 1].copy_(v)
            h = a[:, -1:]
            q = q[:, :, -1:]
        att = F.scaled_dot_product_attention(
            q, self.k[:, :, : pos + 1], self.v[:, :, : pos + 1]
        )
        h = h + layer.proj(att.reshape(1, 1, 64))
        return self.net.norm(h + layer.ff(h))

    def step(self, w, pos):
        # Input is validated at the stream boundary, shape (1,n), 1<=n<=64, CPU int64.
        if pos == 0:
            self.start = 0
        xp = w.data_ptr()
        code = lib.prefix(
            self.idx.p, xp, pos + 1, self.codeptr, INV, self.rawp, self.bufp, self.stp
        )
        use = self.route(code)
        if use:
            hidden = self.hidden(w, xp, pos)
            logits = F.linear(hidden, self.net.emb.weight).view(-1)
            lib.fuse_readout(logits.data_ptr(), self.rawp, self.stp, self.wp)
            self.total += 1
            self.work += pos + 1 - self.start
            self.start = pos + 1
        else:
            logits = self.buf
        p = logits.softmax(0)
        return p, p.argmax().item(), use


@torch.inference_mode()
def predict(prompt, mode="threshold", seed=8101, reuse=False):
    enc = tok()
    a = enc.encode(prompt.encode("utf8"))[-64:]
    if not len(a):
        raise ValueError("empty prompt")
    w = torch.from_numpy(np.ascontiguousarray(a)).view(1, -1)
    s = Stream(Index(), mode, seed, reuse)
    s.begin(W)
    for i in range(len(a)):
        p, _, use = s.step(w, i)
    vals, ix = p.topk(5)
    print("hybrid" if use else "suffix")
    for j, v in zip(ix, vals):
        print(f"{v:.6f}   {enc.vocab[int(j)]!r}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("prompt")
    parser.add_argument(
        "--mode",
        choices=["threshold", "selective", "always", "suffix", "random"],
        default="threshold",
    )
    parser.add_argument("--seed", type=int, choices=SEEDS, default=8101)
    parser.add_argument("--reuse", action="store_true")
    predict(**vars(parser.parse_args()))
