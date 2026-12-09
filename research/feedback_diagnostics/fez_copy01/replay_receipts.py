"""Reproduce FEZ-COPY01 from the shareable receipts with no provider connection."""

import argparse
import gzip
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from qiskit_ibm_runtime.decoders.executor.decoder import ExecutorResultDecoder
from qiskit_ibm_runtime.decoders.executor_sampler.decoder import ClientSideSamplerResultDecoder

from operate import plan
from prepare_live import SHOTS, ck, digest, fingerprint, frozen, verify_runtime_params, versions


HERE = Path(__file__).resolve().parent


def verify_window(folder, key, ordered, raw):
    params = json.loads(gzip.decompress((folder / "provider-inputs.json.gz").read_bytes()))
    sent = json.loads(gzip.decompress((folder / "submitted-envelope.json.gz").read_bytes()))
    ck(params == sent["params"] == json.loads(raw)["params"], "Provider and frozen envelope parameters")
    fingerprints = verify_runtime_params(params, ordered, key["executionOptions"]["rep_delay"], shots=SHOTS)
    ck(fingerprints == {c.name: fingerprint(c) for c in ordered}, "Stored provider circuit fingerprints")
    raw_result = gzip.decompress((folder / "provider-result.json.gz").read_bytes()).decode()
    decoded = ClientSideSamplerResultDecoder.decode(ExecutorResultDecoder.decode(raw_result))
    counts = {c.name: getattr(pub.data, c.cregs[0].name).get_counts() for c, pub in zip(ordered, decoded, strict=True)}
    ck(counts == json.loads((folder / "counts.json").read_bytes()), "Raw provider counts replay")
    ck(json.loads(raw_result)["metadata"].get("chunk_timing")
       == json.loads((folder / "execution-chunks.json").read_bytes()), "Execution chunk receipt")


def replay(bundle):
    versions()
    manifest = json.loads((bundle / "artifact-sha256.json").read_bytes())
    ck(set(manifest) == {f.relative_to(bundle).as_posix() for f in bundle.rglob("*")
                         if f.is_file() and f.name != "artifact-sha256.json"}, "Manifest file roster")
    for name, expected in manifest.items():
        ck(digest((bundle / name).read_bytes()) == expected, f"Artifact SHA-256 {name}")
    archive = bundle / "fez-copy01-original.zip"
    frozen(archive)
    live = bundle / "live"
    admission = json.loads((live / "admission.json").read_bytes())
    with TemporaryDirectory(prefix="fez-copy01-replay-") as temp:
        root = Path(temp)
        p = root / "live"
        p.mkdir()
        (p / "admission.json").write_bytes((live / "admission.json").read_bytes())
        if admission.get("localSerializationPassed"):
            (p / "physical.qpy").write_bytes(gzip.decompress((live / "physical.qpy.gz").read_bytes()))
            for i in (1, 2):
                name = f"window{i}-envelope.json.gz"
                (p / name).write_bytes((live / name).read_bytes())
        result_file = bundle / "analysis.json"
        result = json.loads(result_file.read_bytes()) if result_file.exists() else None
        n = len(result["windows"]) if result else 0
        for i in range(1, 3 if admission.get("localSerializationPassed") else 1):
            _, key, ordered, raw = plan(p, i)
            matched = verify_runtime_params(json.loads(raw)["params"], ordered, key["executionOptions"]["rep_delay"], shots=SHOTS)
            ck(matched == {c.name: fingerprint(c) for c in ordered}, "Frozen wire fingerprints")
            if i <= n:
                verify_window(live / f"window{i}", key, ordered, raw)
        if n:
            cpu = root / "cpu"
            with ZipFile(archive) as z:
                z.extractall(cpu)
            analysis = root / "analysis.json"
            subprocess.run([sys.executable, str(HERE / "analyze.py"), "analyze", "--bundle", str(cpu), "--counts",
                            *(str(live / f"window{i}/counts.json") for i in range(1, n + 1)), "--execution",
                            *(str(live / f"window{i}/execution.json") for i in range(1, n + 1)),
                            "--out", str(analysis)], check=True, stdout=subprocess.DEVNULL)
            ck(json.loads(analysis.read_bytes()) == result, "All 64 registered result rows")
    print(f"Verified {len(manifest)} artifact hashes and independently replayed {n} provider windows.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--bundle", type=Path, required=True)
    replay(p.parse_args().bundle)
