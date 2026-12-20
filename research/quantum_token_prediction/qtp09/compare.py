import json
from pathlib import Path

import numpy as np

from index9 import NAMES, RES

for b in NAMES:
    f = b + "-blocks.npz"
    with np.load(Path("results") / f) as a, np.load(RES / f) as d:
        assert set(a.files) == set(d.files)
        for k in a.files:
            np.testing.assert_array_equal(a[k], d[k])
for name in ["accuracy", "drift", "supplement", "flips"]:
    f = name + ".json"
    assert json.loads((Path("results") / f).read_text()) == json.loads(
        (RES / f).read_text()
    )
print("All score arrays, paired summaries and logit drift diagnostics agree exactly.")
