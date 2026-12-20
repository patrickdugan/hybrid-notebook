import json
import os
import time
from pathlib import Path

import numpy as np

from bpe import BOOKS
from notebook import Book

cache = Path(os.getenv("CACHE", "cache"))
cache.mkdir(exist_ok=True)
if __name__ == "__main__":
    tokens = np.load("tokens.npz")
    stats = {}
    for name in BOOKS:
        frozen = Book()
        t = time.process_time()
        frozen.build(tokens[name + "_train"])
        stats[name + "_build"] = time.process_time() - t
        b = Book()
        for part in ["train", "cal", "dev", "test"]:
            tag = name + "_" + part
            ids = tokens[tag]
            t = time.process_time()
            q, st = b.scan(ids, part == "train")
            elapsed = time.process_time() - t
            assert np.max(np.abs(np.exp(q).sum(1) - 1)) < 2e-6
            if part != "train":
                for i in range(0, len(q), 127):
                    p, s = b.query(ids[i - i % 64 : i + 1])
                    np.testing.assert_array_equal(q[i], p)
                    np.testing.assert_array_equal(
                        q[i], frozen.query(ids[i - i % 64 : i + 1])[0]
                    )
                    np.testing.assert_array_equal(st[i], s)
            stats[tag] = {"n": len(q), "cpu": elapsed, "index": b.size()}
            np.save(cache / (tag + "-q.npy"), q)
            np.save(cache / (tag + "-st.npy"), st)
            print(tag, stats[tag], flush=True)
            del q
    (cache / "prep.json").write_text(json.dumps(stats, indent=2))
