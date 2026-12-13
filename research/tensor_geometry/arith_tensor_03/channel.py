"""TGB-18 extension for a declared identity channel on three input digits."""
from fractions import Fraction as Q
import hashlib
from itertools import product
import json
import os
from pathlib import Path
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
PIN = "856b4ac025d2f9e7bf0f3c12f62e448435dad495"
INPUT = "c420540998aae9ff861fc2fc14db6d7c2079b494d04353f95c43a34185e9f162"
B = (Q(1, 5), Q(1, 3), Q(1, 2))
FORWARD = (4, 2, 10)
REVERSE = (16, 16, 1)
NAMES = ("gates", "CX", "live", "latency", "distance", "entry", "flight_energy_time",
         "classical_bits", "measurements", "bell_services", "hub_orders")
# Latency and qubit-ticks include the classical correction window.
RATES = {"calendar": (1, 2, 1, 2, 7, 1, 1, 1, 2, 3, 80),
         "spectral": (1, 2, 1, 2, 7, 80, 9, 1, 2, 3, 80),
         "hub": (1, 2, 1, 2, 7, 180, 3, 1, 2, 3, 1),
         "distance": (1, 2, 1, 2, 50, 80, 1, 1, 2, 3, 80)}


def load_tgb(dest):
    archive = ROOT/"compiler_inputs.zip"
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == INPUT
    with zipfile.ZipFile(archive) as z:
        assert len(z.namelist()) == 7
        for name in z.namelist():
            out = (dest/name).resolve()
            assert out.is_relative_to(dest.resolve())
            out.parent.mkdir(exist_ok=True, parents=True)
            out.write_bytes(z.read(name))
    sys.path.insert(0, str(dest/"tg18_physical_cost_geometry"))
    import pareto
    from audit import gaussian, encode
    from compiler import SETUP, INIT, MEASURE, RESET
    assert (SETUP, INIT, MEASURE, RESET) == (1, 2, 2, 1)
    assert pareto.NAMES == NAMES[:5]
    assert pareto.LINKS == ((3, 3), (4, 2))
    rows = pareto.solve(pareto.instance("short"))
    pinned = json.loads((dest/"tg18_physical_cost_geometry/results/exact.json").read_bytes())
    assert json.loads(json.dumps(rows)) == [
        {k: v for k, v in p.items() if k != "cone"}
        for p in pinned["cases"]["short"]["shared"]]
    for row in rows:
        word = tuple(row["pre"])+tuple(g for m in row["modules"] for l in m for g in l)
        assert not row["post"]
        assert tuple(encode(gaussian(word))[::4]) == (9, 0, 0, 9)
        d = row["flight"]
        assert tuple(row["cost"]) == (3, 2, 17+2*d, 13+d, 6-d)
    return pareto, rows


def add(x, y):
    return tuple(u+v for u, v in zip(x, y, strict=True))


def option(i, mode, distance, delay, rows):
    # Live counts always include all three channel slots. At the Bell
    # measurement one slot transfers to the retained output. The input and
    # Alice's Bell half both stay live for six additional ticks.
    if mode == "F":
        e = FORWARD[i]*B[i]
        return (0, 0, 3*delay, delay, distance, e, e*delay, 0, 0, 0, 0)
    if mode == "R":
        # Remove the fixture readout/reset, retaining the exact Bell state.
        w, cx, live, t, dist = next(m["cost"] for m in rows if m["flight"] == delay)
        live, t = live-4, t-3
        e = Q(REVERSE[i], 2)
        hub = 0
    else:
        # Two concurrent disjoint flights from the hub, both paid.
        assert mode == "H"
        w, cx, live, t, dist = 3, 2, 13+2*delay, 10+delay, 2*distance
        e, hub = Q(1), 1
    # CX, H and two correction slots. Both bits and both measurements count.
    return (w+4, cx+1, 3*(t+12)+live+12, t+12, dist, e, e*delay, 2, 2, 1, hub)


def sweep(path, test=False):
    """Independent reservation sweep. Only event durations and endpoints."""
    now = 0
    gates = cx = dist = bits = measured = bells = hub = 0
    e = integrated = Q(0)
    spans = []
    if test:
        now = 7  # setup, init, rotations, parallel CX
        spans.extend([(3, 7)]*6)
        gates, cx = 6, 3
    start = now
    for i, (mode, length, delay) in enumerate(path):
        entry = FORWARD[i]*B[i]
        dist += length
        if mode == "F":
            now += delay
        else:
            entry = Q(REVERSE[i], 2)
            if mode == "H":
                dist += length
                hub += 1
                entry = Q(1)
            bells += 1
            now += 3
            # The idle first wire is initialized just in time for CX.
            spans.extend([(now, now+7+delay), (now+1, now+7+delay)])
            for gate in ("H", "CX", "CX"):
                gates += 1
                cx += gate == "CX"
                now += 3 if gate == "CX" else 1
            now += delay
            finish = now+3+1+2
            spans.extend([(now, finish)]*2)
            now = finish+1+3+2
            gates += 4
            cx += 1
            measured += 2
            bits += 2
        e += entry
        integrated += entry*delay
    if test:
        # Three dedicated unit-gap returns to the trusted station, in
        # parallel, then invert the preparation and destructively test.
        spans.extend([(start, now+3+4+2)]*6)
        now += 3+4+2+1+3
        gates += 6
        cx += 3
        e += sum(B)
        integrated += 3*sum(B)
        dist += 9
        bits += 1
        measured += 6
    else:
        spans.extend([(start, now)]*3)
    live = sum(1 for i in range(now) for l, h in spans if l <= i < h)
    return (gates, cx, live, now, dist, e, integrated, bits, measured, bells, hub)


def audit_cost(x):
    # The trusted reference stays live through the complete delivery.
    return add(x, (12, 6, 6*4+3*x[3]+6*9, 20, 9, sum(B), 3*sum(B), 1, 6, 0, 0))


def compose(pareto, rows):
    opts = tuple((m, l, d) for m in "FRH" for l, d in pareto.LINKS)
    front = {(0,)*len(NAMES): ()}
    for i in range(3):
        dest = {}
        for cost, path in front.items():
            for o in opts:
                pareto.insert(dest, add(cost, option(i, *o, rows)), path+(o,))
        front = dest
    raw = []
    for path in product(opts, repeat=3):
        v = sweep(path)
        assert sweep(path, True) == audit_cost(v)
        derived = (0,)*len(NAMES)
        for i, op in enumerate(path):
            derived = add(derived, option(i, *op, rows))
        assert v == derived
        assert any(pareto.le(k, v) for k in front)
        raw.append((v, path))
    assert all((v, p) in raw for v, p in front.items())
    assert all(not any(u != v and pareto.le(u, v) for u, _ in raw) for v in front)
    winners = []
    for name, rates in RATES.items():
        for test in (False, True):
            def score(v):
                return pareto.dot(rates, audit_cost(v) if test else v)
            best, path, v = min((score(v), p, v) for v, p in raw)
            assert best == min(score(v) for v in front)
            winners.append(dict(tariff=name, test=test, score=best, path=path,
                                cost=audit_cost(v) if test else v))
    examples = {}
    for code in ("FFF", "RRR", "FFR", "HHH"):
        v = sweep([(m, 3, 3) for m in code])
        examples[code] = dict(delivery=v, tested=audit_cost(v))
    assert examples["FFR"]["delivery"][5] == Q(59, 30)
    return dict(pin=PIN, source=INPUT, words=rows, names=NAMES,
                prices=RATES, examples=examples, schedules=len(raw),
                pareto=len(front), winners=winners)


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("assertions must be enabled")
    for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
        os.environ[key] = "1"
    with tempfile.TemporaryDirectory() as tmp:
        ans = compose(*load_tgb(Path(tmp)))
    raw = (json.dumps(ans, indent=2, sort_keys=True, default=str)+"\n").encode()
    file = ROOT/"CHANNEL.json"
    if sys.argv[1:] == ["--write"]:
        file.write_bytes(raw)
    assert raw == file.read_bytes()
    print("PASS TGB identity calendar", ans["schedules"], ans["pareto"], hashlib.sha256(raw).hexdigest())
