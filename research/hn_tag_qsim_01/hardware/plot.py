"""Plot the frozen simultaneous intervals without refitting or excluding any PUB."""
import csv
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

root = Path(__file__).resolve().parent
with (root/"comparison.csv").open() as f:
    rows = list(csv.DictReader(f))
navy, blue, orange, gray = "#112D46", "#096786", "#BC401D", "#5B7182"
fig, ax = plt.subplots(figsize=(10, 6.4))
fig.subplots_adjust(left=.25, right=.96, top=.76, bottom=.15)
fig.text(.04, .92, "Fez missed the bias target for mean X after two kicks",
         color=navy, size=17, weight="bold")
fig.text(.04, .86, "HN-TAG-QSIM-01    /    27 Dec 2026    /    2,048 shots per circuit    /    95% simultaneous intervals",
         color=gray, size=11)
ax.set_xlim(-.005, .325)
ax.set_ylim(-.7, 13.8)
for i, row in enumerate(rows):
    y = 13 - i - (i//3)*.5
    if i%3 == 0:
        label = row["sites"]+" spins, "+row["kicks"]+(" kick" if row["kicks"]=="1" else " kicks")
        ax.text(-.101, y-1, label, color=navy, va="center", size=10, weight="bold", clip_on=False)
    ax.text(-.013, y, row["observable"], ha="right", va="center", color=gray)
    lo, hi = float(row["abs_bias_low"]), float(row["abs_bias_high"])
    color = orange if row["decision"] == "outside" else blue
    ax.plot([lo, hi], [y, y], color=color, lw=2.5, solid_capstyle="round")
    ax.scatter(abs(float(row["hardware_minus_exact"])), y, color=color, s=48, zorder=3)
    ax.scatter(abs(float(row["snapshot_sample"])-float(row["exact"])), y,
               marker="D", edgecolor=gray, facecolor="white", s=34, zorder=4)
ax.axvline(.12, color=navy, ls="--", lw=1.2)
ax.set_xticks([0, .04, .08, .12, .16, .20, .24, .28, .32])
ax.grid(axis="x", color="#E2E9EC")
ax.set_axisbelow(True)
ax.set_yticks([])
ax.spines[:].set_visible(False)
ax.tick_params(length=0, colors=gray)
ax.set_xlabel("Absolute difference from exact expectation", color=navy, labelpad=9)
keys = [Line2D([], [], color=c, marker="o", label=s, lw=2) for c,s in
        [(blue, "Unresolved"), (orange, "Outside")]]
keys.extend([Line2D([], [], color=gray, marker="D", mfc="white", linestyle="none", label="FakeFez sample"),
             Line2D([], [], color=navy, ls="--", label="Limit 0.12")])
ax.legend(handles=keys, frameon=False, ncol=4, loc="lower left", bbox_to_anchor=(-.015, 1.01),
          fontsize=10, labelcolor=navy, borderaxespad=0)
fig.savefig(root/"bias.png", dpi=155)
