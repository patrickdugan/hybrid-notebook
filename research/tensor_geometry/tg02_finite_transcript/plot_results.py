#!/usr/bin/env python3
"""Plot the certified finite-transcript comparisons from committed receipts."""
from fractions import Fraction
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FormatStrFormatter, MaxNLocator


HERE = Path(__file__).resolve().parent
summary = json.loads((HERE / "results/summary.json").read_text())
diagonal = json.loads((HERE / "results/diagonal.json").read_text())
out = HERE / "figures"
out.mkdir(exist_ok=True)
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10,
                     "axes.titlesize": 13, "axes.labelsize": 11,
                     "savefig.facecolor": "white"})
fig, axes = plt.subplots(1, 2, figsize=(12, 4.7))
green, blue = "#007F73", "#3266A8"
cases = [
    (diagonal["rank7_capacity3_outcomes4"], Fraction(3, 7),
     "Flat source, rank 7", "Quantum dimension 3", None, "%.2f"),
    (diagonal["high_fidelity_rank8_capacity4_outcomes4"],
     summary["high_fidelity_example"]["optimal_squared_fidelity"],
     "Concentrated source, rank 8", "Quantum dimension 4", Fraction(99309, 100000), "%.4f"),
]
for ax, (case, general, title, subtitle, target, fmt) in zip(axes, cases):
    lower, upper = [100 * float(Fraction(*case[key])) for key in ("certified_lower", "certified_upper")]
    general = 100 * float(general)
    middle = (lower + upper) / 2
    ax.errorbar(middle, 0, xerr=[[middle - lower], [upper - middle]],
                fmt="o", color=blue, markersize=8, capsize=9, elinewidth=2,
                label="Certified global interval")
    ax.plot(general, 1, "D", color=green, markersize=8, label="Exact attainable optimum")
    ax.set_yticks([0, 1], ["Schur protocols", "General construction"])
    ax.set_ylim(-0.6, 1.7)
    span = general - lower
    ax.set_xlim(lower - .22 * span, general + .18 * span)
    ax.set_xlabel("Squared entanglement fidelity (%)")
    ax.set_title(title + "\n" + subtitle, pad=18)
    ax.xaxis.set_major_formatter(FormatStrFormatter(fmt))
    ax.xaxis.set_major_locator(MaxNLocator(4))
    ax.text(general, 1.2, f"{general:.7f}%", ha="center", color=green, fontsize=9)
    ax.text(middle, -.22, f"[{lower:.7f}, {upper:.7f}]%", ha="center", color=blue, fontsize=9)
    if target is not None:
        target = 100 * float(target)
        ax.axvline(target, color="#9A6400", linestyle="--", linewidth=1.5)
        ax.text(target, 1.5, f"Target {target:.3f}%", ha="center", color="#805000", fontsize=9)
    ax.grid(axis="x", alpha=.2)
    ax.spines[["top", "right", "left"]].set_visible(False)
fig.suptitle("Four classical outcomes with the same quantum memory", fontsize=16, y=.99)
fig.text(.5, .035,
         "Schur intervals cover arbitrary mixed branches. Exact rational certificates establish both gaps.\n"
         "TGB-02 · CPU only · Fidelity axes are expanded to show the finite gaps.",
         ha="center", fontsize=10, color="#444444")
fig.tight_layout(rect=(0, .13, 1, .91), w_pad=2.6)
for extension in ("png", "pdf"):
    fig.savefig(out / ("finite_transcript_fidelity." + extension), dpi=180,
                metadata={"Creator": "TGB-02 CPU study"})
plt.close(fig)
print("Wrote figures/finite_transcript_fidelity.png and .pdf from the stored receipts")
