"""Audit the frozen release on CPU, without retiming or regenerating the data."""
from hashlib import sha256
import json
from pathlib import Path
import unittest
from threadpoolctl import threadpool_limits
import compression
import pilot
import run
import synthesis
import test_study


def summary(folder):
    cases = run.rows(folder, "frontier.csv")
    spectra = json.loads((folder/"spectra.json").read_text())
    trials = run.rows(folder, "trials.csv")
    rounding = run.rows(folder, "rounding.csv")
    narrow = [r for r in cases if int(r["pass_entries"]) < int(r["dense_entries"])]
    slower = [r for r in narrow if float(r["pass_ms"]) > float(r["aer_ms"])]
    winners = [min(("integer_ms", "aer_ms", "pass_ms"), key=lambda k: float(r[k])) for r in cases]
    closed = sum(r["bond_lb"] == r["tt_ub"] for r in cases)
    extra = sum(r["cap"] == r["bond_lb"] and r["passes"] == "True" for r in rounding)
    return dict(cases=len(cases), verified_cuts=sum(len(a) for a in spectra.values()),
                resolved_cut_thresholds=sum(r["necessary"] == r["cut_sufficient"]
                                            for a in spectra.values() for r in a),
                tight_spectral_brackets=closed, extra_witnesses_at_lower_bound=extra,
                unresolved_bond_optima=len(cases)-closed-extra,
                mps_trials=len(trials), extra_trials=len(rounding), smaller=len(narrow),
                smaller_but_slower=len(slower), fastest_medians={
                    k: winners.count(k) for k in ("integer_ms", "aer_ms", "pass_ms")},
                maximum_errors={k: max(float(r[k]) for r in cases)
                                for k in ("aer_l2", "isa_l2", "scalar_error")},
                maximum_full_cap_D_up=max(int(r["D_up_1e12"]) for r in trials
                                          if int(r["cap"]) == 2**(int(r["instance"].split("-")[1])//2))/10**12)


def hashes():
    root = Path(__file__).resolve().parent
    for line in (root/"SHA256SUMS").read_text().splitlines():
        expected, path = line.split("  ", 1)
        run.require(sha256((root/path).read_bytes()).hexdigest() == expected,
                    "Digest mismatch in "+path)


if __name__ == "__main__":
    hashes()
    tests = unittest.defaultTestLoader.loadTestsFromModule(test_study)
    run.require(unittest.TextTestRunner().run(tests).wasSuccessful(), "Control test failure")
    with threadpool_limits(limits=1, user_api="blas"):
        run.verify(run.DATA)
        synthesis.verify(run.DATA)
        compression.verify(run.DATA)
        pilot.verify(pilot.ROOT)
    stats = summary(run.DATA)
    run.require(stats == json.loads((run.DATA/"summary.json").read_text()), "Summary mismatch")
    print(json.dumps(stats, indent=2))
