"""Route selection with the digest-pinned TGB implementation from the parent."""
from pathlib import Path
import tempfile

import delivery
import traffic as t
import xor_policy


def check():
    import tgb_replay
    counts = []
    with tempfile.TemporaryDirectory() as tmp:
        tgb_replay.unpack(Path(tmp))
        import channel
        pareto, words = channel.load_tgb(Path(tmp))
        assert tgb_replay.canonical(channel.compose(pareto, words)) == (Path(tmp)/"CHANNEL.json").read_bytes()
        assert t.cc.LINKS == pareto.LINKS
        for mode in t.MODES:
            result = delivery.compile_mode(mode, matrices=True)
            for k, expected in [("program", result["cost"]), ("serial_program", result["serial_cost"])]:
                candidates = xor_policy.schedules(mode, result[k])
                labels = {}
                for row in candidates:
                    if k == "serial_program" and not row["serial"]:
                        continue
                    v = tuple(row["resources"])
                    assert pareto.dot(result["rates"], v) == row["cost"]
                    pareto.insert(labels, v, (row["route"], row["serial"]))
                assert min(pareto.dot(result["rates"], v) for v in labels) == expected
                assert not any(pareto.le(u,v) for u in labels for v in labels if u != v)
                counts.append(len(labels))
    print("PASS TGB identity replay, 8 complete channels and route frontiers", counts)
