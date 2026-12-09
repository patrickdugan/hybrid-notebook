"""Verify the frozen CPU bundle, provider receipts and registered analysis offline."""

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
from prepare_live import SHOTS, ck, digest, frozen, verify_runtime_params, versions

HERE = Path(__file__).resolve().parent


def replay(bundle):
    versions()
    manifest = json.loads((bundle / "artifact-sha256.json").read_bytes())
    ck(set(manifest) == {p.relative_to(bundle).as_posix() for p in bundle.rglob("*") if p.is_file()
                         and p.name != "artifact-sha256.json"}, "Manifest extent")
    for name, expected in manifest.items():
        ck(digest((bundle / name).read_bytes()) == expected, "Artifact hash " + name)
    archive = bundle / "fez-spin05-original.zip"
    frozen(archive)
    live = bundle / "live"
    record = json.loads((live / "admission.json").read_bytes())
    with TemporaryDirectory(prefix="fez-spin05-replay-") as folder:
        tmp = Path(folder)
        if record.get("localSerializationPassed"):
            (tmp / "admission.json").write_bytes((live / "admission.json").read_bytes())
            (tmp / "physical.qpy").write_bytes(gzip.decompress((live / "physical.qpy.gz").read_bytes()))
            wire_name = "runtime-envelope.json.gz"
            (tmp / wire_name).write_bytes((live / wire_name).read_bytes())
            admission, ordered, raw = plan(tmp)
            params = json.loads(raw)["params"]
            matched = verify_runtime_params(params, ordered, admission["executionOptions"]["rep_delay"], shots=SHOTS)
            ck(matched == admission["physicalFingerprints"], "Frozen wire fingerprints")
        analyzed = bundle / "analysis.json"
        if analyzed.exists():
            provider = json.loads(gzip.decompress((live / "provider-inputs.json.gz").read_bytes()))
            sent = json.loads(gzip.decompress((live / "submitted-envelope.json.gz").read_bytes()))
            ck(provider == sent["params"] == params, "Provider, submitted and frozen parameters")
            raw_result = gzip.decompress((live / "provider-result.json.gz").read_bytes()).decode()
            result = ClientSideSamplerResultDecoder.decode(ExecutorResultDecoder.decode(raw_result))
            counts = {c.name: getattr(r.data, c.cregs[0].name).get_counts()
                      for c, r in zip(ordered, result, strict=True)}
            ck(counts == json.loads((live / "counts.json").read_bytes()), "Raw provider counts")
            ck(json.loads(raw_result)["metadata"].get("chunk_timing")
               == json.loads((live / "execution-chunks.json").read_bytes()), "Provider chunk timings")
            cpu = tmp / "cpu"
            with ZipFile(archive) as z:
                z.extractall(cpu)
            replayed = tmp / "analysis.json"
            subprocess.run([sys.executable, str(HERE / "analyze.py"), "analyze", "--bundle", str(cpu), "--counts",
                            str(live / "counts.json"), "--execution", str(live / "execution.json"),
                            "--out", str(replayed)], check=True, stdout=subprocess.DEVNULL)
            ck(json.loads(replayed.read_bytes()) == json.loads(analyzed.read_bytes()), "Registered analysis")
    print(f"Verified {len(manifest)} archive hashes, frozen inputs and any saved registered results.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--bundle", type=Path, required=True)
    replay(p.parse_args().bundle)
