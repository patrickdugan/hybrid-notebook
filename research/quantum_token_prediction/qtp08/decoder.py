"""Batch-one streaming inference. All paths emit the full normalized distribution."""

import json
from pathlib import Path

import numpy as np
import torch
from torch.nn import functional as fn

from bpe import BOOKS, BPE
from model import ARMS, OUT, SEEDS, D, T, V, load, prior
from notebook import Book, Gate, Head, lib


def remember(m, x, kv, pos):
    """Only the current embedding and position enter layer one's K,V."""
    layer = m.blocks[0]
    h = m.emb(x) + m.pos[pos : pos + 1]
    _q, k, v = (
        layer.qkv(layer.ln(h)).view(1, 1, 3, 4, D // 4).permute(2, 0, 3, 1, 4).unbind(0)
    )
    kv[0][0][:, :, pos : pos + 1].copy_(k)
    kv[0][1][:, :, pos : pos + 1].copy_(v)


def training_index(book):
    b = Book()
    with np.load("tokens.npz") as z:
        for name in BOOKS if book == "pooled" else (book,):
            b.build(z[name + "_train"])
    return b


class Stream:
    def __init__(self, arm, book=None, seed=8101):
        self.arm = arm
        self.book = book
        self.buf = torch.empty(V)
        self.bufptr = self.buf.data_ptr()
        self.stat = torch.empty(3)
        self.head = self.gate = None
        self.compiled = arm != "uncached"
        if arm in ("table", "gated"):
            selection = json.loads((OUT / "gate.json").read_text())["selection"]
            self.inverse = selection["inverse"]
            if arm == "table":
                return
        model = "residual" if arm in ("uncached", "gated") else arm
        if arm == "pooled":
            model = "late"
        self.net, c = load(model, seed)
        if arm == "pooled":
            c = np.asarray(
                json.loads((OUT / "pooled.json").read_text())["heads"][str(seed)]
            )
        self.kv = self.net.kv()
        if prior(model):
            self.head = Head(book, c)
            if arm == "gated":
                self.gate = Gate(self.head, self.inverse)
                self.cut = selection[str(seed)]["cutoff"]
        else:
            self.scale = c.item()

    def step(self, block, pos):
        # Caller supplies contiguous CPU int64 (1,T) tensor and no gradients.
        if self.arm == "table":
            lib.one(
                self.book.p,
                block.data_ptr(),
                pos + 1,
                self.bufptr,
                self.stat.data_ptr(),
            )
            z = self.buf.mul_(self.inverse)
        else:
            x = block[:, pos : pos + 1]
            if self.gate and lib.try_skip(
                self.gate.p, block.data_ptr(), pos + 1, self.cut, self.bufptr
            ):
                remember(self.net, x, self.kv, pos)
                z = self.buf
            else:
                z = self.net(x, self.kv, pos).view(-1)
                if self.head:
                    lib.fuse(
                        self.head.p,
                        block.data_ptr(),
                        pos + 1,
                        z.data_ptr(),
                        self.compiled,
                    )
                else:
                    z.mul_(self.scale)
        prob = fn.softmax(z, dim=0)
        return prob, prob.argmax().item()


@torch.inference_mode()
def predict(prompt, arm="residual", book=BOOKS[0], seed=8101, k=5, reuse=False):
    enc = BPE(json.loads(Path("merges.json").read_text()))
    ids = enc.encode(prompt.encode())[-T:]
    if not len(ids):
        raise ValueError("prompt must contain at least one token")
    stream_type = Stream
    if reuse:
        from projection import FastStream

        stream_type = FastStream
    if arm == "pooled":
        book = "pooled"
    stream = stream_type(
        arm, training_index(book) if arm not in ("deep", "small") else None, seed
    )
    block = torch.from_numpy(np.ascontiguousarray(ids)).view(1, -1)
    for i in range(len(ids)):
        p, _top = stream.step(block, i)
    prob, idx = p.topk(k)
    return [(enc.vocab[i], round(float(v), 7)) for i, v in zip(idx, prob)]


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("prompt")
    parser.add_argument("--book", choices=BOOKS, default=BOOKS[0])
    parser.add_argument(
        "--arm",
        choices=ARMS + ("pooled", "table", "gated", "uncached"),
        default="residual",
    )
    parser.add_argument("--seed", choices=SEEDS, type=int, default=8101)
    parser.add_argument(
        "--reuse",
        action="store_true",
        help="Cache first-layer projections (deep, small, late, pooled, residual).",
    )
    args = parser.parse_args()
    if args.reuse and args.arm not in ARMS + ("pooled",):
        parser.error("--reuse requires a calibrated Transformer")
    for token, p in predict(**vars(args)):
        print(f"{p:9.6f}   {token!r}")
