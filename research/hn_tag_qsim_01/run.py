"""Run the matched benchmark, or validate its saved witnesses without retiming."""
import argparse
import csv
import json
import platform
from importlib.metadata import version
from pathlib import Path
from statistics import median
from time import perf_counter_ns
import numpy as np
from qiskit_aer import AerSimulator
from threadpoolctl import threadpool_limits
from compiler import benchmark, target
from geometry import lower_bounds, orders, predict_bag, scalar
from models import exact, suite, normalized, aligned_error, aer_vector
from mps import SCALE, UNIT, simulate, certify
from spectra import EPS_DEN, scan

REPEATS = 5
HERE = Path(__file__).resolve().parent
DATA = HERE / "data"


def dump(path, obj):
    path.write_text(json.dumps(obj, indent=2, allow_nan=False)+"\n", encoding="utf-8", newline="\n")


def table(path, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def timed(log, c, method, fn):
    fn()
    samples = []
    for _ in range(REPEATS):
        start = perf_counter_ns()
        out = fn()
        samples.append(perf_counter_ns()-start)
    ms = median(samples)/1e6
    log.append(dict(instance=c.name, method=method, median_ms=ms,
                    **{f"ns{i+1}": t for i, t in enumerate(samples)}))
    return out, ms


def float_readout(cores):
    v = np.ones((1, 1), complex)
    for a, b in cores:
        x = (a+1j*b)/SCALE
        v = (v @ x.reshape(x.shape[0], -1)).reshape(-1, x.shape[2])
    v = v.reshape([2]*len(cores)).T.flatten()
    return v/np.linalg.norm(v)


def mps_full(c, cap):
    cores, peak, tails = simulate(c, cap)
    return cores, peak, tails, float_readout(cores)


def caps(c):
    return [1 << i for i in range(c.n//2+1)]


def check_network(c, z):
    ref = normalized(z)
    plans = orders(c)
    bags = [predict_bag(c, order) for order in plans]
    value, size = scalar(c, plans[bags.index(min(bags))])
    err = abs(value-ref.sum()/np.sqrt(len(ref)))
    if size != 2**min(bags) or not err < 1e-10:
        raise ArithmeticError("Contraction check failed")
    return dict(first_bag=bags[0], best_bag=min(bags), peak_entries=size, scalar_error=err)


def prediction(c, cuts):
    lb, depth_lb = lower_bounds(cuts)
    return dict(geom_bond=max(t["geometry_cap"] for t in cuts),
                bond_lb=max(t["necessary"] for t in cuts),
                tt_ub=max(t["tt_sufficient"] for t in cuts),
                cz_lb=lb, depth_lb=depth_lb)


def generate(folder):
    folder.mkdir(exist_ok=True, parents=True)
    simulator = AerSimulator(method="statevector", max_parallel_threads=1)
    meta = {"python": platform.python_version(), "platform": platform.system(),
            "arch": platform.machine(), "target": target().name,
            "snapshot": target().properties().last_update_date.isoformat(),
            "packages": {k: version(k) for k in ("numpy", "scipy", "qiskit", "qiskit-aer",
                                                   "qiskit-ibm-runtime", "threadpoolctl")},
            "repeats": REPEATS, "distance_target": 1/EPS_DEN, "spectrum_scale": SCALE,
            "hardware_jobs": 0}
    runs, trials, timing, spectra, archive = [], [], [], {}, {}
    for c in suite():
        print(c.name, flush=True)
        (z, v), cpu_ms = timed(timing, c, "integer", lambda: oracle(c))
        aer, aer_ms = timed(timing, c, "aer", lambda: aer_vector(c.circuit(), simulator))
        err = aligned_error(v, aer)
        if not err < 1e-10:
            raise ArithmeticError("Aer comparison failed")
        cuts = spectra[c.name] = scan(c, z, archive)
        bounds = prediction(c, cuts)
        compiled = benchmark(c, v, simulator)
        if compiled["cz"] < bounds["cz_lb"] or compiled["cz_depth"] < bounds["depth_lb"]:
            raise ArithmeticError("Cut lower bound violated")
        result = None
        for cap in caps(c):
            (cores, peak, tails, w), ms = timed(timing, c, f"mps{cap}",
                                               lambda: mps_full(c, cap))
            for i, u in enumerate(cores):
                archive[f"{c.name}.{cap}.site{i}"] = u
            cert = certify(c, z, cores, cap)
            d = cert["D_up_1e12"]
            if cap == caps(c)[-1] and not (d <= 100 and aligned_error(v, w) < 1e-10):
                raise ArithmeticError("Uncapped MPS mismatch")
            trials.append(dict(instance=c.name, cap=cap, peak=peak, **cert,
                               sum_sqrt_tail=sum(tails), median_ms=ms))
            if d*EPS_DEN <= UNIT and result is None:
                if cert["max_bond"] < bounds["bond_lb"]:
                    raise ArithmeticError("Bond lower bound violated")
                result = dict(pass_cap=cap, pass_D_up=d/UNIT, pass_entries=cert["entries"],
                              pass_peak=peak, pass_ms=ms)
        if result is None:
            raise ArithmeticError("No passing MPS")
        runs.append(dict(instance=c.name, n=c.n, t=c.t, **check_network(c, z), **bounds,
                         **result, **compiled, integer_ms=cpu_ms, aer_ms=aer_ms,
                         aer_l2=err, dense_entries=len(v)))
    dump(folder/"environment.json", meta)
    dump(folder/"spectra.json", spectra)
    table(folder/"frontier.csv", runs)
    table(folder/"trials.csv", trials)
    table(folder/"timing.csv", timing)
    np.savez_compressed(folder/"witnesses.npz", **archive)


def oracle(c):
    z = exact(c)
    return z, normalized(z)


def rows(folder, name):
    with (folder/name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def verify(folder):
    spectra = json.loads((folder/"spectra.json").read_text())
    frontier = rows(folder, "frontier.csv")
    trials = rows(folder, "trials.csv")
    timing = rows(folder, "timing.csv")
    cases = list(suite())
    require(list(spectra) == [c.name for c in cases] == [r["instance"] for r in frontier],
            "Instance mismatch")
    raw = {}
    for r in timing:
        times = [int(r[f"ns{i+1}"]) for i in range(REPEATS)]
        require(min(times) > 0 and median(times)/1e6 == float(r["median_ms"]), "Timing mismatch")
        raw[r["instance"], r["method"]] = r["median_ms"]
    require(len(raw) == len(timing) == len(trials)+2*len(cases), "Timing coverage")
    require(len(trials) == sum(len(caps(c)) for c in cases), "Missing MPS trials")
    simulator = AerSimulator(method="statevector", max_parallel_threads=1)
    with np.load(folder/"witnesses.npz", allow_pickle=False) as saved:
        for c, row in zip(cases, frontier):
            z, v = oracle(c)
            require(aligned_error(v, aer_vector(c.circuit(), simulator)) < 1e-10, "Aer mismatch")
            cuts = scan(c, z, saved, replay=True)
            require(cuts == spectra[c.name], "Invalid spectral witness")
            bounds = prediction(c, cuts)
            controls = {**check_network(c, z), **bounds, **benchmark(c, v, simulator),
                        "n": c.n, "t": c.t, "dense_entries": len(v)}
            for k, x in controls.items():
                if k not in ("isa_l2", "scalar_error"):
                    require(float(row[k]) == x, f"{c.name}: {k}")
            for k in ("aer_l2", "isa_l2", "scalar_error"):
                require(0 <= float(row[k]) < 1e-10, k)
            require(int(row["cz"]) >= bounds["cz_lb"] and
                    int(row["cz_depth"]) >= bounds["depth_lb"], "Invalid line bounds")
            require(row["aer_ms"] == raw[c.name, "aer"] and
                    row["integer_ms"] == raw[c.name, "integer"], "Invalid baseline medians")
            group = [r for r in trials if r["instance"] == c.name]
            require([int(r["cap"]) for r in group] == caps(c), "Invalid cap sweep")
            first = None
            for trial in group:
                cap = int(trial["cap"])
                cores = [saved[f"{c.name}.{cap}.site{i}"] for i in range(c.n)]
                cert = certify(c, z, cores, cap)
                require(all(int(trial[k]) == x for k, x in cert.items()), "Invalid MPS certificate")
                require(trial["median_ms"] == raw[c.name, f"mps{cap}"], "Invalid trial timing")
                require(cert["max_bond"] <= int(trial["peak"]) <= cap, "Invalid recorded peak")
                if cert["D_up_1e12"]*EPS_DEN <= UNIT:
                    require(cert["max_bond"] >= bounds["bond_lb"], "Invalid rank bound")
                    first = first or trial
            require(cert["D_up_1e12"] <= 100, "Uncapped error")
            require(first is not None and row["pass_cap"] == first["cap"] and
                    row["pass_ms"] == first["median_ms"] and row["pass_peak"] == first["peak"]
                    and row["pass_entries"] == first["entries"] and
                    float(row["pass_D_up"]) == int(first["D_up_1e12"])/UNIT, "Frontier mismatch")
    print(f"Verified {len(cases)} cases, {sum(map(len, spectra.values()))} cuts, "
          f"{len(trials)} MPS certificates and {len(timing)*REPEATS} timing records.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["generate", "verify"])
    parser.add_argument("--dir", type=Path, default=DATA)
    args = parser.parse_args()
    with threadpool_limits(limits=1, user_api="blas"):
        (generate if args.mode == "generate" else verify)(args.dir)
