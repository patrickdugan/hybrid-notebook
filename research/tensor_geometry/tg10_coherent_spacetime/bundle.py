"""Deterministic standalone coherent spacetime bundle with frozen source dependencies."""
import argparse
import gzip
from hashlib import sha256
import io
import json
from pathlib import Path
import tarfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PRIOR = HERE.parent / "tg09_depth_preflight"
PIN = "68a91dbe7fef94e46beed1525c46254145779a12"
PRIOR_MANIFEST = "45af875565beb1cae61dbf07087c777e34e90edd0a251df864255c5922fb340b"
ARCHIVE = HERE / "tgb10_spacetime_cpu_repro.tar.gz"
INDEX = HERE / "BUNDLE_MANIFEST.json"
INTERNAL = "TGB10_SPACETIME_PAYLOAD.json"


def encode(value):
    return (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()


def payload():
    prior = (PRIOR / "BUNDLE_MANIFEST.json").read_bytes()
    if sha256(prior).hexdigest() != PRIOR_MANIFEST:
        raise ValueError("Frozen TGB-09 manifest differs")
    frozen = json.loads(prior)
    roster = dict(frozen["sha256"])
    prefix = PRIOR.relative_to(ROOT).as_posix()
    roster[prefix + "/BUNDLE_MANIFEST.json"] = PRIOR_MANIFEST
    roster[prefix + "/" + frozen["bundle"]] = frozen["archive_sha256"]
    names = ["geometry.py", "pebbles.py", "frontier.py", "study.py", "test_geometry.py",
             "test_pebbles.py", "bundle.py", "verify.py", "requirements.txt", "THEOREM.md",
             "README.md", "RESULTS.md", "results/receipts.json"]
    roster.update({(HERE / name).relative_to(ROOT).as_posix(): None for name in names})
    roster[".github/workflows/tgb10-coherent-spacetime.yml"] = None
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
