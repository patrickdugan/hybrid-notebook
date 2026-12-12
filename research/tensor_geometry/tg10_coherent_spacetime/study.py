"""Generate or replay exact TGB-10 receipts. Fractions serialize as strings."""
import argparse
from dataclasses import asdict
from fractions import Fraction as F
from hashlib import sha256
import json
from pathlib import Path

from frontier import envelope, flagged
from geometry import bell_examples, block_protocol, dimension, entropy, frame, meets, mixed, threshold
from pebbles import PATH, FORK, check, construct, lower, path_family, solve, trace

HERE = Path(__file__).resolve().parent
PIN = "68a91dbe7fef94e46beed1525c46254145779a12"


def baseline():
    raw = (HERE.parent / "tg09_depth_preflight/results/audit.json").read_bytes()
    profiles = json.loads(raw)["profiles"]
    rows = [a for p in profiles for a in p["arms"]]
    streams = [a for p in profiles if p["q"] == 17 for a in p["arms"]
               if not a["arithmetic_barriers"]]
    gates = sum(a["arithmetic"]["operations"] for a in streams)
    if (len(rows), len(streams), gates) != (20, 4, 83849132):
        raise ValueError("TGB-09 preflight scope changed")
    p = next(p for p in profiles if p["q"] == 17 and p["path"] == "minimum")
    wires = p["width"]["whole"]
    return dict(commit=PIN, sha256=sha256(raw).hexdigest(), rows=len(rows),
                direct_stream_scope=len(streams), arithmetic_gates=gates,
                order17_reserved_wires=wires, order17_schedules=[
                    dict(lowering=a["lowering"], barriers=a["arithmetic_barriers"],
                         T_depth=a["whole"]["T_depth"], unit_depth=a["whole"]["depth"],
                         reserved_wire_ticks=wires*a["whole"]["depth"]) for a in p["arms"]])


def spectra():
    rows = []
    for lam, k in [([F(1, 8)]*8, 4), ([F(1, 2), F(1, 4), F(1, 4)], 2),
                   ([F(99, 100)] + [F(1, 700)]*7, 2)]:
        cert = threshold(lam, k)
        overlap = sum(lam[:k])
        rows.append(dict(spectrum=lam, dimension=k, D_at_tail=dimension(lam, 1-overlap),
                         free_overlap=overlap, assisted=cert,
                         reaches_free=meets(cert, overlap)))
    return rows


def charge(graph, row):
    """Separate graph data, temporary workspace and the protected tensor."""
    scratch = state = 0
    for nxt in row["walk"]:
        j = (nxt ^ state).bit_length()-1
        if j < len(graph):
            scratch += graph[j].ticks * graph[j].scratch
        state = nxt
    held = row["hold"] * row["ticks"]
    return dict(temporary=scratch, protected=held, communication=0,
                graph_data=row["volume"] - held - scratch)


def comparison(graph):
    peak = lower(graph)["peak"]
    while "walk" not in solve(graph, peak, 0):
        peak += 1
    cases = [solve(graph, peak-1, 0), solve(graph, peak, 0)]
    choices = [solve(graph, 12, b) for b in range(4)]
    for row in cases + choices:
        check(graph, row)
        if "walk" in row:
            row["ledger"] = charge(graph, row)
    protocols = [block_protocol(3, b) for b in range(4)]
    menu = [(p["pass_probability"], row["volume"]) for row, p in zip(choices, protocols)]
    charged = [(f, c + p["encode_volume"] + p["reset_volume"] + p["decode_volume"])
               for (f, c), p in zip(menu, protocols)]
    frontier = []
    for eps in [F(0), F(1, 8), F(1, 2), F(7, 8)]:
        ideal = envelope(menu, eps)
        actual = envelope(charged, eps)
        w = actual["weights"]
        # The route coin is stored with a fixed-width index into its positive support.
        route_bits = (sum(x > 0 for x in w)-1).bit_length()
        joint = [x/p["labels"] for x, p in zip(w, protocols) if x for _ in range(p["labels"])]
        label_bits = sum(x*p["record_bits"] for x, p in zip(w, protocols))
        record = dict(law=joint, entropy=entropy(joint), entropy_given_route=label_bits,
                      min_fixed_bits=(len(joint)-1).bit_length(),
                      route_bits=route_bits, route_law=[x for x in w if x],
                      expected_label_bits=label_bits,
                      cleanup_ticks=sum(x*int(route_bits + p["record_bits"] > 0)
                                        for x, p in zip(w, protocols)),
                      expected_record_bit_ticks=sum(
                          x*(route_bits+p["record_bits"])*(row["ticks"]+3*int(b < 3)+1)
                          for b, (x, p, row) in enumerate(zip(w, protocols, choices))))
        frontier.append(dict(epsilon=eps, interior=ideal, charged_menu=actual,
                             charged_record=record))
    return dict(graph=list(map(asdict, graph)), mandatory=lower(graph), peak=peak,
                peak_certificates=cases, store_all=trace(graph, construct(graph)),
                interior_certificates=choices, endpoint_protocols=protocols,
                frontier=frontier)


def study():
    return dict(baseline=baseline(), qpu_seconds=0, spectra=spectra(),
                instruments=[frame(False), frame(True)], tests_of_bell=bell_examples(),
                mixed=[mixed(5, z, k) for z, k in [(1, 2), (2, 2), (5, 1)]],
                flagged_flow=[flagged(F(i, 8)) for i in range(5)],
                path=comparison(PATH), fork=comparison(FORK),
                scalable=[dict(n=len(g), mandatory=lower(g), store_all=trace(g, construct(g)),
                               recursive=trace(g, construct(g, True)))
                          for g in map(path_family, [8, 64, 256])])


def encode(obj):
    if isinstance(obj, F):
        return str(obj)
    raise TypeError(repr(obj))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    path = HERE / "results/receipts.json"
    data = (json.dumps(study(), default=encode, indent=2, sort_keys=True) + "\n").encode()
    if args.write:
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(data)
    if path.read_bytes() != data:
        raise ValueError("Receipt mismatch")
    print("PASS", path.name, sha256(data).hexdigest())
