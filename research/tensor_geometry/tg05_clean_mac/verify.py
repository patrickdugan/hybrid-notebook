"""TGB-05 CPU verification workflow, from Git or a fresh archive extraction."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE = HERE.parent / "tg04_qpeak"


def run(*args):
    subprocess.run([sys.executable, "-B", *args], cwd=ROOT, check=True,
                   env=dict(os.environ, OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1",
                            PYTHONDONTWRITEBYTECODE="1"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", action="store_true", help="Also rerun the full frozen TGB-04 study")
    parser.add_argument("--workers", default="4")
    args = parser.parse_args()
    extracted = (ROOT / "TGB05_PAYLOAD_MANIFEST.json").exists()
    run(HERE / "bundle.py", "--verify-payload" if extracted else "--verify")
    run(BASE / "package_bundle.py", "--verify")
    run(HERE / "adder_seed.py", "--verify")
    run("-m", "unittest", "discover", "-s", BASE)
    run("-m", "unittest", "discover", "-s", HERE)
    if args.baseline:
        run(BASE / "run.py", "--verify", BASE / "results")
    run(HERE / "study.py", "--verify", "--workers", args.workers)
