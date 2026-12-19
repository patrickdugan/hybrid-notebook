import json
import tempfile
import unittest
from pathlib import Path

import numpy as np
from qiskit.quantum_info import Statevector

import fixture as f
import ideal
import models as m
import probe


class FixtureTests(unittest.TestCase):
    def test_regenerate(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "new.csv"
            f.generate(path)
            self.assertEqual(f.digest(path), f.digest())

    def test_roots_states_and_targets(self):
        roots, states = set(), set()
        data = f.load()
        for name, n, length in f.SPLITS:
            x, y, gap, prefixes = data[name]
            self.assertEqual(x.shape, (n, 4))
            for row, label, delta, prefix in zip(x, y, gap, prefixes):
                self.assertEqual(len(prefix), length)
                roots.add(prefix[:6])
                h = f.state(prefix)
                self.assertTrue(np.array_equal(row * f.SCALE, h))
                states.add(h)
                s = f.scores(h)
                self.assertEqual(label, s.index(max(s)))
                self.assertEqual(delta, max(s) - sorted(s)[-2])
        self.assertEqual((len(roots), len(states)), (4096, 4096))
        self.assertEqual(f.state("ENW"), (0, 1, -48, 32))
        self.assertEqual(f.scores((0, 0, 1, 1)), (1, 1, -1, -1))


class Heads(unittest.TestCase):
    def setUp(self):
        self.x = np.random.default_rng(17).normal(size=(13, 4))
        self.y = np.arange(len(self.x)) % 4

    def test_parameter_counts_and_gradients(self):
        for name, size in m.SIZES.items():
            with self.subTest(name=name):
                w = m.initial(name, 74)
                self.assertEqual(w.shape, (size,))
                p = m.predict(name, w, self.x)
                np.testing.assert_allclose(p.sum(axis=1), 1.0, atol=1.0e-14)
                self.assertTrue((p >= 0).all())
                _, g = m.objective(w, name, self.x, self.y)

                def loss(t, name=name):
                    return m.nll(m.predict(name, t, self.x), self.y) + m.L2 * (t @ t) / 2

                step = 1.0e-6
                fd = [(loss(w + d) - loss(w - d)) / (2 * step) for d in step * np.eye(size)]
                np.testing.assert_allclose(g, fd, rtol=1.0e-5, atol=2.0e-8)

    def test_circuit_against_qiskit(self):
        for name in ("phase", "refit"):
            w = m.initial(name, 23)
            expected = [
                Statevector.from_instruction(m.circuit(w, x)).probabilities() for x in self.x
            ]
            np.testing.assert_allclose(m.predict(name, w, self.x), expected, atol=1.0e-14)

    def test_ablation_is_identity_phase(self):
        w = m.initial("phase", 79)
        ctrl = m.strip(w)
        w[10:20] = w[-1] = 0
        np.testing.assert_allclose(
            m.predict("phase", w, self.x), m.predict("removed", ctrl, self.x), atol=1.0e-14
        )
        self.assertEqual(m.circuit(ctrl, self.x[0]).count_ops(), {"ry": 2, "rx": 2})


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        out = f.HERE / "results"
        cls.weights, cls.result, cls.data = probe.selected(out)
        cls.snapshot = json.loads((out / "probe.json").read_text())

    def test_held_out_circuit_predictions(self):
        x, y = self.data[:2]
        hits = self.result["metrics"]["confirmation"]["hits"]
        for name in ("phase", "refit", "removed"):
            w = self.weights[name]
            probs = np.array(
                [Statevector.from_instruction(m.circuit(w, row)).probabilities() for row in x]
            )
            np.testing.assert_allclose(probs, m.predict(name, w, x), atol=2e-14, rtol=0)
            self.assertEqual((probs.argmax(1) == y).sum(), hits[name])

    def test_disagreement_accounting(self):
        p = np.array([[0.7, 0.2, 0.1, 0], [0.5, 0.3, 0.2, 0], [0.1, 0.4, 0.3, 0.2]])
        q = np.array([[0.1, 0.8, 0.1, 0], [0.3, 0.6, 0.1, 0], [0.6, 0.2, 0.1, 0.1]])
        d = ideal.disagreement(p, q, np.array([0, 1, 2]), np.array([1, 0, 2]))
        self.assertEqual((d["phase_wins"], d["other_wins"], d["both_wrong"]), (1, 1, 1))
        self.assertAlmostEqual(d["phase_margin"], (0.5 - 0.2 - 0.1) / 3)
        self.assertAlmostEqual(d["other_margin"], (-0.7 + 0.3 - 0.5) / 3)
        conf = self.result["metrics"]["confirmation"]
        for k, comp in conf["comparisons"].items():
            d = comp["disagreements"]
            self.assertEqual(d["n"], d["phase_wins"] + d["other_wins"] + d["both_wrong"])
            self.assertEqual(
                d["phase_wins"] - d["other_wins"], conf["hits"]["phase"] - conf["hits"][k]
            )

    def test_contrast_requires_replication(self):
        dev = self.result["metrics"]["dev"]
        conf = self.result["metrics"]["confirmation"]
        trial = {i: {"phase": int(i < 5), "removed": 0, "refit": 0} for i in range(8)}
        self.assertIsNone(ideal.decision(dev, conf, trial)["hardware_trigger"])
        trial[5]["phase"] = 1
        self.assertEqual(ideal.decision(dev, conf, trial)["hardware_trigger"], "removed")
        wrong_sign = {"comparisons": {k: {"delta": -0.01} for k in ideal.CONTROLS}}
        self.assertIsNone(ideal.decision(wrong_sign, conf, trial)["hardware_trigger"])

    def test_offline_compiled_batch(self):
        saved = self.snapshot
        rows = probe.probe_rows(self.weights, self.result, self.data)
        self.assertEqual(len(rows), 36)
        self.assertEqual(saved["planned_shots"], len(rows) * probe.SHOTS)
        for (row, _), entry in zip(rows, saved["circuits"], strict=True):
            self.assertEqual(row["kind"], entry["kind"])
            self.assertEqual(row.get("index"), entry.get("index"))
            p = probe.unpack(entry["ops"], saved["layout"])
            np.testing.assert_allclose(p, row["probabilities"], atol=1e-12, rtol=0)
        estimate = 2 + probe.SHOTS * sum(
            e["schedule_seconds"] + saved["rep_delay_s"] + saved["init_s"]
            for e in saved["circuits"]
        )
        self.assertAlmostEqual(estimate, saved["approximate_one_subjob_s"])
        self.assertFalse(saved["submitted"])
        self.assertFalse(saved["job_ids"])
        self.assertEqual(saved["executed_shots"], 0)

    def test_missing_or_excess_budget_fails_closed(self):
        usage = self.snapshot["usage"]
        self.assertEqual(probe.budget(usage, None), (4, False))
        self.assertEqual(probe.budget(usage, 4.01), (4, False))
        self.assertEqual(probe.budget({}, 1), (0, False))
        plenty = {"usage_remaining_seconds": 90, "usage_limit_reached": False}
        self.assertEqual(probe.budget(plenty, None), (30, False))
        self.assertEqual(probe.budget(plenty, 30.1), (30, False))
        self.assertEqual(probe.budget(plenty, 29), (30, True))


if __name__ == "__main__":
    unittest.main()
