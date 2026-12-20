"""Freeze fresh compass continuations without seeing predictor outputs."""

import csv
import sys
from pathlib import Path

import numpy as np

import fixture as f

HERE = Path(__file__).resolve().parent
FILE = HERE / "confirmation.csv"
PANELS = ("A", "B", "C")
ROOTS = 512
SIBLINGS = 2
SEEDS = tuple(range(3001, 3033))


def generate(path):
    old = f.load()
    rng = np.random.default_rng(317007)
    # Only the two old held-out groups are eligible. Never reuse the seventh step.
    sources = old["confirmation"][3] + old["long"][3]
    rng.shuffle(sources)
    seen = {f.state(p) for *_, prefixes in old.values() for p in prefixes}
    with path.open("w", newline="", encoding="ascii") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(["split", "prefix", "x", "y", "u", "v", "target", "gap"])
        for panel in PANELS:
            for _ in range(ROOTS):
                source = sources.pop()
                choices = list(f.ALPHABET.replace(source[6], ""))
                for seventh in rng.choice(choices, SIBLINGS, replace=False):
                    for _ in range(1000):
                        suffix = "".join(rng.choice(list(f.ALPHABET), 3))
                        prefix = source[:6] + seventh + suffix
                        h = f.state(prefix)
                        if h not in seen:
                            break
                    else:
                        raise RuntimeError("Cannot assign a fresh state")
                    seen.add(h)
                    scores = f.scores(h)
                    first, second = sorted(scores, reverse=True)[:2]
                    writer.writerow(
                        [panel, prefix, *h, f.NAMES[scores.index(first)], first - second]
                    )
    assert not sources


def load():
    if f.digest(FILE) != (HERE / "confirmation.sha256").read_text().split()[0]:
        raise ValueError("Confirmation file changed")
    with FILE.open(encoding="ascii") as stream:
        rows = list(csv.DictReader(stream))
    panels = {}
    for name in PANELS:
        group = [r for r in rows if r["split"] == name]
        x = np.array([[int(r[c]) for c in "xyuv"] for r in group]) / f.SCALE
        y = np.array([f.NAMES.index(r["target"]) for r in group])
        panels[name] = x, y, [r["prefix"] for r in group]
    return panels


if __name__ == "__main__":
    generate(Path(sys.argv[1]))
    print(f.digest(Path(sys.argv[1])))
