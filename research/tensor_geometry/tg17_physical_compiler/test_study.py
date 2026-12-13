"""Bounded cross-checks, including negative controls. Run python -m unittest -v."""

import hashlib
import random
import unittest
from fractions import Fraction
from itertools import combinations, pairwise, product

from audit import check_plan, encode, exhaustive, gaussian, route_test
from blocks import pack, solve
from clifford import ROT, E, adjoint, group, internal, mm, one_wire, project, run, synth
from compiler import (
    SPACE,
    Network,
    Price,
    compile_network,
    emitted,
    floors,
    fully_charged,
    local_words,
)
from fixtures import CASES, PHASE, instance
from gauge import GROUP, H, I, L, S, brute, conjugate, cost, cycle_formula, mul
from study import (
    ROOT,
    K,
    bouquet,
    complete,
    experiment,
    graph_receipt,
    incidence,
    render,
)

if not __debug__:
    raise RuntimeError("Run tests with assertions enabled")


class GraphTests(unittest.TestCase):
    def test_pinned_module(self):
        self.assertEqual(
            hashlib.sha256((ROOT / "gauge.py").read_bytes()).hexdigest(),
            "fc344aeeeabbd5cc8b0e06f2b0ce49a45b4ea7412db245ea3b956665860b1b9e",
        )

    def test_weighted_cycles(self):
        rng = random.Random(1701)
        for n in (3, 4, 5):
            for _ in range(3):
                path = [*range(n), 0]
                es = [
                    (a, b, rng.choice(GROUP), rng.randint(1, 7))
                    for a, b in pairwise(path)
                ]
                opt, _, curve, _ = solve(n, es)
                self.assertEqual(opt, cycle_formula(es, path))
                for g in GROUP:
                    self.assertEqual(curve[g], cycle_formula(es, path, g))

    def test_joint_root(self):
        self.assertIn(K, {conjugate(g, H) for g in GROUP})
        self.assertNotEqual(mul(H, K), mul(K, H))
        self.assertEqual(
            sorted(L[c] for c in {conjugate(g, H) for g in GROUP}), [1, 3, 3, 5, 5, 5]
        )
        for name, u, opt in [("parallel", H, 2), ("noncommuting", K, 4)]:
            data = graph_receipt()[name]
            self.assertEqual(
                (data["independent"], data["joint"], data["optimum"]),
                ("2", str(opt), opt),
            )
            self.assertEqual(
                data["fixed_root_in_domain_order"],
                [L[conjugate(g, H)] + L[conjugate(g, u)] for g in GROUP],
            )
        row = graph_receipt()["cross_link"]
        self.assertEqual((row["blocks"], row["joint"], row["optimum"]), (1, "4", 4))

    def test_frustration(self):
        for n, best, bounds in [
            (7, 9, {3: "7", 5: "42/5"}),
            (9, 16, {3: "12", 5: "72/5", 7: "108/7"}),
        ]:
            record = graph_receipt()["K" + str(n)]
            self.assertEqual(record["packing"], bounds)
            self.assertEqual(record["optimum"], best)
            self.assertEqual(brute(n, complete(n), domain=(I, H)), best)
            self.assertEqual(record["charged"], n * (n - 1) // 2)

    def test_block_oracle(self):
        rng = random.Random(1702)
        for n, _ in product(range(2, 8), range(6)):
            pairs = {(rng.randrange(i), i) for i in range(1, n)}
            pairs.update(e for e in combinations(range(n), 2) if rng.randrange(5) == 0)
            ds = (I, H, S)
            es = [
                (i, j, rng.choice(GROUP), rng.randint(1, 4)) for i, j in sorted(pairs)
            ]
            fees = {v: rng.randrange(4) for v in range(n)}
            pins = {n - 1: rng.choice(ds)}
            opt, frames, _, _ = solve(n, es, ds, pins, fees)
            self.assertEqual(opt, brute(n, es, pins, fees, ds))
            self.assertEqual(frames[n - 1], pins[n - 1])
            self.assertEqual(
                solve(n, es, ds, fees=incidence(n, es))[0],
                cost(es, {i: I for i in range(n)}),
            )

    def test_nonroot_articulation(self):
        es = (
            [(0, 1, S, 3)]
            + [(a + 1, b + 1, u, w) for a, b, u, w in bouquet(K)]
            + [(5, 6, H, 2)]
        )
        opt, _, _, stats = solve(7, es, (I, H, S))
        self.assertEqual(stats["blocks"], 4)
        self.assertEqual(opt, brute(7, es, domain=(I, H, S)))

    def test_overlap_capacity(self):
        rng = random.Random(1703)
        for _ in range(12):
            es = [(a, b, rng.choice(GROUP), 1) for a, b, _, _ in complete(4)]
            pieces = [
                (0, [0, 1, 3], Fraction(1, 2)),
                (0, [0, 2, 4], Fraction(1, 2)),
                (0, [1, 2, 5], Fraction(1, 2)),
                (1, [3, 4, 5], Fraction(1, 2)),
            ]
            a, b = pack(4, es, pieces, (I, H, S))
            self.assertLessEqual(a, b)
            self.assertLessEqual(b, brute(4, es, domain=(I, H, S)))
        with self.assertRaises(ValueError):
            pack(4, es, pieces + pieces[:1], (I, H, S))
        with self.assertRaises(ValueError):
            pack(4, es, [(0, [0, 0], 1)])
        with self.assertRaises(ValueError):
            solve(4, es[:1])


class CompilerTests(unittest.TestCase):
    def test_exact_lift(self):
        values = group()[1]
        self.assertEqual(
            (len(one_wire()), len(internal()), len(values)), (192, 4608, 92160)
        )
        self.assertEqual(set(local_words()), set(internal()))
        self.assertEqual(len(set(map(project, values))), 11520)
        self.assertEqual(run(PHASE), E.translate(ROT[1]))
        self.assertEqual(project(run(PHASE)), E)
        self.assertNotEqual(run(PHASE), E)

    def test_potentials(self):
        for rate in (0, 3):
            synth(rate).check()

    def test_independent_gaussian_replay(self):
        book = synth(0)
        for u in group()[1]:
            word = tuple(g for layer in book.layers(u) for g in layer)
            self.assertEqual(encode(gaussian(word)), u)

    def test_covariance(self):
        rng = random.Random(1704)
        a, b = CASES["tradeoff"]
        net = Network(run(a), run(b), internal()[:12])
        expected = compile_network(net, SPACE)
        for _ in range(12):
            other = net.rebase(*(rng.choice(internal()) for _ in range(3)))
            self.assertEqual(net.rows, other.rows)
            self.assertEqual(other.physical, net.physical)
            self.assertEqual(emitted(compile_network(other, SPACE)), emitted(expected))
            self.assertEqual(fully_charged(other), fully_charged(net))
            self.assertEqual(floors(other, SPACE), floors(net, SPACE))
        for _ in range(256):
            u, v = rng.choices(group()[1], k=2)
            self.assertEqual(mm(u, adjoint(u)), E)
            self.assertEqual(
                mm(u, v), run((g for layer in synth(0).layers(u) for g in layer), v)
            )

    def test_bad_ports(self):
        with self.assertRaises(ValueError):
            Network(E, E, (run(("CX01",)),))
        with self.assertRaises(ValueError):
            Network(E, E, (E,), inputs=((run(("H1",)), ()),))
        with self.assertRaises(ValueError):
            Price(-1, 0)

    def test_cartesian_oracle(self):
        for name, modules in CASES.items():
            count, best = exhaustive(instance(name), modules)
            row = experiment(name)
            work, joint = row["min_work"], row["joint"]
            self.assertEqual(count, 1179648)
            self.assertEqual(
                best,
                [
                    (work["work"], work["live_qubit_ticks"] + work["latency"]),
                    (joint["score"], joint["work"]),
                ],
            )

    def test_price_and_barrier(self):
        row = experiment("tradeoff")
        self.assertEqual(row["fully_charged_work"], 11)
        self.assertEqual(sum(map(len, row["fused_word"])), 5)
        keys = ("work", "cx", "live_qubit_ticks", "latency", "joint_score")
        self.assertEqual(
            [tuple(row[p][k] for k in keys) for p in ("fixed", "min_work", "joint")],
            [(11, 2, 34, 21, 66), (7, 4, 39, 24, 70), (9, 2, 29, 19, 57)],
        )
        self.assertEqual(row["joint"]["encode"] + row["joint"]["decode"], 2)
        self.assertEqual(experiment("short")["fully_charged_work"], 3)
        self.assertEqual(experiment("short")["joint"]["work"], 3)
        self.assertEqual(experiment("short")["joint"]["live_qubit_ticks"], 23)

    def test_schmidt_and_ledger(self):
        for name, (a, b) in CASES.items():
            self.assertEqual(encode(gaussian(a + b))[::4], bytes([9, 0, 0, 9]))
            row = experiment(name)
            for key in ("fixed", "min_work", "joint"):
                p = row[key]
                self.assertEqual(p["cut"]["distance_floor"], p["qubit_distance"])
                self.assertEqual(p["cut"]["smaller_side_actual"], "3/2")
                self.assertEqual(
                    p["resident_qubit_ticks"] + p["transit_qubit_ticks"],
                    p["live_qubit_ticks"],
                )
                self.assertLessEqual(row["lower_bounds"]["score"], p["joint_score"])
        with self.assertRaises(AssertionError):
            check_plan({**p, "work": 999}, SPACE, (a, b))

    def test_route_erasure(self):
        row = experiment("tradeoff")
        a, b = CASES["tradeoff"]
        self.assertEqual(row["interference"]["route_minus"], "(2-sqrt(2))/4")
        self.assertEqual(row["controlled"]["score"], 205)
        with self.assertRaises(AssertionError):
            route_test(a + b, emitted(row["joint"]), emitted(row["joint"]))

    def test_receipt(self):
        self.assertEqual(render(), (ROOT / "receipt.json").read_bytes())
