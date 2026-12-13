"""Pin the TGB-18 dependencies and build a deterministic, offline source archive."""

import argparse
import gzip
import tarfile
from hashlib import sha256
from io import BytesIO
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PRIOR = HERE.parent / "tg18_physical_cost_geometry"
PREVIOUS = "b5b3ea68005d6797a0cb299fcc100fcb70808a26c25679d840c95e26366b4612"
NAME = "tgb19_cpu_repro.tar.gz"
STUDY = [
    "README.md",
    "REPORT.md",
    "Phase.lean",
    "lean-toolchain",
    "requirements.txt",
    "bench.py",
    "bundle.py",
    "ledger.py",
    "rewrite.py",
    "router.py",
    "test_routing.py",
    "verify19.py",
    "results/inputs.csv",
    "results/layouts.jsonl",
    "results/logical.json",
    "results/pairs.csv",
    "results/runs.csv",
    "results/summary.csv",
]


def digest(raw):
    return sha256(raw).hexdigest()


def rel(path):
    return path.relative_to(ROOT).as_posix()


def payload():
    previous = PRIOR / "SHA256SUMS"
    if digest(previous.read_bytes()) != PREVIOUS:
        raise ValueError("TGB-18 manifest drift")
    files = {rel(previous): previous.read_bytes()}
    for line in previous.read_text().splitlines():
        want, name = line.split("  ")
        if "/tg17_" in name or (
            "/tg18_" in name
            and name.split("/")[-1]
            not in {"fez.json", "sampler18.py", "economics.py", "parity.py"}
        ):
            continue
        raw = (ROOT / name).read_bytes()
        if digest(raw) != want:
            raise ValueError(name)
        files[name] = raw
    files.update({rel(HERE / name): (HERE / name).read_bytes() for name in STUDY})
    files = dict(sorted(files.items()))
    files[rel(HERE / "SHA256SUMS")] = "".join(
        f"{digest(b)}  {p}\n" for p, b in files.items()
    ).encode()
    return files


def build(files):
    buffer = BytesIO()
    with (
        gzip.GzipFile(
            fileobj=buffer, mode="wb", filename="", mtime=0, compresslevel=9
        ) as gz,
        tarfile.open(fileobj=gz, mode="w", format=tarfile.USTAR_FORMAT) as tar,
    ):
        for name, raw in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(raw)
            info.mode = 0o644
            info.mtime = 0
            tar.addfile(info, BytesIO(raw))
    return buffer.getvalue()


def verify(rebuild=False):
    files = payload()
    target = HERE / NAME
    manifest = HERE / "SHA256SUMS"
    outer = HERE / "BUNDLE.sha256"
    if rebuild:
        manifest.write_bytes(files[rel(manifest)])
        target.write_bytes(build(files))
        outer.write_bytes(f"{digest(target.read_bytes())}  {NAME}\n".encode())
    if manifest.read_bytes() != files[rel(manifest)]:
        raise ValueError("manifest mismatch")
    if target.exists():
        if outer.read_bytes() != f"{digest(target.read_bytes())}  {NAME}\n".encode():
            raise ValueError("outer digest")
        with tarfile.open(target, "r:gz") as tar:
            if tar.getnames() != list(files) or any(
                not m.isfile() or tar.extractfile(m).read() != files[m.name]
                for m in tar.getmembers()
            ):
                raise ValueError("archive contents")
        print(outer.read_text().strip())
    print("PASS", len(files) - 1, "payload hashes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--build", action="store_true")
    verify(parser.parse_args().build)
