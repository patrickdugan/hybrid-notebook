"""Verify immutable imported Git blob IDs without network access."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
manifest = json.loads((ROOT / "provenance/manifest.json").read_text())
seen = set()
for item in manifest["files"]:
    path = ROOT / item["path"]
    assert path.resolve().is_relative_to(ROOT), item["path"]
    assert item["path"] not in seen, item["path"]
    seen.add(item["path"])
    data = path.read_bytes()
    digest = hashlib.sha1(b"blob " + str(len(data)).encode("ascii") + b"\x00" + data).hexdigest()
    assert len(data) == item["bytes"] and digest == item["git_blob_sha"], item["path"]
assert len(seen) == manifest["imported_blob_count"]
assert len(manifest["omissions"]) == manifest["omission_count"]
print(json.dumps({"verified_imported_blobs": len(seen), "bytes": manifest["imported_bytes"],
                  "documented_omissions": manifest["omission_count"]}))
