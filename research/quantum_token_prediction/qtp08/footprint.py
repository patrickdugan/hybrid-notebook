"""Independent setup costs. RSS deltas measured with both book tables resident."""

import json
import os
import time
from pathlib import Path

import numpy as np

from bpe import BOOKS, BPE, fit, raw
from notebook import Book, Gate, Head

out = Path(os.getenv("OUT", "results"))


def rss():
    return int(Path("/proc/self/statm").read_text().split()[1]) * os.sysconf(
        "SC_PAGE_SIZE"
    )


if __name__ == "__main__":
    objs = []
    data = {}
    with np.load("tokens.npz") as tok:
        ids = {b: tok[b + "_train"] for b in BOOKS}
    w = json.loads((out / "residual-8101.json").read_text())["coef"]
    inv = json.loads((out / "gate.json").read_text())["selection"]["inverse"]
    data["initial_rss"] = rss()
    for b in BOOKS:
        info = data[b] = {}
        start = rss()
        index = Book()
        index.build(ids[b])
        info["index"] = rss() - start
        start = rss()
        head = Head(index, w)
        info["compiled"] = rss() - start
        start = rss()
        gate = Gate(head, inv)
        info["gate"] = rss() - start
        objs.append((index, head, gate))
    texts = raw()
    start = time.process_time()
    merges = fit([v[0] for v in texts.values()])
    data["vocab_cpu"] = time.process_time() - start
    assert json.dumps(merges) == Path("merges.json").read_text().strip()
    enc = BPE(merges)
    with np.load("tokens.npz") as tok:
        for part in ("train", "cal", "dev", "test"):
            t = time.process_time()
            tokens = [
                enc.encode(texts[b][("train", "cal", "dev", "test").index(part)])
                for b in BOOKS
            ]
            data[part + "_encode_cpu"] = time.process_time() - t
            for b, a in zip(BOOKS, tokens):
                np.testing.assert_array_equal(a, tok[b + "_" + part])
    (out / "footprint.json").write_text(json.dumps(data, indent=2))
    print(data)
