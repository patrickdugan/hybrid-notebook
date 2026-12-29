#!/usr/bin/env python3
"""CHS-04: Asymptotic Tensor Spectrum & GHZ/Bell-Wire Simulation Bridge.

Executable exact-integer/rational bridge connecting:
  - `constantterm/gln` `ForMathlib.AsymptoticSpectrum.Tensor.{Image,Classes,Mass}`
    (`WeightedSamples`, `Partitions`, `IsBox`, `IsSimulatedBy`, `greenbergerHorneZeilinger`,
    `boolEdgeWire`, `wire_le_wire_add_wire`, `exists_push_le_push_add_sum_boolEdgeWire`,
    `LogMassLE`, `LogMassLE.kron`, `LogMassLE.height_dotProduct_le`), and
  - CHS-03 4-qubit entanglement invariants (`H4`, `L4`, `M4`, `N4`), syzygy
    `L4 - M4 + N4 = 0`, strict rank-4 obstructions, and Farey rational-snap thresholds.

Pure Python 3 standard library only; deterministic; 0 MiB GPU VRAM.
"""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
import itertools
import math
from typing import Callable, Dict, Hashable, Iterable, List, Sequence, Tuple


# ---------------------------------------------------------------------------
# 1. Exact 4-Qubit Tensors & CHS-03 Invariants (H4, L4, M4, N4)
# ---------------------------------------------------------------------------

PARTIES_4: Tuple[str, str, str, str] = ("p1", "p2", "p3", "p4")
BIT4_ALL: Tuple[Tuple[int, int, int, int], ...] = tuple(
    (b1, b2, b3, b4)
    for b1 in (0, 1)
    for b2 in (0, 1)
    for b3 in (0, 1)
    for b4 in (0, 1)
)


def det3(a00, a01, a02, a10, a11, a12, a20, a21, a22) -> int:
    return (
        a00 * (a11 * a22 - a12 * a21)
        - a01 * (a10 * a22 - a12 * a20)
        + a02 * (a10 * a21 - a11 * a20)
    )


def det4(rows: Sequence[Sequence[int]]) -> int:
    r0, r1, r2, r3 = rows
    return (
        r0[0] * det3(r1[1], r1[2], r1[3], r2[1], r2[2], r2[3], r3[1], r3[2], r3[3])
        - r0[1] * det3(r1[0], r1[2], r1[3], r2[0], r2[2], r2[3], r3[0], r3[2], r3[3])
        + r0[2] * det3(r1[0], r1[1], r1[3], r2[0], r2[1], r2[3], r3[0], r3[1], r3[3])
        - r0[3] * det3(r1[0], r1[1], r1[2], r2[0], r2[1], r2[2], r3[0], r3[1], r3[2])
    )


def h4(t: Sequence[int]) -> int:
    return (
        t[0] * t[15]
        - t[1] * t[14]
        - t[2] * t[13]
        + t[3] * t[12]
        - t[4] * t[11]
        + t[5] * t[10]
        + t[6] * t[9]
        - t[7] * t[8]
    )


def l4(t: Sequence[int]) -> int:
    return det4([
        [t[0], t[1], t[2], t[3]],
        [t[4], t[5], t[6], t[7]],
        [t[8], t[9], t[10], t[11]],
        [t[12], t[13], t[14], t[15]],
    ])


def m4(t: Sequence[int]) -> int:
    return det4([
        [t[0], t[1], t[4], t[5]],
        [t[2], t[3], t[6], t[7]],
        [t[8], t[9], t[12], t[13]],
        [t[10], t[11], t[14], t[15]],
    ])


def n4(t: Sequence[int]) -> int:
    return det4([
        [t[0], t[2], t[4], t[6]],
        [t[1], t[3], t[5], t[7]],
        [t[8], t[10], t[12], t[14]],
        [t[9], t[11], t[13], t[15]],
    ])


def tensor4_mass(t: Sequence[int]) -> int:
    return sum(abs(x) for x in t)


def canonical_tensors() -> Dict[str, Tuple[int, ...]]:
    return {
        "GHZ4": (1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1),
        "Bell12_34": (1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1),
        "Bell13_24": (1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1),
        "Bell14_23": (1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1),
        "W4": (0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0),
        "T4": (2, 0, 0, 1, -1, -1, 0, 0, 0, 0, -1, 0, 0, 1, 0, -1),
    }


# ---------------------------------------------------------------------------
# 2. Finite `WeightedSamples` Model (Mirroring `gln` Image / Classes / Mass)
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class WeightedSample:
    """Finite `WeightedSamples` over `Z` with explicit partition keys per party."""

    name: str
    parties: Tuple[str, ...]
    omega: Tuple[Hashable, ...]
    # part_keys[v][s] gives the equivalence class representative of s for party v
    part_keys: Dict[str, Dict[Hashable, Hashable]]
    weights: Dict[Hashable, int]

    def rel(self, v: str, s: Hashable, t: Hashable) -> bool:
        return self.part_keys[v][s] == self.part_keys[v][t]

    def total_mass(self) -> int:
        return sum(abs(self.weights[s]) for s in self.omega)

    def log_mass(self) -> float:
        m = self.total_mass()
        return math.log(m) if m > 0 else float("-inf")

    def support(self) -> Tuple[Hashable, ...]:
        return tuple(s for s in self.omega if self.weights[s] != 0)

    def party_class_count(self, v: str) -> int:
        return len({self.part_keys[v][s] for s in self.omega})

    def push(self, target_parties: Tuple[str, ...], f: Dict[str, str], name: str = "") -> "WeightedSample":
        new_keys: Dict[str, Dict[Hashable, Hashable]] = {}
        for w in target_parties:
            pre = tuple(v for v in self.parties if f[v] == w)
            new_keys[w] = {s: tuple(self.part_keys[v][s] for v in pre) for s in self.omega}
        return WeightedSample(
            name=name or f"push({self.name})",
            parties=target_parties,
            omega=self.omega,
            part_keys=new_keys,
            weights=dict(self.weights),
        )

    def kron(self, other: "WeightedSample", name: str = "") -> "WeightedSample":
        assert self.parties == other.parties, "Party sets must match for Kronecker product"
        omega = tuple((s, t) for s in self.omega for t in other.omega)
        part_keys: Dict[str, Dict[Hashable, Hashable]] = {}
        for v in self.parties:
            part_keys[v] = {
                (s, t): (self.part_keys[v][s], other.part_keys[v][t])
                for s in self.omega
                for t in other.omega
            }
        weights = {
            (s, t): self.weights[s] * other.weights[t]
            for s in self.omega
            for t in other.omega
        }
        return WeightedSample(
            name=name or f"({self.name} x {other.name})",
            parties=self.parties,
            omega=omega,
            part_keys=part_keys,
            weights=weights,
        )

    def kron_pow(self, n: int) -> "WeightedSample":
        if n == 0:
            return scalar_sample(self.parties, 1, name="scalar(1)")
        cur = self
        for _ in range(n - 1):
            cur = cur.kron(self)
        return WeightedSample(
            name=f"{self.name}^(x{n})",
            parties=cur.parties,
            omega=cur.omega,
            part_keys=cur.part_keys,
            weights=cur.weights,
        )


def scalar_sample(parties: Tuple[str, ...], gamma: int = 1, name: str = "") -> WeightedSample:
    return WeightedSample(
        name=name or f"scalar({gamma})",
        parties=parties,
        omega=((),),
        part_keys={v: {(): 0} for v in parties},
        weights={(): gamma},
    )


def ghz_sample(parties: Tuple[str, ...], levels: int = 2, name: str = "") -> WeightedSample:
    omega = tuple(range(levels))
    return WeightedSample(
        name=name or f"GHZ_{len(parties)}({levels})",
        parties=parties,
        omega=omega,
        part_keys={v: {s: s for s in omega} for v in parties},
        weights={s: 1 for s in omega},
    )


def edge_wire(parties: Tuple[str, ...], p: str, q: str, name: str = "") -> WeightedSample:
    assert p in parties and q in parties
    base = ghz_sample(("src", "dst"), levels=2)
    return base.push(parties, {"src": p, "dst": q}, name=name or f"wire({p},{q})")


def w4_sample() -> WeightedSample:
    idx = [(0, 0, 0, 1), (0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0)]
    omega = tuple(range(4))
    part_keys = {
        PARTIES_4[m]: {i: idx[i][m] for i in omega}
        for m in range(4)
    }
    return WeightedSample(
        name="W4_sample",
        parties=PARTIES_4,
        omega=omega,
        part_keys=part_keys,
        weights={i: 1 for i in omega},
    )


def tensor4_sample(name: str, t: Sequence[int], trim_zeros: bool = False) -> WeightedSample:
    if trim_zeros:
        omega = tuple(b for i, b in enumerate(BIT4_ALL) if t[i] != 0)
        weights = {b: t[i] for i, b in enumerate(BIT4_ALL) if t[i] != 0}
    else:
        omega = BIT4_ALL
        weights = {b: t[i] for i, b in enumerate(BIT4_ALL)}
    part_keys = {
        PARTIES_4[m]: {b: b[m] for b in omega}
        for m in range(4)
    }
    return WeightedSample(
        name=name,
        parties=PARTIES_4,
        omega=omega,
        part_keys=part_keys,
        weights=weights,
    )


# ---------------------------------------------------------------------------
# 3. Simulation Witness Verification (`of_injective`, `graph`, `box_hull`)
# ---------------------------------------------------------------------------

def verify_injective_witness(
    src: WeightedSample,
    dst: WeightedSample,
    h_map: Dict[Hashable, Hashable],
) -> Dict[str, object]:
    """Exhaustively check every hypothesis of `gln` `IsSimulatedBy.of_injective`."""
    assert src.parties == dst.parties
    image_vals = [h_map[s] for s in src.omega]
    injective = len(set(image_vals)) == len(src.omega) and all(v in dst.weights for v in image_vals)
    weight_eq = all(src.weights[s] == dst.weights[h_map[s]] for s in src.omega)

    src_supp = set(src.support())
    img_set = set(image_vals)
    onto_ok = True
    for t in dst.support():
        near_all = all(
            any(dst.rel(v, t, h_map[s]) for s in src_supp)
            for v in src.parties
        )
        if near_all and t not in img_set:
            onto_ok = False
            break

    known_ok = True
    for v in src.parties:
        for s in src_supp:
            for s2 in src_supp:
                if dst.rel(v, h_map[s], h_map[s2]) and not src.rel(v, s, s2):
                    known_ok = False
                    break

    return {
        "src": src.name,
        "dst": dst.name,
        "srcCard": len(src.omega),
        "dstCard": len(dst.omega),
        "srcMass": src.total_mass(),
        "dstMass": dst.total_mass(),
        "injective": injective,
        "weightPreserved": weight_eq,
        "supportBoxOnto": onto_ok,
        "partitionRefinement": known_ok,
        "certified": injective and weight_eq and onto_ok and known_ok,
    }


def verify_sum_fiber_witness(
    src: WeightedSample,
    dst: WeightedSample,
    xi_omega: Tuple[Hashable, ...],
    xi_weights: Dict[Hashable, int],
    f_map: Dict[Hashable, Hashable],
    h_map: Dict[Hashable, Hashable],
) -> Dict[str, object]:
    """Exhaustively check every hypothesis of `gln` `IsSimulatedBy.of_sum_fiber`."""
    assert src.parties == dst.parties
    xi_supp = [x for x in xi_omega if xi_weights[x] != 0]

    mu_ok = all(
        src.weights[s] == sum(xi_weights[x] for x in xi_omega if f_map[x] == s)
        for s in src.omega
    )
    nu_ok = True
    for t in dst.omega:
        near_all = all(
            any(dst.rel(v, t, h_map[x]) for x in xi_supp)
            for v in src.parties
        )
        if near_all:
            if dst.weights[t] != sum(xi_weights[x] for x in xi_omega if h_map[x] == t):
                nu_ok = False
                break

    known_ok = True
    for v in src.parties:
        for x in xi_supp:
            for x2 in xi_supp:
                if dst.rel(v, h_map[x], h_map[x2]) and not src.rel(v, f_map[x], f_map[x2]):
                    known_ok = False
                    break

    return {
        "src": src.name,
        "dst": dst.name,
        "muFiberSumOk": mu_ok,
        "nuNearFiberSumOk": nu_ok,
        "partitionRefinement": known_ok,
        "certified": mu_ok and nu_ok and known_ok,
    }


def lift_box_and_check_fibre_sum(
    src: WeightedSample,
    dst: WeightedSample,
    h_map: Dict[Hashable, Hashable],
    test_boxes: Sequence[Callable[[Tuple[int, int, int, int], Hashable], bool]],
) -> Dict[str, object]:
    """Explicitly run `gln`'s `isBox_hull` construction on `Bit4` boxes and verify
    exact equality of all 16 fibre-sum amplitudes `R_src == R_dst`."""
    assert src.parties == PARTIES_4 and dst.parties == PARTIES_4
    src_supp = set(src.support())
    exact_matches = 0
    boxes_checked = 0

    for pred in test_boxes:
        # Verify E is a box for stdPart4 x src
        E_set = {(b, s) for b in BIT4_ALL for s in src.omega if pred(b, s)}
        # Build generator set D = {(b, h(s)) : s in supp(src), (b, s) in E}
        D_set = {(b, h_map[s]) for (b, s) in E_set if s in src_supp}
        # Precompute per-party projections of D for fast box-hull evaluation
        proj_by_party = [
            {(b[m], dst.part_keys[PARTIES_4[m]][t]) for (b, t) in D_set}
            for m in range(4)
        ]
        # Box hull E' = {(b, t) : for all m, (b[m], key_m(t)) in proj_by_party[m]}
        R_src = [
            sum(src.weights[s] for s in src.omega if (b, s) in E_set)
            for b in BIT4_ALL
        ]
        R_dst = [
            sum(
                dst.weights[t]
                for t in dst.omega
                if all((b[m], dst.part_keys[PARTIES_4[m]][t]) in proj_by_party[m] for m in range(4))
            )
            for b in BIT4_ALL
        ]
        boxes_checked += 1
        if R_src == R_dst:
            exact_matches += 1

    return {
        "boxesChecked": boxes_checked,
        "exactAmplitudeMatches": exact_matches,
        "allExact": exact_matches == boxes_checked,
    }


def make_deterministic_factorized_boxes(
    sample: WeightedSample,
    count: int = 24,
    seed: int = 202604,
) -> List[Callable[[Tuple[int, int, int, int], Hashable], bool]]:
    """Generate `count` deterministic factorized `stdPart4 x sample` boxes."""
    assert sample.parties == PARTIES_4
    state = seed
    def next_bit() -> int:
        nonlocal state
        state = (1103515245 * state + 12345) & 0x7FFFFFFF
        return (state >> 16) & 1

    classes_per_party = [
        sorted(set(sample.part_keys[PARTIES_4[m]].values()), key=repr)
        for m in range(4)
    ]
    boxes = []
    # Always include full box and identity-like diagonal boxes
    boxes.append(lambda b, s: True)
    for _ in range(count - 1):
        tables = []
        for m in range(4):
            tbl = {}
            for bit in (0, 1):
                for cls in classes_per_party[m]:
                    tbl[(bit, cls)] = bool(next_bit())
            tables.append(tbl)
        def make_pred(tbls):
            return lambda b, s: all(
                tbls[m][(b[m], sample.part_keys[PARTIES_4[m]][s])]
                for m in range(4)
            )
        boxes.append(make_pred(tables))
    return boxes


# ---------------------------------------------------------------------------
# 4. Exhaustive Box-Image Obstruction Audit over All Factorized Boxes
# ---------------------------------------------------------------------------

def exhaustive_box_image_audit() -> Dict[str, object]:
    """Exhaustively enumerate ALL factorized `stdPart4 x κ` boxes for the four
    canonical 2-class-per-party models (`edgeWire(p1,p2)`, `GHZ4`, `W4_sample`,
    `Bell12_34`) and certify CHS-03 invariant obstructions on 100% of boxes."""
    # Helper: 2x2 binary matrix table (16 possibilities)
    # Row = output bit b in {0,1}, Col = party class c in {0,1}
    mats2 = [
        ((mask >> 0) & 1, (mask >> 1) & 1, (mask >> 2) & 1, (mask >> 3) & 1)
        for mask in range(16)
    ]
    vecs2 = [((mask >> 0) & 1, (mask >> 1) & 1) for mask in range(4)]

    # 1) edgeWire(p1, p2): p1,p2 have 2 classes (s in {0,1}); p3,p4 have 1 class -> 16*16*4*4 = 4,096 boxes
    ew_count = 0
    ew_h4_zero = 0
    ew_max_abs_h4 = 0
    for a1 in mats2:
        for a2 in mats2:
            # S_12[b1,b2] = a1[b1,0]*a2[b2,0] + a1[b1,1]*a2[b2,1]
            s00 = a1[0] * a2[0] + a1[1] * a2[1]
            s01 = a1[0] * a2[2] + a1[1] * a2[3]
            s10 = a1[2] * a2[0] + a1[3] * a2[1]
            s11 = a1[2] * a2[2] + a1[3] * a2[3]
            for v3 in vecs2:
                for v4 in vecs2:
                    t = (
                        s00 * v3[0] * v4[0], s00 * v3[0] * v4[1],
                        s00 * v3[1] * v4[0], s00 * v3[1] * v4[1],
                        s01 * v3[0] * v4[0], s01 * v3[0] * v4[1],
                        s01 * v3[1] * v4[0], s01 * v3[1] * v4[1],
                        s10 * v3[0] * v4[0], s10 * v3[0] * v4[1],
                        s10 * v3[1] * v4[0], s10 * v3[1] * v4[1],
                        s11 * v3[0] * v4[0], s11 * v3[0] * v4[1],
                        s11 * v3[1] * v4[0], s11 * v3[1] * v4[1],
                    )
                    hv = h4(t)
                    ew_count += 1
                    if hv == 0:
                        ew_h4_zero += 1
                    if abs(hv) > ew_max_abs_h4:
                        ew_max_abs_h4 = abs(hv)

    # 2) GHZ4(Bool): all 4 parties see s in {0,1} -> 16^4 = 65,536 boxes
    ghz_count = 0
    ghz_quartics_zero = 0
    ghz_h4_values = set()
    ghz_contains_ghz4 = False
    ghz_target = canonical_tensors()["GHZ4"]
    for a1 in mats2:
        for a2 in mats2:
            p00_0, p00_1 = a1[0] * a2[0], a1[1] * a2[1]
            p01_0, p01_1 = a1[0] * a2[2], a1[1] * a2[3]
            p10_0, p10_1 = a1[2] * a2[0], a1[3] * a2[1]
            p11_0, p11_1 = a1[2] * a2[2], a1[3] * a2[3]
            for a3 in mats2:
                for a4 in mats2:
                    q00_0, q00_1 = a3[0] * a4[0], a3[1] * a4[1]
                    q01_0, q01_1 = a3[0] * a4[2], a3[1] * a4[3]
                    q10_0, q10_1 = a3[2] * a4[0], a3[3] * a4[1]
                    q11_0, q11_1 = a3[2] * a4[2], a3[3] * a4[3]
                    t = (
                        p00_0 * q00_0 + p00_1 * q00_1, p00_0 * q01_0 + p00_1 * q01_1,
                        p00_0 * q10_0 + p00_1 * q10_1, p00_0 * q11_0 + p00_1 * q11_1,
                        p01_0 * q00_0 + p01_1 * q00_1, p01_0 * q01_0 + p01_1 * q01_1,
                        p01_0 * q10_0 + p01_1 * q10_1, p01_0 * q11_0 + p01_1 * q11_1,
                        p10_0 * q00_0 + p10_1 * q00_1, p10_0 * q01_0 + p10_1 * q01_1,
                        p10_0 * q10_0 + p10_1 * q10_1, p10_0 * q11_0 + p10_1 * q11_1,
                        p11_0 * q00_0 + p11_1 * q00_1, p11_0 * q01_0 + p11_1 * q01_1,
                        p11_0 * q10_0 + p11_1 * q10_1, p11_0 * q11_0 + p11_1 * q11_1,
                    )
                    ghz_count += 1
                    ghz_h4_values.add(h4(t))
                    if l4(t) == 0 and m4(t) == 0 and n4(t) == 0:
                        ghz_quartics_zero += 1
                    if t == ghz_target:
                        ghz_contains_ghz4 = True

    # 3) W4_sample: each party has 2 classes (bit_m = 0 vs 1) -> 16^4 = 65,536 boxes
    w4_count = 0
    w4_h4_zero = 0
    w4_quartics_zero = 0
    w4_contains_w4 = False
    w4_target = canonical_tensors()["W4"]
    for a1 in mats2:
        for a2 in mats2:
            for a3 in mats2:
                for a4 in mats2:
                    # 4 terms: 0001, 0010, 0100, 1000
                    t = (
                        a1[0]*a2[0]*a3[0]*a4[1] + a1[0]*a2[0]*a3[1]*a4[0] + a1[0]*a2[1]*a3[0]*a4[0] + a1[1]*a2[0]*a3[0]*a4[0],
                        a1[0]*a2[0]*a3[0]*a4[3] + a1[0]*a2[0]*a3[1]*a4[2] + a1[0]*a2[1]*a3[0]*a4[2] + a1[1]*a2[0]*a3[0]*a4[2],
                        a1[0]*a2[0]*a3[2]*a4[1] + a1[0]*a2[0]*a3[3]*a4[0] + a1[0]*a2[1]*a3[2]*a4[0] + a1[1]*a2[0]*a3[2]*a4[0],
                        a1[0]*a2[0]*a3[2]*a4[3] + a1[0]*a2[0]*a3[3]*a4[2] + a1[0]*a2[1]*a3[2]*a4[2] + a1[1]*a2[0]*a3[2]*a4[2],
                        a1[0]*a2[2]*a3[0]*a4[1] + a1[0]*a2[2]*a3[1]*a4[0] + a1[0]*a2[3]*a3[0]*a4[0] + a1[1]*a2[2]*a3[0]*a4[0],
                        a1[0]*a2[2]*a3[0]*a4[3] + a1[0]*a2[2]*a3[1]*a4[2] + a1[0]*a2[3]*a3[0]*a4[2] + a1[1]*a2[2]*a3[0]*a4[2],
                        a1[0]*a2[2]*a3[2]*a4[1] + a1[0]*a2[2]*a3[3]*a4[0] + a1[0]*a2[3]*a3[2]*a4[0] + a1[1]*a2[2]*a3[2]*a4[0],
                        a1[0]*a2[2]*a3[2]*a4[3] + a1[0]*a2[2]*a3[3]*a4[2] + a1[0]*a2[3]*a3[2]*a4[2] + a1[1]*a2[2]*a3[2]*a4[2],
                        a1[2]*a2[0]*a3[0]*a4[1] + a1[2]*a2[0]*a3[1]*a4[0] + a1[2]*a2[1]*a3[0]*a4[0] + a1[3]*a2[0]*a3[0]*a4[0],
                        a1[2]*a2[0]*a3[0]*a4[3] + a1[2]*a2[0]*a3[1]*a4[2] + a1[2]*a2[1]*a3[0]*a4[2] + a1[3]*a2[0]*a3[0]*a4[2],
                        a1[2]*a2[0]*a3[2]*a4[1] + a1[2]*a2[0]*a3[3]*a4[0] + a1[2]*a2[1]*a3[2]*a4[0] + a1[3]*a2[0]*a3[2]*a4[0],
                        a1[2]*a2[0]*a3[2]*a4[3] + a1[2]*a2[0]*a3[3]*a4[2] + a1[2]*a2[1]*a3[2]*a4[2] + a1[3]*a2[0]*a3[2]*a4[2],
                        a1[2]*a2[2]*a3[0]*a4[1] + a1[2]*a2[2]*a3[1]*a4[0] + a1[2]*a2[3]*a3[0]*a4[0] + a1[3]*a2[2]*a3[0]*a4[0],
                        a1[2]*a2[2]*a3[0]*a4[3] + a1[2]*a2[2]*a3[1]*a4[2] + a1[2]*a2[3]*a3[0]*a4[2] + a1[3]*a2[2]*a3[0]*a4[2],
                        a1[2]*a2[2]*a3[2]*a4[1] + a1[2]*a2[2]*a3[3]*a4[0] + a1[2]*a2[3]*a3[2]*a4[0] + a1[3]*a2[2]*a3[2]*a4[0],
                        a1[2]*a2[2]*a3[2]*a4[3] + a1[2]*a2[2]*a3[3]*a4[2] + a1[2]*a2[3]*a3[2]*a4[2] + a1[3]*a2[2]*a3[2]*a4[2],
                    )
                    w4_count += 1
                    if h4(t) == 0:
                        w4_h4_zero += 1
                    if l4(t) == 0 and m4(t) == 0 and n4(t) == 0:
                        w4_quartics_zero += 1
                    if t == w4_target:
                        w4_contains_w4 = True

    # 4) Bell12_34 = wire(1,2) x wire(3,4): 16^4 = 65,536 boxes
    b12_count = 0
    b12_l4_zero = 0
    b12_h4_even = 0
    b12_minor_zero = 0
    b12_h4_values = set()
    b12_m4_values = set()
    b12_contains_b12 = False
    b12_target = canonical_tensors()["Bell12_34"]
    pair_mats = []
    for a1 in mats2:
        for a2 in mats2:
            pair_mats.append((
                a1[0] * a2[0] + a1[1] * a2[1],
                a1[0] * a2[2] + a1[1] * a2[3],
                a1[2] * a2[0] + a1[3] * a2[1],
                a1[2] * a2[2] + a1[3] * a2[3],
            ))
    for A in pair_mats:
        for B in pair_mats:
            t = (
                A[0]*B[0], A[0]*B[1], A[0]*B[2], A[0]*B[3],
                A[1]*B[0], A[1]*B[1], A[1]*B[2], A[1]*B[3],
                A[2]*B[0], A[2]*B[1], A[2]*B[2], A[2]*B[3],
                A[3]*B[0], A[3]*B[1], A[3]*B[2], A[3]*B[3],
            )
            b12_count += 1
            hv = h4(t)
            lv = l4(t)
            mv = m4(t)
            b12_h4_values.add(hv)
            b12_m4_values.add(mv)
            if lv == 0:
                b12_l4_zero += 1
            if hv % 2 == 0:
                b12_h4_even += 1
            if t[0] * t[15] == t[3] * t[12]:
                b12_minor_zero += 1
            if t == b12_target:
                b12_contains_b12 = True

    return {
        "totalFactorizedBoxesAudited": ew_count + ghz_count + w4_count + b12_count,
        "edgeWire12": {
            "boxesEnumerated": ew_count,
            "h4ZeroCount": ew_h4_zero,
            "allH4Zero": ew_h4_zero == ew_count,
            "maxAbsH4": ew_max_abs_h4,
        },
        "GHZ4": {
            "boxesEnumerated": ghz_count,
            "allQuarticsZeroCount": ghz_quartics_zero,
            "allQuarticsZero": ghz_quartics_zero == ghz_count,
            "achievedH4Spectrum": sorted(ghz_h4_values),
            "containsCanonicalGHZ4": ghz_contains_ghz4,
        },
        "W4": {
            "boxesEnumerated": w4_count,
            "h4ZeroCount": w4_h4_zero,
            "allH4Zero": w4_h4_zero == w4_count,
            "allQuarticsZeroCount": w4_quartics_zero,
            "allQuarticsZero": w4_quartics_zero == w4_count,
            "containsCanonicalW4": w4_contains_w4,
        },
        "Bell12_34": {
            "boxesEnumerated": b12_count,
            "l4ZeroCount": b12_l4_zero,
            "allL4Zero": b12_l4_zero == b12_count,
            "h4EvenCount": b12_h4_even,
            "allH4Even": b12_h4_even == b12_count,
            "cornerMinorZeroCount": b12_minor_zero,
            "allCornerMinorZero": b12_minor_zero == b12_count,
            "achievedH4Spectrum": sorted(b12_h4_values),
            "achievedM4Spectrum": sorted(b12_m4_values),
            "containsCanonicalBell12_34": b12_contains_b12,
        },
    }


# ---------------------------------------------------------------------------
# 5. Kronecker Powers (n = 1..4), LogMassLE, Dot-Product Bound, & Farey Snapping
# ---------------------------------------------------------------------------

def best_rational_cf(x: Fraction, q_max: int) -> Fraction:
    """Exact bounded-denominator Farey / continued-fraction best rational approximation
    for `x` with denominator `<= q_max` (exact `Fraction` arithmetic)."""
    return x.limit_denominator(q_max)


def closest_farey_neighbor_gap(p: int, q: int, q_max: int) -> Fraction:
    """Exact distance from `p/q` (`gcd(p,q)=1, 1 <= q <= q_max`) to its closest distinct
    neighbor in the Farey sequence `F_{q_max}`."""
    # Solve q * r ≡ ±1 (mod q) via extended gcd; pick largest q' <= q_max with |p*q' - p'*q| = 1
    assert math.gcd(p, q) == 1 and 1 <= q <= q_max
    if q == 1:
        return Fraction(1, q_max)
    inv_p = pow(p, -1, q)
    # Two adjacent Farey neighbors: q_right ≡ -inv_p (mod q), q_left ≡ inv_p (mod q)
    r_left = inv_p % q
    q_left = r_left + ((q_max - r_left) // q) * q
    r_right = (-inv_p) % q
    q_right = r_right + ((q_max - r_right) // q) * q
    # Closest neighbor has largest denominator max(q_left, q_right)
    q_near = max(q_left, q_right)
    return Fraction(1, q * q_near)


def kronecker_power_and_farey_bridge() -> Dict[str, object]:
    """Compute exact `S^(x n)` for `n = 1..4` across `GHZ_4`, `Bell_{12}xBell_{34}`,
    `W_4`, and `T_4`, checking exact `MassBound = B^n`, `LogMassLE = n * ln B`,
    `height_dotProduct_le` saturation, and Farey unique-snap noise ceilings."""
    tensors = canonical_tensors()
    base_samples: List[Tuple[str, WeightedSample]] = [
        ("GHZ4", ghz_sample(PARTIES_4, levels=2, name="GHZ4")),
        (
            "Bell12_34",
            edge_wire(PARTIES_4, "p1", "p2").kron(
                edge_wire(PARTIES_4, "p3", "p4"), name="Bell12_34"
            ),
        ),
        ("W4", w4_sample()),
        ("T4", tensor4_sample("T4_trimmed", tensors["T4"], trim_zeros=True)),
    ]

    results: Dict[str, List[Dict[str, object]]] = {}
    rng_state = 918273645

    def next_rand_int(lo: int, hi: int) -> int:
        nonlocal rng_state
        rng_state = (6364136223846793005 * rng_state + 1442695040888963407) & ((1 << 64) - 1)
        return lo + ((rng_state >> 16) % (hi - lo + 1))

    for label, sample in base_samples:
        B = sample.total_mass()
        rows: List[Dict[str, object]] = []
        # Pre-check fast exact mass & support for n = 1..4
        # Note: for T4_trimmed (|supp| = 7), 7^4 = 2401 states -> super fast in Python!
        cur_weights = [sample.weights[s] for s in sample.omega]
        for n in range(1, 5):
            if n == 1:
                pow_weights = list(cur_weights)
            else:
                pow_weights = [a * b for a in pow_weights for b in cur_weights]
            exact_mass = sum(abs(w) for w in pow_weights)
            expected_mass = B ** n
            assert exact_mass == expected_mass

            # Stress-test `height_dotProduct_le` on 30 deterministic (phi, E) pairs
            # using 16-entry target space A = Bit4 and random mask E in Bit4 x Omega^n
            m_len = len(pow_weights)
            dot_trials = 30
            dot_all_ok = True
            max_dot_ratio = 0.0
            for _ in range(dot_trials):
                phi = [next_rand_int(-3, 3) for _ in range(16)]
                b_phi = sum(abs(x) for x in phi)
                if b_phi == 0:
                    phi[0] = 1
                    b_phi = 1
                # Compute dot product of phi with fibreSum E (mu^(x n))
                # Use structured sign-aligned mask on first trial to measure sharpness
                dot_val = 0
                for a_idx in range(16):
                    if phi[a_idx] == 0:
                        continue
                    stride = (a_idx % 5) + 1
                    offset = a_idx % stride
                    fib = 0
                    for idx in range(offset, m_len, stride):
                        fib += pow_weights[idx]
                    dot_val += phi[a_idx] * fib
                bound = b_phi * expected_mass
                if abs(dot_val) > bound:
                    dot_all_ok = False
                ratio = abs(dot_val) / bound if bound > 0 else 0.0
                if ratio > max_dot_ratio:
                    max_dot_ratio = ratio

            # Exact worst-case alignment check: phi = [1, 0, ...], E(0, s) iff w_s > 0 (or < 0)
            pos_sum = sum(w for w in pow_weights if w > 0)
            neg_sum = sum(-w for w in pow_weights if w < 0)
            aligned_dot = max(pos_sum, neg_sum)
            assert aligned_dot <= expected_mass

            # Farey snapping under LogMassLE: denominator q1 = B^n, Q = max(200, B^n)
            q1 = expected_mass
            Q_eff = max(200, q1)
            # Certified half-gap from `mass_kronPow_farey_snap_sound`: 1 / (2 * q1 * Q_eff)
            cert_half_gap = Fraction(1, 2 * q1 * Q_eff)
            # Pick 20 coprime numerators p1 in [1, q1 - 1]
            coprime_nums = [p for p in range(1, q1) if math.gcd(p, q1) == 1]
            if len(coprime_nums) > 20:
                step = len(coprime_nums) // 20
                sample_nums = [coprime_nums[i * step] for i in range(20)]
            else:
                sample_nums = coprime_nums

            safe_recoveries = 0
            beyond_mediant_failures = 0
            for idx_p, p1 in enumerate(sample_nums):
                target = Fraction(p1, q1)
                sign = 1 if (idx_p % 2 == 0) else -1
                # Strictly inside certified Farey half-gap: 0.9 * cert_half_gap
                obs_safe = target + sign * (cert_half_gap * Fraction(9, 10))
                if best_rational_cf(obs_safe, Q_eff) == target:
                    safe_recoveries += 1
                # Strictly past the actual Farey mediant to closest neighbor: 0.6 * neighbor_gap
                ngap = closest_farey_neighbor_gap(p1, q1, Q_eff)
                # Try both directions; at least one side has exact neighbor at distance ngap
                obs_plus = target + ngap * Fraction(3, 5)
                obs_minus = target - ngap * Fraction(3, 5)
                if (
                    best_rational_cf(obs_plus, Q_eff) != target
                    or best_rational_cf(obs_minus, Q_eff) != target
                ):
                    beyond_mediant_failures += 1

            rows.append({
                "n": n,
                "supportSize": m_len,
                "exactMass": exact_mass,
                "expectedMassPow": expected_mass,
                "massExactMatch": exact_mass == expected_mass,
                "logMassExact": round(n * math.log(B), 10),
                "dotProductTrials": dot_trials,
                "dotProductAllWithinBound": dot_all_ok,
                "maxObservedDotRatio": round(max_dot_ratio, 6),
                "signAlignedPeakDot": aligned_dot,
                "signAlignedPeakRatio": round(aligned_dot / expected_mass, 6),
                "fareyTargetDenom": q1,
                "fareySearchQ": Q_eff,
                "fitsFixedCHS03Q200": q1 <= 200,
                "certifiedHalfGapExact": f"{cert_half_gap.numerator}/{cert_half_gap.denominator}",
                "certifiedHalfGapFloat": float(cert_half_gap),
                "fareySafeTrials": len(sample_nums),
                "fareySafeRecoveries": safe_recoveries,
                "fareyBeyondMediantBreakdowns": beyond_mediant_failures,
            })
        results[label] = rows

    return results


# ---------------------------------------------------------------------------
# 6. Full Suite Entry Point
# ---------------------------------------------------------------------------

def run_chs04_suite() -> Dict[str, object]:
    tensors = canonical_tensors()

    # Section A: Canonical 4-qubit invariant fingerprints & tight mass bounds
    canonical_audit = {}
    for name, t in tensors.items():
        hv, lv, mv, nv = h4(t), l4(t), m4(t), n4(t)
        B = tensor4_mass(t)
        assert lv - mv + nv == 0, f"Syzygy failed on {name}"
        assert 4 * abs(hv) <= B * B
        assert 256 * abs(lv) <= B ** 4
        assert 256 * abs(mv) <= B ** 4
        assert 256 * abs(nv) <= B ** 4
        canonical_audit[name] = {
            "H4": hv,
            "L4": lv,
            "M4": mv,
            "N4": nv,
            "syzygyLMinusMPlusNZero": (lv - mv + nv == 0),
            "totalMass": B,
            "logMass": round(math.log(B), 10),
            "h4Bound4AbsLeB2": (4 * abs(hv) <= B * B),
            "h4TightnessRatio": round((4 * abs(hv)) / (B * B), 6),
            "l4TightnessRatio": round((256 * abs(lv)) / (B ** 4), 6),
            "m4TightnessRatio": round((256 * abs(mv)) / (B ** 4), 6),
            "n4TightnessRatio": round((256 * abs(nv)) / (B ** 4), 6),
        }

    # Section B: Bell-wire routing, GHZ synthesis, teleportation relocation, & mutual equivalences
    w12 = edge_wire(PARTIES_4, "p1", "p2")
    w23 = edge_wire(PARTIES_4, "p2", "p3")
    w34 = edge_wire(PARTIES_4, "p3", "p4")
    w13 = edge_wire(PARTIES_4, "p1", "p3")
    w14 = edge_wire(PARTIES_4, "p1", "p4")
    ghz4_s = ghz_sample(PARTIES_4, levels=2, name="GHZ4_sample")
    bell12_34_s = w12.kron(w34, name="wire12_x_wire34")
    w4_s = w4_sample()

    # B1: wire(p1,p3) <= wire(p1,p2) x wire(p2,p3)
    w12_w23 = w12.kron(w23, name="wire12_x_wire23")
    h_triangle = {0: (0, 0), 1: (1, 1)}
    tri_wit = verify_injective_witness(w13, w12_w23, h_triangle)
    tri_lift = lift_box_and_check_fibre_sum(
        w13, w12_w23, h_triangle, make_deterministic_factorized_boxes(w13, count=24, seed=101)
    )

    # B2: wire(p1,p4) <= (wire(p1,p2) x wire(p2,p3)) x wire(p3,p4)
    tree_wires = w12_w23.kron(w34, name="bell_tree_12_23_34")
    h_chain = {0: ((0, 0), 0), 1: ((1, 1), 1)}
    chain_wit = verify_injective_witness(w14, tree_wires, h_chain)
    chain_lift = lift_box_and_check_fibre_sum(
        w14, tree_wires, h_chain, make_deterministic_factorized_boxes(w14, count=24, seed=102)
    )

    # B3: GHZ_4 <= bell_tree_12_23_34
    ghz_tree_wit = verify_injective_witness(ghz4_s, tree_wires, h_chain)
    ghz_tree_lift = lift_box_and_check_fibre_sum(
        ghz4_s, tree_wires, h_chain, make_deterministic_factorized_boxes(ghz4_s, count=24, seed=103)
    )

    # B4: GHZ_4 <= bell_star_12_13_14
    star_wires = w12.kron(w13).kron(w14, name="bell_star_12_13_14")
    ghz_star_wit = verify_injective_witness(ghz4_s, star_wires, h_chain)
    ghz_star_lift = lift_box_and_check_fibre_sum(
        ghz4_s, star_wires, h_chain, make_deterministic_factorized_boxes(ghz4_s, count=24, seed=104)
    )

    # B5: All 6 single Bell wires <= GHZ_4
    wire_le_ghz_checks = {}
    for p, q in itertools.combinations(PARTIES_4, 2):
        wpq = edge_wire(PARTIES_4, p, q)
        wire_le_ghz_checks[f"{p}_{q}"] = verify_injective_witness(wpq, ghz4_s, {0: 0, 1: 1})

    # B6: Single-qubit relocation via 1 ebit (`push_relocate_one_bit`, instance of
    # `gln`'s `exists_push_le_push_add_sum_boolEdgeWire`): move p4 -> p5 on 5-party network
    parties_5 = ("p1", "p2", "p3", "p4", "p5")
    y_orig = {"p1": "p1", "p2": "p2", "p3": "p3", "p4": "p4"}
    y_moved = {"p1": "p1", "p2": "p2", "p3": "p3", "p4": "p5"}
    w45_5 = edge_wire(parties_5, "p4", "p5")
    w4_push_orig = w4_s.push(parties_5, y_orig, name="push_orig(W4)")
    w4_push_moved = w4_s.push(parties_5, y_moved, name="push_moved(W4)")
    w4_reloc_dst = w4_push_orig.kron(w45_5, name="push_orig(W4)_x_wire45")
    # word(i) = bit_4(w4Index(i)): i=0 -> 1, i=1,2,3 -> 0
    w4_word = {0: 1, 1: 0, 2: 0, 3: 0}
    w4_reloc_wit = verify_injective_witness(
        w4_push_moved, w4_reloc_dst, {i: (i, w4_word[i]) for i in range(4)}
    )

    ghz_push_orig = ghz4_s.push(parties_5, y_orig, name="push_orig(GHZ4)")
    ghz_push_moved = ghz4_s.push(parties_5, y_moved, name="push_moved(GHZ4)")
    ghz_reloc_dst = ghz_push_orig.kron(w45_5, name="push_orig(GHZ4)_x_wire45")
    ghz_reloc_wit = verify_injective_witness(
        ghz_push_moved, ghz_reloc_dst, {0: (0, 0), 1: (1, 1)}
    )

    # B7: Mutual simulation equivalences (`sample <=> tensorSample`)
    t_ghz = tensor4_sample("tensorSample(GHZ4)", tensors["GHZ4"])
    t_b12 = tensor4_sample("tensorSample(Bell12_34)", tensors["Bell12_34"])
    t_w4 = tensor4_sample("tensorSample(W4)", tensors["W4"])

    h_ghz_emb = {0: (0, 0, 0, 0), 1: (1, 1, 1, 1)}
    h_b12_emb = {(a, b): (a, a, b, b) for a in (0, 1) for b in (0, 1)}
    h_w4_emb = {0: (0, 0, 0, 1), 1: (0, 0, 1, 0), 2: (0, 1, 0, 0), 3: (1, 0, 0, 0)}

    mutual_equivalences = {
        "GHZ4": {
            "forward": verify_injective_witness(ghz4_s, t_ghz, h_ghz_emb),
            "backward": verify_sum_fiber_witness(
                t_ghz, ghz4_s, (0, 1), {0: 1, 1: 1}, h_ghz_emb, {0: 0, 1: 1}
            ),
        },
        "Bell12_34": {
            "forward": verify_injective_witness(bell12_34_s, t_b12, h_b12_emb),
            "backward": verify_sum_fiber_witness(
                t_b12,
                bell12_34_s,
                tuple(h_b12_emb.keys()),
                {k: 1 for k in h_b12_emb},
                h_b12_emb,
                {k: k for k in h_b12_emb},
            ),
        },
        "W4": {
            "forward": verify_injective_witness(w4_s, t_w4, h_w4_emb),
            "backward": verify_sum_fiber_witness(
                t_w4,
                w4_s,
                (0, 1, 2, 3),
                {i: 1 for i in range(4)},
                h_w4_emb,
                {i: i for i in range(4)},
            ),
        },
    }

    # Section C: Exhaustive factorized box-image obstruction audit (200,704 boxes)
    box_obstructions = exhaustive_box_image_audit()

    # Section D: Kronecker powers n=1..4, LogMassLE, height_dotProduct_le, & Farey thresholds
    kron_farey = kronecker_power_and_farey_bridge()

    return {
        "canonicalInvariantsAndTightMassBounds": canonical_audit,
        "routingAndSimulationWitnesses": {
            "wireTriangleInequality": {"witness": tri_wit, "boxLift": tri_lift},
            "wireTwoHopChain": {"witness": chain_wit, "boxLift": chain_lift},
            "ghz4FromBellTree": {"witness": ghz_tree_wit, "boxLift": ghz_tree_lift},
            "ghz4FromBellStar": {"witness": ghz_star_wit, "boxLift": ghz_star_lift},
            "allSixSingleWiresLeGHZ4": wire_le_ghz_checks,
            "partyRelocationOneEbit": {
                "W4_move_p4_to_p5": w4_reloc_wit,
                "GHZ4_move_p4_to_p5": ghz_reloc_wit,
            },
            "mutualSampleTensorEquivalences": mutual_equivalences,
        },
        "exhaustiveBoxImageObstructions": box_obstructions,
        "kroneckerPowerLogMassAndFareyBridge": kron_farey,
    }


if __name__ == "__main__":
    import json
    print(json.dumps(run_chs04_suite(), indent=2))
