"""Exploratory exact first-block factorization. Works with learned additive positions."""

import time

import torch
from torch.nn import functional as fn

from decoder import Stream
from model import ARMS, D
from notebook import lib


class FirstProjection:
    def __init__(self, m):
        self.m = m
        layer = m.blocks[0]
        ln, proj = layer.ln, layer.qkv

        def centered(x):
            return x - x.mean(dim=-1, keepdim=True)

        def project(x):
            return fn.linear(centered(x) * ln.weight, proj.weight)

        tok, pos = m.emb.weight, m.pos
        self.token = project(tok)
        self.position = project(pos)
        self.shift = proj(ln.bias)

        # Compute in tiles to bound temporary storage for the T x V scalar array.
        def inv(p):
            z = p[:, None, :] + tok[None, :, :]
            return torch.rsqrt(torch.var(z, dim=-1, correction=0) + ln.eps)

        self.invstd = torch.cat([inv(p) for p in pos.split(4)])
        self.payload = sum(
            x.numel() * x.element_size()
            for x in (self.token, self.position, self.shift, self.invstd)
        )

    def at(self, idx, pos):
        h = self.m.emb.weight[idx] + self.m.pos[pos]
        qkv = torch.addcmul(
            self.shift, self.token[idx] + self.position[pos], self.invstd[pos, idx]
        )
        return h.view(1, 1, D), qkv

    def all_positions(self, ids):
        h = self.m.emb(ids) + self.m.pos
        r = torch.arange(ids.size(1))
        u = self.token[ids] + self.position
        qkv = torch.addcmul(self.shift, u, self.invstd[r, ids].unsqueeze(-1))
        return h, qkv


def finish(h, qkv, net, kv=None, pos=0):
    # Same algebra after QKV generation for both manual timings.
    layer = net.blocks[0]
    b, t, _ = h.shape
    q, k, v = qkv.view(b, t, 3, 4, D // 4).permute(2, 0, 3, 1, 4).unbind(0)
    if kv is not None:
        keys, vals = kv[0]
        keys[:, :, pos : pos + 1].copy_(k)
        vals[:, :, pos : pos + 1].copy_(v)
        k, v = keys[:, :, : pos + 1], vals[:, :, : pos + 1]
    z = fn.scaled_dot_product_attention(q, k, v, is_causal=kv is None)
    h = h + layer.proj(z.transpose(1, 2).reshape(b, t, D))
    h = h + layer.ff(h)
    for j in range(1, len(net.blocks)):
        h = net.blocks[j](h, None if kv is None else kv[j], pos)
    return fn.linear(net.norm(h), net.emb.weight)


class FastStream(Stream):
    def __init__(self, arm, book=None, seed=8101, mode="reuse"):
        if arm not in ARMS + ("pooled",):
            raise ValueError("expected a calibrated Transformer")
        super().__init__(arm, book, seed)
        self.mode = mode
        start = time.perf_counter()
        if mode == "reuse":
            self.first = FirstProjection(self.net)
        self.setup = time.perf_counter() - start

    def step(self, block, pos):
        if self.mode == "reuse":
            h, u = self.first.at(block[0, pos].item(), pos)
        else:
            net = self.net
            layer = net.blocks[0]
            h = net.emb(block[:, pos : pos + 1]) + net.pos[pos : pos + 1]
            u = layer.qkv(layer.ln(h))
        z = finish(h, u, self.net, self.kv, pos).view(-1)
        if self.head:
            lib.fuse(self.head.p, block.data_ptr(), pos + 1, z.data_ptr(), True)
        else:
            z.mul_(self.scale)
        prob = fn.softmax(z, dim=0)
        return prob, prob.argmax().item()
