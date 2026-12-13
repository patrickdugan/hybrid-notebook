"""Adversarial and positive checks of the fixed-reference claims."""
import copy
from fractions import Fraction as Q
import json
from pathlib import Path
import random
import unittest

import prices
import directions as dr
import frontier
import matrix_audit as audit
import network
import rf
import channel

import numpy as np

ROOT = Path(__file__).resolve().parent


def stress():
    rng = random.Random(3101)
    trials = []
    for r in range(2, 7):
        for _ in range(6):
            k = sorted([rng.randrange(1, 20) for _ in range(r)], reverse=True)
            e = [0]+sorted([rng.randrange(0, 10) for _ in range(r-1)])
            lam = [Q(x, sum(k)) for x in k]
            f = Q(rng.randrange(70, 99), 100)
            d = prices.fixed(lam, e, f)
            assert d["status"] == "bracket" and d["checked"]["gap"] < Q(1, 10**6)
            trials.append(d)
    return trials


def weighted(S, A, B):
    k = len(S)//2
    T = A*S[:k, :k]+B*S[k:, k:]
    return np.trace(T).real+(max(1, 1/(4*A*B))-1)*(np.trace(T).real-np.linalg.eigvalsh(T)[-1])


def monotonicity():
    rng = np.random.default_rng(3018)
    checks = 0
    for k in (1, 2, 4):
        for i in range(16):
            A, B, _ = rf.witness(Q(i, 30))
            A, B = float(A), float(B)
            X = audit.random_matrix(rng, 4*k, 3)
            X /= np.linalg.norm(X)
            W = X@dr.adj(X)
            S = np.einsum('iaja->ij', W.reshape(2*k, 2, 2*k, 2))
            V = weighted(S, A, B)
            c = np.trace(W[1::2, 1::2]).real
            # Keep full off-diagonal blocks and do not commute the instrument
            # with the preferred Bob eigenprojector.
            assert weighted(W, A+.22, B+.22) <= V+.22+.02*c+1.e-11
            J = audit.isometry(rng, k*2, k).reshape(2, k, k)
            ops = [np.kron(np.eye(2), j) for j in J]
            assert sum(weighted(t@S@dr.adj(t), A, B) for t in ops) <= V+1.e-11
            assert sum(weighted(np.outer(y, y.conj()), A, B)
                       for y in X.reshape(2*k, 6).T) <= V+1.e-11
            checks += 1
    return checks


def channel_probe():
    eps = Q(1, 1000)
    _, f = dr.check_channel([1-eps, eps], [np.diag([1, -1])], [True])
    dr.close(f, float((1-2*eps)**2))
    plus = np.array([1., 1.])/np.sqrt(2)
    dr.close(np.vdot(plus, np.diag([1., -1.])@plus), 0)
    return dict(tail=eps, fidelity=(1-2*eps)**2, worst_distance=1)


class Transfer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = prices.certificates()

    def test_hard_independent(self):
        result = audit.hard()
        self.assertEqual(result["dual_checks"], 27)
        self.assertEqual(result["unequal_branch_weights"], 58)

    def test_reference_control(self):
        lam = [Q(3, 4), Q(1, 4)]
        self.assertEqual(frontier.certificate(lam, 1)["b"], Q(5, 8))
        self.assertGreater(lam[0], Q(5, 8))
        self.assertLess(channel_probe()["fidelity"], 1)

    def test_flags_comparison_order(self):
        d = audit.leakage()
        self.assertEqual(d['rejected'], 60)
        self.assertEqual(d['positive_converses'], 3)

    def test_endpoints(self):
        lam = [Q(1, 2), Q(1, 4), Q(1, 8), Q(1, 8), Q(0)]
        self.assertEqual(prices.fixed(lam, [0, 1], "max")["proof"]["cost"], Q(5, 12))
        self.assertEqual(prices.fixed(lam, [0, 1], Q(2, 3))["status"], "infeasible")
        self.assertEqual(prices.fixed(lam, [0, 0, 1], Q(3, 5))["status"], "ground")
        self.assertEqual(prices.fixed(lam, [0, 1, 2, 3], 1)["proof"]["cost"], Q(7, 8))

    def test_all_truncations(self):
        rng = random.Random(3102)
        for r in range(2, 10):
            for _ in range(5):
                k = sorted([rng.randrange(1, 12) for _ in range(r)], reverse=True)
                lam = [Q(i, sum(k)) for i in k]
                for d in range(1, r+1):
                    p = prices.endpoint(lam, [j//2 for j in range(d)])
                    self.assertEqual(sum(p["inclusion"]), d)
                    self.assertEqual(p["peaks"][-1], 1)

    def test_tie(self):
        # 5^2 = 4^2 + 3^2, lambda_1 equals the initial threshold.
        p = [Q(j, 12) for j in (5, 4, 3)]
        t = frontier.certificate(p, 2)
        self.assertEqual(t['ell'], 0)
        self.assertEqual(t['theta2'], p[0]**2)
        self.assertEqual(prices.endpoint(p, [0, 1])["cost"], p[0])

    def test_noncommuting(self):
        self.assertEqual(audit.forward(self.rows), dict(ensembles=7, arbitrary_complex=240))

    def test_brackets(self):
        for d in self.rows:
            v = prices.verify(d["proof"])
            self.assertTrue(Q(0) <= v["gap"] < Q(2, 10**10))
        self.assertEqual(len(stress()), 30)

    def test_bias_and_herald(self):
        d = self.rows[-2]
        self.assertEqual(sum(d["checked"]["failure"]), Q(1, 5))
        self.assertNotEqual(d["checked"]["failure"], [x/5 for x in d["proof"]["lambda"]])
        self.assertEqual(d["proof"]["threshold"]/d["proof"]["success"], Q(7, 8))

    def test_bad_price(self):
        d = copy.deepcopy(self.rows[3]["proof"])
        d["u"][0] = d["abort"] = Q(0)
        with self.assertRaises(AssertionError):
            prices.verify(d)

    def test_bad_ensemble(self):
        d = copy.deepcopy(self.rows[1]["proof"])
        d["branches"][0][2][0] += Q(1, 10**25)
        with self.assertRaises(AssertionError):
            prices.verify(d)

    def test_repeated_label(self):
        d = copy.deepcopy(self.rows[2]["proof"])
        h, I, x = d["branches"][0]
        d["branches"][0] = (h, (I[0],)*len(I), x)
        with self.assertRaises(AssertionError):
            prices.verify(d)

    def test_qubit_forward(self):
        row = self.rows[0]
        f = float(row["proof"]["threshold"])
        v = (1-np.sqrt(1-(f-.625)**2/.1875))/2
        self.assertLessEqual(float(row["checked"]["lower"])-1.e-14, v)
        self.assertLessEqual(v, float(row["checked"]["upper"])+1.e-14)

    def test_qubit_reverse(self):
        self.assertEqual(dr.replay_teleport()["teleport_points"], 30)
        for b in (.4, .25, .1, .025):
            z = b*(1-b)
            P = 1-2*z
            for c in (.01, .1, .2, .3, .5):
                f = P+4*z*np.sqrt(c*(1-c))
                direct = (1-np.sqrt(1-(f-P)**2/z))/2
                self.assertLess(direct, c)
                reverse = (1-np.sqrt(max(0, 1-((f-P)/(2*z))**2)))/2
                self.assertAlmostEqual(reverse, c, places=7)

    def test_preselection(self):
        d = dr.direction_choice()
        self.assertGreater(d["conditional_score_floor"], d["independent_score"])

    def test_feedback(self):
        d = dr.feedback()
        self.assertGreater(d["fidelity_floor"], d["target"])
        self.assertLess(max(d["pre_fidelity_ceiling"], d["with_fee_pre_fidelity_ceiling"]),
                        d["target"])
        self.assertEqual(dr.replay_feedback()["branches"], 5)

    def test_all_posteriors(self):
        ans = rf.receipt()
        self.assertEqual(sum(len(i["bernstein"]) for i in ans["dual"]), 20)
        self.assertLess(ans["primal"]["price_gap"], Q(2, 10**15))
        self.assertEqual(monotonicity(), 48)

    def test_mixed_portfolio(self):
        d = network.receipt()
        self.assertEqual(d["perfect"]["minimum"], Q(59, 30))
        self.assertEqual([len(i["orders"]) for i in d["flat"]], [4, 8])
        self.assertEqual(d["extension"]["ranks"], list(range(2, 7)))

    def test_compiler(self):
        obj = json.loads((ROOT/"CHANNEL.json").read_bytes())
        self.assertEqual(obj["schedules"], 216)
        for row in obj["winners"]:
            x = channel.sweep(row["path"], row["test"])
            rates = channel.RATES[row["tariff"]]
            self.assertEqual(sum(a*b for a, b in zip(x, rates, strict=True)), Q(row["score"]))
        self.assertEqual(obj["examples"]["FFR"]["delivery"][5], "59/30")


if __name__ == "__main__":
    unittest.main()
