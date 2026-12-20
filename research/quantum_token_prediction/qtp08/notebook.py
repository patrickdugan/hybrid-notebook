"""Python wrapper. Requires contiguous int64 IDs, with 512 token alphabet."""

import ctypes as c
from pathlib import Path

import numpy as np

lib = c.CDLL(str(Path(__file__).resolve().with_name("counts.so")))
ptr = c.c_void_p
for name, args, ret in [
    ("make_book", [], ptr),
    ("dispose", [ptr], None),
    ("batch", [ptr, ptr, c.c_int, c.c_int, ptr, ptr, c.c_int], None),
    ("one", [ptr, ptr, c.c_int, ptr, ptr], None),
    ("nrow", [ptr], c.c_size_t),
    ("nedge", [ptr], c.c_size_t),
]:
    fn = getattr(lib, name)
    fn.argtypes = args
    fn.restype = ret


def checked(a):
    a = np.ascontiguousarray(a, dtype="i8")
    if a.ndim != 1 or not len(a) or a.min() < 0 or a.max() >= 512:
        raise ValueError("invalid ids")
    return a


class Book:
    def __init__(self):
        self.p = lib.make_book()

    def __del__(self):
        lib.dispose(self.p)

    def size(self):
        return lib.nrow(self.p), lib.nedge(self.p)

    def scan(self, ids, train=False, T=64):
        a = checked(ids)
        if not isinstance(T, int) or T < 1:
            raise ValueError("invalid block length")
        n = (len(a) - 1) // T * T
        q = np.empty((n, 512), "f")
        ctx = np.empty((n, 3), "f")
        lib.batch(self.p, a.ctypes.data, n, T, q.ctypes.data, ctx.ctypes.data, train)
        return q, ctx

    def query(self, h):
        a = checked(h)
        q = np.empty(512, "f")
        st = np.empty(3, "f")
        lib.one(self.p, a.ctypes.data, len(a), q.ctypes.data, st.ctypes.data)
        return q, st

    def build(self, ids, T=64):
        a = checked(ids)
        if not isinstance(T, int) or T < 1:
            raise ValueError("invalid block length")
        n = (len(a) - 1) // T * T
        lib.build(self.p, a.ctypes.data, n, T)


lib.build.argtypes = [ptr, ptr, c.c_int, c.c_int]
lib.build.restype = None

lib.compile_book.argtypes = [ptr, ptr, c.c_size_t]
lib.compile_book.restype = ptr
lib.free_head.argtypes = [ptr]
lib.free_head.restype = None
lib.fuse.argtypes = [ptr, ptr, c.c_int, ptr, c.c_int]
lib.fuse.restype = c.c_int
lib.hot_size.argtypes = [ptr]
lib.hot_size.restype = c.c_size_t


class Head:
    """Frozen serving table. Do not mutate the underlying book after construction."""

    def __init__(self, book, coef, capacity=4096):
        w = np.ascontiguousarray(coef, dtype="d")
        if w.shape != (5, 2) or capacity < 0:
            raise ValueError("bad head")
        self.book = book
        self.p = lib.compile_book(book.p, w.ctypes.data, capacity)
        self.payload = lib.hot_size(self.p)

    def __del__(self):
        if getattr(self, "p", None):
            lib.free_head(self.p)

    def apply(self, prefix, logits, compiled=True):
        ids = checked(prefix)
        if (
            logits.shape != (512,)
            or logits.dtype != np.float32
            or not logits.flags.c_contiguous
            or not logits.flags.writeable
        ):
            raise ValueError("need a writable contiguous vector of 512 float32 logits")
        return lib.fuse(self.p, ids.ctypes.data, len(ids), logits.ctypes.data, compiled)


for name, args, ret in [
    ("make_gate", [ptr, c.c_double], ptr),
    ("free_gate", [ptr], None),
    ("gate_size", [ptr], c.c_size_t),
    ("try_skip", [ptr, ptr, c.c_int, c.c_double, ptr], c.c_bool),
    ("confidence", [ptr, ptr, c.c_int, c.c_int, ptr], None),
]:
    fn = getattr(lib, name)
    fn.argtypes = args
    fn.restype = ret


class Gate:
    def __init__(self, head, inverse):
        self.head = head
        self.p = lib.make_gate(head.p, inverse)
        self.payload = lib.gate_size(self.p)

    def __del__(self):
        if getattr(self, "p", None):
            lib.free_gate(self.p)

    def confidence(self, blocks):
        a = np.ascontiguousarray(blocks, dtype="i8")
        if a.ndim != 2 or not a.size or a.min() < 0 or a.max() >= 512:
            raise ValueError("bad blocks")
        out = np.empty(a.size, "d")
        lib.confidence(self.p, a.ctypes.data, a.size, a.shape[1], out.ctypes.data)
        return out
