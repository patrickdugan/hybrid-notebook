"""Optional graphics. Matplotlib 3.10.8."""
from pathlib import Path
import json,csv
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter
ink='#142e43';sea='#007870';red='#b34b2d';mid='#57728b';gray='#637382';grid='#d9e4ea'
plt.rcParams.update({'font.size':10,'text.color':ink,'axes.labelcolor':ink,'xtick.color':gray,'ytick.color':ink})
def clean(ax):
    for spine in ax.spines.values(): spine.set_visible(False)
    ax.tick_params(length=0,pad=7)
    ax.set_axisbelow(True)
s=json.loads(Path('QTP-07/results/summary.json').read_text())['pooled']
fig=plt.figure(figsize=(10,4.8))
fig.text(.03,.903,'How much does each decoder save?',weight='bold',fontsize=18)
fig.text(.03,.82,'Bits per character saved by the Bloch decoder against each comparator, with 95% paired intervals',fontsize=11)
ax=fig.add_axes((.235,.23,.485,.52))
clean(ax);ax.set_xlim(-.0009,.038);ax.set_ylim(-.5,4.5)
ax.set_xticks([0,.005,.01,.02,.03],['0','.005','.010','.020','.030'])
ax.axvline(.005,color=red,ls='--',lw=1.2)
ax.grid(axis='x',color=grid)
ax.axvline(0,c=ink,lw=1)
names=['static','adaptive','noX','periodic','polynomial']
ax.set_yticks(range(4,-1,-1),['Static product','Adaptive product','Z only','Periodic','Polynomial'])
for j,name in enumerate(names):
    row=s[name]
    v=row['saving'];l,h=row['interval']
    color=sea if name=='adaptive' else ink
    ax.plot([l,h],[4-j]*2,c=color,lw=3)
    ax.scatter([v],[4-j],s=70,facecolor=color,edgecolor='white',zorder=5)
    fig.text(.726,.23+(.52/5)*(4.5-j),f'{v:.5f}  [{l:.5f}, {h:.5f}]',va='center',family='DejaVu Sans Mono',fontsize=10,weight='bold' if j==1 else 'normal',color=color)
fig.text(.03,.078,'The dashed line marks the 0.005 threshold for the primary comparison with the adaptive product.',color=red)
fig.text(.03,.022,'Equal weights for Moby-Dick and The Wisdom of Father Brown. Three starts per book. Lower loss is better.',color=gray,fontsize=9)
fig.savefig('gains.png',dpi=160)
rows=list(csv.DictReader(Path('QTP-05/results/curves.csv').read_text().splitlines()))
fig=plt.figure(figsize=(10,4.6))
fig.text(.03,.905,'Detuning trades exact collisions for errors at other delays',weight='bold',fontsize=16)
ax=fig.add_axes((.09,.18,.865,.59));clean(ax)
for n,label,color in [('A','Uniform',ink),('B','Geometric',mid),('C','Detuned',red)]:
    a=[float(r['accuracy']) for r in rows if r['arm/head/side']==n+'/local/both']
    assert len(a)==64
    ax.plot(range(1,65),a,color=color,label=label,linewidth=1.6,marker='o',ms=2.8)
ax.yaxis.set_major_formatter(PercentFormatter(1,0));ax.grid(axis='y',color=grid)
ax.set_ylim(.45,.89);ax.set_xlim(.5,64.5);ax.set_xlabel('Steps between writes');ax.set_ylabel('Top-1')
ax.legend(loc='lower left',bbox_to_anchor=(0,1),ncol=3,frameon=False,borderaxespad=0)
ax.set_xticks([1,8,16,24,32,40,48,56,59,64])
for p in (32,64):ax.axvline(p,ls=':',lw=1,c=gray,zorder=0)
ax.axvspan(.5,16.5,color='#eff2f6',zorder=0)
fig.text(.03,.02,'Shaded region is the short window. The primary comparison excludes gaps 32 and 64, where the uniform grid repeats.',color=gray,fontsize=9)
fig.savefig('delays.png',dpi=160)
