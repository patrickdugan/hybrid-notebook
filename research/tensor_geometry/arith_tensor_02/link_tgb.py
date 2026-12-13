"""Attach energy prices to the actual pinned TGB-18 Pareto compiler."""
import csv
import hashlib
import json
from pathlib import Path
import sys
import tempfile
from zipfile import ZipInfo, ZipFile

ROOT = Path(__file__).resolve().parent
TG = "tg18_physical_cost_geometry"
PIN = "856b4ac025d2f9e7bf0f3c12f62e448435dad495"
ARCHIVE = ROOT/"compiler_inputs.zip"
HASHES = {
    "tg17_physical_compiler/clifford.py": "ae935ba0bccc4d75fc652325f47843145f28786746b87f7a1b8e64c04ea7b539",
    "tg17_physical_compiler/compiler.py": "8445112a8877dc4492c0b8fb4d2c5cd63b115e21850655cb7abcd99f16aa1381",
    "tg17_physical_compiler/fixtures.py": "376504657da7cc6481eabf31b162d265e9e24d304fb84c51ebb8c86497a2d3df",
    "tg17_physical_compiler/audit.py": "32efbd65a701922137aacf19cb30dde35de93daaefe38ded9f96a10718d33d63",
    TG+"/pareto.py": "d44e40682369c5118ca1320b1fb88247b08d1f918c36143ae759025bc60d082d",
    TG+"/results/exact.json": "2dd32d0c4f8fefed44b05041d49c32bcb5df83e3232c854e91b7ce47de3a08e9",
    TG+"/results/ledger.csv": "330ce6d17faf70b215c4b2d5974a026656715f19b02ea556969ae8d1e75206eb",
}


def checked(name, content):
    if hashlib.sha256(content).hexdigest() != HASHES[name]:
        raise ValueError("TGB source drift: "+name)
    return content


def freeze(directory):
    """Optional rebuild from a pinned research/tensor_geometry directory."""
    files = {k: checked(k, (directory/k).read_bytes()) for k in sorted(HASHES)}
    with ZipFile(ARCHIVE, "w") as z:
        for name, raw in files.items():
            info = ZipInfo(name)
            info.create_system, info.external_attr = 3, 0o100644 << 16
            z.writestr(info, raw)


def inputs(dest):
    with ZipFile(ARCHIVE) as z:
        assert z.namelist() == sorted(HASHES)
        for name in HASHES:
            path = dest/name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(checked(name, z.read(name)))


def check_flight(row, gaussian):
    """First column immediately before send, no output adapter yet."""
    word = list(row["pre"])+[g for m in row["modules"] for layer in m for g in layer]
    h, matrix = gaussian(word)
    x = matrix[::4]
    # Real and imaginary parts of the off-diagonal, in Gaussian integers.
    assert sum(a*c+b*d for (a, b), (c, d) in zip(x[::2], x[1::2])) == 0
    assert sum(a*d-b*c for (a, b), (c, d) in zip(x[::2], x[1::2])) == 0
    assert all(2*sum(a*a+b*b for a, b in x[j::2]) == 2**h for j in (0, 1))
    w, cx, live, elapsed, distance = row["cost"]
    tick = 3+int(bool(row["pre"]))
    starts = [tick-sum(g[-1] == str(j) for g in row["pre"]) for j in (0, 1)]
    for module in row["modules"]:
        for layer in module:
            tick += 3 if layer[0].startswith("CX") else 1
    ready = [tick, tick+row["flight"]]
    for gate in row["post"]:
        ready[int(gate[-1])] += 1
    end = max(ready)+2
    assert live == 2*end-sum(starts) and elapsed == end+1
    assert w == len(word)+len(row["post"]) and cx == sum(g.startswith("CX") for g in word)
    return dict(start=tick, arrival=tick+row["flight"], resident=live-row["flight"],
                rails=1, mean="1/2", integrated_twice=row["flight"])


def source_check(dest):
    sys.path.insert(0, str(dest/TG))
    import pareto
    from audit import gaussian
    exact = json.loads((dest/TG/"results/exact.json").read_bytes())
    pareto.verify_labels()
    answer = {}
    for name in ("short", "tradeoff"):
        net = pareto.instance(name)
        rows = pareto.solve(net)
        count, brute = pareto.cartesian(net)
        original = exact["cases"][name]
        assert count == original["label_pairs_before_link"]
        assert sorted(brute) == sorted(tuple(r["cost"]) for r in rows)
        assert json.loads(json.dumps(rows)) == [
            {k: v for k, v in row.items() if k != "cone"} for row in original["shared"]]
        flight = [check_flight(row, gaussian) for row in rows]
        # On each fixed route the travelling reduced state is I/2. Thus these
        # charges are identical across all frame choices on that route.
        winners = []
        for integrated in (0, 2, 6):
            prices = (1, 1, 1, 1, 5, 2, integrated)
            def score2(cost, delay):
                return pareto.dot(prices, tuple(2*x for x in cost)+(1, delay))
            best, i = min((score2(r["cost"], r["flight"]), i) for i, r in enumerate(rows))
            assert best == min(score2(x, dict(pareto.LINKS)[x[-1]]) for x in brute)
            winners.append(dict(prices=prices, index=i, twice_score=best))
        answer[name] = dict(cartesian_pairs=count, rows=rows, flights=flight, winners=winners)

    # TGB-18 serial BASE objective. A Bell service is assigned ONE flying
    # half at unit gap, assumed to fly throughout its 10,000 ns service.
    with (dest/TG/"results/ledger.csv").open(newline="") as f:
        ledger = [r for r in csv.DictReader(f) if r["architecture"] == "split"
                  and r["fixture"] == "adder"]
    augmented = []
    for row in ledger:
        v = tuple(int(row[x]) for x in ("logical", "cx", "bridge", "bell", "wire_ns", "ns"))
        assert pareto.dot(v, (1000, 4000, 6000, 100000, 1, 10)) == int(row["score"])
        assert v[4] == int(row["reserved"])*v[5]
        doubled = pareto.dot(tuple(2*x for x in v)+(v[3], 10000*v[3]),
                              (1000, 4000, 6000, 100000, 1, 10, 2, 1))
        augmented.append(dict(strategy=row["strategy"], cost=v, twice_score=doubled))
    assert len(augmented) == 3
    return dict(pin=PIN, exact=answer, conditional_split=augmented)


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--freeze":
        freeze(Path(sys.argv[2]))
    else:
        with tempfile.TemporaryDirectory() as tmp:
            inputs(Path(tmp))
            result = source_check(Path(tmp))
            raw = (json.dumps(result, sort_keys=True, indent=2)+"\n").encode()
            path = ROOT/"COMPILER.json"
            if sys.argv[1:] == ["--write"]:
                path.write_bytes(raw)
            assert path.read_bytes() == raw
            print("PASS exact TGB-18 rows and Cartesian checks", hashlib.sha256(raw).hexdigest())
