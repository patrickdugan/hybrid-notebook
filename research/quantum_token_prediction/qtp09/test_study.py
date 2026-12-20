import json
import unittest
from pathlib import Path

import numpy as np
import torch
from bpe import BOOKS
from model import features, load

from analyze import read
from calibrate9 import source
from index9 import CUTS, NAMES, RES, Index, digest, get, path
from serve import Stream
from study import combine, data, tokenizer


class StudyTests(unittest.TestCase):
    def test_separation(self):
        self.assertFalse(set(BOOKS) & set(NAMES))
        with np.load("base/tokens.npz") as f:
            self.assertEqual(
                set(f.files), {b + "_" + p for b in BOOKS for p in ["train", "cal"]}
            )
        self.assertEqual(source()[0].shape, (64, 64))
        self.assertLess(get("calibration")["original_fit_max_diff"], 1e-7)

    def test_targets(self):
        t = tokenizer()
        for b in NAMES:
            x, y = data(b)
            ids = np.r_[x.ravel()[0], y.ravel()]
            np.testing.assert_array_equal(ids[:-1], x.ravel())
            self.assertTrue(
                Path("data/" + b + ".txt").read_bytes().startswith(t.decode(ids))
            )
            self.assertEqual(len(t.decode(y.ravel())), get("inputs")[b]["bytes"])
            self.assertEqual(x.size, get("parity")["exact_logq_and_context_rows"][b])

    def test_packed_structure(self):
        for c in CUTS:
            a = Index(c)
            self.assertFalse(a.a.flags.writeable)
            rows = np.frombuffer(
                a.a,
                dtype=[("key", "<u8"), ("begin", "<u4"), ("n", "<u4")],
                count=a.n + 1,
                offset=32,
            )
            self.assertEqual(rows[0]["key"], 0)
            self.assertEqual(int(rows[-1]["begin"]), a.edges)
            self.assertTrue((rows["key"][1:] > rows["key"][:-1]).all())
            self.assertTrue((rows["begin"][1:] > rows["begin"][:-1]).all())
            if c == 0:
                self.assertEqual(a.n, 1)
            else:
                self.assertTrue((rows["n"][:-1] >= c).all())
            keys = rows["key"][:-1]
            parents = keys[1:] >> 10
            np.testing.assert_array_equal(keys[np.searchsorted(keys, parents)], parents)
            edge = np.frombuffer(a.a, dtype="<u4", offset=32 + 16 * (a.n + 1))
            np.testing.assert_array_equal(
                np.add.reduceat((edge >> 9).astype("i8"), rows["begin"][:-1]),
                rows["n"][:-1],
            )

    def test_no_future_or_mutation(self):
        x = data(NAMES[0])[0][:2]
        other = x.copy()
        other[:, 20:] = 511
        for c in CUTS:
            idx = Index(c)
            q, st = idx.query(x)
            q2, st2 = idx.query(other)
            keep = np.arange(len(q)) % 64 < 20
            np.testing.assert_array_equal(q[keep], q2[keep])
            np.testing.assert_array_equal(st[keep], st2[keep])
            np.testing.assert_allclose(np.exp(q).sum(1), 1, atol=2e-6)
            self.assertFalse((st[::64, 0] > 1).any())
            self.assertEqual(digest(path(c)), get("sizes")[str(c)]["sha256"])

    @torch.inference_mode()
    def test_timed_paths(self):
        a = data(NAMES[4])[0][:1]
        x = torch.from_numpy(a)
        model, _ = load("late", 8101)
        z = model(x).view(-1, 512)
        pool = json.loads(Path("base/results/pooled.json").read_text())
        for c in CUTS:
            idx = Index(c)
            raw, st = idx.query(a)
            q = torch.from_numpy(raw)
            for kind in ["scalar", "suffix", "hybrid"]:
                stream = Stream(kind, idx)
                got = torch.stack([stream.step(x, i)[0].clone() for i in range(64)])
                if kind == "hybrid":
                    ref = combine(z, q, st, np.array(pool["heads"]["8101"]))
                elif kind == "scalar":
                    ref = q * pool["inverse"]
                else:
                    ref = (
                        q
                        * torch.as_tensor(
                            (
                                features(st)
                                @ np.array(get("calibration")["table"][str(c)]["coef"])
                            ).astype("f")
                        )[:, None]
                    )
                torch.testing.assert_close(got, ref, rtol=1e-5, atol=3e-5)

    def test_saved_sums(self):
        out = get("accuracy")
        for b in NAMES:
            scores, denom = read(b)
            self.assertEqual(denom[:, 1].sum(), get("inputs")[b]["scored"])
            self.assertEqual(denom[:, 0].sum(), get("inputs")[b]["bytes"])
            with np.load(RES / (b + "-blocks.npz")) as z:
                y = z["suffix-1"].sum(0) / denom.sum(0)
                np.testing.assert_allclose(y, out["books"][b]["avg"]["suffix-1"])
        self.assertEqual(
            sum(v["scored"] * 3 for v in get("inputs").values()),
            get("drift")["all"]["n"],
        )

    def test_timings(self):
        for trial in (0, 1, 2):
            d = get("timing-" + str(trial))
            with np.load(RES / f"times-{trial}.npz") as z:
                for k, row in zip(z["names"], z["us"]):
                    self.assertAlmostEqual(
                        row.mean() + z["encode"].mean(), d["cases"][k]["end"]["mean"]
                    )
                self.assertEqual(z["us"].shape[-1], 64)


if __name__ == "__main__":
    unittest.main()
