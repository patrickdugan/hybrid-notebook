"""Package the CPU study and its frozen dependencies with an internal SHA-256 index."""
import argparse
import gzip
from hashlib import sha256
import io
import json
from pathlib import Path
import tarfile

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / "tg04_qpeak"
ROOT = HERE.parents[2]
ARCHIVE = HERE / "tgb05_cpu_repro.tar.gz"
INDEX = HERE / "BUNDLE_MANIFEST.json"
INTERNAL = "TGB05_PAYLOAD_MANIFEST.json"
RESOURCE = "5fd1af4bfc3b3755080c4f4362c9e089bfa78b8e"


def encode(data):
    return (json.dumps(data, indent=2, sort_keys=True) + "\n").encode()


def payload():
    # Include only the named study files and the TGB-04 indexed payload.
    handoff = json.loads((HERE / "RESOURCE_MANIFEST.json").read_bytes())
    prior = json.loads((BASE / "BUNDLE_MANIFEST.json").read_bytes())
    names = ["clean_mac.py", "check_mac.py", "candidate.py", "study.py", "test_clean_mac.py",
             "THEOREM.md", "RESULTS.md", "bundle.py", "verify.py", "RESOURCE_MANIFEST.json",
             "results/arithmetic.json", "results/points.json", "results/fixed.json",
             "results/peak.json", "results/frontier.json"]
    files = {HERE / name: None for name in names}
    files.update({HERE / k: v for k, v in handoff["handoff_payload_sha256"].items()})
    files.update({ROOT / k: v for k, v in handoff["workflow_sha256"].items()})
    files.update({ROOT / k: v for k, v in prior["payload_sha256"].items()})
    files[BASE / "BUNDLE_MANIFEST.json"] = None
    files[ROOT / handoff["baseline_archive"]["path"]] = handoff["baseline_archive"]["sha256"]
    contents = {}
    for path, expected in files.items():
        name = path.relative_to(ROOT).as_posix()
        if ".." in Path(name).parts or path.is_symlink():
            raise ValueError(name)
        data = path.read_bytes()
        if expected and sha256(data).hexdigest() != expected:
            raise ValueError("Frozen file changed: " + name)
        contents[name] = data
    return contents


def manifest(files):
    return {"resource_commit": RESOURCE,
            "sha256": {name: sha256(data).hexdigest() for name, data in files.items()}}


def build(files, index):
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode="w", format=tarfile.PAX_FORMAT) as tar:
        for name, data in sorted({**files, INTERNAL: encode(index)}.items()):
            info = tarfile.TarInfo(name)
            info.size = len(data)
            tar.addfile(info, io.BytesIO(data))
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
    if json.loads(INDEX.read_bytes()) != {**index, "bundle": ARCHIVE.name, "bytes": len(archive),
                                          "archive_sha256": digest}:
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
