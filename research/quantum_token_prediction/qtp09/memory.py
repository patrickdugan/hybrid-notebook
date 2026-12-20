"""Additional absolute resident-set observations from single-case Linux processes."""

import json
import subprocess
import sys

import torch

from index9 import CUTS, Index, dump, rss
from serve import Stream
from study import tokenizer


@torch.inference_mode()
def measure(kind, c):
    lazy = rss()
    tok = tokenizer()
    prompt = tok.encode(b"The morning was clear and the light had returned. " * 12)[:64]
    x = torch.from_numpy(prompt).view(1, -1)
    idx = Index(c, verify=False) if kind != "network" else None
    if idx:
        idx.resident()
    s = Stream(kind, idx)
    for _ in range(4):
        for i in range(64):
            s.step(x, i)
    return dict(initial=lazy, warm=rss(), mapped=idx.resident() if idx else 0)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print(json.dumps(measure(sys.argv[1], int(sys.argv[2]))))
    else:
        values = {}
        for kind in ("network", "scalar", "hybrid"):
            for c in (1,) if kind == "network" else CUTS:
                key = kind if kind == "network" else f"{kind}-{c}"
                values[key] = json.loads(
                    subprocess.check_output([sys.executable, "memory.py", kind, str(c)])
                )
                print(key, values[key], flush=True)
        dump("rss", values)
