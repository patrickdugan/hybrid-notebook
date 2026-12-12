"""Replay the CPU sampler and its archived dependencies from a checkout or bundle."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE = HERE.parent / "tg07_budgeted_cfs"


def run(*args):
    subprocess.run([sys.executable, "-B", *args], cwd=ROOT, check=True,
                   env=dict(os.environ, OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1",
                            PYTHONDONTWRITEBYTECODE="1"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--baseline", action="store_true", help="Also repeat all TGB-07 CPU checks")
    args = parser.parse_args()
    if args.workers < 1:
        parser.error("Use positive worker count")
    extracted = (ROOT / "TGB08_PAYLOAD_MANIFEST.json").exists()
    run(HERE / "bundle.py", "--verify-payload" if extracted else "--verify")
    if args.baseline:
        run(BASE / "verify.py", "--workers", str(args.workers))
    else:
        run(BASE / "bundle.py", "--verify")
    run("-m", "unittest", "discover", "-s", HERE, "-v")
    run(HERE / "study.py", "--verify", "--workers", str(args.workers))
    run(HERE / "stream.py")
