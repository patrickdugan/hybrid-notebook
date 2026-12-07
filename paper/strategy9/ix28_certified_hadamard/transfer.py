"""Evaluate the existing Strategy IX predicates on their synthetic toy inputs."""
import json
import sys
from collections import Counter, defaultdict
from fractions import Fraction

from certify import HERE, score
from rounding import I, fraction

sys.path.insert(0, str(HERE.parent))
from binary_interval_certificate import SCALE, cosine_bounds, fixture_rows, fourier_intervals
from binary_sampling_audit import compile_public_oracle, decoder_table
from sampling_audit import Curve, decode_and_verify, public_fourier_distribution


def binary_law(oracle):
    """Build outward cell probabilities from public oracle-code fibres."""
    bits = oracle.register_bits
    length = 1 << bits
    fibres = defaultdict(list)
    for j, code in enumerate(oracle.codes):
        fibres[code].append((j % length, j // length))
    lags = Counter(((a-c) % length, (b-d) % length) for fibre in fibres.values()
                   for a, b in fibre for c, d in fibre)
    roots = cosine_bounds(length)
    denominator = SCALE * length**4
    cells = []
    for v in range(length):
        for u in range(length):
            counts = [0] * length
            for (a, b), mult in lags.items():
                counts[(a*u+b*v) % length] += mult
            lo = sum(c*t[0] for c, t in zip(counts, roots, strict=True))
            hi = sum(c*t[1] for c, t in zip(counts, roots, strict=True))
            cells.append((Fraction(max(0, lo), denominator), Fraction(min(denominator, hi), denominator)))
    if not sum(lo for lo, _ in cells) <= 1 <= sum(hi for _, hi in cells):
        raise AssertionError("public Fourier law excludes unit mass")
    counts = {"fibre_labels_scanned": len(oracle.codes), "within_fibre_pairs": lags.total(),
              "lag_visits": len(lags)*length**2, "integer_root_terms": length**3,
              "cell_enclosures_stored": length**2}
    return cells, counts


def interleave(j, bits):
    length = 1 << bits
    u, v = j % length, j // length
    return sum((((u >> k) & 1) << (2*k)) + (((v >> k) & 1) << (2*k+1))
               for k in range(bits))


def pair_cover(accepted, bits, order):
    """Canonical disjoint low-digit coset cover in a specified bit packing."""
    dim = 1 << (2*bits)
    flags = [False] * dim
    for j in accepted:
        j = interleave(j, bits) if order == "interleaved" else j
        flags[j] = True
    # A bottom-up pass classifies every coset. A second pass emits the
    # maximal accepted cosets and skips empty ones.
    tables = [None] * (2*bits) + [flags]
    for h in range(2*bits-1, -1, -1):
        child = tables[h+1]
        tables[h] = [child[a] if child[a] == child[a+(1 << h)] else None for a in range(1 << h)]
    result, stack, visits = [], [(0, 0)], 0
    while stack:
        h, a = stack.pop()
        state = tables[h][a]
        visits += 1
        if state is True:
            result.append((h, a))
        elif state is None:
            stack.extend(((h+1, a+(1 << h)), (h+1, a)))
    return result, {"tree_classifications": 2*dim-1, "emit_visits": visits,
                    "input_bits_repacked": 2*bits*len(accepted) if order == "interleaved" else 0}


def enclose_pair(lo, hi):
    return I(fraction(lo).lo, fraction(hi).hi)


def sum_cells(cells, indices):
    lo, hi = Fraction(), Fraction()
    for j in indices:
        a, b = cells[j]
        lo += a
        hi += b
    return enclose_pair(lo, hi)


def ideal_case(curve, generator, target, order, label):
    law, work = public_fourier_distribution(curve, generator, target, order)
    decoded = {(u, v): decode_and_verify(curve, generator, target, order, (u, v))
               for u in range(order) for v in range(order)}
    rows = []
    for bit in range(order.bit_length()):
        accepted = [outcome for outcome, z in decoded.items() if z is not None and z & (1 << bit)]
        mass = sum((law.get(outcome, Fraction()) for outcome in accepted), Fraction())
        if mass != Fraction(order-1, order) * ((label >> bit) & 1):
            raise AssertionError("ideal verified-bit law")
        # In the (u,v) rectangle a nonempty line contains one point per
        # row and column for these nonzero toy fixture scalars.
        rows.append({"bit": bit, "accepted_points": len(accepted), "mass_exact": str(mass),
                     "minimum_axis_aligned_rectangles": len(accepted),
                     "acceptance_after_slope_alignment": "all nonzero u at v'=0" if accepted else "empty"})
    return {"order": order, "toy_scalar_label": label, "work": work,
            "predicate_checks": order**2, "candidate_verifications": order*(order-1), "bits": rows}


def binary_case(row, target_radius):
    order, bits, label = (row[k] for k in ("group_order", "register_bits_each", "test_only_logarithm"))
    length = 1 << bits
    curve = Curve(row["field_prime"], row["curve_a"], row["curve_b"])
    generator, target = tuple(row["generator"]), tuple(row["target"])
    oracle = compile_public_oracle(curve, generator, target, order, bits)
    cells, work = binary_law(oracle)
    reference, reference_work = fourier_intervals(length, order, label)
    if cells != reference:
        raise AssertionError("public integer Fourier audit disagrees with pinned fixture reference")
    # Build an intentionally exhaustive proxy in the square-root embedding
    # of the measured law. Its cost includes the complete directed table.
    ranked = sorted(range(len(cells)), key=lambda j: (cells[j][1], j))
    omitted = set(ranked[:len(cells)//8])
    kept = set(range(len(cells)))-omitted
    r2 = sum_cells(cells, sorted(kept))
    delta = sum_cells(cells, sorted(omitted)).sqrt().hi
    results = []
    for radius in (0, 1):
        records = decoder_table(curve, generator, target, order, length, radius)
        verified = {j for j, record in enumerate(records) if record["verified"]}
        events = [("verified", verified)] + [
            (f"verified-bit-{bit}", {j for j in verified if records[j]["recovered_scalar"] & (1 << bit)})
            for bit in range(order.bit_length())
        ]
        for event, accepted in events:
            exact = sum_cells(cells, sorted(accepted))
            bounds = score(sum_cells(cells, sorted(accepted & kept)), r2, delta, target_radius)
            for result in bounds.values():
                lo, hi = result["box"]
                if I.point(lo).lo > exact.lo or I.point(hi).hi < exact.hi:
                    raise AssertionError("transfer certificate excluded the directed reference")
            covers = {}
            for packing in ("packed", "interleaved"):
                cover, cost = pair_cover(sorted(accepted), bits, packing)
                covered = {j for h, a in cover for j in range(a, len(cells), 1 << h)}
                expected = accepted if packing == "packed" else {interleave(j, bits) for j in accepted}
                if covered != expected or sum(len(cells) >> h for h, _ in cover) != len(covered):
                    raise AssertionError("disjoint cover changed the predicate")
                covers[packing] = {"cosets": len(cover), "singleton_cosets": sum(h == 2*bits for h, _ in cover),
                                   "construction": cost}
            results.append({"radius": radius, "event": event, "accepted": len(accepted),
                            "reference_mass": exact.endpoints(), "intervals": bounds, "cover": covers})
        work[f"decoder_radius_{radius}"] = {
            "coordinates": len(records),
            **{key: sum(record[key] for record in records) for key in
               ("unique_candidates_generated", "candidate_verification_calls", "verification_group_add_calls")}
        }
    return {
        "order": order, "bits_per_register": bits, "toy_scalar_label": label, "work": work,
        "public_oracle_work": oracle.work, "separate_fixture_reference_work": reference_work,
        "proxy": {"omitted_cells": len(omitted), "ranked_cells": len(cells), "r2": r2.endpoints(),
                  "state_error_upper": str(delta), "space": "square-root embedding of measured law"},
        "events": results,
    }


def run():
    manifest = json.loads((HERE / "fixtures.json").read_text(encoding="utf-8"))
    rows = [r for r in fixture_rows() if r["group_order"] in manifest["transfer_orders"]]
    ideals = [ideal_case(Curve(r["field_prime"], r["curve_a"], r["curve_b"]),
                         tuple(r["generator"]), tuple(r["target"]), r["group_order"],
                         r["test_only_logarithm"])
              for r in rows if r["register_bits_each"] == r["group_order"].bit_length()]
    binary = [binary_case(r, I.point(manifest["target_radius"]).hi) for r in rows]
    recovery = [e for b in binary for e in b["events"] if e["event"] == "verified"]
    everything = [e for b in binary for e in b["events"]]
    summary = {
        "ideal_cases": len(ideals), "binary_cases": len(binary), "binary_events": len(everything),
        "nonempty_verified_recovery_events": len(recovery),
        "verified_recovery_target_passes": {k: sum(e["intervals"][k]["passes"] for e in recovery)
                                            for k in recovery[0]["intervals"]},
        "cover_counts_for_verified_recovery": {
            key: {"total_cosets": sum(e["cover"][key]["cosets"] for e in recovery),
                  "singletons": sum(e["cover"][key]["singleton_cosets"] for e in recovery)}
            for key in ("packed", "interleaved")},
        "accepted_cells_for_verified_recovery": sum(e["accepted"] for e in recovery),
        "compact_public_compiler": "unresolved",
    }
    return {"summary": summary, "ideal": ideals, "binary": binary}


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
