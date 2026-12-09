"""Verify the original NATIVE03 CI archive without device access or SDKs."""
import argparse
import hashlib
import json
import statistics
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
M = json.loads((HERE / "ci-verification.json").read_text())

def ck(ok, msg):
    if not ok:
        raise ValueError(msg)

def close(x, y):
    return abs(x - y) < 1e-12

def run(path):
    raw = path.read_bytes()
    ck(len(raw) == M["artifact"]["bytes"], "archive length")
    ck(hashlib.sha256(raw).hexdigest() == M["artifact"]["sha256"], "archive digest")
    with zipfile.ZipFile(path) as z:
        ck(z.testzip() is None, "ZIP CRC")
        ck(set(z.namelist()) == {m["name"] for m in M["artifact"]["members"]}, "members")
        for m in M["artifact"]["members"]:
            b = z.read(m["name"])
            ck(len(b) == m["bytes"] and hashlib.sha256(b).hexdigest() == m["sha256"], m["name"])
            ck(hashlib.sha1(f"blob {len(b)}\0".encode() + b).hexdigest() == m["gitBlob"], "Git blob identity")
        d = json.loads(z.read("receipt.json"))
        s = json.loads(z.read("summary.json"))
        progress = [json.loads(line) for line in z.read("progress.jsonl").splitlines()]
        ck(s == {k:v for k,v in d.items() if k != "rows"}, "summary identity")
        ck(progress == [{k:v for k,v in r.items() if k != "histogram"} for r in d["rows"]], "progress identity")
        ck(z.read("summary.json") == (HERE / "summary.json").read_bytes(), "committed summary")
        ck(z.read("progress.jsonl") == (HERE / "progress.jsonl").read_bytes(), "committed progress")
    ck(len(d["rows"]) == 48, "roster")
    pairs = {}
    for row in d["rows"]:
        h = row["histogram"]
        ck(len(h) == 16 and all(len(a) == 16 for a in h), "shape")
        ck(min(v for a in h for v in a) >= -1e-11, "nonnegative")
        ck(abs(sum(v for a in h for v in a) - 1) < 1e-9, "mass")
        labels = [((i * 7 + 8) // 16) % 7 for i in range(16)]
        accepted = [(x,y) for x in range(16) for y in range(16)
                    if labels[x] and (labels[y] - row["d"] * labels[x]) % 7 == 0]
        ck(close(sum(h[x][y] for x,y in accepted), row["recovery"]), "finite scorer")
        ck(close(len(accepted) / 256, row["uniform"]), "uniform")
        group = pairs.setdefault((row["model"],row["d"]), {})
        ck(row["arm"] not in group, "duplicate row")
        group[row["arm"]] = row
    for s in d["summary"]:
        ps = [p for (name,k),p in pairs.items() if name == s["model"]]
        ck(len(ps) == 6 and all(set(p) == {"retained","reset_work"} for p in ps), "paired roster")
        a = [p["retained"]["recovery"] for p in ps]
        b = [p["reset_work"]["recovery"] for p in ps]
        gap = min(x-y for x,y in zip(a,b))
        margin = min(p["retained"]["recovery"] - p["retained"]["uniform"] for p in ps)
        ck(close(statistics.mean(a),s["retainedMean"]) and close(statistics.mean(b),s["resetMean"]), "means")
        ck(close(gap,s["minimumGap"]) and close(margin,s["minimumUniformMargin"]), "minima")
        ck(s["modeledScreenPass"] == (gap >= .05 and margin >= .05), "screen")
    ck(d["qpuSeconds"] == 0 and not d["hardwareReady"], "offline boundary")
    print("PASS: 48 histograms, 4 model summaries, archive/member hashes and committed receipt identities")

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    run(p.parse_args().archive)
