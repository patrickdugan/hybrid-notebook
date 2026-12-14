"""Check every declaration against Lean output, in isolation from previous builds."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
PARENT = ROOT.parent / "arith_tensor_04"
MODULES = ("Operators", "Layers", "Terminal", "Pinching", "Cover", "Overlap",
           "History", "Separation", "Constrained", "Release")


def expected(path, ns):
    text = path.read_text(encoding="utf8")
    assert not re.search(r"\b(sorry|admit|axiom|unsafe|native_decide|sorryAx)\b", text)
    found = re.findall(r"^theorem (\w+)", text, re.M)
    names = re.findall(r"^#print axioms "+ns+r"\.(\w+)$", text, re.M)
    assert sorted(names) == sorted(found) and len(set(found)) == len(found)
    return [f"'{ns}.{n}' depends on axioms: [propext, Classical.choice, Quot.sound]" for n in names]


def check(full=False, write=False):
    assert full or not write
    paths = [PARENT/"Stopping.lean"] + [ROOT/(name+".lean") for name in MODULES]
    logs = [expected(p, "AT05" if p.parent == ROOT else "Stop") for p in paths]
    if full:
        exe = os.environ.get("LEAN", "lean")
        assert "4.35.0" in subprocess.check_output([exe, "--version"], text=True)
        with tempfile.TemporaryDirectory() as dest:
            env = dict(os.environ, LEAN_NUM_THREADS="1")
            env["LEAN_PATH"] = os.pathsep.join([dest, *filter(None, env.get("LEAN_PATH", "").split(os.pathsep))])
            for path, lines in zip(paths, logs, strict=True):
                proc = subprocess.run([exe, "-j1", "-M", "2400", "-o",
                                       str(Path(dest)/(path.stem+".olean")), path.name],
                                      cwd=path.parent, env=env, encoding="utf8",
                                      stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
                if proc.returncode or proc.stdout.splitlines() != lines:
                    raise RuntimeError(path.name+"\n"+proc.stdout)
                lines[:] = proc.stdout.splitlines()
                print("PASS kernel", path.name, len(lines), flush=True)
    assert logs[0] == (PARENT/"AXIOMS.txt").read_text().splitlines()
    local = [line for lines in logs[1:] for line in lines]
    assert len(local) == len(set(local)) == 56
    output = ("\n".join(local)+"\n").encode()
    if write:
        (ROOT/"AXIOMS.txt").write_bytes(output)
    assert output == (ROOT/"AXIOMS.txt").read_bytes()
    print("PASS", len(local), "AT-05 and", len(logs[0]), "AT-04 theorems",
          "compiled" if full else "stored dependencies only")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("enable assertions")
    check(full=True, write=sys.argv[1:] == ["--write"])
