"""Extract each public-domain book between its Project Gutenberg markers."""

import hashlib
import json
import re
import sys
from pathlib import Path

SOURCES = [
    ("dev", 55, "The-Wonderful-Wizard-of-Oz", "Baum"),
    ("dev", 35, "The-Time-Machine", "Wells"),
    ("dev", 236, "The-Jungle-Book", "Kipling"),
    ("test", 74, "The-Adventures-of-Tom-Sawyer", "Twain"),
    ("test", 120, "Treasure-Island", "Stevenson"),
    ("test", 17396, "The-Secret-Garden", "Burnett"),
    ("test", 289, "The-Wind-in-the-Willows", "Grahame"),
    ("test", 174, "The-Picture-of-Dorian-Gray", "Wilde"),
    ("test", 271, "Black-Beauty", "Sewell"),
    ("test", 215, "The-Call-of-the-Wild", "London"),
]
DEV = [str(i) for role, i, *_ in SOURCES if role == "dev"]
TEST = [str(i) for role, i, *_ in SOURCES if role == "test"]
if __name__ == "__main__":
    meta = {}
    for role, i, slug, author in SOURCES:
        src = Path(sys.argv[1]) / f"try-{i}.txt"
        buf = src.read_bytes()
        url = f"https://raw.githubusercontent.com/GITenberg/{slug}_{i}/master/{i}.txt"
        start = re.search(
            rb"(?m)^\*\*\* START OF THIS PROJECT GUTENBERG EBOOK .*?\n", buf
        ).end()
        stop = re.search(
            rb"(?m)^\*\*\* END OF THIS PROJECT GUTENBERG EBOOK ", buf
        ).start()
        text = buf[start:stop].strip().replace(b"\r\n", b"\n")
        assert text.isascii()
        Path(f"inputs/{i}.txt").write_bytes(text)
        meta[i] = dict(
            role=role,
            author=author,
            title=slug.replace("-", " "),
            url=url,
            raw_sha256=hashlib.sha256(buf).hexdigest(),
            bytes=len(text),
        )
    Path("sources.json").write_text(json.dumps(meta, indent=2))
