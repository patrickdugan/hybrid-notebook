"""Measured four-spin X and both frozen predictions."""
import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import Patch

here = Path(__file__).resolve().parent
data = json.loads((here/"analysis.json").read_bytes())
plan = json.loads((here/"plan.json").read_bytes())
ref, tol, h = plan["reference"], plan["tolerance"], data["radius"]
ink, teal, rust, pale = "#152E43", "#006D81", "#BA431C", "#E4F3EC"
fig, axs = plt.subplots(1,2,figsize=(12,5.9),sharex=True)
fig.subplots_adjust(left=.155,right=.978,bottom=.22,top=.745,wspace=.09)
fig.text(.04,.912,"Fez D3   /   Four-spin mean X after two kicks",weight="bold",size=19,color=ink)
fig.text(.04,.847,f"Direct readout   •   12,288 shots per arm   •   Joint 95% bounds ±{h:.4f} assuming independent shots",size=11,color=ink)
for ax, layout, name in zip(axs,"AB",["A    Original path  0–1–2–3","B    Control path  6–7–8–9"]):
    rows = [r for r in data["results"] if r["layout"]==layout]
    pred = [p for p in plan["predictions"] if p["layout"]==layout]
    ax.set_title(name,loc="left",pad=10,weight="bold",color=ink,fontsize=12)
    ax.axvspan(ref-tol,ref+tol,color=pale)
    ax.axvline(ref,color=ink,lw=1.2,ls="--")
    ax.set_ylim(4.57,-.57)
    ax.set_yticks(range(5),["Original","Phase −θ","Phase +θ","Echo","Pulse control"] if layout=="A" else [])
    ax.tick_params(length=0,pad=9,labelcolor=ink,labelsize=11)
    ax.set_xticks([0,.1,.2,.3,.4])
    ax.set_xlim(min(-.06,min(r["direct"]-h-.03 for r in data["results"])),
                max(.43,max(r["direct"]+h+.03 for r in data["results"])))
    ax.spines[:].set_visible(False)
    for y,(r,p) in enumerate(zip(rows,pred,strict=True)):
        ax.axhline(y+.5,color="white",lw=2)
        ax.errorbar(r["direct"],y-.11,xerr=h,fmt="o",color=teal,capsize=4,lw=2,ms=7)
        ax.plot(p["surrogate"],y+.16,"D",ms=6,color=rust)
        ax.plot(p["ideal"],y+.16,"s",ms=7,mfc="white",mec=ink,mew=1.4)
fig.legend(handles=[
    Line2D([],[],color=teal,marker="o",label="Fez"),
    Line2D([],[],color=rust,marker="D",ls="",label="D2 phase model"),
    Line2D([],[],mec=ink,mfc="white",marker="s",ls="",label="Noiseless circuit"),
    Line2D([],[],color=ink,ls="--",label=f"Target {ref:.4f}"),
    Patch(color=pale,label="±0.12 tolerance")],
    loc="lower center",bbox_to_anchor=(.5,.04),ncol=5,frameon=False,labelcolor=ink,fontsize=10.5)
fig.savefig(here/"comparison.png",dpi=155)
