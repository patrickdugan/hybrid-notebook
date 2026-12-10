"""Independent controls for the graph witness and measurement conventions."""
import math
import unittest

import numpy as np

from graph_witness import (
    check_correlation, generalized_spectrum, graph_certificate, graph_edges,
    optimal_complete, physical_pair_moments, population_certificate,
    phase_energy_loss, uniform_endpoint_mode,
)


class GraphWitnessTests(unittest.TestCase):
    def test_complete_matches_direct_target_projection(self):
        p = np.array([0.52, 0.27, 0.16, 0.05])
        phases = np.exp(1j * np.array([0.2, 0.9, 2.7, -0.8]))
        c = 0.7 * np.outer(phases, phases.conj()) + 0.3 * np.eye(4)
        rho = np.sqrt(p[:, None] * p[None, :]) * c
        direct = float(np.real(np.sqrt(p) @ rho @ np.sqrt(p)))
        edges, w = optimal_complete(p, 2.75)
        cert = graph_certificate(p, c, edges, w)
        self.assertAlmostEqual(cert['fidelity_lower'], direct, places=12)
        self.assertAlmostEqual(cert['fidelity_upper'], direct, places=12)
        self.assertAlmostEqual(cert['lambda2'], 5.5 / (1 - p @ p), places=12)

    def test_original_anchor_inequality_is_a_star_special_case(self):
        p = np.array([0.61, 0.18, 0.13, 0.08])
        c = np.array([[1, 1j, -1, -1j], [-1j, 1, 1j, -1],
                      [-1, -1j, 1, 1j], [1j, -1, -1j, 1]])
        edges = graph_edges('star', 4)
        cert = graph_certificate(p, c, edges, p[1:])
        s = sum(p[j] * (1 - c[0, j].real) for j in range(1, 4))
        self.assertAlmostEqual(cert['lambda2'], 1)
        self.assertAlmostEqual(cert['lambda_max'], 1 / p[0])
        self.assertAlmostEqual(cert['fidelity_lower'], max(0, 1 - 2 * s))
        self.assertAlmostEqual(cert['fidelity_upper'], 1 - 2 * p[0] * s)

    def test_disconnected_graph_loses_unmeasured_relative_phase(self):
        p = np.ones(4) / 4
        c = np.outer([1, 1, -1, -1], [1, 1, -1, -1])
        cert = graph_certificate(p, c, [(0, 1), (2, 3)], [0.5, 0.5])
        self.assertEqual(cert['energy'], 0)
        self.assertEqual(cert['fidelity'], 0)
        self.assertEqual(cert['fidelity_lower'], 0)
        self.assertEqual(cert['fidelity_upper'], 1)
        self.assertFalse(cert['connected'])

    def test_population_extension_handles_off_support_coherences(self):
        rng = np.random.default_rng(7251)
        n = 5
        a = rng.normal(size=(n + 2, n + 2)) + 1j * rng.normal(size=(n + 2, n + 2))
        rho = a @ a.conj().T
        rho /= np.trace(rho)
        target = np.array([0.4, 0.23, 0.17, 0.13, 0.07])
        survival = float(np.trace(rho[:n, :n]).real)
        q = np.diag(rho[:n, :n]).real / survival
        c = rho[:n, :n] / (survival * np.sqrt(q[:, None] * q[None, :]))
        r = np.sqrt(target * q)
        r /= r.sum()
        edges, w = optimal_complete(r)
        cert = population_certificate(target, q, survival, c, edges, w)
        psi = np.r_[np.sqrt(target), [0, 0]]
        direct = float(np.real(psi @ rho @ psi))
        self.assertGreater(np.linalg.norm(rho[:n, n:]), 0)
        self.assertAlmostEqual(cert['fidelity_lower'], direct, places=12)
        self.assertAlmostEqual(cert['fidelity_upper'], direct, places=12)

    def test_collapsed_population_and_full_leakage(self):
        target = np.array([0.7, 0.2, 0.1])
        q = [0, 1, 0]
        cert = population_certificate(target, q, 0.75, np.ones((1, 1)), [], [])
        self.assertAlmostEqual(cert['fidelity'], 0.15)
        self.assertEqual(cert['fidelity_lower'], cert['fidelity_upper'])
        cert = population_certificate(target, q, 0, np.ones((1, 1)), [], [])
        self.assertEqual(cert['fidelity'], 0)

    def test_physical_importance_variance_matches_projector_enumeration(self):
        p = np.array([0.6, 0.29, 0.11])
        z = np.exp(1j * np.array([0.0, 0.7, 1.9]))
        c = 0.83 * np.outer(z, z.conj()) + 0.17 * np.eye(3)
        rho = np.sqrt(p[:, None] * p[None, :]) * c
        edges = graph_edges('complete', 3)
        w = np.array([0.5, 0.3, 0.2])
        result = physical_pair_moments(p, c, edges, w)
        amplitude = result['range_amplitude']
        mean_y, second_y = 0.0, 0.0
        for (i, j), prob in zip(edges, result['edge_probabilities']):
            observable = np.zeros((3, 3))
            observable[i, j] = observable[j, i] = 1
            eig, vecs = np.linalg.eigh(observable)
            outcome_probs = np.diag(vecs.conj().T @ rho @ vecs).real
            mean_y += prob * float(np.dot(amplitude * eig, outcome_probs))
            second_y += prob * float(np.dot((amplitude * eig) ** 2, outcome_probs))
        self.assertAlmostEqual(result['energy_mean'], 1 - mean_y, places=13)
        self.assertAlmostEqual(result['single_shot_variance'], second_y - mean_y ** 2, places=13)

    def test_nearly_constant_phase_attains_gap_to_second_order(self):
        n = 16
        p = np.ones(n) / n
        edges = graph_edges('ring', n)
        w = np.ones(n) / n
        theta = 1e-3 * np.sin(2 * math.pi * np.arange(n) / n)
        c = np.exp(1j * (theta[:, None] - theta[None, :]))
        cert = graph_certificate(p, c, edges, w)
        known = 2 - 2 * math.cos(2 * math.pi / n)
        self.assertAlmostEqual(cert['lambda2'], known, places=13)
        self.assertLess(abs((2 * cert['energy'] / (1 - cert['fidelity'])) / known - 1), 1e-6)

    def test_degenerate_star_gap_has_a_fixed_analytic_phase_fixture(self):
        # The rank-four star has a two-dimensional gap eigenspace. A LAPACK
        # basis vector gives a kernel-dependent fourth-order phase correction.
        v, eigenvalue = uniform_endpoint_mode('star', 4, 'gap')
        np.testing.assert_array_equal(v, [0, 1, -1, 0])
        amplitude = 1e-3
        edges = graph_edges('star', 4)
        energy, loss = phase_energy_loss(np.ones(4) / 4, amplitude * v, edges, np.ones(3) / 3)
        ratio = 2 * energy / loss
        # For these fixed phases the exact ratio is 16/[3(3+cos(t))].
        expected = 16 / (3 * (3 + math.cos(amplitude)))
        self.assertAlmostEqual(ratio, expected, places=14)
        self.assertAlmostEqual(eigenvalue, 4 / 3)

    def test_phase_losses_survive_below_cosine_resolution(self):
        v, eigenvalue = uniform_endpoint_mode('star', 4, 'gap')
        amplitude = 1e-12
        self.assertEqual(1 - math.cos(amplitude), 0)
        energy, loss = phase_energy_loss(np.ones(4) / 4, amplitude * v,
                                        graph_edges('star', 4), np.ones(3) / 3)
        self.assertGreater(energy, 0)
        self.assertGreater(loss, 0)
        self.assertAlmostEqual(2 * energy / loss, eigenvalue, places=14)

    def test_invalid_correlation_and_weights_fail(self):
        p = [0.5, 0.5]
        for c in (np.array([[1, 2], [2, 1]]), np.array([[1, 1j], [1j, 1]]),
                  np.array([[1, 0], [0, 0.9]])):
            with self.assertRaises(ValueError):
                check_correlation(c, 2)
        with self.assertRaises(ValueError):
            graph_certificate(p, np.eye(2), [(0, 1)], [-1])
        with self.assertRaises(ValueError):
            graph_certificate([1, 0], np.eye(2), [(0, 1)], [1])
        with self.assertRaises(ValueError):
            graph_certificate(p, np.eye(2), [(0, 1), (1, 0)], [0.5, 0.5])

    def test_ill_resolved_positive_gap_fails_explicitly(self):
        with self.assertRaises(FloatingPointError):
            graph_certificate(np.ones(4) / 4, np.eye(4),
                              [(0, 1), (1, 2), (2, 3)], [0.5, 1e-300, 0.5])


if __name__ == '__main__':
    unittest.main()
