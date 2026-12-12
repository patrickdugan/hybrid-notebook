"""Render the measured peak and Toffoli frontier from committed receipts."""
from pathlib import Path
import json

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

HERE=Path(__file__).resolve().parent


def main():
    summary=json.loads((HERE/"results/summary.json").read_text())
    native=json.loads((HERE/"results/native.json").read_text())
    rows=summary["representative_cases"]
    plt.rcParams.update({"font.size":11,"axes.spines.top":False,"axes.spines.right":False})
    fig,axes=plt.subplots(1,2,figsize=(14,5.4),gridspec_kw={"width_ratios":[1.2,1]})
    x=np.arange(len(rows));width=.24
    series=[("old_compressed_peak","Initial compiler, compressed point","#9da9ba"),
            ("optimized_compressed_peak","Optimized compressed point","#4472b0"),
            ("optimized_phase_peak","Optimized phase","#008577")]
    for offset,(key,label,color) in zip((-width,0,width),series):
        heights=[row[key] for row in rows]
        axes[0].bar(x+offset,heights,width,label=label,color=color)
        for pos,height in zip(x+offset,heights):axes[0].text(pos,height+5,str(height),ha="center",fontsize=10)
    axes[0].set_xticks(x,[f"q={r['q']}\np={r['p']}" for r in rows])
    axes[0].set_ylabel("Peak live logical qubits")
    axes[0].set_title("Complete arithmetic oracle, including cleanup")
    axes[0].set_ylim(0,440)
    axes[0].axhline(128,color="#c45130",ls="--",lw=1)
    axes[0].text(3.5,131,"128",ha="right",color="#c45130",fontsize=9)
    axes[0].legend(loc="upper left",fontsize=8.5)
    for ex,color in zip(native["examples"],("#4472b0","#008577","#ad642b","#7755a3")):
        frontier=ex["optimized_readouts"]["legendre_product"]["frontier"]
        axes[1].plot([r["peak_qubits"] for r in frontier],
                     [r["weighted_gate_cost"]/1e6 for r in frontier],
                     marker="o",label=f"q={ex['curve']['q']}",color=color)
    axes[1].set_xlabel("Peak live logical qubits")
    axes[1].set_ylabel("Arithmetic CCX gates (millions)")
    axes[1].set_title("Phase-oracle memory / gate frontier")
    axes[1].legend(title="Subgroup order",fontsize=9)
    for ax in axes:ax.grid(axis="y",alpha=.18);ax.set_axisbelow(True)
    fig.suptitle("TGB-04 · Native CPU replay of public toy ECDLP oracles",fontsize=16,y=1.01)
    fig.text(.5,-.01,"All four cases use Q=3P for display; all 66 nonzero fixture keys were checked.\n"
             "All-to-all logical gates; finite Fourier width is certified separately. Rotation synthesis and routing are outside these gate counts.",
             ha="center",fontsize=9,color="#444444")
    fig.tight_layout()
    dest=HERE/"figures";dest.mkdir(exist_ok=True)
    fig.savefig(dest/"qpeak_frontier.png",dpi=180,bbox_inches="tight")
    fig.savefig(dest/"qpeak_frontier.pdf",bbox_inches="tight",metadata={"CreationDate":None,"ModDate":None})


if __name__=="__main__":main()
