"""Post-hoc tensor train rounding control. Requires the full exact vector."""
import argparse
from pathlib import Path
import numpy as np
from models import suite, exact, normalized
from mps import SCALE, UNIT, certify
from run import DATA, require, table, rows
from spectra import EPS_DEN


def round_state(c, z, cap):
    u = normalized(z).reshape([2]*c.n).T.flatten()
    cores = []
    left = 1
    for _ in range(c.n-1):
        a, s, v = np.linalg.svd(u.reshape(2*left, -1), full_matrices=False)
        k = min(cap, len(s))
        cores.append(a[:, :k].reshape(left, 2, k))
        u = s[:k, None]*v[:k]
        left = k
    cores.append(u.reshape(left, 2, 1))
    return [np.rint(np.stack((a.real, a.imag))*SCALE).astype(np.int64) for a in cores]


def audit(folder, saved, replay):
    results = []
    for c, row in zip(suite(), rows(folder, "frontier.csv"), strict=True):
        require(c.name == row["instance"], "Incorrect case order")
        lo, hi = int(row["bond_lb"]), int(row["tt_ub"])
        if lo == hi:
            continue
        z = exact(c)
        for cap in range(lo, hi+1):
            key = f"{c.name}.{cap}."
            if not replay:
                for i, core in enumerate(round_state(c, z, cap)):
                    saved[key+str(i)] = core
            cores = [saved[key+str(i)] for i in range(c.n)]
            cert = certify(c, z, cores, cap)
            passes = cert["D_up_1e12"]*EPS_DEN <= UNIT
            results.append(dict(instance=c.name, bond_lb=lo, tt_ub=hi, cap=cap,
                                **cert, passes=passes))
            if passes:
                break
        require(passes, "Quantized construction failed at the sufficient rank")
    return results


def verify(folder):
    with np.load(folder/"rounding.npz", allow_pickle=False) as saved:
        checks = audit(folder, saved, True)
    require([{k: str(v) for k, v in r.items()} for r in checks] ==
            rows(folder, "rounding.csv"), "Invalid rounding data")
    print(f"Verified {len(checks)} additional tensor train certificates.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mode", choices=["generate", "verify"])
    ap.add_argument("--dir", type=Path, default=DATA)
    args = ap.parse_args()
    archive = args.dir/"rounding.npz"
    if args.mode == "generate":
        saved = {}
        table(args.dir/"rounding.csv", audit(args.dir, saved, False))
        np.savez_compressed(archive, **saved)
    else:
        verify(args.dir)
