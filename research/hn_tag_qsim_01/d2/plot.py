"""Descriptive plots from all plain and echo depth measurements."""
from pathlib import Path
import json
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

here=Path(__file__).resolve().parent
results=json.loads((here/"analysis.json").read_bytes())
v={(r["target"],r["mode"],r["depth"],r["arm"]):complex(r["X"],r["Y"])
   for r in results["measurements"]}
ink="#152E43"
colors={"L":"#BA431C","R":"#006D81","W":"#667786"}
fig,axs=plt.subplots(2,3,figsize=(13,7.3))
fig.subplots_adjust(left=.08,right=.978,bottom=.16,top=.785,hspace=.32,wspace=.19)
fig.text(.052,.916,"Fez D2   /   What changes as CZ gates accumulate?",size=19,color=ink,weight="bold")
fig.text(.053,.85,"Opposite preparations remove a shared offset. A rotation moves signal between X and Y. Loss of contrast shrinks its magnitude.",size=11,color=ink)
for i,q in enumerate((1,7)):
    for j,title in enumerate(("X component","Y component","Magnitude")):
        ax=axs[i,j]
        if i==0:
            ax.set_title(title,weight="bold",color=ink,pad=12,fontsize=12)
        if j==0:
            ax.set_ylabel("Target "+str(q),weight="bold",color=ink,labelpad=9)
        ax.set_xlim(-.8,32.8)
        ax.set_xticks([0,4,8,12,16,24,32])
        ax.set_ylim((-.04,1.1) if j==2 else (-1.08,1.1))
        ax.set_yticks([0,.25,.5,.75,1] if j==2 else [-1,-.5,0,.5,1])
        ax.grid(axis="y",color="#D9E2E8")
        ax.axhline(0,lw=1,color="#9EACB6")
        ax.spines[:].set_visible(False)
        ax.tick_params(length=0,pad=5,labelcolor=ink)
        for arm in "WRL":
            ds=[0,2,4,6,8,12,16,24,32]
            def val(d,mode="plain"):
                z=v[q,mode,d,arm if d else "W"]
                return [z.real,z.imag,abs(z)][j]
            ax.plot(ds,[val(d) for d in ds],marker="o",ms=4.5,lw=1.9,color=colors[arm],
                    ls="--" if arm=="W" else "-")
            if arm=="L":
                ax.scatter([4,8,16,32],[val(d,"echo") for d in [4,8,16,32]],
                           marker="D",facecolors="white",edgecolors=colors[arm],
                           linewidths=1.5,s=42,zorder=5)
fig.legend(handles=[Line2D([],[],color=colors[k],lw=2,marker="o",ls="--" if k=="W" else "-",label=s)
                    for k,s in zip("LRW",["Left","Right","Wait"])]+
           [Line2D([],[],color=colors["L"],ls="none",marker="D",markerfacecolor="white",label="Left echo")],
           frameon=False,ncol=4,loc="upper right",bbox_to_anchor=(.985,.975),columnspacing=1.2)
fig.text(.525,.073,"CZ count or equivalent wait",ha="center",color=ink,size=11)
fig.text(.053,.02,"Points show pooled measurements. Lines connect tested depths. All right-edge echoes, ground controls and simultaneous bounds are in the tables.",color="#42596B",size=10)
fig.savefig(here/"sweep.png",dpi=145)
