"""Optional reproduction of the grid geometry chart, no predictions."""
import json
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt
from matplotlib import ticker

p=Path(__file__).resolve().parent
grids=json.loads((p/'frozen/grids.json').read_text())
g=np.arange(1,65)
ink='#1a3647'
fig,axs=plt.subplots(3,1,figsize=(10.6,5.2),sharex=True)
fig.subplots_adjust(left=.145,right=.955,bottom=.15,top=.81,hspace=.23)
fig.text(.026,.919,'Avoiding an exact repeat can still leave a large near-repeat',fontsize=17,weight='bold',color=ink)
fig.text(.026,.86,'Absolute overlap of the two memory writes   •   Eight frequencies per grid   •   No prediction scores',color='#4d6773',fontsize=10.5)
for ax,k,name,color in zip(axs,'ABC',['A  Uniform','B  Geometric','C  Detuned'],['#146681','#4b626c','#b64d29']):
    z=abs(np.cos(np.outer(g,grids[k])).mean(1))
    ax.axvspan(.5,16.5,color='#f2f5f6')
    ax.bar(g,z,width=.72,color=color)
    ax.set_ylim(0,1.08)
    ax.set_xlim(.3,64.7)
    ax.set_yticks([0,.5,1],['0','.5','1'])
    for x in [32,64]:
        ax.axvline(x,ls=':',c='#5c7785',zorder=0,lw=1)
    ax.yaxis.grid(True,color='#e1e9eb',linewidth=.7)
    ax.set_axisbelow(True)
    ax.tick_params(length=0,labelsize=9,colors=ink)
    ax.text(-.056,.45,name,transform=ax.transAxes,ha='right',fontsize=10,color=color,weight='bold')
    for spine in ax.spines.values(): spine.set_visible(False)
    if k=='C': ax.annotate('0.895 at 59',xy=(59,.895),xytext=(44,.78),color=color,arrowprops={'arrowstyle':'->','color':color},size=10)
axs[-1].set_xticks([1,8,16,24,32,40,48,56,64])
axs[-1].set_xlabel('Gap between writes (steps)',labelpad=9,color=ink)
fig.savefig(p/'geometry.png',dpi=160)
