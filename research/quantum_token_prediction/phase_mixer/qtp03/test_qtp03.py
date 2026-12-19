import csv
import json
import tempfile
import unittest
from pathlib import Path

import numpy as np

import fixture as f
import models as m

from . import analyze, panels, train


class FrozenSplits(unittest.TestCase):
    def test_regeneration(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "again.csv"
            panels.generate(path)
            self.assertEqual(f.digest(path), f.digest(panels.FILE))

    def test_disjointness_and_labels(self):
        old = f.load()
        prefixes = [p for *_, ps in old.values() for p in ps]
        eligible = {p[:6] for p in old["confirmation"][3] + old["long"][3]}
        seen7 = {p[:7] for p in prefixes}
        seen_states = {f.state(p) for p in prefixes}
        panels_seen = set()
        for x, y, ps in panels.load().values():
            self.assertEqual(x.shape, (1024, 4))
            roots = [p[:6] for p in ps]
            self.assertEqual(roots[::2], roots[1::2])
            self.assertEqual(len(set(roots)), 512)
            self.assertTrue(panels_seen.isdisjoint(roots))
            panels_seen.update(roots)
            for row, target, prefix in zip(x, y, ps, strict=True):
                self.assertEqual(len(prefix), 10)
                self.assertNotIn(prefix[:7], seen7)
                seen7.add(prefix[:7])
                state = f.state(prefix)
                self.assertNotIn(state, seen_states)
                seen_states.add(state)
                self.assertTrue(np.array_equal(row * f.SCALE, state))
                scores = f.scores(state)
                self.assertEqual(scores.index(max(scores)), target)
        self.assertEqual(eligible, panels_seen)
        self.assertEqual(len(seen_states), 4096 + 3072)
        self.assertEqual(len(set(panels.SEEDS) - set(m.SEEDS)), 32)


class SineHead(unittest.TestCase):
    def test_paired_draws(self):
        for seed in panels.SEEDS:
            a = m.initial("mixer", seed)
            self.assertEqual(len(a), 31)
            np.testing.assert_array_equal(a, m.initial("phase", seed))
            np.testing.assert_array_equal(m.strip(a), m.initial("refit", seed))

    def test_forward_and_gradient(self):
        rng = np.random.default_rng(101)
        x, y = rng.normal(size=(19, 4)), rng.integers(4, size=19)
        w = m.initial("mixer", 103)
        p = train.predict("sine", w, x)
        a = np.column_stack((x, np.ones(len(x)))) @ w[:15].reshape(3, 5).T
        exp = np.exp(np.column_stack((np.sin(a), np.ones(len(x)))) @ w[15:].reshape(4, 4).T)
        np.testing.assert_allclose(p, exp / exp.sum(axis=1)[:, None], rtol=1e-14)
        _, analytic = train.sine_objective(w, x, y)

        def loss(t):
            return m.nll(train.predict("sine", t, x), y) + 0.5 * m.L2 * (t @ t)

        eps = 1.0e-6
        fd = [(loss(w + d) - loss(w - d)) / (2 * eps) for d in eps * np.eye(len(w))]
        np.testing.assert_allclose(fd, analytic, rtol=1e-5, atol=1e-8)


class PairedInference(unittest.TestCase):
    def test_counts_equal_direct_resampling(self):
        rng = np.random.default_rng(16)
        x = rng.integers(2, size=(3, 2, 4, 2, 5))
        seeds = np.array([1, 2, 1])
        roots = np.array([[3, 2, 2, 3], [0, 3, 1, 1]])
        expected = np.stack([x[seeds, i][:, roots[i]].mean(axis=(0, 1, 2)) for i in range(2)])
        sc = np.bincount(seeds, minlength=3)[None]
        rc = np.array([np.bincount(row, minlength=4) for row in roots])[None]
        actual = analyze.cross_means(x.mean(axis=3), sc, rc)
        np.testing.assert_allclose(actual[0], expected)

    def test_identical_heads_have_no_bootstrap_difference(self):
        x = np.random.default_rng(55).integers(2, size=(8, 3, 5, 2, 1))
        b = analyze.bootstrap(np.repeat(x, 2, axis=-1), 207)
        self.assertEqual(b.shape, (207, 3, 2))
        np.testing.assert_array_equal(b[:, :, 0], b[:, :, 1])

    def test_decision_requires_each_panel_and_interval(self):
        positive = np.ones((32, 3)) * 0.01
        self.assertTrue(analyze.compare(positive, positive)["passed"])
        mixed = positive.copy()
        mixed[:, 2] = -0.001
        self.assertFalse(analyze.compare(mixed, mixed)["passed"])
        self.assertFalse(analyze.compare(positive, np.vstack((positive, -positive)))["passed"])


class Receipts(unittest.TestCase):
    def test_saved_results(self):
        path = panels.HERE / "results"
        fits = train.load_fits(path / "fits.jsonl")
        summary = json.loads((path / "summary.json").read_text())
        self.assertEqual(summary["fresh_sha256"], f.digest(panels.FILE))
        self.assertEqual(summary["training_file_sha256"], f.digest())
        fresh = panels.load()
        hits, rows = analyze.evaluate(fits, f.load(), fresh)
        with (path / "hits.csv").open() as stream:
            saved = list(csv.DictReader(stream))
        for row, r in zip(rows, saved, strict=True):
            for key, value in row.items():
                if key == "dev_nll":
                    self.assertAlmostEqual(float(r[key]), value, places=12)
                else:
                    self.assertEqual(r[key], str(value))
        for j, head in enumerate(train.HEADS):
            estimates = summary["heads"][head]
            self.assertAlmostEqual(estimates["accuracy"], hits[..., j].mean())
            self.assertEqual(estimates["dev_seed"], analyze.choose_dev(rows)[head])
            if j:
                diff = hits[..., 0].sum(axis=(1, 2, 3), dtype=int) - hits[..., j].sum(
                    axis=(1, 2, 3), dtype=int
                )
                paired = summary["phase_minus"][head]
                self.assertAlmostEqual(paired["delta"], diff.mean() / 3072)
                self.assertEqual(
                    paired["wins_ties_losses"],
                    [(diff > 0).sum(), (diff == 0).sum(), (diff < 0).sum()],
                )
        expected = all(
            summary["phase_minus"][k]["crossed_ci"][0] > 0
            and all(v["delta"] > 0 for v in summary["phase_minus"][k]["splits"].values())
            for k in ("mixer", "sine", "refit")
        )
        self.assertEqual(summary["replicated"], expected)

    def test_circuit_parity_on_each_seed_and_split(self):
        from qiskit.quantum_info import Statevector

        fits = train.load_fits(panels.HERE / "results" / "fits.jsonl")
        panels_data = panels.load()
        for i, seed in enumerate(panels.SEEDS):
            w = np.array(fits[seed, "phase"]["weights"])
            for x, _, _ in panels_data.values():
                row = x[31 * i]
                ideal = Statevector.from_instruction(m.circuit(w, row)).probabilities()
                pred = train.predict("phase", w, row[None])[0]
                np.testing.assert_allclose(ideal, pred, atol=1e-14, rtol=0)
