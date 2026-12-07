"""Certificate construction and event scoring for the frozen IX-28 campaign."""
import argparse
import gzip
import hashlib
import json
from collections import Counter
from fractions import Fraction
from itertools import combinations
from pathlib import Path

from rounding import D0, D1, I, ONE, TWO, UP, ZERO, Z, Z0, Z1, cis, fraction, root

HERE = Path(__file__).resolve().parent
UNIT = I(D0, D1)


def upper_sum(values):
    return sum_upper(values, D0)


def sum_upper(values, initial):
    result = initial
    for value in values:
        result = UP.add(result, value)
    return result


def read_trace(path):
    if path.suffix == ".gz":
        with gzip.open(path, "rt", encoding="utf-8-sig") as stream:
            return json.load(stream)
    return json.loads(path.read_text(encoding="utf-8-sig"))


def add(out, atom, coefficient):
    combined = out.get(atom, Z0) + coefficient
    if combined != Z0:
        out[atom] = combined
    else:
        out.pop(atom, None)


def difference(left, right):
    out = dict(left)
    for atom, coefficient in right.items():
        add(out, atom, -coefficient)
    return out


class Weyl:
    def __init__(self, p, n):
        self.n = n
        self.P = [p**l for l in range(n+1)]
        self.w = [ONE] + [(ONE / I.point(m)).sqrt() for m in self.P[1:]]
        self.cost = Counter()

    def read(self, rows, merge=True):
        out = {}
        terms = []
        for l, aa, bb, re, im in rows:
            a, b = int(aa), int(bb)
            if not (0 <= l <= self.n and 0 <= a < self.P[l] and 0 <= b < self.P[self.n-l]):
                raise ValueError("invalid Weyl atom")
            entry = ((l, a, b), Z(I.point(re), I.point(im)))
            self.cost["trace_terms_read"] += 1
            if merge:
                add(out, *entry)
            else:
                terms.append(entry)
        return out if merge else terms

    def valuation(self, a):
        if a == 0:
            return self.n
        l = 0
        while a % self.P[1] == 0:
            a //= self.P[1]
            l += 1
        return l

    def overlap(self, first, second):
        l, a, b = first
        k, u, v = second
        if (a-u) % self.P[min(l, k)] or (b-v) % self.P[self.n-max(l, k)]:
            return None
        deep = a if l >= k else u
        return root(v*(deep-u)-b*(deep-a), self.P[-1]).scale(self.w[abs(l-k)])

    def gram(self, terms):
        square = ZERO
        self.cost["gram_diagonals"] += len(terms)
        for coefficient in terms.values():
            square += coefficient.abs2()
        for (first, a), (second, b) in combinations(terms.items(), 2):
            self.cost["gram_pairs"] += 1
            overlap = self.overlap(first, second)
            if overlap is not None:
                square += TWO * (a.conj() * b * overlap).re
        if square.hi < 0:
            raise ValueError("Gram enclosure excludes nonnegative reals")
        return I(max(D0, square.lo), square.hi)

    def project(self, atom, h, u):
        self.cost["atom_projections"] += 1
        l, a, b = atom
        if (u-a) % self.P[min(l, h)]:
            return None
        if h <= l:
            return atom, Z1
        shift = (u-a) // self.P[l]
        phase = root(b*shift, self.P[self.n-l]).scale(self.w[h-l])
        return (h, u, b % self.P[self.n-h]), phase

    def transform(self, terms, sign):
        out = {}
        for (l, a, b), coefficient in terms.items():
            self.cost["atom_fourier_calls"] += 1
            h = self.n-l
            u = -sign*b % self.P[h]
            v = sign*a % self.P[l]
            add(out, (h, u, v), coefficient * root(sign*a*u, self.P[-1]))
        return out

    def mask(self, terms, h, u, theta):
        phase = cis(I.point(theta))
        increment = phase - Z1
        out = {}
        for atom, coefficient in terms.items():
            part = self.project(atom, h, int(u))
            if part is None:
                add(out, atom, coefficient)
            elif part[0] == atom:
                add(out, atom, coefficient * phase)
            else:
                add(out, atom, coefficient)
                add(out, part[0], coefficient * part[1] * increment)
        return out

    def step(self, terms, layer, cutoff):
        if not 0 <= cutoff <= self.n:
            raise ValueError("invalid radial cutoff")
        out, tail = {}, D0
        hop = I.point(layer["hop"])
        for atom, coefficient in terms.items():
            l, a, _ = atom
            depth = self.n-(l if a == 0 else self.valuation(a))
            phase = cis(-hop * I.point(depth))
            add(out, atom, coefficient * phase)
            self.cost["radial_terms"] += 1
            if a:
                continue
            for j in range(1, min(cutoff, depth)+1):
                key, scale = self.project(atom, l+j, 0)
                previous, phase = phase, cis(-hop * I.point(depth-j))
                add(out, key, coefficient * scale * (phase-previous))
                self.cost["radial_terms"] += 1
            if cutoff < depth:
                tail = UP.add(tail, (TWO * coefficient.abs() * self.w[cutoff+1]).hi)
        for mask in layer["freq"]:
            out = self.mask(out, *mask)
        for mask in layer["pos"]:
            out = self.transform(self.mask(self.transform(out, -1), *mask), 1)
        return out, tail

    def sweep_replay(self, start, layers, checkpoints):
        ledger = []
        for layer, checkpoint in zip(layers, checkpoints, strict=True):
            exact, tail = self.step(start, layer, checkpoint["cutoff"])
            start = self.read(checkpoint["point"])
            dropped = upper_sum(c.abs().hi for key, c in exact.items() if key not in start)
            retained = {key: c for key, c in exact.items() if key in start}
            bridge = difference(retained, start)
            rounding = upper_sum(c.abs().hi for c in bridge.values())
            self.cost["checkpoint_terms_compared"] += len(exact) + len(start)
            ledger.append({"cutoff": checkpoint["cutoff"], "tail": str(tail),
                           "omitted_coefficients": str(dropped), "checkpoint_rounding": str(rounding),
                           "precheckpoint_atoms": len(exact), "checkpoint_atoms": len(start)})
        return start, ledger

    def candidate_replay(self, start, layers, split):
        points = {}
        for atom, coefficient in split:
            add(points, atom, coefficient)
        split_error = self.gram(difference(start, points)).sqrt().hi
        ledger = []
        weights = [coefficient.abs() for _, coefficient in split]
        for layer in layers:
            evolved = []
            local = D0
            partial = 0
            for (atom, coefficient), weight in zip(split, weights, strict=True):
                l, a, b = atom
                if a == 0 and l != self.n:
                    raise ValueError("split atom lacks scalar radial action")
                multiplier = cis(-I.point(layer["hop"]) * I.point(self.n-self.valuation(a)))
                self.cost["candidate_radial_terms"] += 1
                for domain in ("freq", "pos"):
                    depth, residue = (l, a) if domain == "freq" else (self.n-l, b)
                    for h, u, theta in layer[domain]:
                        self.cost["candidate_mask_checks"] += 1
                        if (int(u)-residue) % self.P[min(h, depth)]:
                            continue
                        phase = cis(I.point(theta))
                        if h <= depth:
                            multiplier *= phase
                            continue
                        partial += 1
                        f = fraction(Fraction(1, self.P[h-depth]))
                        average = Z(ONE-f) + phase.scale(f)
                        magnitude = average.abs()
                        polar = average.scale(ONE/magnitude) if magnitude.lo > 0 else Z1
                        variance = (ONE-f) * (Z1-polar).abs2() + f * (phase-polar).abs2()
                        local = UP.add(local, (weight * variance.sqrt()).hi)
                        multiplier *= polar
                evolved.append((atom, coefficient * multiplier))
            split = evolved
            ledger.append({"mask_error": str(local), "partial_masks": partial})
        out = {}
        for atom, coefficient in split:
            add(out, atom, coefficient)
        return out, split_error, ledger

    def event_square(self, terms, cells):
        square = ZERO
        for h, u in cells:
            projected = {}
            for atom, coefficient in terms.items():
                part = self.project(atom, h, u)
                if part is not None:
                    add(projected, part[0], coefficient * part[1])
            square += self.gram(projected)
        return square


def interval_bounds(projected, complement, norm, delta):
    """Return outward probability boxes for four different bounds."""
    d = I.point(delta)
    p, a, b = projected, projected.sqrt(), complement.sqrt()
    old = d * (TWO+d)
    universal = (p + I(old.hi.copy_negate(), old.hi)).unit()
    norm_circle = I(max(D0, (a-d).lo), min(D1, (a+d).hi)).square().unit()
    y = I(max(D0, (b-d).lo), min(D1, (b+d).hi)).square().unit()
    two_sides = I(max(norm_circle.lo, (ONE-y).lo), min(norm_circle.hi, (ONE-y).hi)).unit()
    angular = UNIT
    if norm.lo > D0:
        correlation = ((ONE+norm.square()-d.square()) / (TWO*norm)).lo
        if correlation > D1:
            raise ValueError("state-error bound is inconsistent with proxy norm")
        if correlation > D0:
            c = I.point(correlation)
            s = (ONE-c.square()).sqrt()
            A, B = a/norm, b/norm
            x_lower = I.point(max(D0, (A*c-B*s).lo))
            y_lower = I.point(max(D0, (B*c-A*s).lo))
            angular = I(x_lower.square().lo, (ONE-y_lower.square()).hi).unit()
    return {"universal": universal, "projector": norm_circle,
            "two_projectors": two_sides, "angular": angular}


def cells_for(event, C, case, domain):
    kind = event["kind"]
    if kind == "cells":
        cells = [(h, int(a)) for h, a in event["cells"]]
    elif kind == "nonzero_digits":
        cells = [(1, a) for a in range(1, C.P[1])]
    elif kind == "deep":
        cells = [(C.n, int(a)) for a in event["residues"]]
    elif kind in ("seeded", "mixed"):
        cells, counter = [], 0
        while len(cells) < event["count"]:
            h = event["depth"] + (counter % 2 if kind == "mixed" else 0)
            seed = f'{event["seed"]}|{case}|{domain}|{counter}'.encode()
            a = int.from_bytes(hashlib.sha256(seed).digest(), "big") % C.P[h]
            counter += 1
            if all((a-b) % C.P[min(h, k)] for k, b in cells):
                cells.append((h, a))
    else:
        raise ValueError("unknown event")
    if any(not (0 <= h <= C.n and 0 <= a < C.P[h]) for h, a in cells):
        raise ValueError("invalid event cell")
    if any((a-b) % C.P[min(h, k)] == 0 for (h, a), (k, b) in combinations(cells, 2)):
        raise ValueError("event cells must be disjoint")
    return cells


def score(projected, r2, d, target):
    q2 = r2-projected
    q2 = I(max(D0, q2.lo), q2.hi)
    bounds = interval_bounds(projected, q2, r2.sqrt(), d)
    receipt = {}
    for name, box in bounds.items():
        radius = ((I.point(box.hi)-I.point(box.lo)) / TWO).hi
        receipt[name] = {"box": box.endpoints(), "radius_upper": str(radius), "passes": radius <= target}
    return receipt


def replay(case, mode, manifest):
    config = case["config"]
    C = Weyl(config["p"], config["n"])
    upstream = case["modes"][mode]
    start, endpoint = C.read(case["input"]), C.read(upstream["endpoint"])
    initial_norm = C.gram(start).sqrt()
    if initial_norm.lo <= 0:
        raise ValueError("initial-state normalization is undefined")
    normalizing = (initial_norm-ONE).abs().hi
    if upstream["receipt"]["admitted"]:
        estimate, split, ledger = C.candidate_replay(start, case["layers"], C.read(upstream["split"], False))
        endpoint_bridge = C.gram(difference(estimate, endpoint)).sqrt().hi
        contributions = [split, endpoint_bridge, *(I.point(s["mask_error"]).hi for s in ledger)]
        validation = "polar_candidate"
    else:
        estimate, ledger = C.sweep_replay(start, case["layers"], upstream["checkpoints"])
        if estimate != endpoint:
            raise ValueError("last checkpoint disagrees with recorded endpoint")
        split = endpoint_bridge = D0
        contributions = [I.point(row[key]).hi for row in ledger
                         for key in ("tail", "omitted_coefficients", "checkpoint_rounding")]
        validation = "fallback" if mode == "hybrid" else "sweep"
    delta = sum_upper(contributions, normalizing)
    validation_work = dict(C.cost)
    r2 = C.gram(endpoint)
    endpoint_work = dict(C.cost - Counter(validation_work))
    events = []
    low, high = map(I.point, manifest["intermediate_probability"])
    for domain in manifest["domains"]:
        before_transform = C.cost.copy()
        terms = endpoint if domain == "freq" else C.transform(endpoint, -1)
        transform = C.cost - before_transform
        for event in manifest["events"]:
            before = C.cost.copy()
            cells = cells_for(event, C, config["id"], domain)
            mass = C.event_square(terms, cells)
            bounds = score(mass, r2, delta, I.point(manifest["target_radius"]).hi)
            model = (mass/r2).unit()
            events.append({
                "id": event["id"], "domain": domain, "cells": [[h, str(u)] for h, u in cells],
                "mass": mass.endpoints(), "proxy_probability": model.endpoints(),
                "intermediate": model.lo >= low.lo and model.hi <= high.hi,
                "construction": dict(C.cost - before), "bounds": bounds,
                "structural_probability": 0 if not cells else 1 if cells == [(0, 0)] else None,
            })
        events[-len(manifest["events"])]["shared_domain_transform_work"] = dict(transform)
    return {
        "case": config["id"], "mode": mode, "validation": validation, "upstream": upstream["receipt"],
        "upstream_hybrid_cost": upstream["cost"],
        "r2": r2.endpoints(), "delta_upper": str(delta), "input_normalization_upper": str(normalizing),
        "split_upper": str(split), "endpoint_bridge_upper": str(endpoint_bridge), "layer_ledger": ledger,
        "validation_work": validation_work, "shared_full_gram_work": endpoint_work,
        "event_probability_box_evaluations": 4*len(events),
        "total_construction_work": dict(C.cost), "events": events,
    }


def controls(manifest):
    output = []
    target = I.point(manifest["target_radius"]).hi
    for row in manifest["geometry_controls"]:
        a, b = map(fraction, row["unit"])
        b = (ONE-a.square()).sqrt() if row.get("construction") else b
        unit = a.square()+b.square()
        if not unit.lo <= D1 <= unit.hi:
            raise ValueError("frozen geometry control excludes unit norm")
        scale = fraction(row["proxy_scale"])
        exact_p = a.square()
        d = I.point(row["radius"]).hi
        boxes = score((a*scale).square(), scale.square(), d, target)
        for result in boxes.values():
            lo, hi = map(I.point, result["box"])
            if lo.lo > exact_p.lo or hi.hi < exact_p.hi:
                raise AssertionError("geometry control excluded its known probability")
        output.append({"id": row["id"], "probability": exact_p.endpoints(), "bounds": boxes})
    return output


def campaign(trace, manifest):
    if trace["pin"] != manifest["upstream"]:
        raise ValueError("trace pin mismatch")
    if [c["config"]["id"] for c in trace["cases"]] != manifest["upstream_cases"]:
        raise ValueError("trace case plan mismatch")
    root.cache_clear()
    cis.cache_clear()
    runs = [replay(c, mode, manifest) for c in trace["cases"] for mode in manifest["modes"]]
    events = [event for run in runs for event in run["events"]]
    # Count the empty and full controls separately from the useful event rate.
    nontrivial = [event for event in events if event["structural_probability"] is None]
    counts = {name: sum(event["bounds"][name]["passes"] for event in nontrivial)
              for name in nontrivial[0]["bounds"]}
    moderate = [event for event in nontrivial if event["intermediate"]]
    intermediate = {name: sum(event["bounds"][name]["passes"] for event in moderate)
                    for name in counts}
    return {"qpu_seconds": 0, "source_pins": {k: manifest[k] for k in ("parent", "upstream")},
            "fixture_sha256": hashlib.sha256((HERE / "fixtures.json").read_bytes().replace(b"\r\n", b"\n")).hexdigest(),
            "events": len(events), "nonstructural_events": len(nontrivial),
            "intermediate_events": len(moderate), "passes": counts,
            "intermediate_passes": intermediate, "runs": runs, "controls": controls(manifest),
            "phase_caches": {"roots": root.cache_info()._asdict(), "trigonometry": cis.cache_info()._asdict()}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trace", type=Path)
    args = parser.parse_args()
    trace = read_trace(args.trace)
    manifest = json.loads((HERE / "fixtures.json").read_text(encoding="utf-8"))
    print(json.dumps(campaign(trace, manifest), indent=2))


if __name__ == "__main__":
    main()
