"""Single-command CPU replay, including formal checks in a temporary directory."""

import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import bundle


def lean():
    source = Path("../tg17_physical_compiler")
    with TemporaryDirectory() as temp:
        env = {**os.environ, "LEAN_PATH": temp}
        for args in (
            [
                "-R",
                str(source),
                "-o",
                str(Path(temp) / "Holonomy.olean"),
                str(source / "Holonomy.lean"),
            ],
            ["Geometry.lean"],
        ):
            r = subprocess.run(
                [os.environ.get("LEAN", "lean"), *args],
                env=env,
                check=True,
                capture_output=True,
                encoding="utf8",
            )
            print(r.stdout, end="")
            if "sorryAx" in r.stdout or "depends on axioms" not in r.stdout:
                raise ValueError("proof check failed")


if __name__ == "__main__":
    os.chdir(bundle.HERE)
    bundle.run()
    lean()
    subprocess.run(
        [sys.executable, "-m", "unittest", "-v", "test_campaign"], check=True
    )
