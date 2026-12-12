"""Publication-style figures from recorded results, with explicit scope labels."""
from pathlib import Path
import json

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter

HERE = Path(__file__).resolve().parent


def main():
    d = json.loads((HERE / "results/resource_model.json").read_text())
    figures = HERE / "figures"
    figures.mkdir(exist_ok=True)
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10,
                        "axes.spines.top": False, "axes.spines.right": False,
                        "savefig.facecolor": "white"})
    fig, ax = plt.subplots(figsize=(9.4, 5.6), constrained_layout=True)
    rows = [r for r in d["scenarios"] if r["scenario"] != "toy_ratio_on_all_wpa_cost"]
    names, values, colors = [], [], []
    for r in rows:
        base = "Google/Häner" if r["arithmetic"] == "google_haner" else "Luo September v3"
        assumed = r["scenario"] == "toy_ratio_on_point_addition_only"
        names.append(base + (" + assumed 0.285× PA cost" if assumed else " arithmetic"))
        values.append(r["online_quantum_wall_seconds"])
        colors.append("#bd8a34" if assumed else "#296f88")
    positions = range(len(rows))
    ax.barh(positions, values, color=colors, height=.6)
    ax.set_yticks(list(positions), names)
    ax.invert_yaxis()
    ax.set_xscale("log")
    ax.set_xlim(4, 3000)
    ax.set_xticks([5,10,30,100,300,1000], ["5","10","30","100","300","1,000"])
    ax.set_xlabel("Online quantum wall time per key, seconds (log scale)")
    ax.set_title("Conditional cost of one online window", loc="left", weight="bold", pad=35)
    fig.text(.03, .91, "15 μs per Toffoli; 16-bit windows; table lookups retain their cost", fontsize=10)
    for i, value in enumerate(values):
        ax.text(value*1.08, i, f"{value:,.2f} s", va="center", weight="bold")
    ax.grid(axis="x", alpha=.2)
    ax.set_axisbelow(True)
    fig.text(.03, -.035,
             "Online aggregate QPU seconds = wall time × 13 or × 37 machines. Setup and idle maintenance excluded.\n"
             "Gold bars assume transfer of the toy depth ratio to PA Toffoli cost. Luo + Google composition is uncompiled.",
             fontsize=9, color="#444444")
    for ext in ("png", "pdf"):
        fig.savefig(figures / f"conditional_online_cost.{ext}", dpi=190, bbox_inches="tight")
    plt.close(fig)

    fig, axes = plt.subplots(1, 2, figsize=(10.8, 4.8), constrained_layout=True)
    rows = d["historical_audit"]["qpeak_rows"]
    x = list(range(len(rows)))
    for delta, key, label, color in [(-.25,"old_compressed_peak","Initial point compiler","#b7bec5"),
                                    (0,"optimized_compressed_peak","Optimized point","#296f88"),
                                    (.25,"optimized_phase_peak","Optimized phase","#bd8a34")]:
        axes[0].bar([a+delta for a in x], [r[key] for r in rows], width=.24, label=label, color=color)
    axes[0].set_xticks(x, [f"p={r['p']}\nq={r['q']}" for r in rows])
    axes[0].set_ylabel("Peak logical qubits")
    axes[0].set_title("Recorded small-field circuits", loc="left", weight="bold")
    axes[0].legend(fontsize=8, frameon=False)
    for name, label, color in (("google_haner","Google/Häner","#296f88"),("luo_v3","Luo v3 (composition assumed)","#bd8a34")):
        series = [r for r in d["coverage_sensitivity"] if r["arithmetic"] == name]
        start = series[0]["online_wall_seconds"]
        axes[1].plot([r["covered_fraction"] for r in series],
                     [r["online_wall_seconds"] / start for r in series],
                     marker="o", label=label, color=color)
    axes[1].set_xlabel("Fraction of PA cost receiving the toy factor")
    axes[1].set_ylabel("Online runtime / baseline")
    axes[1].set_title("Sensitivity to covered arithmetic", loc="left", weight="bold")
    axes[1].legend(fontsize=8, frameon=False)
    for ax in axes:
        ax.grid(axis="y", alpha=.2)
        ax.set_axisbelow(True)
    for ext in ("png", "pdf"):
        fig.savefig(figures / f"evidence_and_sensitivity.{ext}", dpi=190, bbox_inches="tight")
    plt.close(fig)


if __name__ == "__main__":
    main()
