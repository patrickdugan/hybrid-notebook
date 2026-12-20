"""Generate publication chart and easy-to-read CSV extracts from the stored observations."""
from pathlib import Path
import csv,json
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter

def read(name):return json.loads(Path('results',name+'.json').read_text())
summary=read('summary')
docs=summary['books']
test=json.loads(Path('sources.json').read_text())
timing=[read('timing1'),read('timing2')]
def csvout(name,rows):
    with Path('results',name+'.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]))
        w.writeheader();w.writerows(rows)
rows=[]
for b,d in docs.items():
    row=dict(book=test[b]['title'],author=test[b]['author'],targets=d['positions'],calls=d['calls'],raw_rate=d['raw_rate'],call_rate=d['rate'])
    for method,score in d['means'].items():
        row[method+'_bpb'],row[method+'_top1']=score
    row['retained']=d['retained'];row['gain_vs_random']=d['gain_vs_random']
    rows.append(row)
csvout('books',rows)
rows=[]
for j,d in enumerate(timing):
    for k,m in d['cases'].items():
        rows.append(dict(trial=j+1,mode=k,positions=d['per_case'],calls=m['calls'],projected=m['projected'],
                         mean_us=m['end_to_end']['mean'],median_us=m['end_to_end']['median'],p95_us=m['end_to_end']['p95'],
                         called_us=m['called_us'],skipped_us=m['skip_us']))
csvout('latency',rows)
navy,teal,rust,dim,grid='#1c344a','#007562','#b4531b','#54677b','#dce4e8'
plt.rcParams.update({'font.size':10.5,'axes.labelcolor':dim,'text.color':navy,
                     'xtick.color':dim,'ytick.color':navy,'axes.edgecolor':grid})
fig,(a,b)=plt.subplots(1,2,figsize=(12.8,5))
fig.subplots_adjust(left=.096,right=.973,top=.74,bottom=.22,wspace=.56)
fig.text(.033,.909,'A 10% call budget preserves 22.4% of the available log-loss gain',weight='bold',size=17)
fig.text(.033,.833,'Seven fresh books   /   three frozen checkpoints   /   1,183,552 next-token targets',size=11.5,color=dim)
for ax in [a,b]:
    ax.spines[['left','right','top']].set_visible(False)
    ax.tick_params(length=0,pad=6)
    ax.grid(axis='x',color=grid,lw=.8)
    ax.set_axisbelow(True)
a.set_xlim(0,.295)
a.set_xticks(np.arange(0,.30,.05))
a.xaxis.set_major_formatter(PercentFormatter(1,0))
a.set_yticks(range(8),[test[k]['author'] for k in docs]+['Mean'])
a.set_ylim(7.7,-.7)
a.set_xlabel('Share of full hybrid improvement retained',labelpad=9)
a.axvline(.1,ls='--',color=rust,linewidth=1.6)
for j,v in enumerate(list(docs.values())+[summary['retained']['selective']]):
    value=v['retained'] if j<7 else v['mean']
    a.hlines(j,.1,value,color='#a9cfca',lw=3)
    a.scatter(value,j,s=54 if j<7 else 70,marker='o' if j<7 else 'D',color=teal,zorder=3)
    a.text(value+.013,j,f'{100*value:.1f}%',va='center',fontsize=10,color=teal,weight='bold' if j==7 else 'normal')
    if j==7:a.hlines(j,*v['ci'],color=navy,lw=2,zorder=4)
a.text(.094,3.5,'Random',rotation=90,ha='right',va='center',color=rust,fontsize=10)
names=['suffix','random','selective','selective_fast','always_fast','always']
b.set_yticks(range(6),['Suffix only','Random 10%','Selective 10%','Selective + reuse','Always + reuse','Always on'])
b.set_ylim(5.7,-.7)
b.set_xlim(0,158)
b.set_xticks([0,30,60,90,120,150])
for j,k in enumerate(names):
    means=[d['cases'][k]['end_to_end']['mean'] for d in timing]
    value=np.mean(means)
    color=[dim,rust,teal,teal,dim,navy][j]
    b.barh(j,value,.55,color=color)
    b.text(value+2.2,j,f'{value:.1f}',va='center',color=color,weight='bold')
b.set_xlabel('Mean µs/token including lookup and routing',labelpad=9)
fig.text(.033,.045,'The dashed line shows expected matched random routing. Latency averages two single-thread CPU runs. Reuse caches first-layer projections.',color=dim,fontsize=10)
fig.savefig('routing.png',dpi=165,facecolor='white')
