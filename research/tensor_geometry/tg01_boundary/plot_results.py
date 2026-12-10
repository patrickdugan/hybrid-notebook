#!/usr/bin/env python3
"""Render exact receipt values; no fitted curves or generated imagery."""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter


HERE = Path(__file__).resolve().parent


def main():
    cross = json.loads((HERE/"results/cross_contracts.json").read_text())
    measurement = json.loads((HERE/"results/measurement.json").read_text())
    plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 11,
                         "axes.spines.top": False, "axes.spines.right": False,
                         "axes.titleweight": "bold", "savefig.facecolor": "white"})
    fig, axes = plt.subplots(1, 2, figsize=(13.4, 5.0), constrained_layout=True)
    labels = {"flat": "Flat spectrum", "ramp_amplitudes": "Ramp amplitudes",
              "concentrated_amplitudes": "Concentrated amplitudes"}
    colors = ["#2166ac", "#c27a20", "#198475"]
    for row, color in zip(cross["rank64_memory"], colors):
        axes[0].plot([x["qubits"] for x in row["curve"]],
                     [x["assisted_fidelity"] for x in row["curve"]],
                     "o-", color=color, label=labels[row["profile"]], linewidth=2)
    axes[0].axhline(0.95, color="#7c7c7c", linestyle=":", linewidth=1)
    axes[0].text(0.15, 0.916, "95% target", fontsize=9, color="#555555")
    axes[0].set(xlabel="Qubits in transmitted memory", ylabel="Optimal squared fidelity",
                title="A. Memory depends on the spectrum", xlim=(-0.1,6.1), ylim=(0,1.035))
    axes[0].set_xticks(range(7))
    axes[0].yaxis.set_major_formatter(PercentFormatter(1))
    axes[0].legend(loc="center left", frameon=False, fontsize=10)
    axes[0].grid(axis="y", alpha=0.16)
    budget = [128, 512, 2048]
    summary = measurement["summary"]
    direct = [summary[str(n)]["pair"]["accepted"]/summary[str(n)]["pair"]["high_truth"] for n in budget]
    projector = [summary[str(n)]["projector"]["accepted"]/summary[str(n)]["projector"]["high_truth"] for n in budget]
    anchor = [summary[str(n)]["archived_star"]["accept"]/summary[str(n)]["archived_star"]["high_truth"] for n in budget]
    axes[1].plot(range(3), direct, "o-", color="#2166ac", label="Randomized pair estimator", linewidth=2)
    axes[1].plot(range(3), projector, "o-", color="#198475", label="Ideal target projector", linewidth=2)
    axes[1].plot(range(3), anchor, "o-", color="#777777", label="Archived fixed anchor", linewidth=2)
    final = summary[str(budget[-1])]["pair"]
    annotation = f'{final["accepted"]:,} / {final["high_truth"]:,}'
    axes[1].annotate(annotation, (2,direct[-1]), xytext=(-7,-23), textcoords="offset points",
                     ha="right", fontsize=10, color="#2166ac")
    axes[1].set(xlabel="Budget index n (total copies per trial = R × n)",
                ylabel="High-fidelity trials certified", title="B. Wider observations improve decisions",
                ylim=(-0.025,1.06), xlim=(-0.1,2.1))
    axes[1].set_xticks(range(3), ["128","512","2,048"])
    axes[1].yaxis.set_major_formatter(PercentFormatter(1))
    axes[1].legend(loc="center left", frameon=False, fontsize=10)
    axes[1].grid(axis="y", alpha=0.16)
    fig.suptitle("TGB-01 · CPU mathematics of hybrid quantum boundaries", fontsize=16, weight="bold")
    fig.supxlabel("A: Rank 64, free classical transcript, known source.   B: A.4 fixtures, independent simulated shots; physical compilation costs remain unmeasured.", fontsize=9)
    out = HERE/"figures"
    out.mkdir(exist_ok=True)
    fig.savefig(out/"tgb01_overview.png", dpi=180)
    fig.savefig(out/"tgb01_overview.pdf", metadata={"CreationDate": None, "ModDate": None})
    plt.close(fig)


if __name__ == "__main__":
    main()
