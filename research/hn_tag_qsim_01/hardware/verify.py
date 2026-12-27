"""Independent CPU-only replay from the returned IBM measurement buffers."""
import base64
from collections import Counter
import csv
from fractions import Fraction
from hashlib import sha256
import io
import json
import math
from pathlib import Path
import sys
import zlib

HERE = Path(__file__).resolve().parent
PILOT = HERE.parent / "pilot"


def read(name, folder=HERE):
    return json.loads((folder/name).read_bytes())


def check(ok, detail):
    if not ok:
        raise ValueError(detail)


def decode(record, n, shots):
    check(record["dtype"] == "bool" and record["shape"] == [shots, n], "shape")
    packed = zlib.decompress(base64.b64decode(record["data"], validate=True))
    check(8*len(packed) == shots*n, "bit count")
    # IBM classified samples are packed with bit 0 of shot 0 first.
    value = int.from_bytes(packed, "little")
    samples = [(value >> (n*j)) & ((1 << n)-1) for j in range(shots)]
    histogram = Counter(format(x, f"0{n}b") for x in samples)
    means = [Fraction(sum(1-2*((x >> i) & 1) for x in samples), shots) for i in range(n)]
    zz = sum((n-1)-2*(((x ^ (x >> 1)) & ((1 << (n-1))-1)).bit_count())
             for x in samples)
    return histogram, means, Fraction(zz, shots*(n-1))


def verify():
    plan = read("plan.json", PILOT)
    receipt = read("receipt.json")
    pre = read("preflight.json")
    counts = read("counts.json")
    measured = read("analysis.json")
    fake = read("fake_fez_analysis.json", PILOT)
    h = math.sqrt(2*math.log(480)/2048)
    check(plan["sampling_radius"] == h and plan["bias_limit"] == .12, "policy")
    check(receipt["jobs"] == 1 and receipt["plan"] == "open" and
          receipt["backend"] == pre["backend"] == "ibm_fez" and
          receipt["status"] == "DONE" and receipt["semantic_role"] == "sampler_v2"
          and not receipt["dd"] and not receipt["twirling"], "mode")
    u = receipt["usage"]
    check(u["status"] == "complete" and u["unit"] == "resource_units" and
          0 < u["qpu_charge_time_seconds"] <= pre["job_limit_s"] ==
          receipt["max_execution_time_s"] == plan["future_job_screen_s"] == 15, "usage")
    check(len(plan["pubs"]) == len(counts) == 8, "coverage")
    check(set(counts) == {r["key"] for r in plan["pubs"]}, "keys")
    check(len(measured) == len(fake) == 12, "estimates")
    columns = ["sites", "kicks", "observable", "exact", "snapshot_sample", "hardware",
               "hardware_minus_exact", "abs_bias_low", "abs_bias_high", "decision"]
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(columns)
    index = total = 0
    statuses = Counter()
    sites = {}
    for spec, r, record in zip(plan["pubs"], pre["checks"], read("measurements.json"), strict=True):
        key = spec["key"]
        label, basis = key.rsplit("-", 1)
        n, t = map(int, label.split("-")[1:])
        check(spec["basis"] == basis and spec["sites"] == list(range(n)), "layout")
        check(spec["shots"] == pre["shots"] == receipt["shots_per_pub"] == 2048, "shots")
        check(r["qasm_sha256"] == sha256((PILOT/spec["qasm"]).read_bytes()).hexdigest(),
              "active circuit hash")
        check(all(r[k] == spec[k] for k in ("key", "cz", "cz_depth", "isa_depth")) and
              0 <= r["l2"] < plan["compiler_l2_limit"], "native gate check")
        hist, means, zz = decode(record, n, spec["shots"])
        check(dict(hist) == counts[key], "raw measurements disagree with Qiskit")
        total += sum(hist.values())
        sites[key] = [float(x) for x in means]
        obs = {basis: sum(means)/n}
        if basis == "Z":
            obs["ZZ"] = zz
        for k, observed in obs.items():
            ref = plan["references"][label][k]
            exact = Fraction(int(ref["numerator"]), int(ref["denominator"]))
            err = float(observed-exact)
            lo, hi = max(0, abs(err)-h), min(2, abs(err)+h)
            decision = "inside" if hi <= .12 else "outside" if lo > .12 else "unresolved"
            raw, sim = measured[index], fake[index]
            index += 1
            check(raw["key"] == sim["key"] == key and raw["observable"] == sim["observable"] == k,
                  "observable identity")
            check(raw["status"] == decision, "decision")
            for field, expected in [("residual", err), ("estimate", observed), ("exact", exact),
                                    ("bias_lo", lo), ("bias_hi", hi)]:
                check(abs(raw[field]-float(expected)) < 1e-14, field)
            statuses[decision] += 1
            writer.writerow([n, t, k, float(exact), sim["estimate"], float(observed),
                             err, lo, hi, decision])
    check(total == plan["shots"] == 16384 and index == 12, "incomplete")
    model = 2 + sum((pre["rep_delay_us"]+r["live_target_us"])*.000001*2048
                    for r in pre["checks"])
    check(abs(model-pre["model_s"]) < 1e-12 and model <= 15, "preflight estimate")
    print(f"{total} shots, {index} estimates. {dict(statuses)}")
    print("First-kick Z site means", sites["strong-4-1-Z"], sites["strong-6-1-Z"])
    return buf.getvalue().encode("utf-8")


if __name__ == "__main__":
    computed = verify()
    if sys.argv[1:] == ["--export"]:
        (HERE/"comparison.csv").write_bytes(computed)
    else:
        check(computed == (HERE/"comparison.csv").read_bytes(), "comparison file")
        for line in (HERE/"SHA256SUMS").read_text().splitlines():
            digest, file = line.split("  ", 1)
            check(sha256((HERE/file).read_bytes()).hexdigest() == digest, file)
        print("Verified published comparison and hardware checksums.")
