"""Deterministic source bundle. Its root mirrors the repository layout."""

import argparse
import gzip
import tarfile
from hashlib import sha256
from io import BytesIO
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
TG = HERE.parent
NAME = "tgb18_cpu_repro.tar.gz"
STUDY_FILES = [
    "README.md",
    "REPORT.md",
    "HARDWARE.md",
    "Geometry.lean",
    "lean-toolchain",
    "requirements.txt",
    "bundle.py",
    "replay.py",
    "campaign.py",
    "test_campaign.py",
    "economics.py",
    "emit18.py",
    "fez.json",
    "parity.py",
    "pareto.py",
    "sampler18.py",
    "scaling.py",
    "junctions.py",
]
DEPS = {
    "tg04_qpeak": "arithmetic.py circuit.py pipeline.py projective_phase.py rcb_reversible.py readout_checkpoint.py scheduler.py",
    "tg05_clean_mac": "adder_seed.py candidate.py clean_mac.py",
    "tg06_seven_field": "seven_field.py",
    "tg07_budgeted_cfs": "budgeted.py mixed_scheduler.py results/optimized.json",
    "tg08_fourier_sampler": "gates.py phase.py resources.py sampler.py study.py validation.py results/stream.json",
    "tg15_terminal_locality": "bounds.py instruments.py",
    "tg16_randomized_reflections": "preflight.js receipt.json README.md",
    "tg17_physical_compiler": "Holonomy.lean audit.py blocks.py clifford.py compiler.py fixtures.py gauge.py",
}


def digest(data):
    return sha256(data).hexdigest()


def rel(path):
    return path.relative_to(ROOT).as_posix()


def payload():
    paths = [HERE / name for name in STUDY_FILES]
    paths += [
        TG / folder / name for folder, names in DEPS.items() for name in names.split()
    ]
    paths += [
        ROOT / "paper/strategy9/ix41q_fez_observable/results/frozen/calibration.json"
    ]
    paths += [
        HERE / "results" / n
        for n in ["exact.json", "physical.json", "ledger.csv", "prices.csv"]
    ]
    jobs = sorted((HERE / "results/offline").glob("*.qasm"))
    if len(jobs) != 20:
        raise ValueError("offline circuit count")
    paths += jobs
    data = {rel(p): p.read_bytes() for p in sorted(paths, key=rel)}
    manifest = "".join(f"{digest(b)}  {p}\n" for p, b in data.items()).encode()
    data[rel(HERE / "SHA256SUMS")] = manifest
    return data


def archive(data):
    out = BytesIO()
    with (
        gzip.GzipFile(
            fileobj=out, mode="wb", filename="", mtime=0, compresslevel=9
        ) as gz,
        tarfile.open(fileobj=gz, mode="w", format=tarfile.USTAR_FORMAT) as tar,
    ):
        for name, raw in data.items():
            info = tarfile.TarInfo(name)
            info.mode, info.mtime, info.size = 0o644, 0, len(raw)
            tar.addfile(info, BytesIO(raw))
    return out.getvalue()


def run(build=False):
    data = payload()
    target = HERE / NAME
    index = HERE / "SHA256SUMS"
    outer = HERE / "BUNDLE.sha256"
    if build:
        index.write_bytes(data[rel(index)])
        target.write_bytes(archive(data))
        outer.write_bytes(f"{digest(target.read_bytes())}  {NAME}\n".encode())
    if index.read_bytes() != data[rel(index)]:
        raise ValueError("manifest mismatch")
    if target.exists():
        if outer.read_bytes() != f"{digest(target.read_bytes())}  {NAME}\n".encode():
            raise ValueError("archive digest mismatch")
        with tarfile.open(target, "r:gz") as tar:
            if tar.getnames() != list(data) or any(
                not m.isfile() or tar.extractfile(m).read() != data[m.name]
                for m in tar.getmembers()
            ):
                raise ValueError("archive payload mismatch")
        print(outer.read_text().strip())
    print("PASS", len(data) - 1, "payload hashes")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument("--build", action="store_true")
    mode.add_argument("--check", action="store_true")
    run(ap.parse_args().build)
