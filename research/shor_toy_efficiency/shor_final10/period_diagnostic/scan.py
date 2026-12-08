"""Exploratory period-template scan of the frozen 32-bin hardware histogram.
No provider access. This analysis does not replace the registered gate.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
COUNT_BLOB = "c324d37d9c15954ee7e96caa9c91d16b7373d04f"
Q = 32
PERIODS = np.arange(2, Q)
TARGET = 5
DRAWS = 8192
SEED = 26061208
TOL = 1e-10


def ck(ok, msg):
    if not ok:
        raise ValueError(msg)


def read_counts():
    raw = (HERE.parent / "hardware_execution" / "counts.json").read_bytes()
    blob = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
    ck(blob == COUNT_BLOB, "frozen counts identity")
    data = json.loads(raw)
    ck(set(data) == {"selected", "selected_readout_zero", "selected_readout_one"}, "roster")
    for counts in data.values():
        ck(all(len(k) == 5 and set(k) <= {"0", "1"} and type(v) is int and v >= 0
               for k, v in counts.items()) and sum(counts.values()) == 1024, "counts")
    return np.array([data["selected"].get(f"{y:05b}", 0) for y in range(Q)])


def templates():
    # Equal-weight input, group x by residue mod r, square the Fourier
    # amplitude of each residue group and add probabilities. Every r gets
    # exactly the same construction and same mixture fit.
    x = np.arange(Q)
    return np.array([
        np.sum(np.abs(np.fft.fft(np.equal.outer(x % r, np.arange(r)), axis=0))**2,
               axis=1) / Q**2
        for r in PERIODS
    ])


def backgrounds(counts, bits):
    # Conditional on nonzero support, independent-bit exponential family.
    # Iterative proportional fitting matches the five observed marginals.
    m = counts @ bits / counts.sum(axis=1)[:, None]
    p = np.ones_like(counts, dtype=float) / counts.shape[1]
    for _ in range(15):
        for k, x in enumerate(bits.T):
            cur = p @ x
            v = m[:, k]
            ck(np.all((cur > 0) & (cur < 1) & (v > 0) & (v < 1)), "degenerate marginals")
            p *= np.where(x[None, :] > 0, (v / cur)[:, None], ((1-v)/(1-cur))[:, None])
    ck(np.max(np.abs(p @ bits - m)) <= 1e-9, "bit background did not converge")
    return p


def fits(counts, t, p):
    # One shared nonnegative mixture coefficient per candidate. The bit
    # background is fit under the null and then held fixed under alternatives.
    # Concavity gives a unique optimal value unless the template equals p.
    s = t[None, :, :] / p[:, None, :] - 1
    w = counts[:, None, :]
    lo = np.zeros(s.shape[:2])
    hi = np.ones_like(lo)
    for _ in range(28):
        a = (lo + hi)/2
        d = np.sum(w*s/(1+a[:, :, None]*s), axis=-1)
        lo = np.where(d > 0, a, lo)
        hi = np.where(d <= 0, a, hi)
    a = (lo+hi)/2
    ll = 2*np.sum(w*np.log1p(a[:, :, None]*s), axis=-1)
    return a, np.maximum(0, ll)


def analyze(c, t, mode):
    ix = np.arange(Q) if mode == "all_uniform" else np.arange(1, Q)
    co = c[ix]
    n = int(co.sum())
    t = t[:, ix]
    t = t / t.sum(axis=1, keepdims=True)
    bits = ((ix[:, None] >> np.arange(5)) & 1).astype(float)
    bit = mode == "nonzero_bit"
    b = backgrounds(co[None, :], bits) if bit else np.ones((1, len(ix)))/len(ix)
    a, lr = fits(co[None, :], t, b)
    a, lr = a[0], lr[0]
    target = int(np.where(PERIODS == TARGET)[0][0])
    observed = lr[target]
    maximum = lr.max()
    rng = np.random.default_rng(SEED)
    fixed_hits = scan_hits = any_at_target_hits = 0
    for _ in range(0, DRAWS, 128):
        cs = rng.multinomial(n, b[0], size=128)
        bs = backgrounds(cs, bits) if bit else np.broadcast_to(b, (len(cs), len(ix)))
        _, l = fits(cs, t, bs)
        fixed_hits += int(np.sum(l[:, target] >= observed-TOL))
        scan_hits += int(np.sum(l.max(axis=1) >= maximum-TOL))
        any_at_target_hits += int(np.sum(l.max(axis=1) >= observed-TOL))
    rank = int(1+np.sum(lr > observed+TOL))
    # Stable, explicit tie policy. Rankings are descriptive.
    order = sorted(range(len(PERIODS)), key=lambda k: (-round(float(lr[k]), 10), int(PERIODS[k])))
    rows = [{"period": int(PERIODS[k]), "alpha": float(a[k]), "lr": float(lr[k])} for k in order]
    summary = {
        "mode": mode, "n": n, "target_rank": rank, "best_period": rows[0]["period"],
        "target_alpha": float(a[target]), "target_lr": float(observed), "max_lr": float(maximum),
        "draws": DRAWS, "fixed_hits": fixed_hits, "scan_hits": scan_hits,
        "any_at_target_hits": any_at_target_hits,
        "fixed_tail": (fixed_hits+1)/(DRAWS+1), "scan_tail": (scan_hits+1)/(DRAWS+1),
        "any_at_target_tail": (any_at_target_hits+1)/(DRAWS+1),
    }
    return {"summary": summary, "rankings": rows, "background": b[0].tolist()}


def run():
    c = read_counts()
    t = templates()
    ck(np.max(np.abs(t.sum(axis=1)-1)) <= 1e-12, "template normalization")
    ck(abs(t[3, [6,7,13,19,25,26]].sum()-0.6849552150719301) < 1e-12, "ideal reference")
    u = np.ones((1, Q))/Q
    _, l = fits(u*1024, t, u)
    ck(np.max(l) < 1e-8, "uniform negative control")
    _, l = fits(t[3:4]*1024, t, u)
    ck(int(PERIODS[np.argmax(l[0])]) == TARGET, "ideal positive control")
    cases = [analyze(c, t, mode) for mode in
             ("all_uniform", "nonzero_uniform", "nonzero_bit")]
    return {
        "schema": "shor-final10-exploratory-period-v1",
        "source_counts_blob": COUNT_BLOB, "seed": SEED,
        "periods": PERIODS.tolist(), "target_period": TARGET,
        "zero_count": int(c[0]), "all_counts": c.tolist(),
        "checks": 4, "cases": cases,
        "registered_gate_changed": False, "new_qpu_seconds": 0,
    }


def verify(result, expected):
    ck(result["source_counts_blob"] == expected["source_counts_blob"] and
       result["checks"] == expected["checks"] and
       result["zero_count"] == expected["zero_count"], "summary identity")
    ck(len(result["cases"]) == len(expected["cases"]), "case roster")
    for row, want in zip(result["cases"], expected["cases"], strict=True):
        got = row["summary"]
        ck(set(got) == set(want), "fields")
        for key, value in want.items():
            if type(value) is float:
                ck(abs(got[key]-value) < 1e-8, f"{got['mode']} {key}")
            else:
                ck(got[key] == value, f"{got['mode']} {key}")
    ck(not result["registered_gate_changed"] and result["new_qpu_seconds"] == 0, "scope")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--verify", action="store_true")
    args = p.parse_args()
    result = run()
    if args.verify:
        verify(result, json.loads((HERE/"expected.json").read_text()))
    args.out.write_text(json.dumps(result, indent=2, allow_nan=False)+"\n")
    print(json.dumps({"checks": result["checks"], "cases": [c["summary"] for c in result["cases"]]}))
