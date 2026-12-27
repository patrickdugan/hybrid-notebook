"""A descriptive chart of registered zero-input tests, from analysis.json."""
import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
from matplotlib import pyplot as plt
from matplotlib.lines import Line2D

here = Path(__file__).resolve().parent
data = json.loads((here/"analysis.json").read_bytes())
colors = {1:"#B44220",7:"#006C79"}
ink = "#142F46"
fig,axs = plt.subplots(1,2,figsize=(12.5,5.4))
fig.subplots_adjust(left=.155,right=.97,wspace=.72,top=.73,bottom=.22)
fig.text(.038,.905,"Fez  /  Zero-input errors on two physical qubits",weight="bold",fontsize=18,color=ink)
fig.text(.038,.837,"D1     •     2,048 shots per condition and target     •     Each dot pools two submission blocks",
         color="#455D70",fontsize=11)
for i,(ax,labels,title) in enumerate(zip(axs,[
    ["Measured alone","Nearby, zeros","Nearby, ones","Remote, zeros","Four sites","Twelve sites"],
    ["32 target X","32 neighbor X","Neighbor − far X","Eight left CZ","Eight right CZ"]],
    ["Wrong-bit probability","Change from matched control"])):
    ax.set_title(title,loc="left",pad=14,fontsize=13,weight="bold",color=ink)
    for j,label in enumerate(labels):
        for q in (1,7):
            y = len(labels)-1-j+(.105 if q==1 else -.105)
            if i==0:
                mode = ["solo","near0","near1","far0","four","wide"][j]
                v = next(r["error"] for r in data["summary"]
                         if r["q"]==q and r["input"]==0 and r["condition"]==mode)
            else:
                pair = [("selfX","waitX"),("nearX","waitX"),("nearX","farX"),
                        ("czL","waitCZ"),("czR","waitCZ")][j]
                row = next(r for r in data["contrasts"] if r["q"]==q and r["input"]==0
                           and (r["left"],r["right"])==pair)
                v = row["delta"]
                ax.plot([100*row["lo"],100*row["hi"]],[y,y],lw=2,c=colors[q])
            ax.scatter(v*100,y,s=42,color=colors[q],zorder=4)
    ax.set_yticks(range(len(labels)),labels[::-1])
    ax.set_ylim(-.55,len(labels)-.45)
    ax.set_xlim((-1.5,28) if i==0 else (-10,44))
    ax.tick_params(length=0,labelcolor=ink,pad=6)
    ax.spines[:].set_visible(False)
    ax.grid(axis="x",color="#DFE5EA")
    ax.set_axisbelow(True)
    ax.axvline(0,color="#8196A3",lw=1)
    ax.set_xlabel("Percent" if i==0 else "Percentage points",color=ink,labelpad=8)
fig.legend([Line2D([],[],marker="o",color=c,ls="none") for c in colors.values()],
           ["Qubit 1","Qubit 7"],loc="upper right",bbox_to_anchor=(.98,.94),frameon=False,ncol=2)
fig.text(.038,.042,"Right panel shows simultaneous 95% intervals. Controls are equal-duration waits except for the neighbor versus far drive comparison.",color="#455D70",fontsize=10)
fig.savefig(here/"diagnostic.png",dpi=145)
