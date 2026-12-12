"""Independent exact-phase and complex-unitary checks of the new lowering."""
from collections import Counter
from itertools import permutations
from pathlib import Path
import sys
import unittest

import numpy as np

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "tg08_fourier_sampler"))
from gates import schedule, toffoli
sys.path.insert(0, str(ROOT))
from lowering import lower3, phase_certificate, toffoli3


def embedded_matrix(gate, width):
    """Construct a gate's complete matrix without the production simulator."""
    name, *wires = gate
    dimension = 1 << width
    result = np.zeros((dimension, dimension), dtype=complex)
    if name in ("CX", "CCX"):
        controls, target = wires[:-1], wires[-1]
        for column in range(dimension):
            row = column ^ ((1 << target) if all(column >> c & 1 for c in controls) else 0)
            result[row, column] = 1
        return result
    if name == "H":
        single = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)
    elif name in ("T", "Tdg"):
        single = np.diag([1, np.exp((1 if name == "T" else -1) * 1j*np.pi/4)])
    elif name == "X":
        single = np.array([[0, 1], [1, 0]], dtype=complex)
    elif name == "Z":
        single = np.diag([1, -1])
    else:
        raise ValueError(name)
    wire, = wires
    for column in range(dimension):
        bit = column >> wire & 1
        for output in (0, 1):
            row = (column & ~(1 << wire)) | output << wire
            result[row, column] = single[output, bit]
    return result


def unitary(sequence, width):
    result = np.eye(1 << width, dtype=complex)
    for gate in sequence:
        result = embedded_matrix(gate, width) @ result
    return result


class LoweringTests(unittest.TestCase):
    def test_integer_phase_certificate(self):
        certificate = phase_certificate()
        self.assertTrue(certificate["exact"])
        self.assertEqual(certificate["basis_phases"], [0]*7 + [4])
        self.assertEqual(certificate["clean_ancillas"], 0)

    def test_complete_unitary_all_port_permutations(self):
        for ports in permutations(range(3)):
            with self.subTest(ports=ports):
                observed = unitary(toffoli3(*ports), 3)
                expected = embedded_matrix(("CCX", *ports), 3)
                # Direct matrix equality checks all columns and global phase.
                np.testing.assert_allclose(observed, expected, rtol=0, atol=8e-16)

    def test_composed_native_stream_and_spectator(self):
        native = (("H", 3), ("CCX", 3, 0, 2), ("CX", 2, 1),
                  ("CCX", 1, 2, 0), ("Z", 3), ("CCX", 0, 3, 1))
        np.testing.assert_allclose(unitary(tuple(lower3(native)), 4),
                                   unitary(native, 4), rtol=0, atol=2e-15)

    def test_resource_tradeoff(self):
        candidate = schedule(toffoli3(0, 1, 2), 3)
        baseline = schedule(toffoli(0, 1, 2), 3)
        self.assertEqual(candidate.counts,
                         Counter({"H": 2, "CX": 7, "T": 4, "Tdg": 3}))
        self.assertEqual((candidate.depth, candidate.t_depth), (10, 3))
        self.assertEqual((baseline.depth, baseline.t_depth), (11, 4))
        self.assertEqual(candidate.counts["T"] + candidate.counts["Tdg"],
                         baseline.counts["T"] + baseline.counts["Tdg"])

    def test_physical_port_remapping_and_passthrough(self):
        mapped = toffoli3(19, 4, 25)
        mapping = {0: 19, 1: 4, 2: 25}
        self.assertEqual(mapped, tuple((op, *(mapping[w] for w in ws))
                                     for op, *ws in toffoli3(0, 1, 2)))
        remaining = (("H", 6), ("M", 8), ("Reset", 8), ("Tdg", 10))
        self.assertEqual(tuple(lower3(remaining)), remaining)
        with self.assertRaises(ValueError):
            toffoli3(1, 1, 2)


if __name__ == "__main__":
    unittest.main()
