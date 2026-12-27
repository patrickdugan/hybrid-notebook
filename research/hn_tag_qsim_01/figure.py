"""Generate the paper figure strictly from the published tables."""
import json
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import ScalarFormatter
from run import DATA, HERE, rows

ink, mute, rule = "#102B42", "#486174", "#D7E1E6"
blue, red = "#086E83", "#BA4824"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "text.color": ink,
                     "axes.labelcolor": mute, "ytick.color": mute, "xtick.color": mute,
                     "axes.spines.top": False, "axes.spines.right": False,
                     "axes.spines.left": False, "axes.spines.bottom": False})
fig, axes = plt.subplots(1, 3, figsize=(14.5, 5.7))
fig.subplots_adjust(left=.065, right=.98, bottom=.26, top=.70, wspace=.43)
fig.text(.043, .92, "What does a small bond predict?", weight="bold", size=21)
fig.text(.044, .852, "HN-TAG-QSIM-01     /     Fixed line, trace distance at most 0.05     /     CPU and offline compilation",
         color=mute, size=11)
for ax, title in zip(axes, ["Four kicks on 12 spins", "Optimal CZ depth on a line",
                            "Full-state runtime and storage"]):
    ax.set_title(title, loc="left", fontweight="bold", color=ink, size=13, pad=18)
    ax.tick_params(length=0, pad=5)
    ax.grid(axis="y", color=rule, lw=.85)
    ax.set_axisbelow(True)
a, b, d = axes
f = rows(DATA, "frontier.csv")
spec = json.loads((DATA/"spectra.json").read_text())
for family, color in [("strong", red), ("weak", blue)]:
    rr = spec[family+"-12-4"]
    x, y = [r["cut"] for r in rr], [r["necessary"] for r in rr]
    a.plot(x, y, "o-", lw=2, ms=5, color=color)
    a.text(6, y[5]+1, family.capitalize(), ha="center", color=color, weight="bold")
a.set(xticks=[1, 3, 5, 7, 9, 11], yticks=[0, 4, 8, 12, 16], ylim=(0, 17),
      xlabel="Cut after site", ylabel="Necessary bond dimension")
s = rows(DATA, "synthesis.csv")
for family, color, label in [("star", red, "Star and clique"), ("path", blue, "Path")]:
    rr = [r for r in s if r["instance"].startswith(family)]
    x, y = [int(r["instance"].split("-")[1]) for r in rr], [int(r["cz_depth"]) for r in rr]
    b.plot(x, y, "o-", lw=2, ms=5, c=color)
    b.text(8, 5.65 if family=="star" else 2.35, label, ha="center", color=color, weight="bold")
b.set(xticks=x, ylim=(1, 6.8), yticks=[2, 3, 4, 5, 6], xlabel="Qubits", ylabel="CZ layers")
slower = 0
for r in f:
    x = int(r["pass_entries"])/int(r["dense_entries"])
    y = float(r["pass_ms"])/float(r["aer_ms"])
    slower += x < 1 and y > 1
    d.scatter(x, y, color=red if (x < 1 and y > 1) else blue, s=33, alpha=.8, edgecolor="white", lw=.5)
d.axvline(1, color=mute, lw=1, ls="--")
d.axhline(1, color=mute, lw=1, ls="--")
d.set(xscale="log", yscale="log", xticks=[.02, .1, .5, 1, 3], yticks=[.5, 1, 2, 5, 10],
      xlabel="MPS entries / dense entries", ylabel="MPS time / Aer time")
for axis in (d.xaxis, d.yaxis):
    axis.set_major_formatter(ScalarFormatter())
    axis.set_minor_locator(matplotlib.ticker.NullLocator())
for ax, caption in zip(axes, [
        "The circuit uses 88 CZ gates for either\ncoupling. The required bonds differ.",
        "All three graphs have the same prefix\nspectra and need n − 1 CZ gates.",
        f"Orange marks {slower} cases with fewer stored\nentries and slower execution than Aer."]):
    fig.text(ax.get_position().x0, .071, caption, size=10, linespacing=1.4, color=mute)
fig.savefig(HERE/"frontier.png", dpi=145, facecolor="white")
