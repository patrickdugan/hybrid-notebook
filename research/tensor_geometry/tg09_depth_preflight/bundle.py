"""Deterministic standalone preflight bundle with frozen source dependencies."""
import argparse
import gzip
from hashlib import sha256
import io
import json
from pathlib import Path
import tarfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PRIOR = HERE.parent / "tg08_fourier_sampler"
PIN = "69189ab7019a0b50bfebd8837238025467bd4e0a"
PRIOR_MANIFEST = "736478f1ad1208df9a73544e6af93b264f518c319c8baad2a6cea982eec0d532"
ARCHIVE = HERE / "tgb09_preflight_cpu_repro.tar.gz"
INDEX = HERE / "BUNDLE_MANIFEST.json"
INTERNAL = "TGB09_PREFLIGHT_PAYLOAD.json"


def encode(value):
    return (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()


def payload():
    prior = (PRIOR / "BUNDLE_MANIFEST.json").read_bytes()
    if sha256(prior).hexdigest() != PRIOR_MANIFEST:
        raise ValueError("Frozen TGB-08 manifest differs")
    roster = {name: digest for name, digest in json.loads(prior)["sha256"].items()
              if not name.endswith(".tar.gz")}
    roster[(PRIOR / "BUNDLE_MANIFEST.json").relative_to(ROOT).as_posix()] = PRIOR_MANIFEST
    names = ["audit.py", "depth.py", "lowering.py", "test_depth.py", "test_lowering.py",
             "verify.py", "bundle.py", "THEOREM.md", "RESULTS.md", "README.md", "GOAL.md",
             "results/audit.json"]
    roster.update({(HERE / name).relative_to(ROOT).as_posix(): None for name in names})
    roster[".github/workflows/tgb09-depth-preflight.yml"] = None
    files = {}
    for name, expected in sorted(roster.items()):
        path = ROOT / name
        if Path(name).is_absolute() or ".." in Path(name).parts or path.is_symlink():
            raise ValueError("Unsafe payload path")
        value = path.read_bytes()
        if expected is not None and sha256(value).hexdigest() != expected:
            raise ValueError("Frozen dependency differs: " + name)
        files[name] = value
    return files


def build(files, manifest):
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode="w", format=tarfile.PAX_FORMAT) as archive:
        for name, value in sorted({**files, INTERNAL: encode(manifest)}.items()):
            member = tarfile.TarInfo(name)
            member.size = len(value)
            archive.addfile(member, io.BytesIO(value))
    compressed = io.BytesIO()
    with gzip.GzipFile(fileobj=compressed, mode="wb", mtime=0, compresslevel=9) as out:
        out.write(raw.getvalue())
    value = compressed.getvalue()
    ARCHIVE.write_bytes(value)
    INDEX.write_bytes(encode({**manifest, "archive_sha256": sha256(value).hexdigest(),
                              "bytes": len(value), "bundle": ARCHIVE.name}))


def verify(extracted=False):
    files = payload()
    manifest = {"baseline_commit": PIN, "sha256": {
        name: sha256(value).hexdigest() for name, value in files.items()}}
    if extracted:
        if (ROOT / INTERNAL).read_bytes() != encode(manifest):
            raise ValueError("Extracted payload differs")
    else:
        value = ARCHIVE.read_bytes()
        expected = {**manifest, "archive_sha256": sha256(value).hexdigest(),
                    "bytes": len(value), "bundle": ARCHIVE.name}
        if json.loads(INDEX.read_bytes()) != expected:
            raise ValueError("External manifest differs")
        contents = {**files, INTERNAL: encode(manifest)}
        with tarfile.open(fileobj=io.BytesIO(value), mode="r:gz") as archive:
            if sorted(archive.getnames()) != sorted(contents):
                raise ValueError("Archive roster differs")
            for member in archive:
                if not member.isfile() or archive.extractfile(member).read() != contents[member.name]:
                    raise ValueError("Archive member differs: " + member.name)
        print("Archive SHA-256", expected["archive_sha256"], flush=True)
    print("Verified payload files", len(files), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--build", action="store_true")
    group.add_argument("--verify", action="store_true")
    group.add_argument("--verify-payload", action="store_true")
    args = parser.parse_args()
    if args.build:
        files = payload()
        build(files, {"baseline_commit": PIN, "sha256": {
            name: sha256(value).hexdigest() for name, value in files.items()}})
    verify(extracted=args.verify_payload)
