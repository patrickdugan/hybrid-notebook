"""Replay TGB-06 from Git or a clean extraction of its reproduction archive."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
TGB04 = HERE.parent / "tg04_qpeak"
TGB05 = HERE.parent / "tg05_clean_mac"


def run(*args):
    command = [sys.executable, "-B", *(str(arg) for arg in args)]
    print("Running", " ".join(command), flush=True)
    subprocess.run(command, cwd=ROOT, check=True,
                   env=dict(os.environ, OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1",
                            PYTHONDONTWRITEBYTECODE="1"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--baseline", action="store_true",
                        help="Also regenerate every frozen TGB-04 and TGB-05 study receipt")
    args = parser.parse_args()
    if args.workers < 1:
        parser.error("--workers must be positive")
    extracted = (ROOT / "TGB06_PAYLOAD_MANIFEST.json").exists()
    run(HERE / "bundle.py", "--verify-payload" if extracted else "--verify")
    run(TGB05 / "bundle.py", "--verify")
    run(TGB04 / "package_bundle.py", "--verify")
    run(TGB05 / "adder_seed.py", "--verify")
    for suite in (TGB04, TGB05, HERE):
        run("-m", "unittest", "discover", "-s", suite, "-p", "test_*.py", "-v")
    if args.baseline:
        run(TGB04 / "run.py", "--verify", TGB04 / "results")
        run(TGB05 / "study.py", "--verify", "--workers", args.workers)
    run(HERE / "study.py", "--verify", "--workers", args.workers)
