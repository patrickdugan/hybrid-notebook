"""Local AT-07 campaign. Use REPORT.md for assumptions and resource limits."""
from pathlib import Path
import argparse
import json
import subprocess
import sys
import tempfile
import unittest

import replay
import kernel_run
import test_study


ROOT = replay.ROOT
PREP = "8f2287a762b8bce02de660e4fe7a6d3e5ab98475"
ZIP = "30472bab3e02732595b45114fbb8c409dafd032c3ebd5dc6c34002f11c64db4b"
MANIFEST = "EXECUTION.sha256"
FILES = sorted([x+".lean" for x in kernel_run.MODULES]+"""
REPORT.md PRIVATE_AUDIT.md CYCLIC.md KERNEL.md KERNEL.txt STUDY.json
intervals.py records.py adversary.py cones.py blind.py modulus.py
finish.py kernel_run.py test_study.py
""".split())


def preparation(git, parent):
    command = [sys.executable, "-B", "-S", "replay.py"]
    if git:
        command.append("--git")
        subprocess.run(["git", "merge-base", "--is-ancestor", PREP, "HEAD"], cwd=ROOT, check=True)
    if parent:
        command.append("--parent")
    with tempfile.TemporaryDirectory() as temp:
        target = Path(temp)/"arith_tensor_07.zip"
        subprocess.run(command+["--pack", str(target)], cwd=ROOT, check=True)
        assert replay.sha(target.read_bytes()) == ZIP
    files = replay.parent_files(False)
    files.update({ROOT.name+"/"+f: (ROOT/f).read_bytes() for f in replay.FILES+["SHA256SUMS"]})
    assert len(files) == 134 and replay.sha(replay.package(files)) == ZIP
    return files


def archive(target, files):
    assert target.suffix == ".zip"
    data = replay.package(files)
    checksum = replay.sha(data)
    sidecar = target.with_suffix(".sha256")
    for p, b in ((target, data), (sidecar, f"{checksum}  {target.name}\n".encode())):
        if not p.exists():
            with p.open("xb") as f:
                f.write(b)
        assert p.read_bytes() == b
    print("PASS complete archive", len(files), len(data), checksum)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--git", action="store_true", help="check ancestry and original parent blobs")
    parser.add_argument("--parent", action="store_true", help="also run 57 older regressions")
    parser.add_argument("--lean", action="store_true", help="clean serial kernel replay")
    parser.add_argument("--pack", type=Path, help="write or compare complete ZIP and digest")
    parser.add_argument("--refresh", action="store_true", help="regenerate study receipt and hashes")
    args = parser.parse_args()
    files = preparation(args.git, args.parent)
    counts = kernel_run.check(args.lean)
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_study)
    outcome = unittest.TextTestRunner().run(suite)
    assert outcome.testsRun == 26 and outcome.wasSuccessful()
    receipt = dict(study="ARITH-TENSOR-07", source=PREP, source_archive=ZIP,
                   formal=counts, scope="PRIVATE_AUDIT.md, CYCLIC.md and KERNEL.md",
                   **test_study.study())
    body = (json.dumps(receipt, indent=2, sort_keys=True, allow_nan=False, default=str)+"\n").encode()
    replay.stored(ROOT/"STUDY.json", body, args.refresh)
    manifest = "".join(f"{replay.sha((ROOT/n).read_bytes())}  {n}\n" for n in FILES).encode()
    replay.stored(ROOT/MANIFEST, manifest, args.refresh)
    print("PASS study", replay.sha(body))
    if args.pack:
        for n in FILES+[MANIFEST]:
            name = ROOT.name+"/"+n
            assert name not in files
            files[name] = (ROOT/n).read_bytes()
        archive(args.pack, files)


if __name__ == "__main__":
    main()
