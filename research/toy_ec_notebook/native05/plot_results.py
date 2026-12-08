"""Render the fixed NATIVE05 recovery and registered contrast figures from archived receipts."""

import argparse
import gzip
import json
from pathlib import Path
from statistics import median

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter


ARMS = {
    "retained4": "Retained (4 sites)",
    "reset4": "Reset sham (4 sites)",
    "sequential7": "Sequential (7 sites)",
    "coherent11": "Coherent (11 sites)",
}
COLORS = ("#17615c", "#858b95", "#3264a3", "#b35a32")


def save(figure, out, name):
    figure.savefig(out / f"{name}.png", dpi=240, bbox_inches="tight", facecolor="white")
    figure.savefig(out / f"{name}.pdf", bbox_inches="tight", facecolor="white",
                   metadata={"CreationDate": None, "ModDate": None})
    plt.close(figure)


def plot_recovery(analysis, cpu, out):
    rates = [100 * analysis["rates"][arm] for arm in ARMS]
    cz_counts = [[row["metrics"]["cz"] for row in cpu["registry"] if row.get("arm") == arm] for arm in ARMS]
    cz = [median(counts) for counts in cz_counts]
    errors = [[m - min(xs) for m, xs in zip(cz, cz_counts)], [max(xs) - m for m, xs in zip(cz, cz_counts)]]
    fig, (recovery, resources) = plt.subplots(1, 2, figsize=(9.1, 3.7), sharey=True,
                                             layout="constrained", gridspec_kw={"width_ratios": [1.2, 1]})
    y = list(range(len(ARMS)))
    recovery.barh(y, rates, color=COLORS, height=.55)
    recovery.set_yticks(y, list(ARMS.values()))
    recovery.invert_yaxis()
    recovery.xaxis.set_major_formatter(PercentFormatter(100, decimals=0))
    recovery.axvline(analysis["uniform"] * 100, color="#343a40", linestyle="--", linewidth=1.15,
                     label="Uniform reference")
    recovery.set_xlim(0, max(*rates, analysis["uniform"] * 100) * 1.26)
    recovery.set_xlabel("Accepted outcomes")
    recovery.set_title("Fez recovery", loc="left")
    recovery.legend(frameon=False, loc="lower right", bbox_to_anchor=(1.02, 1.07), fontsize=9)
    for i, rate in enumerate(rates):
        recovery.text(rate + max(rates) * .025, i, f"{rate:.2f}%", va="center", fontsize=9)
    for i, (value, color) in enumerate(zip(cz, COLORS)):
        resources.errorbar(value, i, xerr=[[errors[0][i]], [errors[1][i]]], fmt="o", color=color, capsize=3)
        counts = cz_counts[i]
        label = f"{min(counts)}–{max(counts)}" if min(counts) != max(counts) else str(int(value))
        resources.text(value + 18, i, label, va="center", fontsize=9)
    resources.set_xlim(min(min(row) for row in cz_counts) - 40, max(max(row) for row in cz_counts) + 110)
    resources.set_xlabel("Count per algorithm circuit")
    resources.set_title("Native CZs across six cases", loc="left")
    save(fig, out, "recovery-and-native-cz")


def plot_contrasts(analysis, out):
    comparisons = {"reset4": "Reset sham (4 sites)", "uniform": "Uniform reference",
                   "sequential7": "Sequential (7 sites)", "coherent11": "Coherent (11 sites)"}
    fig, ax = plt.subplots(figsize=(7.45, 3.2), layout="constrained")
    ax.axvline(0, color="#4b535a", linestyle="--", linewidth=1)
    for i, (arm, label) in enumerate(comparisons.items()):
        row = analysis["intervals"][f"retained4-minus-{arm}"]
        point = 100 * row["estimate"]
        lo, hi = [100 * x for x in row["interval"]]
        ax.errorbar(point, i, xerr=[[point - lo], [hi - point]], fmt="o", color="#17615c", capsize=4)
    ax.set_yticks(range(len(comparisons)), list(comparisons.values()))
    ax.invert_yaxis()
    ax.set_xlabel("Retained recovery minus comparator (percentage points)")
    ax.set_title("Registered contrasts and simultaneous 95% intervals", loc="left")
    save(fig, out, "registered-contrasts")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--analysis", type=Path, required=True)
    parser.add_argument("--cpu", type=Path, required=True, help="Compact CPU summary JSON, optionally gzip compressed")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    analysis = json.loads(args.analysis.read_bytes())
    raw = args.cpu.read_bytes()
    cpu = json.loads(gzip.decompress(raw) if args.cpu.suffix == ".gz" else raw)
    with plt.rc_context({"font.family": "DejaVu Sans", "axes.spines.top": False,
                         "axes.spines.right": False, "axes.labelcolor": "#2e343a", "font.size": 10}):
        plot_recovery(analysis, cpu, args.out)
        if analysis["intervals"] is not None:
            plot_contrasts(analysis, args.out)


if __name__ == "__main__":
    main()
