"""A sharp control: identical prefix spectra, different optimal line depth."""
from math import pi
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
from compiler import SEED, target, metrics, compact
from models import suite, normalized, exact, aer_vector, aligned_error
from run import DATA, require, rows, table


def prepare(c):
    n, m = c.n, c.n//2
    if c.kind == "path":
        return c.circuit()
    if c.kind not in ("star", "clique"):
        raise ValueError("Control is defined only for path, star and clique")
    # GHZ by simultaneous outward propagation on disjoint edges.
    qc = QuantumCircuit(n)
    qc.h(m-1)
    qc.cx(m-1, m)
    for d in range(1, m):
        qc.cx(m-d, m-d-1)
        qc.cx(m+d-1, m+d)
    qc.h(range(1, n))  # star centered at site 0
    if c.kind == "clique":
        qc.rx(pi/2, 0)
        qc.rz(-pi/2, range(1, n))
    return qc


def controls(folder):
    sim = AerSimulator(method="statevector", max_parallel_threads=1)
    runs = {r["instance"]: r for r in rows(folder, "frontier.csv")}
    for c in suite():
        if c.kind not in ("star", "clique", "path"):
            continue
        isa = transpile(prepare(c), backend=target(), initial_layout=list(range(c.n)),
                        routing_method="none", optimization_level=0, seed_transpiler=SEED)
        state = aer_vector(compact(isa, c.n), sim)
        err = aligned_error(normalized(exact(c)), state)
        data = metrics(isa)
        best_depth = 2 if c.kind == "path" else c.n//2
        require(err < 1e-10, "State mismatch")
        require(data["cz_depth"] == best_depth and data["cz"] == c.n-1, "Missed optimum")
        yield dict(instance=c.name, direct_cz=runs[c.name]["cz"],
                   direct_depth=runs[c.name]["cz_depth"], lower_cz=c.n-1,
                   lower_depth=best_depth, **data, l2=err)


def verify(folder):
    expected = list(controls(folder))
    saved = rows(folder, "synthesis.csv")
    require(len(saved) == len(expected), "Missing control")
    for a, b in zip(expected, saved):
        require(all(str(v) == b[k] for k, v in a.items() if k != "l2") and
                0 <= float(b["l2"]) < 1e-10, "Synthesis mismatch")
    print(f"Verified {len(expected)} depth and gate count optima.")


if __name__ == "__main__":
    import argparse
    from pathlib import Path
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("command", choices=["generate", "verify"])
    ap.add_argument("--dir", type=Path, default=DATA)
    args = ap.parse_args()
    if args.command == "generate":
        table(args.dir/"synthesis.csv", list(controls(args.dir)))
    else:
        verify(args.dir)
