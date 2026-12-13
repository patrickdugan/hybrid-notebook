"""One deterministic CPU entry point for TGB-18. No service clients."""

import argparse
import csv
import io
import json
from functools import cache
from pathlib import Path

import economics
import emit18
import junctions
import pareto
import parity
import scaling

ROOT = Path(__file__).resolve().parent


def encode(data):
    return (json.dumps(data, sort_keys=True, indent=2) + "\n").encode()


@cache
def run():
    labels = pareto.labels()
    small = {}
    for name in pareto.CASES:
        row = pareto.experiment(name)
        count, oracle = pareto.cartesian(pareto.instance(name))
        assert oracle == [r["cost"] for r in row["shared"]]
        row["label_pairs_before_link"] = count
        small[name] = row
    exact = {
        "cost_order": pareto.NAMES,
        "matrices": len(labels),
        "labels": sum(map(len, labels.values())),
        "cases": small,
        "graphs": junctions.study(),
        "heldout": scaling.study(),
        "parity": {"".join(map(str, k)): v for k, v in parity.library().items()},
        "parity_states": len(parity.graph()),
        "qpu_seconds": 0,
    }
    big = economics.study()
    big["adder_replay"] = emit18.adder_certificates()
    big["wire_replay"] = emit18.wire_receipt()
    tally = big["wire_replay"]["optimized"]["counts"]
    ledger_row = big["architectures"]["transcript"]["fez"]["optimized"]
    assert tally["CX"] == ledger_row["local_cx"]
    assert tally["M"] == ledger_row["measure"] and tally["Reset"] == ledger_row["reset"]
    assert sum(tally.values()) - tally["M"] - tally["Reset"] == sum(
        ledger_row["vector"][i] for i in (0, 2)
    )
    return exact, big


def ledger(data):
    stream = io.StringIO()
    cs = csv.writer(stream, lineterminator="\n")
    cs.writerow(
        [
            "fixture",
            "architecture",
            "strategy",
            *economics.NAMES,
            "score",
            "adjacent_cx",
            "reserved",
            "measure",
            "reset",
            "Bell_measure",
            "Bell_reset",
            "link_bits",
        ]
    )
    for name, rows in data["architectures"].items():
        for arch, row in rows.items():
            for strategy in ["conventional", "gate", "optimized"]:
                r = row[strategy]
                cs.writerow(
                    [
                        name,
                        arch,
                        strategy,
                        *r["vector"],
                        r["base_score"],
                        r["local_cx"],
                        r["reserved"],
                        r["measure"],
                        r["reset"],
                        r["link_measures"],
                        r["link_resets"],
                        r["link_classical_bits"],
                    ]
                )
    return stream.getvalue().encode()


def sweep(data):
    stream = io.StringIO()
    cs = csv.writer(stream, lineterminator="\n")
    cs.writerow(
        [
            "fixture",
            "architecture",
            *("price_" + k for k in economics.NAMES),
            "fixed_score",
            "gate_score",
            "reoptimized_score",
            "frozen_base_score",
        ]
    )
    for name, rows in data["architectures"].items():
        for arch, row in rows.items():
            if "grid" not in row:
                continue
            for p, cost in zip(data["prices"], row["grid"], strict=True):
                f, g, h = [
                    economics.dot(row[k]["vector"], p)
                    for k in ("conventional", "gate", "optimized")
                ]
                assert cost <= min(f, g, h)
                cs.writerow([name, arch, *p, f, g, cost, h])
    return stream.getvalue().encode()


def files():
    exact, big = run()
    return {
        "exact.json": encode(exact),
        "physical.json": encode(big),
        "ledger.csv": ledger(big),
        "prices.csv": sweep(big),
        **{"offline/" + k: v.encode() for k, v in emit18.hardware().items()},
    }


def compare(write=False):
    for name, content in files().items():
        path = ROOT / "results" / name
        if write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
        elif path.read_bytes() != content:
            raise ValueError(name + " differs")
    print(
        "Wrote receipts"
        if write
        else "PASS regenerated CPU receipts and offline circuits"
    )


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run with assertions enabled")
    ap = argparse.ArgumentParser()
    opt = ap.add_mutually_exclusive_group(required=True)
    opt.add_argument("--verify", action="store_true")
    opt.add_argument("--write", action="store_true")
    compare(ap.parse_args().write)
