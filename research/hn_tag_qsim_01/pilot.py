"""Offline preparation, simulator rehearsals and fixed count analysis. No cloud client."""
import argparse
import json
from math import log, sqrt
from pathlib import Path
from qiskit import qasm2
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel
from compiler import compact, native, metrics, target
from models import Case, exact, exact_observables, aligned_error, aer_vector
from run import dump, require

ROOT = Path(__file__).resolve().parent / "pilot"
CASES = [Case("strong", n, t) for n in [4, 6] for t in [1, 2]]
SHOTS = 2048
ALPHA = 0.05
N_EST = 3*len(CASES)
RADIUS = sqrt(2*log(2*N_EST/ALPHA)/SHOTS)
BIAS = 0.12
SEED = 73001


def pubs():
    for c in CASES:
        for basis in ("Z", "X"):
            yield c, basis, f"{c.name}-{basis}"


def reference(c):
    return {k: {"numerator": str(a), "denominator": str(b), "value": a/b}
            for k, (a, b) in exact_observables(c, exact(c)).items()}


def build(folder):
    folder.mkdir(parents=True, exist_ok=True)
    specs = []
    sim = AerSimulator(method="statevector", max_parallel_threads=1)
    for c, basis, key in pubs():
        isa = native(c, basis)
        qc = compact(isa, c.n)
        src = qasm2.dumps(qc) + "\n"
        reloaded = qasm2.loads(src, custom_instructions=qasm2.LEGACY_CUSTOM_INSTRUCTIONS)
        compiled = reloaded.remove_final_measurements(inplace=False)
        logical = c.circuit(basis=basis).remove_final_measurements(inplace=False)
        err = aligned_error(aer_vector(logical, sim), aer_vector(compiled, sim))
        require(err < 1e-10, "Native export drift")
        file = key + ".qasm"
        (folder/file).write_bytes(src.encode("utf-8"))
        specs.append({"key": key, "qasm": file, "sites": list(range(c.n)),
                      "basis": basis, "shots": SHOTS, **metrics(isa)})
    shots = len(specs)*SHOTS
    dump(folder/"plan.json", {
        "status": "OFFLINE_ONLY", "hardware_jobs": 0, "authorized_by_this_plan_s": 0,
        "target": target().name, "snapshot": target().properties().last_update_date.isoformat(),
        "shots": shots, "quick_estimate_one_subjob_s": 2 + 0.00035*shots,
        "future_job_screen_s": 15, "max_jobs_if_separately_authorized": 1,
        "mps_in_reference": False, "trotter_error": 0, "compiler_l2_limit": 1e-10,
        "family_alpha": ALPHA, "simultaneous_tests": N_EST, "sampling_radius": RADIUS,
        "bias_limit": BIAS, "seed_start_offline": SEED,
        "references": {c.name: reference(c) for c in CASES}, "pubs": specs})


def score(c, counts, basis):
    if not isinstance(counts, dict):
        raise ValueError("Expected a count dictionary")
    total = 0
    m = zz = 0
    for bits, num in counts.items():
        if (not isinstance(bits, str) or len(bits) != c.n or set(bits)-set("01")
                or type(num) is not int or num < 0):
            raise ValueError("Invalid bitstring or multiplicity")
        total += num
        spins = [1-2*int(i) for i in reversed(bits)]
        m += num * sum(spins)
        zz += num * sum(a*b for a, b in zip(spins, spins[1:]))
    require(total == SHOTS and basis in ("X", "Z"), "Incomplete shots or unknown basis")
    result = {basis: m/(c.n*total)}
    if basis == "Z":
        result["ZZ"] = zz/((c.n-1)*total)
    return result


def analyze(counts):
    require(set(counts) == {key for _, _, key in pubs()}, "Incorrect PUB set")
    result = []
    for c, basis, key in pubs():
        ref = reference(c)
        for obs, value in score(c, counts[key], basis).items():
            ideal = ref[obs]["value"]
            gap = abs(value-ideal)
            lower, upper = max(0., gap-RADIUS), min(2., gap+RADIUS)
            status = "inside" if upper <= BIAS else "outside" if lower > BIAS else "unresolved"
            result.append(dict(key=key, observable=obs, exact=ideal, estimate=value,
                               residual=value-ideal, bias_lo=lower, bias_hi=upper, status=status))
    return result


def rehearse(folder):
    # Use only the local snapshot. No runtime service, account or backend discovery.
    for name, noise in [("ideal", None), ("fake_fez", NoiseModel.from_backend(target()))]:
        sim = AerSimulator(method="density_matrix", noise_model=noise,
                           max_parallel_threads=1)
        counts = {}
        for idx, (c, basis, key) in enumerate(pubs()):
            src = (folder/(key+".qasm")).read_text()
            qc = qasm2.loads(src, custom_instructions=qasm2.LEGACY_CUSTOM_INSTRUCTIONS)
            job = sim.run(qc, shots=SHOTS, seed_simulator=SEED+idx)
            counts[key] = dict(sorted(job.result().get_counts().items()))
        dump(folder/(name+"_counts.json"), counts)
        dump(folder/(name+"_analysis.json"), analyze(counts))


def verify(folder):
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as tmp:
        build(Path(tmp))
        for f in Path(tmp).iterdir():
            require(f.read_bytes() == (folder/f.name).read_bytes(), f"Changed plan or circuit {f.name}")
    for name in ("ideal", "fake_fez"):
        counts = json.loads((folder/(name+"_counts.json")).read_text())
        analysis = json.loads((folder/(name+"_analysis.json")).read_text())
        require(analyze(counts) == analysis, "Count replay failed")
    print(f"Validated {len(list(pubs()))} offline circuits and two sets of {N_EST} estimates.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("command", choices=["build", "verify", "analyze"])
    ap.add_argument("--dir", type=Path, default=ROOT)
    ap.add_argument("--counts", type=Path)
    args = ap.parse_args()
    if args.command == "build":
        build(args.dir)
        rehearse(args.dir)
    elif args.command == "verify":
        verify(args.dir)
    else:
        if not args.counts:
            ap.error("analyze requires --counts")
        print(json.dumps(analyze(json.loads(args.counts.read_text())), indent=2))
