"""Package TGB-08 and frozen CPU dependencies with SHA-256 receipts."""
import argparse
import gzip
from hashlib import sha256
import io
import json
from pathlib import Path
import tarfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PRIOR = HERE.parent / "tg07_budgeted_cfs"
ARCHIVE = HERE / "tgb08_cpu_repro.tar.gz"
INDEX = HERE / "BUNDLE_MANIFEST.json"
INTERNAL = "TGB08_PAYLOAD_MANIFEST.json"
BASELINE_COMMIT = "6ea3513a5fdd1b2c265629a047194abdcc982535"
PRIOR_MANIFEST_SHA256 = "14ade4029db25866507ce47aa2f673e60ae57154bc92fd79f91d8fc3744d5972"
PRIOR_ARCHIVE_SHA256 = "06e615b00ac461b184718192cb498330c5ba87f8b30a2c53250ea63d01767cb1"


def encode(data):
    return (json.dumps(data, indent=2, sort_keys=True) + "\n").encode()


def payload():
    prior_bytes = (PRIOR / "BUNDLE_MANIFEST.json").read_bytes()
    if sha256(prior_bytes).hexdigest() != PRIOR_MANIFEST_SHA256:
        raise ValueError("Frozen TGB-07 manifest changed")
    prior = json.loads(prior_bytes)
    names = ["sampler.py", "phase.py", "gates.py", "resources.py", "stream.py",
             "test_sampler.py", "validation.py", "study.py", "bundle.py", "verify.py",
             "README.md", "THEOREM.md", "RESULTS.md", "results/resources.json",
             "results/joint.json", "results/stream.json", "results/timings.json"]
    files = {HERE / name: None for name in names}
    files[ROOT / ".github/workflows/tgb08-fourier-sampler.yml"] = None
    files.update({ROOT / name: digest for name, digest in prior["sha256"].items()})
    files[PRIOR / "BUNDLE_MANIFEST.json"] = PRIOR_MANIFEST_SHA256
    files[PRIOR / "tgb07_cpu_repro.tar.gz"] = PRIOR_ARCHIVE_SHA256
    contents = {}
    for path, expected in files.items():
        name = path.relative_to(ROOT).as_posix()
        if ".." in Path(name).parts or path.is_symlink():
            raise ValueError(name)
        data = path.read_bytes()
        if expected is not None and sha256(data).hexdigest() != expected:
            raise ValueError("Frozen dependency changed: " + name)
        contents[name] = data
    return contents


def manifest(files):
    return {"baseline_commit": BASELINE_COMMIT,
            "sha256": {name: sha256(data).hexdigest() for name, data in files.items()}}


def build(files, index):
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode="w", format=tarfile.PAX_FORMAT) as tar:
        for name, data in sorted({**files, INTERNAL: encode(index)}.items()):
            member = tarfile.TarInfo(name)
            member.size = len(data)
            tar.addfile(member, io.BytesIO(data))
    compressed = io.BytesIO()
    with gzip.GzipFile(fileobj=compressed, mode="wb", mtime=0, compresslevel=9) as out:
        out.write(raw.getvalue())
    data = compressed.getvalue()
    ARCHIVE.write_bytes(data)
    INDEX.write_bytes(encode({**index, "bundle": ARCHIVE.name, "bytes": len(data),
                             "archive_sha256": sha256(data).hexdigest()}))


def verify(files, index):
    archive = ARCHIVE.read_bytes()
    digest = sha256(archive).hexdigest()
    if json.loads(INDEX.read_bytes()) != {**index, "bundle": ARCHIVE.name,
                                         "bytes": len(archive), "archive_sha256": digest}:
        raise ValueError("External manifest mismatch")
    expected = {**files, INTERNAL: encode(index)}
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:gz") as tar:
        if sorted(tar.getnames()) != sorted(expected):
            raise ValueError("Archive roster mismatch")
        for member in tar:
            if not member.isfile() or tar.extractfile(member).read() != expected[member.name]:
                raise ValueError(member.name)
    print("Archive SHA-256", digest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    for command in ("build", "verify", "verify-payload"):
        group.add_argument("--" + command, action="store_true")
    args = parser.parse_args()
    files = payload()
    index = manifest(files)
    if args.verify_payload:
        if (ROOT / INTERNAL).read_bytes() != encode(index):
            raise ValueError("Extracted payload mismatch")
    else:
        if args.build:
            build(files, index)
        verify(files, index)
    print("Verified payload files", len(files))
