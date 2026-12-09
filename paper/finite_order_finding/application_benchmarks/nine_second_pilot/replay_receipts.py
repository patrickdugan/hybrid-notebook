"""Verify the archived read-only pilot handoff without accessing IBM Quantum."""

import argparse
import gzip
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from review_admission import digest, load_physical


def verify(root):
    manifest = json.loads((root / "artifact-sha256.json").read_bytes())
    files = {p.relative_to(root).as_posix() for p in root.rglob("*")
             if p.is_file() and p.name != "artifact-sha256.json"}
    if files != set(manifest):
        raise ValueError("Archive file roster")
    for name, expected in manifest.items():
        if digest(root / name) != expected:
            raise ValueError("Digest mismatch " + name)

    with TemporaryDirectory(prefix="shor-pilot-replay-") as tmp:
        packet, physical = Path(tmp) / "packet", Path(tmp) / "physical"
        packet.mkdir()
        physical.mkdir()
        for folder, names in ((packet, ("manifest.json", "historical-local.qpy")), (physical, ("physical.qpy",))):
            for name in names:
                (folder / name).write_bytes(gzip.decompress((root / f"{name}.gz").read_bytes()))
        (physical / "embedding.json").write_bytes((root / "embedding.json").read_bytes())
        planned, embedding, _, fingerprints = load_physical(packet, physical)

    gate = json.loads((root / "admission.json").read_bytes())
    mixed = json.loads((root / "mixed-shot-test.json").read_bytes())
    timing = json.loads(gzip.decompress((root / "timing.json.gz").read_bytes()))
    checks = mixed["sdk_checks"]
    if not (gate["status"] == "HOLD_DEVICE" and gate["embedding"] == embedding
            and gate["fingerprints"] == fingerprints and gate["live_recursive_isa_verified"] == 16
            and gate["qpu_seconds_spent"] == gate["submission_attempts"] == 0
            and not gate["authorization_requested"] and gate["conservative_complete_charge_bound_s"] is None
            and mixed["pub_roster"] == [{"id": row["id"], "shots": row["shots"]} for row in planned["rows"]]
            and mixed["total_shots"] == 7168 and not mixed["execution_envelope_created"]
            and "same number of shots" in checks["executor_sampler"]["error"]
            and "different 'shots' across pubs is not supported" in checks["server_side_sampler"]["error"]
            and checks["server_side_sampler"]["mock_transport_calls"] == 0
            and len(timing["local_asap"]) == 16 and all(r["verified_locally"] for r in timing["local_asap"])
            and not timing["provider_schedule_available"]):
        raise ValueError("Frozen roster or admission evidence")
    print(f"Verified {len(manifest)} receipt hashes, 16 recursive circuit identities and the HOLD_DEVICE record.")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("receipts", type=Path)
    verify(p.parse_args().receipts)
