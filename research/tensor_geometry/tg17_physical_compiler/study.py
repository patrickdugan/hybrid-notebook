"""Deterministic, CPU-only TGB-17 certificates. Python 3.11+, standard library."""

import argparse
import json
from fractions import Fraction
from functools import cache
from itertools import combinations
from math import ceil
from pathlib import Path

from audit import check_controlled, check_plan
from blocks import clique_packing, pack, solve
from clifford import group, internal, one_wire, project, run, synth
from compiler import (
    FLIGHT,
    SPACE,
    WORK,
    coherent_pair,
    compile_network,
    conventional,
    floors,
    fully_charged,
)
from fixtures import CASES, PHASE, instance
from gauge import GROUP, H, I, S, cost, inv, mul

ROOT = Path(__file__).resolve().parent
K = mul(inv(S), mul(H, S))


def bouquet(other):
    return [
        (0, 1, I, 1),
        (1, 2, I, 1),
        (2, 0, H, 1),
        (0, 3, I, 1),
        (3, 4, I, 1),
        (4, 0, other, 1),
    ]


def complete(n):
    return [(a, b, H, 1) for a, b in combinations(range(n), 2)]


def incidence(n, edges):
    return {v: sum(w for a, b, _, w in edges if v in (a, b)) for v in range(n)}


def graph_case(n, edges, domain, pieces):
    opt, frames, curve, stats = solve(n, edges, domain)
    charged = solve(n, edges, domain, fees=incidence(n, edges))[0]
    base = cost(edges, {j: I for j in range(n)})
    assert charged == base
    scalar, joint = pack(n, edges, pieces, domain)
    assert scalar <= joint <= opt
    return dict(
        original=base,
        independent=str(scalar),
        joint=str(joint),
        optimum=opt,
        fixed_root_in_domain_order=list(curve.values()),
        frames=[frames[i] for i in range(n)],
        charged=charged,
        **stats,
    )


@cache
def graph_receipt():
    pieces = [(0, [0, 1, 2], 1), (0, [3, 4, 5], 1)]
    result = {
        name: graph_case(5, bouquet(u), GROUP, pieces)
        for name, u in [("parallel", H), ("noncommuting", K)]
    }
    # The extra edge joins triangle interiors, so this is no longer a bouquet.
    cross = bouquet(K) + [(1, 3, H, 1)]
    result["cross_link"] = graph_case(5, cross, GROUP, pieces)
    for n in (7, 9):
        edges = complete(n)
        opt, frames, _, stats = solve(n, edges, (I, H), {0: I})
        lower = {k: clique_packing(n, k) for k in range(3, n, 2)}
        charged = solve(n, edges, (I, H), {0: I}, incidence(n, edges))[0]
        assert charged == len(edges) and max(map(ceil, lower.values())) <= opt
        result["K" + str(n)] = dict(
            original=len(edges),
            charged=charged,
            optimum=opt,
            frames=[frames[i] for i in range(n)],
            packing={k: str(x) for k, x in lower.items()},
            **stats,
        )
    return result


def cut(plan):
    # Unit speed, positions 0 and 3. Wires in flight count where they are.
    crossing = plan["send_at"] + Fraction(FLIGHT, 2)
    duration = plan["witness_at"] - crossing
    assert duration >= 0 and plan["qubit_distance"] == FLIGHT
    return {
        "rank": 2,
        "top_one": "1/2",
        "hard_width": 1,
        "expected_width": "1",
        "distance_floor": FLIGHT,
        "transit_floor": FLIGHT,
        "midcut_crossing": str(crossing),
        "smaller_side_floor": str(duration),
        "smaller_side_actual": str(duration),
    }


@cache
def experiment(name):
    net = instance(name)
    a, b = CASES[name]
    baseline = compile_network(conventional(net), SPACE)
    work = compile_network(net, WORK)
    timed = compile_network(net, SPACE)
    charged = fully_charged(net)
    assert charged == compile_network(conventional(net), WORK)["work"]
    for p, price in [(baseline, SPACE), (work, WORK), (timed, SPACE)]:
        check_plan(p, price, (a, b))
        p["cut"] = cut(p)
        p["joint_score"] = p["work"] + p["live_qubit_ticks"] + p["latency"]
    assert timed["joint_score"] <= min(baseline["joint_score"], work["joint_score"])
    result = {
        "modules": [a, b],
        "fixed": baseline,
        "min_work": work,
        "joint": timed,
        "fully_charged_work": charged,
        "lower_bounds": floors(net, SPACE),
        "frame_triples": len(net.inputs) * len(net.middle) * len(net.outputs),
        "fused_word": synth(0).layers(run(a + b)),
    }
    if name == "tradeoff":
        other = compile_network(instance(name, True), SPACE)
        check_plan(other, SPACE, (a, b + PHASE))
        result["phase_arm"] = other
        result["controlled"] = coherent_pair(timed, other)
        result["interference"] = check_controlled(result["controlled"], a + b)
    return result


def receipt():
    values = group()[1]
    return {
        "qpu_seconds": 0,
        "group": {
            "single": len(one_wire()),
            "local": len(internal()),
            "exact": len(values),
            "projective": len(set(map(project, values))),
        },
        "graphs": graph_receipt(),
        "experiments": {name: experiment(name) for name in CASES},
    }


def render():
    return (json.dumps(receipt(), sort_keys=True, indent=2) + "\n").encode("ascii")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run with assertions enabled")
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    path = ROOT / "receipt.json"
    data = render()
    if args.write:
        path.write_bytes(data)
        print("Wrote", path.name)
    elif data != path.read_bytes():
        raise SystemExit("Receipt mismatch")
    else:
        print("PASS deterministic receipt")
