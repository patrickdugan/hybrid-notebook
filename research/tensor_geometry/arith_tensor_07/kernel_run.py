"""Clean serial build for AT-07. No fetched packages or retained object files."""
from pathlib import Path
import os
import re
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
MODULES = ["Histories", "Receiver", "BellRun", "BellCap", "Clock", "Crossing", "Cohort", "Target",
           "Geometry", "Effects", "Pruning", "Uniform"]
PREP = ["Schedule", "Private", "Orbit"]
PRIOR = [("05", "Operators"), ("05", "Layers"), ("06", "Instruments"),
         ("06", "Network"), ("06", "Debit")]
LOG = HERE/"KERNEL.txt"


def proof_paths():
    for stage, name in PRIOR+[("07", m) for m in PREP+MODULES]:
        yield "AT"+stage, HERE.parent/("arith_tensor_"+stage)/(name+".lean")


def inspect(namespace, path, lines):
    src = path.read_text(encoding="utf8")
    assert not re.search(r"\b(sorry|admit|unsafe|native_decide|axiom|sorryAx)\b", src)
    names = re.findall(r"^#print axioms ([\w.]+)$", src, re.M)
    if namespace == "AT07":
        assert names == ["AT07."+n for n in re.findall(r"^theorem ([\w.]+)", src, re.M)]
    assert len(names) == len(lines) and names
    for name, line in zip(names, lines):
        assert name.startswith(namespace+".")
        base = "'"+name+"' "
        assert line.startswith(base), line
        tail = line[len(base):]
        if tail == "does not depend on any axioms":
            continue
        match = re.fullmatch(r"depends on axioms: \[(.+)\]", tail)
        assert match and set(match[1].split(", ")) <= {"propext", "Classical.choice", "Quot.sound"}, line
    return names


def check(build=False, refresh=False):
    if not __debug__ or refresh and not build:
        raise SystemExit("Enable assertions. Refresh requires a full build.")
    exe = os.environ.get("LEAN", "lean")
    if build:
        assert "4.35.0" in subprocess.check_output([exe, "--version"], text=True)
    stored = [] if refresh else LOG.read_text(encoding="utf8").splitlines()
    log, names, counts = [], [], {}
    with tempfile.TemporaryDirectory() as temp:
        env = dict(os.environ, LEAN_NUM_THREADS="1",
                   LEAN_PATH=os.pathsep.join([temp, os.environ.get("LEAN_PATH", "")]))
        for ns, path in proof_paths():
            if build:
                proc = subprocess.run([exe, "-j1", "-M", "2400", "-o",
                    str(Path(temp)/(path.stem+".olean")), path.name],
                    cwd=path.parent, env=env, encoding="utf8",
                    stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
                lines = proc.stdout.splitlines()
                if proc.returncode or any(not line.startswith("'AT") for line in lines):
                    raise RuntimeError(path.name+"\n"+proc.stdout)
            else:
                count = path.read_text(encoding="utf8").count("#print axioms")
                lines = stored[len(log):len(log)+count]
            names += inspect(ns, path, lines)
            log.extend(lines)
            counts[path.stem] = len(lines)
            if build:
                print("PASS kernel", path.name, len(lines), flush=True)
    assert len(names) == len(set(names))
    assert sum(counts[m] for m in MODULES) == 69 and sum(counts[m] for m in PREP) == 18
    blob = ("\n".join(log)+"\n").encode()
    if refresh:
        LOG.write_bytes(blob)
    assert blob == LOG.read_bytes()
    print("PASS 69 execution + 18 preparation declarations", "compiled" if build else "log only")
    return counts


if __name__ == "__main__":
    check(True, sys.argv[1:] == ["--write"])
