"""Regenerate the release manifest when intentionally preparing a new version."""
from hashlib import sha256
from pathlib import Path


if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    artifacts = [p for pattern in ("*.py", "*.md", "requirements.txt", "frontier.png",
                                   "data/*", "pilot/*") for p in root.glob(pattern) if p.is_file()]
    lines = [f"{sha256(p.read_bytes()).hexdigest()}  {p.relative_to(root).as_posix()}\n"
             for p in sorted(artifacts, key=lambda p: p.as_posix())]
    (root/"SHA256SUMS").write_bytes("".join(lines).encode("utf-8"))
