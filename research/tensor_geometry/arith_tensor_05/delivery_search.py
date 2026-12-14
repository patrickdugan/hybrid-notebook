"""Generate first-reverse fee certificates verified by delivery.py."""
import json
import sys
import delivery as d
from search import solve

if __name__ == "__main__":
    for mode in ("calendar", "distance"):
        for tier in d.TIERS:
            path = d.ROOT/(mode+"_"+tier+".json")
            row = solve(mode, tariffs=d.routes(mode, tier), reserve=2*d.common(tier))
            bounds = d.audit(mode, tier, row)
            blob = (json.dumps(row, sort_keys=True, indent=2, default=str)+"\n").encode()
            if sys.argv[1:] == ["--write"]:
                path.write_bytes(blob)
            assert path.read_bytes() == blob
            print(mode, tier, *(float(bounds[k]) for k in
                    ("lower", "rank_defect", "premium", "second_send", "no_pre_message")))
