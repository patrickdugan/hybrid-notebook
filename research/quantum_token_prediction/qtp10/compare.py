"""Compare measurements from independent replays, excluding timing."""

import json
from pathlib import Path

import numpy as np

from common import R
from sources import TEST


def run():
    for name in (
        "dev.json",
        "route.bin",
        "frozen.json",
        "summary.json",
        "dev-docs.json",
        "test-docs.json",
    ):
        assert (R / name).read_bytes() == (Path("results") / name).read_bytes(), name
    for b in TEST:
        name = f"windows-{b}.npz"
        with np.load(R / name) as a, np.load(Path("results") / name) as d:
            assert set(a.files) == set(d.files)
            for k in a.files:
                np.testing.assert_array_equal(a[k], d[k])
    a, d = [
        json.loads((root / "precision.json").read_text())
        for root in [R, Path("results")]
    ]
    assert a["info"] == d["info"] and a["per_seed"] == d["per_seed"]
    print(
        "Frozen threshold, routing, matched draws, window statistics, paired intervals and precision counts agree exactly."
    )


if __name__ == "__main__":
    run()
