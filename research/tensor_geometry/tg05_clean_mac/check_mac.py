"""Independent integer references and native boundary replays for clean_mac."""
from collections import Counter
from itertools import product
import random

from clean_mac import compile_mac
from arithmetic import apply_gates_batch, write_register


def check(op, cases):
    p, c = op.p, op.coefficient
    n = p.bit_length()
    initial, delta = [], []
    for row in cases:
        state = 0
        for reg, value in zip((*op.inputs, op.target), row, strict=True):
            state = write_register(state, reg, value)
        initial.append(state)
        delta.append(row[0] * (row[1] if c is None else c))

    def run(states, gates):
        return apply_gates_batch(states, gates, len(op.labels))

    def same(actual, expected, stage):
        for i, (got, want) in enumerate(zip(actual, expected, strict=True)):
            if got != want:
                residual = [label for j, label in enumerate(op.labels) if (got ^ want) >> j & 1]
                raise AssertionError((p, c, cases[i], stage, got, want, residual))

    k = op.compute_len
    if k:
        # Require every quotient bit and the *entire* product, plus zero pool.
        reduced = [write_register(write_register(s, op.product, d % p), op.quotient, d // p)
                   for s, d in zip(initial, delta)]
        same(run(initial, op.gates[:k]), reduced, "before reuse")
        if op.gates[-k:] != op.gates[:k][::-1]:
            raise AssertionError("Incorrect uncomputation")
    for sign in (1, -1):
        def updated(states):
            return [write_register(s, op.target, (row[-1] + sign*d) % p)
                    for s, row, d in zip(states, cases, delta)]

        if k:
            middle = op.gates[k:-k]
            same(run(reduced, middle if sign == 1 else reversed(middle)),
                 updated(reduced), ("after reuse", sign))
        final = run(initial, op.sequence(sign < 0))
        same(final, updated(initial), ("translation", sign))
        same(run(final, op.sequence(sign > 0)), initial, ("inverse", sign))

    w = len(op.product)
    expected = Counter()
    if c != 0:
        expected.update(CCX=20*(n+1), CX=20*(n+1)+2, X=2*p.bit_count()+1)
    if w:
        h = w - n + 1
        expected.update(CCX=2*w*((10*n if c is None else 2*c.bit_count()) + 14*h),
                        CX=2*((8*w+1)*h + (0 if c is None else 4*w*c.bit_count())),
                        X=4*sum(((1 << w) - (p << j)).bit_count() for j in range(h)))
    scratch = max(3*w-n+3, 2*w+6) if w else (n+5 if c else 0)
    if (op.counts != expected or len(op.scratch) != scratch
            or (n >= 3 and scratch > 5*n+3)):
        raise AssertionError((p, c, op.counts, scratch))
    return {"c": c, "cases": len(cases), "product_bits": w, "scratch": scratch,
            "gates": dict(op.counts), "compute_gates": k}


def verify_arithmetic():
    rows = []
    for p in (3, 5, 7, 11, 19, 31, 61, 127, 251):
        small = p <= 11
        seed = 20261212 + p
        rng = random.Random(seed)

        def sample(arity):
            if small:
                return list(product(range(p), repeat=arity))
            return (list(product((0, 1, p-1), repeat=arity)) +
                    [tuple(rng.randrange(p) for _ in range(arity)) for _ in range(256)])

        mac = check(compile_mac(p), sample(3))
        pairs = sample(2)
        # Exercise every public coefficient, even at the widest sampled modulus.
        scales = [check(compile_mac(p, c), pairs) for c in range(p)]
        rows.append({"p": p, "domain": "exhaustive" if small else "boundary + seeded",
                     "seed": None if small else seed, "mac": mac, "scale": scales,
                     "scope": "n=2 fallback" if p == 3 else "n>=3 theorem"})
    return {"rows": rows, "status": "PASS", "signs": [1, -1],
            "checks": ["preserved operands", "canonical accumulator", "all scratch zero",
                       "inverse in both orders", "residue, quotient and clean reuse pool"],
            "mac_cases_per_sign": sum(r["mac"]["cases"] for r in rows),
            "scale_cases_per_sign": sum(s["cases"] for r in rows for s in r["scale"])}
