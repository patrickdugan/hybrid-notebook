"""QTP-09 build and immutable index access. The source counts never see a confirmation text."""

import ctypes as ct
import hashlib
import json
import os
import struct
import time
from pathlib import Path

import numpy as np
from bpe import BOOKS
from notebook import Book, lib, ptr

CACHE = Path(os.environ.get("S", "scratch"))
CACHE.mkdir(parents=True, exist_ok=True)
RES = Path(os.environ.get("R9", "results"))
RES.mkdir(parents=True, exist_ok=True)
CUTS = (0, 256, 64, 16, 8, 4, 2, 1)
NAMES = (
    "austen-persuasion",
    "blake-poems",
    "bryant-stories",
    "burgess-busterbrown",
    "carroll-alice",
    "chesterton-thursday",
)


def dump(name, v):
    (RES / (name + ".json")).write_text(json.dumps(v, indent=2, allow_nan=False) + "\n")


def get(name):
    return json.loads((RES / (name + ".json")).read_text())


def rss():
    return int(Path("/proc/self/statm").read_text().split()[1]) * os.sysconf(
        "SC_PAGE_SIZE"
    )


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def path(c):
    return CACHE / f"index-{c}.sfx"


for name, args, ret in [
    ("pack", [ptr, ct.c_uint, ct.c_char_p], ct.c_int),
    ("scan_packed", [ptr, ptr, ct.c_int, ptr, ptr], None),
    ("fused", [ptr, ct.c_bool, ptr, ct.c_int, ptr, ptr, ct.c_bool], None),
]:
    f = getattr(lib, name)
    f.argtypes = args
    f.restype = ret


def build_reference():
    with np.load("base/tokens.npz") as tok:
        tr = [tok[b + "_train"] for b in BOOKS]
    before = rss()
    start = time.process_time()
    book = Book()
    for ids in tr:
        book.build(ids)
    elapsed = time.process_time() - start
    return book, dict(cpu=elapsed, rss_delta=rss() - before, index=book.size())


class Index:
    def __init__(self, cut, verify=True):
        self.cut = cut
        p = path(cut)
        if verify and digest(p) != get("sizes")[str(cut)]["sha256"]:
            raise ValueError("index digest mismatch")
        self.a = np.memmap(p, mode="r", dtype="u1")
        magic, self.n, self.edges, c = struct.unpack_from("<4Q", self.a)
        if (
            magic != 909512
            or c != cut
            or len(self.a) != 32 + 16 * (self.n + 1) + 4 * self.edges
        ):
            raise ValueError("bad packed index")
        self.p = self.a.ctypes.data

    def query(self, x):
        a = np.ascontiguousarray(x, dtype="i8")
        assert a.ndim == 2 and a.shape[1] == 64 and a.min() >= 0 and a.max() < 512
        q = np.empty((a.size, 512), "f")
        st = np.empty((a.size, 3), "f")
        lib.scan_packed(self.p, a.ctypes.data, len(a), q.ctypes.data, st.ctypes.data)
        return q, st

    def resident(self):
        _ = int(self.a[::4096].sum())
        active = False
        for line in Path("/proc/self/smaps").read_text().splitlines():
            if line.endswith(str(path(self.cut).resolve())):
                active = True
            if active and line.startswith("Rss:"):
                return int(line.split()[1]) * 1024
        raise RuntimeError("mapped pages missing")


def build():
    ref, cost = build_reference()
    sizes = {"original": cost}
    for c in CUTS:
        p = path(c)
        t = time.process_time()
        assert lib.pack(ref.p, c, os.fsencode(p)) == 0
        cpu = time.process_time() - t
        idx = Index(c, False)
        sizes[c] = dict(
            rows=idx.n,
            edges=idx.edges,
            bytes=p.stat().st_size,
            resident=idx.resident(),
            pack_cpu=cpu,
            sha256=digest(p),
        )
        del idx
    print(cost)
    for c in CUTS:
        print(c, sizes[c]["rows"], sizes[c]["bytes"], sizes[c]["resident"])
    dump("sizes", sizes)


if __name__ == "__main__":
    build()
