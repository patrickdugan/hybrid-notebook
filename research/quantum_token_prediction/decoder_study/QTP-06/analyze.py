"""Paired cluster bootstrap and score table, lower BPC is better."""
import json
from pathlib import Path
import numpy as np
from base import works,seeds

def analyze(folder=Path('results'),corpora=works,ref='phase',baseline='matched',rng_seed=606013):
    works=corpora
    rng=np.random.default_rng(rng_seed)
    seed_mult=rng.multinomial(3,[1/3]*3,size=10000)
    out={};all_draws=[];all_rates=[]
    for work in works:
        block=[]
        for seed in seeds:
            with np.load(folder/(work+str(seed)+'_blocks.npz')) as f:
                lengths=f['lengths']
                heads=f['heads'].tolist()
                block.append(f['sums'])
        block=np.stack(block) # seed, head, block, metric
        rate=block.sum(2)/lengths.sum()
        all_rates.append(rate)
        count=rng.multinomial(len(lengths),np.full(len(lengths),1/len(lengths)),size=10000)
        b=np.einsum('ib,shbm->ishm',count,block,optimize=True)
        draws=np.einsum('is,ishm->ihm',seed_mult,b)/(3*(count@lengths)[:,None,None])
        all_draws.append(draws)
    for w,rate,draw in zip((*works,'pooled'),[*all_rates,np.mean(all_rates,0)],[*all_draws,np.mean(all_draws,0)]):
        center=rate.mean(0); h=heads.index(ref)
        out[w]={}
        for j,name in enumerate(heads):
            delta=draw[:,j,0]-draw[:,h,0]
            out[w][name]=dict(bpc=center[j,0],top1=center[j,1],saving=center[j,0]-center[h,0],
                interval=np.percentile(delta,[2.5,97.5]).tolist(),
                per_seed=(rate[:,j,0]-rate[:,h,0]).tolist())
            print(w,name,*np.round([center[j,0],100*center[j,1],center[j,0]-center[h,0],*np.percentile(delta,[2.5,97.5])],6))
    lo,hi=out['pooled'][baseline]['interval']
    out['decision']='pass' if lo>.005 and all(out[w][baseline]['saving']>0 for w in works) else (
                     'below threshold' if hi<.005 else 'unresolved')
    (folder/'summary.json').write_text(json.dumps(out,indent=2)+'\n')
    return out
if __name__=='__main__':
    analyze()
