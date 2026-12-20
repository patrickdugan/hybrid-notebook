import json
import unittest
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import torch

from bpe import BOOKS, BPE, raw
from decoder import Stream, remember
from evaluate import analyze
from fit import calibrate
from model import ARMS, OUT, SEEDS, T, V, features, load, split
from notebook import Book, Head
from projection import FastStream, FirstProjection, finish


def oracle(a, t):
    counts = defaultdict(Counter)
    for i in range(len(a) - 1):
        block = a[i - i % t : i + 1]
        hist = [()] + [tuple(block[-j:]) for j in range(1, min(len(block), 5) + 1)]
        base = np.full(V, 0.5)
        for k, v in counts[()].items():
            base[k] += v
        base /= base.sum()
        q = base
        for key in hist[1:]:
            c = counts[key]
            if c:
                m = np.zeros(V)
                for k, v in c.items():
                    m[k] = v
                q = (m + len(c) * q) / (sum(c.values()) + len(c))
        yield 0.98 * q + 0.02 * base
        for key in hist:
            counts[key][a[i + 1]] += 1


class Tests(unittest.TestCase):
    def test_frozen_split_bytes(self):
        enc = BPE(json.loads(Path("merges.json").read_text()))
        with np.load("tokens.npz") as tok:
            for b, parts in raw().items():
                for p, data in zip(("train", "cal", "dev", "test"), parts):
                    ids = tok[b + "_" + p]
                    self.assertEqual(enc.decode(ids), data)
                    x, y = split(b, p)
                    self.assertLess(len(ids) - 1 - x.numel(), T)
                    np.testing.assert_array_equal(x.flatten(), ids[: x.numel()])
                    np.testing.assert_array_equal(y.flatten(), ids[1 : y.numel() + 1])

    def test_chronological_oracle(self):
        ids = np.random.default_rng(16).integers(0, 4, 193)
        q, _ = Book().scan(ids, True, 16)
        np.testing.assert_allclose(np.exp(q), list(oracle(ids, 16)), rtol=2e-6)

    def test_own_and_later_labels_absent(self):
        a = np.arange(129) % 7
        b = a.copy()
        b[47:] = 511
        q, _ = Book().scan(a, True)
        s, _ = Book().scan(b, True)
        np.testing.assert_array_equal(q[:47], s[:47])
        self.assertFalse(np.array_equal(q[47], s[47]))

    def test_bulk_and_static(self):
        b = Book()
        c = Book()
        ids = np.arange(321) % 13
        b.scan(ids, True)
        c.build(ids)
        before = b.size()
        x = ids.copy()
        x[32:64] = 511
        first = b.scan(x)
        for p, q in zip(first, c.scan(x)):
            np.testing.assert_array_equal(p, q)
        self.assertEqual(before, b.size())
        np.testing.assert_array_equal(first[0][64], b.query(ids[64:65])[0])

    def test_compiled_and_miss(self):
        b = Book()
        b.build(np.arange(321) % 11)
        w = np.random.default_rng(64).normal(size=(5, 2))
        for cap in (0, 3, 4096):
            h = Head(b, w, cap)
            for prefix in (
                [511],
                [1],
                [1, 2, 3, 4, 5],
                [0, 4, 5, 6],
                [1, 2, 3, 4, 5, 6, 7],
            ):
                q, st = b.query(prefix)
                a, c = (features(st[None]) @ w)[0]
                z = np.arange(512, dtype="f") / 512
                expected = z * a + q * c
                un = z.copy()
                hi = h.apply(prefix, z)
                h.apply(prefix, un, False)
                np.testing.assert_array_equal(z, un)
                np.testing.assert_allclose(z, expected, atol=5e-6, rtol=2e-6)
                if cap != 3:
                    self.assertEqual(hi, int(bool(cap)))

    def test_invalid_tokens(self):
        for ids in ([], [-1], [512], [[1, 2]]):
            with self.assertRaises(ValueError):
                Book().query(ids)

    @torch.inference_mode()
    def test_stream_and_future(self):
        x = split(BOOKS[0], "test")[0][:1]
        for arm in ("deep", "residual"):
            m, _c = load(arm, 8101)
            kv = m.kv()
            u = m(x)
            v = x.clone()
            v[:, 31:] = 500
            torch.testing.assert_close(u[:, :31], m(v)[:, :31])
            steps = torch.cat([m(x[:, i : i + 1], kv, i) for i in range(T)], dim=1)
            torch.testing.assert_close(steps, u, atol=2e-5, rtol=1e-5)
            reuse = FirstProjection(m)
            torch.testing.assert_close(
                finish(*reuse.all_positions(x), m), u, atol=2e-5, rtol=1e-5
            )

    @torch.inference_mode()
    def test_skip_state(self):
        m, _ = load("residual", 8101)
        a = m.kv()
        b = m.kv()
        for i, id_ in enumerate((16, 4, 46, 91, 5)):
            x = torch.tensor([[id_]])
            y = m(x, a, i)
            if i % 2 == 0:
                remember(m, x, b, i)
            else:
                torch.testing.assert_close(y, m(x, b, i), atol=0, rtol=0)
            for k, v in zip(a[0], b[0]):
                self.assertTrue(torch.equal(k[:, :, : i + 1], v[:, :, : i + 1]))

    @torch.inference_mode()
    def test_fused_step(self):
        data = split(BOOKS[0], "test")[0][:2]
        b = Book()
        b.build(np.r_[data.numpy().ravel(), 3])
        ref = Stream("residual", b)
        opt = FastStream("residual", b)
        gate = Stream("gated", b)
        gate.cut = 0.0
        for block in data:
            w = block.view(1, -1)
            conf = gate.gate.confidence(w.numpy())
            for i in range(T):
                p, _ = ref.step(w, i)
                q, _ = opt.step(w, i)
                torch.testing.assert_close(q, p, rtol=1e-5, atol=5e-6)
                g, _ = gate.step(w, i)
                self.assertAlmostEqual(float(g.max()), conf[i], places=5)

    def test_calibration(self):
        rng = np.random.default_rng(34)
        x = rng.normal(size=(97, 5))
        x[:, 0] = 1.0
        f = rng.normal(size=(97, 2, 8))
        y = rng.integers(0, 8, size=97)
        c, trace = calibrate(x, f, y)
        self.assertLess(trace[-1][1], 1e-6)
        self.assertTrue(np.all(np.diff(np.array(trace)[:, 0]) <= 1e-11))
        w = torch.tensor(c, requires_grad=True)
        z = torch.einsum("nk,nkv->nv", torch.tensor(x) @ w, torch.tensor(f))
        center = torch.zeros_like(w)
        center[0, 0] = 1.0
        loss = (
            torch.nn.functional.cross_entropy(z, torch.tensor(y))
            + 0.0005 * (w - center).square().sum()
        )
        loss.backward()
        self.assertLess(w.grad.abs().max().item(), 1e-6)

    def test_totals_and_pairs(self):
        data = dict(np.load(OUT / "blocks.npz"))
        d = analyze(data, "test", ["residual", "deep"], [("residual", "deep")])
        ref = json.loads((OUT / "summary.json").read_text())["test"]
        for b in BOOKS:
            self.assertEqual(d["books"][b]["tokens"], split(b, "test")[0].numel())
        for k, v in d["pairs"]["residual_vs_deep"].items():
            np.testing.assert_allclose(
                v, ref["pairs"]["residual_vs_deep"][k], atol=1e-11
            )

    def test_paired_step_records(self):
        steps = json.loads((OUT / "steps.json").read_text())
        for arm in ARMS:
            for seed in SEEDS:
                tag = f"{arm}-{seed}"
                meta = json.loads((OUT / (tag + ".json")).read_text())
                self.assertEqual(steps[tag], meta["steps"])
                self.assertEqual(steps[tag] * 1024, meta["positions"])
                self.assertAlmostEqual(
                    meta["cpu_total"],
                    sum(meta[k] for k in ("preparation", "cpu_train", "cpu_cal")),
                )


if __name__ == "__main__":
    unittest.main()
