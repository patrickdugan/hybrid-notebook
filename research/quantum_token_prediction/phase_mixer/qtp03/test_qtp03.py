import tempfile
import unittest
from pathlib import Path

import numpy as np

import fixture as f
import models as m
from . import panels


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
