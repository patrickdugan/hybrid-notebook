"""Standalone Lean build and declaration audit for the AT-07 preparation."""
from pathlib import Path
import os
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
MODULES = ("Private", "Schedule", "Orbit")


def check(compile_lean=False, write=False):
    assert __debug__ and (compile_lean or not write)
    if compile_lean:
        exe = os.environ.get("LEAN", "lean")
        assert "4.35.0" in subprocess.check_output([exe, "--version"], text=True)
    all_lines = []
    with tempfile.TemporaryDirectory() as tmp:
        for module in MODULES:
            path = ROOT/(module+".lean")
            src = path.read_text(encoding="utf8")
            assert not re.search(r"\b(sorry|admit|unsafe|native_decide|axiom|sorryAx)\b", src)
            names = re.findall(r"^theorem (\w+)", src, re.M)
            assert names == re.findall(r"^#print axioms AT07\.(\w+)$", src, re.M)
            lines = ["'AT07."+n+"' depends on axioms: [propext, Classical.choice, Quot.sound]"
                     for n in names]
            if compile_lean:
                proc = subprocess.run([exe, "-j1", "-M", "2400", "-o", str(Path(tmp)/(module+".olean")),
                    path.name], cwd=ROOT, encoding="utf8", stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                    env=dict(os.environ, LEAN_NUM_THREADS="1"))
                if proc.returncode or proc.stdout.splitlines() != lines:
                    raise RuntimeError(proc.stdout)
                print("PASS", module, len(names), flush=True)
            all_lines.extend(lines)
    assert len(set(all_lines)) == len(all_lines) == 18
    data = ("\n".join(all_lines)+"\n").encode()
    if write:
        (ROOT/"AXIOMS.txt").write_bytes(data)
    assert (ROOT/"AXIOMS.txt").read_bytes() == data
    print("PASS 18 Lean declarations", "compiled" if compile_lean else "stored log")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("enable assertions")
    check(True, sys.argv[1:] == ["--write"])
