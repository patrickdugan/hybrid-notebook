import numpy as np

from common import NAMES, R, S, digest, dump, windows
from sources import DEV


def budget(raw):
    """Keep only the first quota hits. Fill an unspent budget at the end.
    Identical to online dispatch while quota > 0, forcing when left == quota."""
    out = np.zeros(len(raw), bool)
    for sl in windows(len(raw)):
        a = raw[sl]
        k = len(a) // 10
        if not k:
            continue
        b = out[sl]
        b[np.flatnonzero(a)[:k]] = True
        left = k - int(b.sum())
        if left:
            b[np.flatnonzero(~b)[-left:]] = True
        assert b.sum() == k
    return out


def raw_mask(code, tie, book):
    hit = code == 1
    ix = np.flatnonzero(code == 2)
    hit[ix] = np.random.default_rng(10357 + int(book)).random(len(ix)) < tie
    return hit


def quantile(x):
    k = len(x) // 10
    cut = float(np.partition(x, -k)[-k])
    tie = (k - int((x > cut).sum())) / int((x == cut).sum())
    return cut, tie


def rule(x, cut):
    return ((x > cut).astype("u1") + 2 * (x == cut).astype("u1")).astype("u1")


def select():
    scores = np.load(S / "rules.npy")
    dev = {}
    for b in DEV:
        with np.load(S / f"{b}-scores.npz") as f:
            base, other = f["stats"][0], f["stats"][1:]
            dev[b] = dict(
                rows=f["rows"],
                benefit=base[:, 0] - other[:, :, 0].mean(0),
                size=int(f["sizes"].sum()),
            )
    full = np.concatenate([x["rows"] for x in dev.values()])
    report = {}
    for i, name in enumerate(NAMES):
        cut, tie = quantile(scores[full, i])
        code = rule(scores[:, i], cut)
        books = {}
        for b, x in dev.items():
            raw = raw_mask(code[x["rows"]], tie, b)
            active = budget(raw)
            books[b] = dict(
                raw=float(raw.mean()),
                calls=float(active.mean()),
                gain=float(x["benefit"][active].sum() / x["size"]),
                available=float(x["benefit"].sum() / x["size"]),
            )
        gain = float(np.mean([v["gain"] for v in books.values()]))
        report[name] = dict(cut=cut, tie=tie, dev_bpb_saved=gain, books=books)
        print(name, cut, tie, gain, flush=True)
    pick = max(NAMES, key=lambda name: report[name]["dev_bpb_saved"])
    row = report[pick]
    code = rule(scores[:, NAMES.index(pick)], row["cut"])
    packed = np.pad(code, (0, (-len(code)) % 4)).reshape(-1, 4)
    packed = (
        packed[:, 0] + (packed[:, 1] << 2) + (packed[:, 2] << 4) + (packed[:, 3] << 6)
    ).astype("u1")
    path = R / "route.bin"
    packed.tofile(path)
    dump("dev", report)
    dump(
        "frozen",
        dict(
            name=pick,
            cut=row["cut"],
            tie=row["tie"],
            route_sha256=digest(path),
            bytes=packed.size,
            dev_sha256=digest(R / "dev.json"),
        ),
    )
    print("Selected", pick)


if __name__ == "__main__":
    select()
