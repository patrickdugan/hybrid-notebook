"""Independent exact word evaluator and bounded cross-checks.

Reference amplitudes are Gaussian integers divided by a common power
of sqrt(2). No Clifford multiplication, numerical tolerances or phase
normalization are used to compare channels.
"""

from itertools import product

from clifford import LAYERS, inverse, run, synth
from compiler import FLIGHT, INIT, MEASURE, RESET, SETUP, emitted, local_words


def gaussian(word):
    # (real, imaginary) pairs are exact integers at every intermediate step.
    rows = [[(int(i == j), 0) for j in range(4)] for i in range(4)]
    power = 0
    for gate in word:
        if gate in ("CX01", "CX10"):
            c, t = (2, 1) if gate == "CX01" else (1, 2)
            rows[c], rows[c + t] = rows[c + t], rows[c]
            continue
        op, q = gate
        mask = 2 >> int(q)
        if op == "H":
            power += 1
        for i in range(4):
            if i & mask:
                continue
            for j in range(4):
                a, b = rows[i][j]
                x, y = rows[i + mask][j]
                if op == "H":
                    rows[i][j], rows[i + mask][j] = (a + x, b + y), (a - x, b - y)
                elif op == "S":
                    rows[i + mask][j] = (-y, x)
                elif op == "D":
                    rows[i + mask][j] = (y, -x)
                else:
                    raise ValueError(gate)
    return power, tuple(t for row in rows for t in row)


def encode(result):
    """Convert the independent result to the public certificate format."""
    h, entries = result
    codes = {(0, 0): 0}
    for k, (r, i) in enumerate(
        ((1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1))
    ):
        for d in range(3):
            gap = h - d - k % 2
            if gap >= 0 and gap % 2 == 0:
                codes[r << (gap // 2), i << (gap // 2)] = 1 + 8 * d + k
    return bytes(codes[p] for p in entries)


def route_test(reference, compiled, other_arm):
    """Compare both arms on every column, including the spectator and readout.

    In the second arm the expected relative scalar is (1+i)/sqrt(2).
    Applying the route Hadamards gives Kraus operators (A +/- B)/2.
    """
    a = encode(gaussian(reference))
    b = encode(gaussian(compiled))
    rotated = encode(gaussian(other_arm))
    expected = bytes(0 if not x else 1 + 8 * ((x - 1) // 8) + x % 8 for x in a)
    assert b == a and rotated == expected and rotated != b
    # Entries of (U tensor I_4) |Phi_4>, apart from the common 1/2.
    # Selecting a data row and resetting to 00 leaves this reference vector.
    for outcome in range(4):
        row = slice(4 * outcome, 4 * outcome + 4)
        assert b[row] == a[row] and rotated[row] == expected[row]
    assert a[::4] == bytes((9, 0, 0, 9))  # (|00>+|11>)/sqrt(2) exactly
    return {
        "target": a.hex(),
        "branch_one": rotated.hex(),
        "data_z": ["1/2", "0", "0", "1/2"],
        "schmidt_squared": ["1/2", "1/2"],
        "route_minus": "(2-sqrt(2))/4",
        "erased_route_minus": "0",
    }


def check_controlled(plan, reference):
    """Extract data words under each control value. Check control interference."""
    arms = [[], []]
    t = SETUP + INIT + 1
    for event, start, end in plan["events"]:
        if event.startswith(("left ", "right ")):
            _, bit, gate = event.split()
            assert start == t and end - start == (5 if gate.startswith("CX") else 2)
            t = end
            arms[int(bit[1])].append(gate)
        elif event in ("H0", "D0"):
            for arm in arms:
                arm.append(event)
    assert [s for op, s, _ in plan["events"] if op == "HR"] == [SETUP + INIT, t]
    assert ["send1", t, t + FLIGHT] in plan["events"]
    end = t + FLIGHT + MEASURE
    assert plan["latency"] == end + RESET
    assert plan["live_qubit_ticks"] == sum(
        end - e for op, _, e in plan["events"] if op.startswith("init")
    )
    assert plan["work"] == sum(map(len, arms))  # two shared adapters offset two HR
    return route_test(reference, *map(tuple, arms))


def check_plan(plan, price, modules):
    """Reprice from event intervals. Replay both slot transfers on all inputs."""
    a, b = modules
    assert encode(gaussian(emitted(plan))) == encode(gaussian(a + b))
    f, m, g = [bytes.fromhex(x) for x in plan["frames"]]
    pre, post = tuple(plan["pre"]), tuple(plan["post"])
    assert encode(gaussian(pre)) == f and encode(gaussian(inverse(post))) == g
    middle = local_words()[m]
    for key, word in [
        ("left", inverse(pre) + a + middle),
        ("right", inverse(middle) + b + inverse(post)),
    ]:
        flat = tuple(g for layer in plan[key] for g in layer)
        assert encode(gaussian(flat)) == encode(gaussian(word))
    gates = 0
    init = [None, None]
    ready = [None, None]
    body = {"A": [], "B": []}
    adapters = {"encode": [], "decode": []}
    for event, start, end in plan["events"]:
        op, *word = event.split()
        dt = end - start
        if op == "layout":
            assert (start, end) == (0, SETUP)
        elif op.startswith("init"):
            q = int(op[-1])
            assert start >= SETUP and dt == INIT
            init[q] = ready[q] = end
        elif op in ("encode", "decode"):
            q = int(word[0][-1])
            assert tuple(word) in LAYERS and dt == 1 and start >= ready[q]
            adapters[op].extend(word)
            ready[q] = end
            gates += 1
        elif op in body:
            assert tuple(word) in LAYERS and start >= max(ready)
            assert dt == (3 if word[0].startswith("CX") else 1)
            body[op].append(tuple(word))
            ready[:] = [end, end]
            gates += len(word)
        elif op == "send1":
            assert dt == FLIGHT and start == plan["send_at"] and start >= max(ready)
            ready[1] = end
        elif op == "measure01":
            assert start == plan["witness_at"] == max(ready) and dt == MEASURE
            volume = sum(end - t for t in init)
            ready[:] = [end, end]
        else:
            assert op == "reset01" and dt == RESET and start == max(ready)
            assert end == plan["latency"]
    assert all(tuple(body[s]) == plan[k] for s, k in [("A", "left"), ("B", "right")])
    assert tuple(adapters["encode"]) == pre and tuple(adapters["decode"]) == post
    assert (gates, volume) == (plan["work"], plan["live_qubit_ticks"])
    assert (
        plan["score"]
        == gates + price.storage * volume + price.latency * plan["latency"]
    )


def exhaustive(net, words):
    """Cross-check all frame triples independently of block minimization.

    Reconstruct each transfer by applying primitive gates, never mm(). Use
    certified shortest-path labels as local costs, and enumerate the Cartesian
    product directly. Return the best gate-only and time-priced pairs.
    """
    a, b = words
    books = [synth(0), synth(3)]
    best = [(10**6, 10**6)] * 2
    count = 0
    for m, (l, r) in zip(net.middle, net.rows, strict=True):
        w = local_words()[m]
        # This oracle is for the standard one-layer ports in the two fixtures.
        x = [run(inverse(p) + a + w) for _, p in net.inputs]
        right = run(inverse(w) + b)
        y = [run(p, right) for _, p in net.outputs]
        assert tuple(x) == l and tuple(y) == r
        for t, book in enumerate(books):
            ls, rs = [], []
            for u, (_, p) in zip(x, net.inputs):
                _, c, d = book.metric(u)
                ls.append((c + len(p), 3 * d + len(p) + int(bool(p))))
            for v, (_, p) in zip(y, net.outputs):
                _, c, d = book.metric(v)
                duration = FLIGHT + sum(g.endswith("1") for g in p)
                rs.append(
                    (
                        c + len(p),
                        3 * (d + duration) + SETUP + INIT + 3 * MEASURE + RESET,
                    )
                )
            for (c, d), (e, f) in product(ls, rs):
                key = (c + e, d + f) if t == 0 else (c + e + d + f, c + e)
                best[t] = min(best[t], key)
        count += len(x) * len(y)
    return count, best
