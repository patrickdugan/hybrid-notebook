"""Verify the CPU depth preflight from its checkout or standalone archive."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PRIOR = HERE.parent / "tg08_fourier_sampler"


def run(*args):
    subprocess.run([sys.executable, "-B", *(str(x) for x in args)], cwd=ROOT, check=True,
                   env=dict(os.environ, OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1",
                            PYTHONDONTWRITEBYTECODE="1"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stream", action="store_true",
                        help="Also directly scan both relaxed finite-gate streams on both order-17 paths")
    args = parser.parse_args()
    extracted = (ROOT / "TGB09_PREFLIGHT_PAYLOAD.json").exists()
    run(HERE / "bundle.py", "--verify-payload" if extracted else "--verify")
    run("-m", "unittest", "discover", "-s", PRIOR, "-p", "test_sampler.py", "-v")
    run("-m", "unittest", "discover", "-s", HERE, "-v")
    run(HERE / "audit.py", "--verify", *( ["--stream"] if args.stream else []))
