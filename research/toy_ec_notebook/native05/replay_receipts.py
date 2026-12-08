"""Verify and replay a published NATIVE05 bundle without provider access."""

import argparse
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory


HERE = Path(__file__).resolve().parent


def require(value, message):
    if not value:
        raise ValueError(message)


def extract(source, dest):
    with gzip.open(source, "rb") as compressed, dest.open("wb") as target:
        shutil.copyfileobj(compressed, target)


def replay(root):
    manifest = json.loads((root / "artifact-sha256.json").read_bytes())
    require(set(manifest) == {p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()
                              and p.name != "artifact-sha256.json"}, "Receipt manifest extent")
    for name, expected in manifest.items():
        require(hashlib.sha256((root / name).read_bytes()).hexdigest() == expected, f"Digest {name}")
    with TemporaryDirectory(prefix="native05-offline-") as folder:
        tmp = Path(folder)
        cpu = tmp / "cpu"
        cpu.mkdir()
        extract(root / "cpu/receipt.json.gz", cpu / "receipt.json")
        extract(root / "cpu/compact.qpy.gz", cpu / "compact.qpy")
        live = tmp / "live"
        live.mkdir()
        shutil.copyfile(root / "live/admission.json", live / "admission.json")
        admission = json.loads((live / "admission.json").read_bytes())
        if admission.get("localSerializationPassed"):
            extract(root / "live/physical.qpy.gz", live / "physical.qpy")
            for i in (1, 2):
                name = f"window{i}-envelope.json.gz"
                shutil.copyfile(root / "live" / name, live / name)
                subprocess.run([sys.executable, str(HERE / "run_fez.py"), "check-plan",
                                "--window", str(i), "--root", str(live)], check=True)
        result = root / "analysis.json"
        if result.exists():
            recorded = json.loads(result.read_bytes())
            windows = [root / "live" / f"window{i}" for i in range(1, 1 + len(recorded["windows"]))]
            reproduced = tmp / "replayed-analysis.json"
            subprocess.run([sys.executable, str(HERE / "analyze.py"), "analyze", "--bundle", str(cpu),
                            "--counts", *(str(w / "counts.json") for w in windows),
                            "--execution", *(str(w / "execution.json") for w in windows),
                            "--out", str(reproduced)], check=True, stdout=subprocess.DEVNULL)
            require(json.loads(reproduced.read_bytes()) == recorded, "Registered result replay")
    print(f"Verified {len(manifest)} artifact digests, frozen available wire plans, and archived analysis if present.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bundle", type=Path, required=True)
    replay(parser.parse_args().bundle)
