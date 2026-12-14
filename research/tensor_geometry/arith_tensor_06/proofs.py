"""Build the five new modules and their dependencies in a clean temporary directory."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from calendar06 import ROOT, PARENT
import kernel as at05

MODULES = ("Instruments", "Network", "Schur", "Debit", "Progress")


def check(full=False, write=False):
    assert full or not write
    deps = [PARENT/(name+".lean") for name in ("Operators", "Layers")]
    files = deps+[ROOT/(name+".lean") for name in MODULES]
    lines = [at05.expected(p, "AT05" if p.parent == PARENT else "AT06") for p in files]
    if full:
        exe = os.environ.get("LEAN", "lean")
        assert "4.35.0" in subprocess.check_output([exe, "--version"], text=True)
        with tempfile.TemporaryDirectory() as dest:
            env = dict(os.environ, LEAN_NUM_THREADS="1")
            env["LEAN_PATH"] = os.pathsep.join([dest, *filter(None, env.get("LEAN_PATH", "").split(os.pathsep))])
            for p, expected in zip(files, lines, strict=True):
                result = subprocess.run([exe, "-j1", "-M", "2400", "-o",
                    str(Path(dest)/(p.stem+".olean")), p.name], cwd=p.parent, env=env,
                    encoding="utf8", stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
                if result.returncode or result.stdout.splitlines() != expected:
                    raise RuntimeError(p.name+"\n"+result.stdout)
                print("PASS kernel", p.name, len(expected), flush=True)
    records = [line for group in lines[len(deps):] for line in group]
    assert len(records) == len(set(records)) == 31
    data = ("\n".join(records)+"\n").encode()
    if write:
        (ROOT/"AXIOMS.txt").write_bytes(data)
    assert data == (ROOT/"AXIOMS.txt").read_bytes()
    print("PASS", len(records), "AT-06 theorems", "compiled" if full else "stored dependencies")


if __name__ == "__main__":
    check(full=True, write=sys.argv[1:] == ["--write"])
