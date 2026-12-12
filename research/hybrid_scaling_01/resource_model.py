"""Conditional fault-tolerant cost arithmetic for HYBRID-SCALING-01.

This module consumes version-pinned paper inputs and audited historical data.
It estimates active device seconds under a stated clock model. It performs no
cryptographic attack and has no QPU/provider dependencies.
"""
from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
import hashlib
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BASE_COMMIT = "ec2013c1d8e8026cc686412d3e676856b0e8e820"
TOY_DEPTH_RATIO = Fraction(348, 1223)
SECONDS_PER_TOFFOLI = Fraction(15, 1_000_000)


@dataclass(frozen=True)
class Arithmetic:
    name: str
    point_addition_toffolis: int
    lookup_multiplicity: int
    reported_logical_qubits: int
    width_scope: str
    source_id: str


GOOGLE = Arithmetic("google_haner", 1_200_000, 3, 1457,
                    "Includes 16 window qubits in the cited architecture",
                    "google_20261208_v1")
LUO = Arithmetic("luo_v3", 70_290_000, 5, 835,
                 "Published point-addition width; distributed/window allocation unverified",
                 "luo_20260905_v3")


def _fraction(value) -> Fraction:
    return value if isinstance(value, Fraction) else Fraction(str(value))


def covered_factor(savings_ratio=1, covered_fraction=1) -> Fraction:
    r, f = _fraction(savings_ratio), _fraction(covered_fraction)
    if r < 0 or not 0 <= f <= 1:
        raise ValueError("Require a nonnegative ratio and coverage in [0,1]")
    return (1 - f) + f * r


def window_cost(arithmetic: Arithmetic, window_bits=16,
                arithmetic_ratio=1, lookup_ratio=1, arithmetic_coverage=1) -> Fraction:
    if not isinstance(window_bits, int) or window_bits < 1:
        raise ValueError("window_bits must be a positive integer")
    lookup_ratio = _fraction(lookup_ratio)
    if lookup_ratio < 0:
        raise ValueError("lookup_ratio must be nonnegative")
    return (arithmetic.point_addition_toffolis *
            covered_factor(arithmetic_ratio, arithmetic_coverage) +
            arithmetic.lookup_multiplicity * 2 ** window_bits * lookup_ratio)


def active_costs(arithmetic: Arithmetic, *, arithmetic_ratio=1, lookup_ratio=1,
                 arithmetic_coverage=1, window_bits=16,
                 seconds_per_toffoli=SECONDS_PER_TOFFOLI) -> dict:
    """Composition scenario, preserving Google's stated fleet rosters.

    At w=16 the protocol rosters are fixed by the cited paper. Changing w
    requires a new fleet and classical-recovery analysis, so this method
    deliberately rejects other windows rather than reusing 13/37 machines.
    """
    if window_bits != 16:
        raise ValueError("The 13/37-machine rosters are calibrated only at w=16")
    tau = _fraction(seconds_per_toffoli)
    if tau <= 0:
        raise ValueError("seconds_per_toffoli must be positive")
    pa = arithmetic.point_addition_toffolis * covered_factor(arithmetic_ratio, arithmetic_coverage)
    wpa = window_cost(arithmetic, window_bits, arithmetic_ratio, lookup_ratio, arithmetic_coverage)
    per_machine = wpa * tau
    fleets = {}
    for name, machines, pre_wp, clone_pa in (
            ("quantum_network", 13, 17, 11),
            ("classical_network", 37, 37 * 16, 0)):
        startup = (pre_wp * wpa + clone_pa * pa) * tau
        online = machines * per_machine
        fleets[name] = {
            "machines": machines,
            "online_active_qpu_seconds": float(online),
            "counted_setup_arithmetic_device_seconds": float(startup),
            "counted_first_target_arithmetic_device_seconds": float(startup + online),
            "amortized_arithmetic_device_seconds_per_attempt": {
                str(k): float(online + startup / k) for k in (1, 10, 100, 1000)
            },
            "published_pre_key_wpas": pre_wp,
            "published_cloning_bare_pas": clone_pa,
        }
    return {
        "arithmetic": arithmetic.name,
        "window_bits": window_bits,
        "wpa_toffoli_equivalent": float(wpa),
        "point_addition_toffoli_equivalent": float(pa),
        "lookup_toffoli_equivalent": float(wpa - pa),
        "seconds_per_toffoli_assumption": float(tau),
        "online_quantum_wall_seconds": float(per_machine),
        "reported_logical_qubits": arithmetic.reported_logical_qubits,
        "width_scope": arithmetic.width_scope,
        "combined_protocol_logical_qubits": 1457 if arithmetic is GOOGLE else None,
        "arithmetic_coverage": float(_fraction(arithmetic_coverage)),
        "arithmetic_ratio": float(_fraction(arithmetic_ratio)),
        "lookup_ratio": float(_fraction(lookup_ratio)),
        "input_precision": "Rounded published gate counts; decimal expansions support replay only",
        "setup_scope": "Toffoli-equivalent arithmetic device-work seconds; reservation and partner-memory occupancy require a schedule",
        "padding_convention": "Cloned priming charges its 13-bit padding window as a full WPA, following the source",
        "fleets": fleets,
        "exclusions": [
            "initial group-superposition preparation and quantum-link establishment",
            "initial lookup-only window in independent priming",
            "quantum-link use and memory hold time on non-arithmetic partner machines",
            "maintenance of primed states during idle time",
            "classical preprocessing, decoding and communication",
            "logical failures, repeated attempts, factory and routing shortfalls",
        ],
        "scope": "Conditional active logical-device time; no present provider billing conversion",
    }


def throughput_lower_bound(*, toffolis, nonclifford_dependency_layers,
                           reaction_seconds, factory_toffolis_per_second,
                           additional_serial_seconds=0) -> float:
    """Necessary time under declared dependencies and factory throughput.

    Overlap can attain the max only when a compatible schedule exists.
    Additional serial seconds must be costs outside both overlapping stages.
    """
    values = (toffolis, nonclifford_dependency_layers, reaction_seconds,
              factory_toffolis_per_second, additional_serial_seconds)
    if any(not math.isfinite(float(x)) for x in values):
        raise ValueError("Resource inputs must be finite")
    if min(toffolis, nonclifford_dependency_layers, reaction_seconds,
           additional_serial_seconds) < 0 or factory_toffolis_per_second <= 0:
        raise ValueError("Invalid resource or throughput")
    if nonclifford_dependency_layers > toffolis:
        raise ValueError("Each nonempty non-Clifford layer requires a gate")
    return max(nonclifford_dependency_layers * reaction_seconds,
               toffolis / factory_toffolis_per_second) + additional_serial_seconds


def amortized_per_success(online_seconds, counted_setup_seconds,
                         attempts_per_setup, success_probability=1) -> float:
    """Stationary renewal model with one setup for each K attempted keys."""
    if (online_seconds < 0 or counted_setup_seconds < 0 or attempts_per_setup <= 0
            or not 0 < success_probability <= 1):
        raise ValueError("Invalid renewal-model parameter")
    return (online_seconds + counted_setup_seconds / attempts_per_setup) / success_probability


def point_addition_width_luo(n: int) -> int:
    if not isinstance(n, int) or n < 2:
        raise ValueError("field bit width must be an integer >=2")
    return 3 * n + 6 * (n.bit_length() - 1) + 19


def linear_fit(xs, ys) -> dict:
    """Descriptive OLS, with extrapolation deliberately labeled unvalidated."""
    if len(xs) != len(ys) or len(xs) < 2:
        raise ValueError("Paired observations required")
    x, y = list(map(Fraction, xs)), list(map(Fraction, ys))
    count = len(x)
    den = count * sum(v*v for v in x) - sum(x) ** 2
    if den == 0:
        raise ValueError("At least two distinct widths required")
    slope = (count * sum(a*b for a, b in zip(x, y)) - sum(x)*sum(y)) / den
    intercept = (sum(y) - slope*sum(x)) / count
    return {"slope": float(slope), "intercept": float(intercept),
            "unvalidated_prediction_at_256": float(slope*256 + intercept),
            "residuals": [float(b - (slope*a+intercept)) for a, b in zip(x, y)]}


def historical_audit() -> dict:
    source = ROOT / "research/tensor_geometry/tg04_qpeak/results/summary.json"
    native_source = ROOT / "research/tensor_geometry/tg04_qpeak/results/native.json"
    d = json.loads(source.read_text())
    rows = d["representative_cases"]
    native = json.loads(native_source.read_text())
    native_by_q = {ex["curve"]["q"]: ex for ex in native["examples"]}
    table = []
    for row in rows:
        ex = native_by_q[row["q"]]
        baseline = ex["baselines"]["history_retain_all_compressed"]
        point = ex["optimized_readouts"]["compressed"]["schedule"]
        table.append({
            **row,
            "phase_saving_after_same_compiler_optimization": row["optimized_compressed_peak"]-row["optimized_phase_peak"],
            "phase_width_ratio_to_optimized_point": row["optimized_phase_peak"] / row["optimized_compressed_peak"],
            "initial_compressed_toffolis": baseline["weighted_gate_cost"],
            "optimized_compressed_toffolis": point["weighted_gate_cost"],
            "phase_to_initial_toffoli_ratio": row["optimized_phase_toffolis"] / baseline["weighted_gate_cost"],
        })
    depth_source = ROOT / "research/shor_toy_efficiency/shor01/CPU_RESULTS.md"
    depth_receipt = ROOT / "research/shor_toy_efficiency/shor01/hosted-registry-summary.json"
    registry = json.loads(depth_receipt.read_text())["cases"]
    expected_rows = (
        "| N7_a2_m4 | generic_exact | 340 | 1223 |",
        "| N7_a2_m4 | structured_exact | 143 | 348 |",
        "| N15_a2_m3 | generic_exact | 725 | 2735 |",
        "| N15_a2_m3 | structured_exact | 76 | 197 |",
    )
    if not all(row in depth_source.read_text() for row in expected_rows):
        raise AssertionError("Historical SHOR rows changed; re-audit the anchor")
    for name, baseline, structured in (("N7_a2_m4", (340,1223), (143,348)),
                                       ("N15_a2_m3", (725,2735), (76,197))):
        for arm, expected in (("generic_exact",baseline),("structured_exact",structured)):
            selected = registry[name]["arms"][arm]["selected"]
            if (selected["cz"],selected["depth"]) != expected:
                raise AssertionError("Historical selected compilation receipt changed")
    return {
        "source_commit": BASE_COMMIT,
        "source_hashes": {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest()
                          for p in (source, native_source, depth_source, depth_receipt)},
        "qpeak_rows": table,
        "phase_linear_fit": linear_fit([r["field_bits"] for r in rows], [r["optimized_phase_peak"] for r in rows]),
        "initial_linear_fit": linear_fit([r["field_bits"] for r in rows], [r["old_compressed_peak"] for r in rows]),
        "shor_depth_anchors": [
            {"modulus": 7, "work_bits": 3, "phase_bits": 4,
             "baseline": 1223, "structured": 348, "ratio": float(TOY_DEPTH_RATIO)},
            {"modulus": 15, "work_bits": 4, "phase_bits": 3,
             "baseline": 2735, "structured": 197, "ratio": 197/2735},
        ],
        "fit_scope": "Four fixtures at three field widths; scalar width also changes. No asymptotic law inferred from OLS.",
        "depth_anchor_scope": "Special-form modular multiplication against generic dense-unitary synthesis; differing phase widths. No matched ECDLP point-addition depth series.",
        "transferable_toffoli_speedup_measured": False,
    }


def study() -> dict:
    scenarios = []
    for arithmetic in (GOOGLE, LUO):
        for label, pa_ratio, lookup_ratio in (
                ("published_arithmetic", Fraction(1), Fraction(1)),
                ("toy_ratio_on_point_addition_only", TOY_DEPTH_RATIO, Fraction(1)),
                ("toy_ratio_on_all_wpa_cost", TOY_DEPTH_RATIO, TOY_DEPTH_RATIO)):
            row = active_costs(arithmetic, arithmetic_ratio=pa_ratio, lookup_ratio=lookup_ratio)
            row["scenario"] = label
            row["hybrid_transfer_validated"] = False
            row["distribution_with_this_arithmetic_validated_in_cited_paper"] = (
                arithmetic is GOOGLE and label == "published_arithmetic")
            scenarios.append(row)
    sensitivity = []
    for arithmetic in (GOOGLE, LUO):
        for f in (Fraction(0), Fraction(1,4), Fraction(1,2), Fraction(3,4), Fraction(1)):
            cost = active_costs(arithmetic, arithmetic_ratio=TOY_DEPTH_RATIO, arithmetic_coverage=f)
            sensitivity.append({"arithmetic": arithmetic.name, "covered_fraction": float(f),
                                "online_wall_seconds": cost["online_quantum_wall_seconds"],
                                "online_13_qpu_seconds": cost["fleets"]["quantum_network"]["online_active_qpu_seconds"],
                                "online_37_qpu_seconds": cost["fleets"]["classical_network"]["online_active_qpu_seconds"]})
    full_luo = 28 * window_cost(LUO)
    return {
        "study": "HYBRID-SCALING-01 conditional resource accounting",
        "date": "2026-12-11", "base_commit": BASE_COMMIT, "qpu_seconds_used": 0,
        "historical_audit": historical_audit(), "scenarios": scenarios,
        "coverage_sensitivity": sensitivity,
        "luo_full_circuit_serial_proxy": {
            "wpas": 28, "toffolis_from_rounded_paper_table": int(full_luo),
            "wall_seconds_at_15us_per_toffoli": float(full_luo * SECONDS_PER_TOFFOLI),
            "scope": "One serial full-circuit count; distinct from the distributed one-window online phase",
        },
        "source_version_audit": {
            "luo_used_version": "2607.13816v3, 5 September 2026",
            "luo_full_leading_coefficient": 1056,
            "previous_919_coefficient_version": "2607.13816v1, 15 July 2026",
            "luo_width_at_256": point_addition_width_luo(256),
            "combined_luo_google_peak": None,
        },
        "acceptance_gates": {
            "published_inputs_pinned": True,
            "actual_arithmetic_recurrence_checked": "recorded by arithmetic_scaling.py",
            "ecdlp_runtime_speedup_from_hybrid": "UNESTABLISHED",
            "hybrid_with_google_priming_and_recycling": "UNIMPLEMENTED",
            "luo_with_google_combined_width": "UNIMPLEMENTED",
            "hybrid_efficient_large_n_fourier": "UNIMPLEMENTED",
            "fault_tolerant_schedule_and_factories": "UNCOMPILED",
        },
    }


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    data = study()
    rendered = json.dumps(data, indent=2, sort_keys=True) + "\n"
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(rendered)
    else:
        print(rendered, end="")
