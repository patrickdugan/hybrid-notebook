"""Optional CPU-only chart from the committed per-seed counts (Matplotlib 3.11.2)."""

import csv
import json
from pathlib import Path

from matplotlib.figure import Figure
from matplotlib.ticker import FuncFormatter

HERE = Path(__file__).resolve().parent
DARK = "#152d43"


def stack(values):
    """Separate overlapping dots vertically without moving their effects horizontally."""
    ends = []
    for x in sorted(values):
        level = next((i for i, end in enumerate(ends) if x - end > 0.18), len(ends))
        if level == len(ends):
            ends.append(x)
        ends[level] = x
        yield x, level


def render():
    results = HERE / "results"
    summary = json.loads((results / "summary.json").read_text())
    with (results / "hits.csv").open() as stream:
        hits = {(r["head"], int(r["seed"])): int(r["pooled"]) for r in csv.DictReader(stream)}
    fig = Figure(figsize=(11, 5.0), facecolor="white")
    fig.text(
        0.04,
        0.905,
        "Phase accuracy relative to two classical mixers",
        fontsize=18,
        weight="bold",
        color=DARK,
    )
    fig.text(
        0.04,
        0.84,
        "Each dot represents one paired start across all three splits. "
        "Diamonds show means and bars show 95% intervals.",
        fontsize=10,
        color="#40566a",
    )
    ax = fig.add_axes([0.19, 0.16, 0.61, 0.605])
    ax.set(xlim=(-4.5, 6.1), ylim=(-0.2, 2.12), yticks=[], xticks=range(-4, 7))
    ax.xaxis.set_major_formatter(FuncFormatter(lambda x, _: f"{x:+.0f}" if x else "0"))
    ax.tick_params(axis="x", length=0, pad=7, colors=DARK)
    ax.set_xlabel(
        "Phase minus classical top-1 accuracy (percentage points)", labelpad=8, color=DARK
    )
    ax.spines[:].set_visible(False)
    ax.grid(axis="x", color="#e3e9ed", zorder=0)
    ax.axvline(0, color="#64788a", lw=1.3, zorder=1)
    for name, label, base, color in (
        ("sine", "Sine", 1.1, "#91492a"),
        ("mixer", "Tanh", 0.0, "#006c70"),
    ):
        diff = [100 * (hits["phase", s] - hits[name, s]) / 3072 for s in summary["seeds"]]
        dots = list(stack(diff))
        xs, ys = zip(*dots)
        ax.scatter(
            xs,
            [base + 0.18 + 0.079 * y for y in ys],
            s=25,
            color=color,
            alpha=0.82,
            linewidths=0,
            zorder=3,
        )
        pair = summary["phase_minus"][name]
        mean = pair["delta"] * 100
        lo, hi = [100 * x for x in pair["crossed_ci"]]
        ax.plot([lo, hi], [base] * 2, color=color, lw=3.2, zorder=4)
        ax.scatter([mean], [base], color=color, edgecolor="white", s=83, marker="D", zorder=5)
        wins, _, losses = pair["wins_ties_losses"]
        ax.text(-7.1, base + 0.38, label, color=DARK, fontsize=14, weight="bold")
        ax.text(-7.1, base + 0.16, f"{wins} wins, {losses} losses", color=DARK, fontsize=10)
        ax.text(6.48, base + 0.38, f"{mean:+.2f} pp", color=color, fontsize=14, weight="bold")
        ax.text(6.48, base + 0.16, f"[{lo:+.2f}, {hi:+.2f}]", color=DARK, fontsize=10)
    fig.savefig(HERE / "QTP-03.png", dpi=150)


if __name__ == "__main__":
    render()
