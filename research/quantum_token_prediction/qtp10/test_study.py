import unittest
from pathlib import Path

import numpy as np
import torch
from model import features

from common import INV, NAMES, POOL, SEEDS, Index, R, W, codes, get, lib, tok, windows
from precision import Reader, exact
from select_gate import budget, raw_mask, rule
from sources import DEV, TEST
from streaming import Stream


class Checks(unittest.TestCase):
    def test_inputs(self):
        self.assertFalse(set(DEV) & set(TEST))
        self.assertEqual(
            len({v["author"] for v in get("sources", Path(".")).values()}), 10
        )
        self.assertEqual(
            len({v["raw_sha256"] for v in get("sources", Path(".")).values()}), 10
        )
        self.assertFalse(Index().a.flags.writeable)

    def test_quota_online(self):
        rng = np.random.default_rng(43190)
        for n in (3, 10, 64, 2560, 5952):
            for p in (0, 0.03, 0.1, 0.32, 1.0):
                raw = rng.random(n) < p
                actual = np.zeros(n, bool)
                for sl in windows(n):
                    left = sl.stop - sl.start
                    k = left // 10
                    for i in range(sl.start, sl.stop):
                        use = k and (k == left or raw[i])
                        actual[i] = bool(use)
                        k -= int(use)
                        left -= 1
                    self.assertEqual(k, 0)
                np.testing.assert_array_equal(actual, budget(raw))

    def test_development_compile(self):
        idx = Index()
        f = get("frozen")
        gate = codes()
        for start in (0, 735, 11920, 472080, idx.n - 128):
            a = np.empty((128, 5), "d")
            lib.rules(idx.p, INV, start, start + 128, a.ctypes.data)
            row = np.arange(start, start + 128)
            np.testing.assert_array_equal(
                (gate[row // 4] >> ((row % 4) * 2)) & 3,
                rule(a[:, NAMES.index(f["name"])], f["cut"]),
            )

    def test_prior_only(self):
        a = np.arange(64, dtype="i8")[None, :] % 11
        b = a.copy()
        b[:, 23:] = 503
        idx = Index()
        q, st = idx.query(a)
        self.assertLess(np.max(abs(np.exp(q).sum(1) - 1)), 2e-6)
        np.testing.assert_array_equal(q[:23], idx.query(b)[0][:23])
        np.testing.assert_array_equal(idx.ids(a)[:23], idx.ids(b)[:23])

    @torch.inference_mode()
    def test_lazy_cache_and_mask(self):
        idx = Index()
        b = TEST[1]
        x = tok().encode(Path("inputs/" + b + ".txt").read_bytes())[:W].reshape(-1, 64)
        rows = idx.ids(x)
        table = codes()
        code = (table[rows // 4] >> ((rows % 4) * 2)) & 3
        mask = budget(raw_mask(code, get("frozen")["tie"], b))
        q, st = idx.query(x)
        ab = torch.tensor((features(st) @ np.array(POOL["heads"]["8101"])).astype("f"))
        for fast in (False, True):
            s = Stream(idx, "selective", 8101, fast)
            s.reset(10357 + int(b))
            s.begin(W)
            z = s.net(torch.from_numpy(x)).reshape(-1, 512)
            logits = ab[:, :1] * z + ab[:, 1:] * torch.from_numpy(q)
            logits[~mask] = torch.from_numpy(q)[~mask] * INV
            p = logits.softmax(1)
            actual = []
            for j, w in enumerate(torch.from_numpy(x).view(-1, 1, 64)):
                for pos in range(64):
                    prob, _, used = s.step(w, pos)
                    actual.append(prob)
                    self.assertEqual(used, bool(mask[j * 64 + pos]))
            torch.testing.assert_close(torch.stack(actual), p, atol=6e-6, rtol=2e-5)
            self.assertEqual(s.total, W // 10)
            expected = sum(
                int(np.where(v)[0][-1]) + 1 for v in mask.reshape(-1, 64) if v.any()
            )
            self.assertEqual(expected, s.work)

    def test_per_window_random(self):
        for b in TEST:
            with np.load(R / f"windows-{b}.npz") as a:
                t = a["totals"]
                frac = a["calls"] / a["counts"][:, 1]
                np.testing.assert_array_equal(a["calls"], a["counts"][:, 1] // 10)
                np.testing.assert_allclose(
                    t[:, :, 3],
                    t[:, :, 0] + (t[:, :, 1] - t[:, :, 0]) * frac[:, None, None],
                )
                self.assertEqual(a["draws"].shape, (64, 3, 2))
                np.testing.assert_allclose(
                    t[:, :, 4].sum(0) / a["counts"].sum(0), a["draws"].mean(0)
                )

    def test_precise_tie_and_fuel(self):
        r = Reader(np.zeros((512, 64), "f"))
        x = np.ones((1, 64), "f")
        q = np.zeros((1, 512), "f")
        ab = np.ones((1, 2), "f")
        for f in [1, 2]:
            self.assertEqual(r.decide(x, q, ab, f)[0], -1)
        self.assertEqual(r.decide(x, q, ab, 3)[0], 0)
        q[0, 1] = 1.0e-11
        self.assertEqual(r.decide(x, q, ab, 3)[0], 1)
        q[0, 0] = np.nan
        with self.assertRaises(ValueError):
            r.decide(x, q, ab)

    def test_precise_exact_oracle(self):
        rng = np.random.default_rng(1097)
        w = (rng.uniform(-1, 1, size=(512, 64))).astype("f")
        x = rng.uniform(-2, 2, size=(4, 64)).astype("f")
        q = rng.uniform(-18, 0, size=(4, 512)).astype("f")
        ab = rng.uniform(-1, 1, size=(4, 2)).astype("f")
        ref = [exact(w, *v) for v in zip(x, q, ab)]
        np.testing.assert_array_equal(Reader(w).decide(x, q, ab), ref)

    def test_precision_summary(self):
        d = get("precision")
        self.assertEqual(d["info"]["total"], get("summary")["calls"] * len(SEEDS))
        self.assertEqual(d["info"]["adaptive_mismatches"], 0)


if __name__ == "__main__":
    unittest.main()
