import ctypes as ct
import hashlib
import json
import os
import struct
from pathlib import Path

import numpy as np
from bpe import BPE
from model import SEEDS as SEEDS
from notebook import lib, ptr

S = Path(os.environ.get("S", "scratch"))
S.mkdir(parents=True, exist_ok=True)
R = Path(os.environ.get("R10", "results"))
R.mkdir(parents=True, exist_ok=True)
NAMES = ["entropy", "one_minus_max", "negative_margin", "variation", "js"]
W = 2560
POOL = json.loads(Path("base/results/pooled.json").read_text())
INV = POOL["inverse"]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def dump(name, v, root=R):
    (root / f"{name}.json").write_text(json.dumps(v, indent=2, allow_nan=False) + "\n")


def get(name, root=R):
    return json.loads((root / f"{name}.json").read_text())


def tok():
    return BPE(json.loads(Path("base/merges.json").read_text()))


def fn(name, args, ret=None):
    f = getattr(lib, name)
    f.argtypes = args
    f.restype = ret


fn("rules", [ptr, ct.c_float, ct.c_size_t, ct.c_size_t, ptr])
fn("row_ids", [ptr, ptr, ct.c_int, ptr])
fn("scan_packed", [ptr, ptr, ct.c_int, ptr, ptr])


class Index:
    def __init__(self):
        path = Path("base/index-1.sfx")
        if (
            digest(path)
            != "878fbc1a41254ac837adc1627161582c1d42e6300ebcd8a637190ba62b866f60"
        ):
            raise ValueError("bad index")
        self.a = np.memmap(path, "u1", "r")
        self.p = self.a.ctypes.data
        tag, self.n, edges, cut = struct.unpack_from("<4Q", self.a)
        assert (
            tag == 909512
            and cut == 1
            and self.a.size == 32 + 16 * (self.n + 1) + 4 * edges
        )

    def ids(self, x):
        assert (
            x.dtype == np.int64
            and x.flags.c_contiguous
            and x.ndim == 2
            and x.shape[1] == 64
            and 0 <= x.min()
            and x.max() < 512
        )
        row = np.empty(x.size, dtype="u4")
        lib.row_ids(self.p, x.ctypes.data, x.size, row.ctypes.data)
        return row

    def query(self, x):
        assert (
            x.dtype == np.int64
            and x.flags.c_contiguous
            and x.ndim == 2
            and x.shape[1] == 64
            and 0 <= x.min()
            and x.max() < 512
        )
        q = np.empty((x.size, 512), "f")
        st = np.empty((x.size, 3), "f")
        lib.scan_packed(self.p, x.ctypes.data, len(x), q.ctypes.data, st.ctypes.data)
        return q, st


def data(book):
    ids = np.load(S / (book + ".npy"))
    n = (len(ids) - 1) // 64 * 64
    return ids[:n].reshape(-1, 64), ids[1 : n + 1].reshape(-1, 64)


def windows(n):
    for i in range(0, n, W):
        yield slice(i, min(n, i + W))


def codes():
    v = get("frozen")
    p = R / "route.bin"
    if digest(p) != v["route_sha256"]:
        raise ValueError("invalid frozen route")
    return np.fromfile(p, dtype="u1")
