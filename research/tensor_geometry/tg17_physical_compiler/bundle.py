"""Build a normalized CPU archive or check its extracted payload."""

import argparse
import gzip
import hashlib
import io
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
NAME = "tgb17_cpu_repro.tar.gz"
FILES = (
    "Holonomy.lean",
    "README.md",
    "THEOREM.md",
    "audit.py",
    "blocks.py",
    "bundle.py",
    "clifford.py",
    "compiler.py",
    "fixtures.py",
    "gauge.py",
    "lean-toolchain",
    "receipt.json",
    "study.py",
    "test_study.py",
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def payload():
    data = {name: (ROOT / name).read_bytes() for name in FILES}
    data["SHA256SUMS"] = "".join(
        f"{digest(content)}  {name}\n" for name, content in data.items()
    ).encode("ascii")
    return data


def archive(data):
    out = io.BytesIO()
    with (
        gzip.GzipFile(
            fileobj=out, mode="wb", filename="", mtime=0, compresslevel=9
        ) as gz,
        tarfile.open(fileobj=gz, mode="w", format=tarfile.USTAR_FORMAT) as tar,
    ):
        for name, content in data.items():
            info = tarfile.TarInfo(name)
            info.size = len(content)
            info.mode, info.mtime = 0o644, 0
            tar.addfile(info, io.BytesIO(content))
    return out.getvalue()


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--build", action="store_true")
    mode.add_argument("--check", action="store_true")
    options = parser.parse_args()
    data = payload()
    manifest, target = ROOT / "SHA256SUMS", ROOT / NAME
    if options.build:
        manifest.write_bytes(data["SHA256SUMS"])
        target.write_bytes(archive(data))
        print(digest(target.read_bytes()), NAME)
    elif manifest.read_bytes() != data["SHA256SUMS"]:
        raise SystemExit("Payload or manifest mismatch")
    else:
        if target.exists():
            with tarfile.open(target, mode="r:gz") as tar:
                if tar.getnames() != list(data) or any(
                    not member.isfile()
                    or tar.extractfile(member).read() != data[member.name]
                    for member in tar.getmembers()
                ):
                    raise SystemExit("Archive differs from payload")
        print("PASS", len(FILES), "payload hashes")


if __name__ == "__main__":
    main()
