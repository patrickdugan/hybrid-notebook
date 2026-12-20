"""Build the two comparison charts and the machine-readable sweep."""
import csv
import json
from pathlib import Path
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.ticker import NullLocator

r=Path('results')
def load(k):return json.loads((r/(k+'.json')).read_text())
acc=load('accuracy')['means']
tm=load('timing-0')['cases']
rss=load('rss')
size=load('sizes')
cuts=(0,256,64,16,8,4,2,1)
family={'hybrid':('Late hybrid','#006f66','o'),'scalar':('Suffix only','#ba500f','s'),
        'network':('Network only','#3e4a88','D')}
navy='#193344';muted='#516775'
plt.rcParams.update({'font.size':11,'axes.labelcolor':muted,'text.color':navy,
                     'xtick.color':muted,'ytick.color':muted,'axes.edgecolor':'#c9d6d8'})
rows=[]
for k,d in tm.items():
    key=k.replace('original','1')
    cut=k.split('-')[-1]
    doc=rss.get(k)
    rows.append(dict(model=k,cutoff=cut if cut.isdigit() else '',index_mib=d['index_bytes']/2**20,model_state_mib=d['state_bytes']/2**20,
               total_mib=d['total_mib'],process_rss_mib=doc['warm']/2**20 if doc else '',
               bpb=acc[key][0],top1_pct=100*acc[key][1],warm_mean_us=d['warm']['mean'],
               mean_us=d['end']['mean'],median_us=d['end']['median'],p95_us=d['end']['p95']))
with (r/'sweep.csv').open('w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
index={row['model']:row for row in rows}
def graph(overview=False):
    fig,axs=plt.subplots(1,2,figsize=(12.8,5.85))
    fig.subplots_adjust(bottom=.21,top=.765,left=.071,right=.974,wspace=.205)
    fig.text(.07,.922,'The frozen index on six unseen books' if not overview else 'Full sweep including the unigram control',fontsize=19,fontweight='bold')
    fig.text(.07,.864,'Equal book weights   /   636,736 targets   /   512 tokens scored per step   /   lower is better',color=muted)
    for i,ax in enumerate(axs):
        ax.spines[['right','top']].set_visible(False)
        ax.grid(axis='y',color='#dfebec',lw=.8)
        ax.set_axisbelow(True)
        ax.tick_params(length=0,pad=6)
        ax.set_ylim((2.35,3.89) if overview else (2.397,2.85))
        ax.set_ylabel('Bits per byte')
        key='mean_us' if i else ('process_rss_mib' if overview else 'total_mib')
        if overview and not i:
            ax.set_xlim(228,269)
            ax.set_xlabel('Warm process RSS (MiB)',labelpad=10)
        elif not i:
            ax.set_xscale('log');ax.set_xlim(.122,100)
            ax.set_xticks([.2,.5,1,2,5,10,20,64],['0.2','0.5','1','2','5','10','20','64'])
            ax.set_xlabel('Index + model state (MiB, log scale)',labelpad=10)
        else:
            ax.set_xscale('log');ax.set_xlim(5.4,233)
            ax.set_xticks([7,10,15,25,40,70,110,170],['7','10','15','25','40','70','110','170'])
            ax.set_xlabel('Mean end-to-end µs/token (log scale)',labelpad=10)
        ax.xaxis.set_minor_locator(NullLocator())
        for k,(label,c,mark) in family.items():
            a=[index[k]] if k=='network' else [index[f'{k}-{t}'] for t in (cuts if overview else cuts[1:])]
            ax.plot([e[key] for e in a],[e['bpb'] for e in a],color=c,marker=mark,mec='white',mew=.95,
                    markersize=7.6,lw=1.8 if not i else 0,alpha=.96,zorder=3)
            if k!='network' and not overview:
                ref=index[k+'-original']
                ax.scatter(ref[key],ref['bpb'],s=77,facecolors='white',edgecolors=c,marker=mark,lw=1.8,zorder=4)
        def tag(model,label,dx,dy,align='left'):
            row=index[model]
            ax.annotate(label,(row[key],row['bpb']),xytext=(dx,dy),textcoords='offset points',
                         ha=align,va='center',fontsize=10,color=family[model.split('-')[0]][1],
                         arrowprops=dict(arrowstyle='-',color=muted,lw=.85),bbox=dict(facecolor='white',edgecolor='none',alpha=.86,pad=.7))
        if not overview and not i:
            tag('hybrid-2','5.43 MiB index',-22,-12,'right')
            tag('hybrid-1','17.76 MiB',-2,24,'center')
            tag('scalar-4','2.73 MiB index',24,38)
            tag('scalar-original','Original',-7,27,'right')
        if not overview and i:
            tag('scalar-4','9.7 µs',24,-14)
            tag('hybrid-1','137.8 µs',-28,18,'right')
            tag('network','143.8 µs',-15,19,'right')
        if overview and not i:
            tag('scalar-0','Unigrams',24,-12)
            tag('hybrid-0','Unigram hybrid',21,17)
    legend=[Line2D([0],[0],color=c,ls='none',marker=mark,markersize=8,label=label) for label,c,mark in family.values()]
    if not overview:legend.append(Line2D([0],[0],color=muted,marker='o',ls='none',mfc='white',mew=1.5,markersize=8,label='Original index'))
    fig.legend(handles=legend,loc='lower center',bbox_to_anchor=(.5,.052),ncol=4,frameon=False,handletextpad=.3)
    note='Measured process RSS includes the Python and PyTorch runtime. Each packed case ran in a fresh process.' if overview else 'The zoom excludes the unigram control. Callouts give index size alone. Latency includes encoding, lookup, scoring and argmax.'
    fig.text(.5,.023,note,ha='center',color=muted,fontsize=10)
    fig.savefig('overview.png' if overview else 'tradeoffs.png',dpi=170,facecolor='white')
    plt.close(fig)
graph();graph(True)
