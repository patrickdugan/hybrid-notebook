"""Plot the primary D4 estimates and matched controls against the D3 forecasts."""
from pathlib import Path
import json
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import Patch

here = Path(__file__).resolve().parent
a = json.loads((here/"analysis.json").read_bytes())
p = json.loads((here/"plan.json").read_bytes())
ref, tol, h = p["reference"], p["tolerance"], a["radius"]
rows = {(r["layout"],r["cell"]):r for r in a["results"]}
prior = {(r["layout"],r["cell"]):r["d3"] for r in p["predictions"]}
labels = {"bare.direct":"Original","bare.sym":"Symmetrized","minus.direct":"Phase −θ only",
          "minus.sym":"Phase −θ, symmetrized","plus.direct":"Phase +θ only","plus.sym":"Phase +θ, symmetrized"}
ink, teal, rust, pale = "#152E43", "#006D81", "#AD421E", "#E2F2EA"
fig, axes = plt.subplots(1,2,figsize=(12.4,6.35),sharex=True)
fig.subplots_adjust(left=.219,right=.97,bottom=.20,top=.76,wspace=.13)
fig.text(.045,.914,"Fez D4   /   Readout symmetrization and phase compensation",
         weight="bold",size=18,color=ink)
fig.text(.045,.855,f"Four-spin mean X   •   24,576 shots per estimate   •   Joint 95% bounds ±{h:.4f} assuming independent shots",size=11,color=ink)
low = min(-.047,min(r["value"] for r in a["results"])-h-.02)
high = max(.42,max(r["value"] for r in a["results"])+h+.02)
for ax,path,name in zip(axes,"AB",["A    Original path  0–1–2–3","B    Control path  6–7–8–9"]):
    ax.set_title(name,loc="left",pad=10,weight="bold",color=ink,fontsize=12)
    ax.axvspan(ref-tol,ref+tol,color=pale)
    ax.axvline(ref,color=ink,lw=1.25,ls="--")
    ax.set_ylim(5.54,-.54)
    ax.set_yticks(range(6),list(labels.values()) if path=="A" else [])
    ax.set_xticks([-.1,0,.1,.2,.3,.4])
    ax.set_xlim(low,high)
    ax.tick_params(length=0,pad=9,labelcolor=ink,labelsize=10.5)
    ax.spines[:].set_visible(False)
    if path=="A":
        ax.get_yticklabels()[3].set_weight("bold")
        ax.get_yticklabels()[3].set_color(rust)
    for i,c in enumerate(labels):
        if i in (2,4):
            ax.axhline(i-.5,color="#C8D3DA",lw=.9)
        r = rows[path,c]
        ax.errorbar(r["value"],i-.1,xerr=h,fmt="o",ms=7,color=rust if i==3 else teal,
                    capsize=4,lw=2)
        ax.plot(prior[path,c],i+.18,"D",mec=ink,mfc="white",ms=5.2)
fig.legend(handles=[Line2D([],[],color=rust,marker="o",label="Combination"),
                    Line2D([],[],color=teal,marker="o",label="Controls"),
                    Line2D([],[],mec=ink,mfc="white",marker="D",ls="",label="D3 forecast"),
                    Line2D([],[],color=ink,ls="--",label=f"Target {ref:.4f}"),
                    Patch(color=pale,label="±0.12 tolerance")],
           loc="lower center",bbox_to_anchor=(.5,.035),ncol=5,frameon=False,labelcolor=ink,fontsize=10.5)
fig.savefig(here/"comparison.png",dpi=150)
