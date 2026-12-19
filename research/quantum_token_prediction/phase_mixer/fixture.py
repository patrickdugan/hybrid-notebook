"""Frozen compass continuations. Only the state crosses into a predictor."""
import csv
import hashlib
import itertools
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
FIXTURE = HERE / "compass.csv"
NAMES = ("east", "north", "south", "west")  # index = 2*q1 + q0
STEPS = ((1, 0), (0, 1), (0, -1), (-1, 0))
ALPHABET = "ENSW"
SPLITS = (("train", 2048, 10), ("dev", 512, 10), ("confirmation", 1024, 10),
          ("long", 512, 14))
SCALE = np.array([4., 4., 128., 128.])


def state(prefix):
    x = y = u = v = 0
    for token in prefix:
        dx, dy = STEPS[ALPHABET.index(token)]
        x, y = x + dx, y + dy
        u, v = int(u / 2) + 64 * dx, int(v / 2) + 64 * dy
    return x, y, u, v


def scores(h):
    x, y, u, v = h
    r2 = x * x + y * y
    a, b = u - r2 * x, v - r2 * y
    return a, b, -b, -a


def generate(path):
    rng = np.random.default_rng(20122026)
    roots = list(itertools.product(ALPHABET, repeat=6))
    rng.shuffle(roots)
    seen = set()
    with path.open("w", newline="", encoding="ascii") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["split", "prefix", "x", "y", "u", "v", "target", "gap"])
        for split, n, length in SPLITS:
            for _ in range(n):
                root = "".join(roots.pop())
                for _ in range(1000):
                    prefix = root + "".join(rng.choice(list(ALPHABET), length - 6))
                    h = state(prefix)
                    if h not in seen:
                        break
                else:
                    raise RuntimeError("Cannot assign distinct state")
                seen.add(h)
                s = scores(h)
                top, second = sorted(s, reverse=True)[:2]
                writer.writerow([split, prefix, *h, NAMES[np.argmax(s)], top - second])
    assert not roots


def digest(path=FIXTURE):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load():
    if digest() != (HERE / "compass.sha256").read_text().split()[0]:
        raise ValueError("Frozen fixture changed")
    with FIXTURE.open(encoding="ascii") as f:
        rows = list(csv.DictReader(f))
    data = {}
    for split, n, _ in SPLITS:
        group = [r for r in rows if r["split"] == split]
        assert len(group) == n
        prefixes = [r["prefix"] for r in group]
        x = np.array([[int(r[k]) for k in "xyuv"] for r in group]) / SCALE
        data[split] = (x, np.array([NAMES.index(r["target"]) for r in group]),
                       np.array([int(r["gap"]) for r in group]), prefixes)
    return data


if __name__ == "__main__":
    import sys
    generate(Path(sys.argv[1]))  # regenerate into a separate file for comparison
    print(digest(Path(sys.argv[1])))
