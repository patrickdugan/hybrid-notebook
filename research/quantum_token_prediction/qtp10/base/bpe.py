"""Deterministic byte pair training. No pair crosses the pretoken boundaries."""

import itertools
import json
import re
from collections import Counter
from pathlib import Path

import numpy as np

BOOKS = ("austen-sense", "edgeworth-parents")


def parts(data):
    return re.findall(rb" ?[A-Za-z]+| ?[0-9]+| ?[^A-Za-z0-9\s]+|\s", data)


def substitute(s, pair, v):
    it = iter(range(len(s)))
    out = []
    for i in it:
        if s[i] == pair[0] and i + 1 < len(s) and s[i + 1] == pair[1]:
            out.append(v)
            next(it)
        else:
            out.append(s[i])
    return tuple(out)


def fit(corpus):
    freqs = Counter(b for text in corpus for b in parts(text))
    # Work only on distinct chunks, weighted by occurrence.
    words = [(tuple(b), n) for b, n in freqs.items()]
    merges = []
    for v in range(256, 512):
        counts = Counter()
        for s, n in words:
            for key in itertools.pairwise(s):
                counts[key] += n
        top = max(counts.values())
        pair = min(p for p, n in counts.items() if n == top)
        merges.append(pair)
        words = [(substitute(s, pair, v) if pair[0] in s else s, n) for s, n in words]
    return merges


class BPE:
    def __init__(self, merges):
        self.ranks = {tuple(p): i + 256 for i, p in enumerate(merges)}
        self.vocab = [bytes([i]) for i in range(256)]
        for a, b in merges:
            self.vocab.append(self.vocab[a] + self.vocab[b])
        self.cache = {}

    def encode(self, data):
        ids = []
        for chunk in parts(data):
            if chunk not in self.cache:
                s = tuple(chunk)
                while len(s) > 1:
                    v = min(self.ranks.get(p, 512) for p in itertools.pairwise(s))
                    if v == 512:
                        break
                    s = substitute(
                        s,
                        next(
                            p for p in itertools.pairwise(s) if self.ranks.get(p) == v
                        ),
                        v,
                    )
                self.cache[chunk] = s
            ids.extend(self.cache[chunk])
        assert self.decode(ids) == data
        return np.array(ids, dtype=np.int64)

    def decode(self, ids):
        return b"".join(self.vocab[i] for i in ids)


def raw():
    files = {}
    for book in BOOKS:
        data = Path("data/" + book + ".txt").read_bytes()
        cuts = [
            0,
            len(data) * 7 // 10,
            len(data) * 8 // 10,
            len(data) * 9 // 10,
            len(data),
        ]
        files[book] = [data[a:b] for a, b in itertools.pairwise(cuts)]
    return files


if __name__ == "__main__":
    files = raw()
    merges = fit([v[0] for v in files.values()])
    enc = BPE(merges)
    Path("merges.json").write_text(json.dumps(merges) + "\n")
    out = {}
    for book, parts_ in files.items():
        for split, buf in zip(("train", "cal", "dev", "test"), parts_):
            arr = enc.encode(buf)
            print(book, split, len(buf), len(arr))
            out[book + "_" + split] = arr
    np.savez_compressed("tokens.npz", **out)
