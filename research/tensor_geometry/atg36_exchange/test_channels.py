import json
from fractions import Fraction as F
from pathlib import Path
import unittest
import channels


class TestChannels(unittest.TestCase):
    def test_endpoints(self):
        self.assertEqual(channels.min_mean(1,F(3,4)),0)
        self.assertEqual(channels.min_mean(1,0),2)
        self.assertEqual(channels.min_mean(2,F(1,4)),F(44,15))
        self.assertEqual(channels.fidelity_upper(3,[(1,4)],4),F(1,4))
        self.assertEqual(channels.fidelity_upper(3,[(1,1)],64),1)

    def test_invalid(self):
        for branches in [[(1,2),(-1,3),(1,2)],[(F(1,2),1)],[(1,0)]]:
            with self.assertRaises(ValueError):
                channels.fidelity_upper(3,branches)
        with self.assertRaises(ValueError):
            channels.min_mean(1,-1)

    def test_variable(self):
        # Inserting the mean into the exponential would be unsound.
        self.assertGreater(channels.fidelity_upper(4,[(F(1,2),1),(F(1,2),256)]),F(16,256))

    def test_receipt(self):
        expected = json.loads(Path(__file__).with_name('channels.json').read_text())
        self.assertEqual(expected,channels.run())
