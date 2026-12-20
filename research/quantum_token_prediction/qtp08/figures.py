"""Optional report figure. Run with Matplotlib 3.10."""

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np

root = Path("results")
summary = json.loads((root / "summary.json").read_text())["test"]
curve = json.loads((root / "curve.json").read_text())
bench = json.loads((root / "bench.json").read_text())
proj = json.loads((root / "proj.json").read_text())
navy, teal, orange, dim = "#15384c", "#00776a", "#b54b15", "#51687a"
plt.rcParams.update(
    {
        "font.size": 11,
        "axes.labelcolor": dim,
        "text.color": navy,
        "ytick.color": dim,
        "xtick.color": dim,
        "axes.edgecolor": "#c8d7dc",
    }
)
fig, (left, right) = plt.subplots(1, 2, figsize=(12, 4.7))
fig.subplots_adjust(left=0.065, right=0.985, bottom=0.19, top=0.81, wspace=0.26)
for ax in (left, right):
    ax.spines[["left", "top", "right"]].set_visible(False)
    ax.grid(axis="y", color="#d7e4e7", linewidth=0.8)
    ax.set_axisbelow(True)
    ax.tick_params(length=0, pad=8)
left.set_title(
    "When to add the suffix table", loc="left", pad=30, fontweight="bold", fontsize=15
)
left.text(
    0,
    1.045,
    "Held-out bits per byte   ·   lower is better",
    transform=left.transAxes,
    color=dim,
)
for a, c, label, marker in (
    ("late", orange, "After training", "s"),
    ("residual", teal, "During training", "o"),
):
    names = [f"{a}_{i}" for i in (250, 1000, 2000)] + [a]
    vals = [curve["means"][x][0] for x in names]
    left.plot(range(4), vals, marker=marker, ms=7, color=c, lw=2.3, label=label)
    left.annotate(
        f"{vals[-1]:.4f}",
        (3, vals[-1]),
        xytext=(9, 0),
        textcoords="offset points",
        va="center",
        color=c,
        fontweight="bold",
    )
left.set(ylim=(1.888, 1.988), xlim=(-0.18, 3.77))
left.set_xticks(range(4), ["250", "1,000", "2,000", "Final"])
left.set_xlabel(
    "Training updates   ·   final counts vary by model", labelpad=10, fontsize=10
)
left.legend(frameon=False, loc="upper right", fontsize=10)
right.set_title(
    "Reusing the first projection", loc="left", pad=30, fontweight="bold", fontsize=15
)
right.text(
    0,
    1.045,
    "Mean microseconds per token   ·   lower is better",
    transform=right.transAxes,
    color=dim,
)
for j, (kind, c, label) in enumerate(
    (("standard", navy, "Standard"), ("reuse", teal, "Reuse"))
):
    vals = [
        np.mean([b[a]["times"][kind]["mean"] for b in proj.values()])
        for a in ("deep", "small", "residual")
    ]
    bars = right.bar(np.arange(3) + (j - 0.5) * 0.36, vals, 0.33, color=c, label=label)
    right.bar_label(bars, fmt="%.1f", color=c, padding=4, fontsize=10)
right.set(ylim=(0, 340))
right.set_yticks([0, 100, 200, 300])
right.set_xticks(range(3), ["Three layers", "One layer", "Residual"])
right.legend(frameon=False, loc="upper right", fontsize=10)
right.set_xlabel(
    "Single stream   ·   both books weighted equally", labelpad=10, fontsize=10
)
fig.savefig("tradeoffs.png", dpi=165, facecolor="white")
