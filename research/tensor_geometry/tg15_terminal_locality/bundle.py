"""Build from pinned Git objects or replay a clean CPU payload offline."""
import argparse
import gzip
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path, PurePosixPath
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
TG = "research/tensor_geometry/"
STUDY = TG+"tg15_terminal_locality/"
BASE = "8c47bf3ed24dc6fcf8b3bc13d2b8249b6384a958"
COMMON = "9ced7dc71d288074a52f2726eda3fd613e513e29"
RESTORED = {
    "tg11_sampler_cut": ("c9c5b74c13cdf2fbd4c6f063651e9f809fc4ac90", "sampler_cut.py"),
    "tg12_arithmetic_cut": ("edcf7f520c9aecb26c3eeb348fe0df28ac54ff01", "audit_cut.py"),
    "tg13_storage_generation": ("7f40c52d9a1e7a757e645dd31d0a3a5efdc50786", "study_joint.py"),
}
PREFLIGHT = TG+"tg14_locality_preflight/tgb14_locality_cpu_repro.tar.gz"
PREFLIGHT_SHA = "f5048f6cf8afa8dfaf60eb7a40ccdf23caae9cd29473cee0ceed093337bcd8dd"
INDEX = HERE / "BUNDLE_MANIFEST.json"
ARCHIVE = HERE / "tgb15_terminal_locality_cpu_repro.tar.gz"
CURRENT = [".github/workflows/tgb15-terminal-locality.yml"] + [STUDY+name for name in (
    "README.md", "THEOREM.md", "NETWORKS.md", "bounds.py", "instruments.py",
    "networks.py", "verify.py", "test_bounds.py", "test_instruments.py", "bundle.py",
    "requirements.txt", "receipt.json")]
DEPENDENCIES = [
    "tg04_qpeak", "tg05_clean_mac", "tg06_seven_field", "tg07_budgeted_cfs",
    "tg08_fourier_sampler", "tg09_depth_preflight",
]
RECEIPTS = [
    "tg07_budgeted_cfs/results/optimized.json", "tg08_fourier_sampler/results/joint.json",
    "tg08_fourier_sampler/results/resources.json", "tg09_depth_preflight/results/audit.json",
]


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def digest(raw):
    return sha256(raw).hexdigest()


def encode(data):
    return (json.dumps(data, indent=2, sort_keys=True)+"\n").encode()


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def members(raw, mode="r:gz"):
    result = {}
    with tarfile.open(fileobj=BytesIO(raw), mode=mode) as tar:
        for item in tar:
            name = item.name
            path = PurePosixPath(name)
            require(name and not path.is_absolute() and ".." not in path.parts
                    and "\\" not in name and ":" not in name and name == path.as_posix(), name)
            if item.isdir() and mode == "r:":
                continue
            require(item.isfile() and name not in result, name)
            result[name] = tar.extractfile(item).read()
    return result


def pin_files():
    require(git("rev-parse", BASE+"^").decode().strip() == COMMON, "preflight parent")
    prior = COMMON
    files = {}
    for folder, (commit, _) in RESTORED.items():
        require(git("rev-parse", commit+"^").decode().strip() == prior, "recovery chain")
        data = members(git("archive", "--format=tar", commit, "--", TG+folder), "r:")
        require(TG+folder+"/receipt.json" in data, "missing original receipt")
        files.update(data)
        prior = commit
    names = ["LICENSE", PREFLIGHT, TG+"tg14_locality_preflight/README.md",
             TG+"tg08_fourier_sampler/THEOREM.md"]
    names.extend(TG+item for item in RECEIPTS)
    for study in DEPENDENCIES:
        prefix = TG+study+"/"
        names.extend(path for path in git("ls-tree", "-r", "--name-only", BASE, "--", prefix)
                     .decode().splitlines() if path.endswith(".py") and "/" not in path[len(prefix):]
                     and not path[len(prefix):].startswith(("test_", "bundle", "plot_", "package_", "verify.")))
    core = members(git("archive", "--format=tar", BASE, "--", *names), "r:")
    require(sorted(core) == sorted(names), "baseline dependency roster")
    for path, raw in core.items():
        require((ROOT/path).read_bytes() == raw, "modified baseline "+path)
    files.update(core)
    require(digest(files[PREFLIGHT]) == PREFLIGHT_SHA, "preflight pin")
    for name in CURRENT:
        files[name] = (ROOT/name).read_bytes()
    return files


def manifest(files):
    return dict(parent=BASE, common=COMMON, recovered={k: v[0] for k, v in RESTORED.items()},
                sha256={path: digest(raw) for path, raw in files.items()})


def pack(files):
    output = BytesIO()
    payload = {**files, "TGB15_PAYLOAD.json": encode(manifest(files))}
    with gzip.GzipFile(filename="", fileobj=output, mode="wb", mtime=0, compresslevel=9) as stream:
        with tarfile.open(fileobj=stream, mode="w", format=tarfile.USTAR_FORMAT) as tar:
            for name, content in sorted(payload.items()):
                member = tarfile.TarInfo(name)
                member.size = len(content)
                member.mode = 0o644
                member.mtime = member.uid = member.gid = 0
                member.uname = member.gname = ""
                tar.addfile(member, BytesIO(content))
    return output.getvalue()


def index(files, raw):
    return encode({**manifest(files), "archive": ARCHIVE.name,
                   "archive_sha256": digest(raw), "bytes": len(raw)})


def checked_archive(compare_git=False):
    raw = ARCHIVE.read_bytes()
    require(digest(raw) == json.loads(INDEX.read_bytes())["archive_sha256"], "archive digest")
    contents = members(raw)
    internal = contents.pop("TGB15_PAYLOAD.json")
    require(encode(manifest(contents)) == internal and index(contents, raw) == INDEX.read_bytes(),
            "payload or index differs")
    for name in CURRENT:
        require((ROOT/name).read_bytes() == contents[name], "stale archive "+name)
    if compare_git:
        require(pin_files() == contents, "payload differs from pinned Git objects")
    require(pack(contents) == raw, "archive rebuild differs")
    print("PASS archive", digest(raw), len(raw), "bytes", len(contents), "payload files", flush=True)
    return {**contents, "TGB15_PAYLOAD.json": internal}


def copy(files, root):
    for name, content in files.items():
        dst = root / name
        dst.parent.mkdir(parents=True, exist_ok=True)
        with dst.open("xb") as f:
            f.write(content)


def run(directory, *args):
    env = dict(os.environ, OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1", MKL_NUM_THREADS="1",
               PYTHONDONTWRITEBYTECODE="1", PYTHONNOUSERSITE="1", PYTHONPATH="")
    subprocess.run([sys.executable, "-B", *args], cwd=directory, env=env, check=True)


def replay_payload(root):
    internal = (root/"TGB15_PAYLOAD.json").read_bytes()
    files = {path: (root/path).read_bytes() for path in json.loads(internal)["sha256"]}
    require(encode(manifest(files)) == internal, "extracted payload mismatch")
    raw = files[PREFLIGHT]
    require(digest(raw) == PREFLIGHT_SHA, "preflight archive")
    old = members(raw)
    sums = dict(line.split("  ", 1)[::-1] for line in old.pop("SHA256SUMS").decode().splitlines())
    require(sums == {k: digest(v) for k, v in old.items()}, "preflight members")
    with TemporaryDirectory() as tmp:
        copy(old, Path(tmp))
        run(tmp, "verify.py", "-v")
        run(tmp, "verify.py", "--receipt")
    for folder, (_, script) in RESTORED.items():
        path = root / TG / folder
        run(path, "-m", "unittest", "discover", "-v")
        run(path, script)
    run(root/STUDY, "-m", "unittest", "discover", "-v")
    run(root/STUDY, "verify.py")
    require(all((root/k).read_bytes() == v for k, v in files.items()), "replay modified sources")
    print("PASS TGB-11 through TGB-15 CPU replay")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    for arg in ("build", "check-git", "replay", "payload"):
        group.add_argument("--"+arg, action="store_true")
    options = parser.parse_args()
    if options.build:
        source = pin_files()
        data = pack(source)
        ARCHIVE.write_bytes(data)
        INDEX.write_bytes(index(source, data))
        checked_archive()
    elif options.check_git:
        checked_archive(True)
    elif options.replay:
        with TemporaryDirectory() as tmp:
            copy(checked_archive(), Path(tmp))
            replay_payload(Path(tmp))
    else:
        replay_payload(ROOT)
