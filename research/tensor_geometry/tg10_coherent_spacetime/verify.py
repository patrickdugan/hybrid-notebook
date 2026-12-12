"""Verify the TGB-10 archive and CPU results. Optionally rerun the pinned preflight."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def run(*args):
    subprocess.run([sys.executable, "-B", *map(str, args)], cwd=ROOT, check=True,
                   env=dict(os.environ, OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1",
                            PYTHONDONTWRITEBYTECODE="1"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", action="store_true", help="Run all four direct gate scans")
    args = parser.parse_args()
    extracted = (ROOT / "TGB10_SPACETIME_PAYLOAD.json").exists()
    run(HERE / "bundle.py", "--verify-payload" if extracted else "--verify")
    if args.baseline:
        run(HERE.parent / "tg09_depth_preflight/verify.py", "--stream")
    run("-m", "unittest", "discover", "-s", HERE, "-v")
    run(HERE / "study.py", "--verify")
