"""Optional figure. Run from the phase_mixer directory with matplotlib 3.10.8."""
import json
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np

here = Path(__file__).resolve().parent
data = json.loads((here/'results/summary.json').read_text())
navy,teal,muted,amber = '#182F43','#007971','#516477','#99501F'
fig = plt.figure(figsize=(11,5.6),facecolor='white')
fig.text(.035,.924,'What changes when the RZZ gate is removed?',weight='bold',size=19,color=navy)
fig.text(.035,.855,'Difference in top-1 accuracy, percentage points   •   32 paired starts   •   3,072 fresh compass cases',size=11,color=muted)
ax = fig.add_axes([.338,.21,.385,.562])
ax.set_xlim(-2,7.3)
ax.set_ylim(-.5,3.5)
ax.set_xticks([-2,0,2,4,6])
ax.set_yticks([])
ax.tick_params(axis='x',length=0,pad=6,labelsize=10,colors=muted)
ax.grid(axis='x',color='#E3E9EB')
ax.axvline(0,color=navy,lw=1.2)
for s in ax.spines.values():
    s.set_visible(False)
fig.text(.035,.797,'FIRST MODEL MINUS SECOND',weight='bold',fontsize=9,color=muted)
fig.text(.747,.797,'MEAN   [95% INTERVAL]',weight='bold',fontsize=9,color=muted)
for i,(key,label) in enumerate([('phase-local','Full − local refit'),('phase-drop','Full − frozen deletion'),
                                ('phase-sine','Full − sine'),('local-sine','Local refit − sine')]):
    y=3-i
    r=data['pairs'][key]
    v,l,h=np.array([r['delta'],*r['crossed_ci']])*100
    color=[teal,amber,navy,navy][i]
    ypos=.21+.562*(y+.5)/4
    fig.text(.035,ypos,label,va='center',fontsize=12,color=color,weight='bold' if i==0 else 'normal')
    ax.plot([l,h],[y,y],lw=3,color=color,solid_capstyle='round')
    ax.scatter([v],[y],s=98,zorder=5,color=color,edgecolor='white',lw=1.4)
    fig.text(.747,ypos,f'{v:+.2f}  [{l:+.2f}, {h:+.2f}]'.replace('-','−'),va='center',
             fontsize=11,color=color,family='DejaVu Sans Mono')
fig.text(.035,.087,'Positive values favor the first model. Intervals resample paired starts and held-out roots together.',color=muted,fontsize=10)
fig.text(.035,.036,'Frozen deletion keeps the fitted local rotations. The refit learns them again without RZZ.',color=muted,fontsize=10)
fig.savefig(here/'QTP-04.png',dpi=160)
