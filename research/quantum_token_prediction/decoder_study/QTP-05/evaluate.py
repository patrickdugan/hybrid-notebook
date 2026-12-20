"""CPU execution of the frozen QTP-05 design in REVIEW.md. Run here."""
import csv, json, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from scipy.stats import t
from check import store_and_read, recover, check
sys.path.insert(0,str(Path(__file__).resolve().parent/'source'))
import fixture
from qtp04 import train
from qtp03.analyze import cross_means

OUT=Path('results')
G=json.loads(Path('frozen/grids.json').read_text())
F=train.load_fits(Path('source/qtp04/results/fits.jsonl'))
pairs=list(csv.DictReader(Path('frozen/pairs.csv').read_text().splitlines()))
P=[r[k] for r in pairs for k in ('first','second')]
X=np.array([fixture.state(p) for p in P])/fixture.SCALE
Y=np.array([np.argmax(fixture.scores(fixture.state(p))) for p in P])
V=X[np.arange(len(P))^1]
ii=np.arange(len(Y))
diff=Y!=Y[ii^1]
long=np.arange(16,64)
primary=long[(long+1)%32!=0]
sets={'primary':primary,'long':long,'short':np.arange(16),'closure':np.array([31,63])}
def local(w,x):
    # Exact local RY-RZ-RX contraction in the computational basis.
    a=w.reshape(6,5)
    y,z,b=np.split(x@a[:,:4].T+a[:,4],3,1)
    ex=np.cos(y)*np.cos(b)+np.sin(y)*np.sin(z)*np.sin(b)
    u,v=ex.T
    return np.column_stack(((1+u)*(1+v),(1-u)*(1+v),(1+u)*(1-v),(1-u)*(1-v)))*.25

def verify_geometry():
    # Both orders appear by interchanging older and newer rows.
    audit={}
    for r in (1.,.94):
        for grid,omega in G.items():
            if r!=1 and grid.startswith('D'): continue
            errors=[]; singular=0
            for g in range(1,65):
                z=np.exp(1j*g*np.asarray(omega))[:,None,None]
                s=r**g
                mx=s*z*X
                reads=mx+V
                a=(z.conj()*reads).real.mean(0)/s
                b=reads.real.mean(0)
                k=z.real.mean()
                assert np.max(abs((z.conj()*mx).real.mean(0)/s-X))<1e-10
                assert np.max(abs(V-V[None].repeat(8,axis=0).mean(0)))<1e-10
                assert np.max(abs(a-(X+k/s*V)))<1e-10 and np.max(abs(b-(V+s*k*X)))<1e-10
                err=0.
                if abs(k)<1-1e-10:
                    xx,yy=recover(a,b,k,g,r)
                    err=max(abs(xx-X).max(),abs(yy-V).max())
                    assert err<1e-10
                    # The original integer-lattice inputs are uniquely recovered.
                    assert np.array_equal(np.rint(xx*fixture.SCALE)/fixture.SCALE,X)
                    assert np.array_equal(np.rint(yy*fixture.SCALE)/fixture.SCALE,V)
                else: singular+=1
                errors.append(float(err))
            audit[f'{grid}/{r}']={'singular_gaps':singular,'max_inverse_error':max(errors)}
    return audit

def score(seed):
    w=train.weights(F,seed)
    def predict(h,x):
        return local(w[h],x) if h=='local' else train.predict(h,w[h],x)
    ref={h:predict(h,X) for h in train.TRAINED}
    clean={h:np.argmax(p,axis=1) for h,p in ref.items()}
    result={}; curves={}; extra={}
    for grid,omega in G.items():
        ks=np.cos(np.outer(np.arange(1,65),omega)).mean(axis=1)
        if grid=='A': ks[[31,63]]=1.
        if grid=='zero': ks[:]=1.
        for h in (train.TRAINED if grid in 'ABC' else ['local']):
            for r,side in ([(1.,'both'),(.94,'older'),(.94,'newer')] if h=='local' and not grid.startswith('D') else [(1.,'both')]):
                name=f'{grid}/{h}/{side}'
                hits=[];stats=[]
                for g,k in enumerate(ks,1):
                    factor=k*r**(-g if side=='older' else g)
                    inp=X+factor*V
                    prob=predict(h,inp)
                    if h=='local' and grid=='A' and g in (1,32,59,64):
                        np.testing.assert_allclose(prob,train.predict(h,w[h],inp),rtol=0,atol=1e-12)
                    guess=prob.argmax(1)
                    hit=guess==Y
                    if r==1 and k==1:
                        assert np.array_equal(guess,guess[ii^1]) and hit[diff].mean()<=.5
                    hits.append(hit)
                    mismatch=guess!=clean[h]
                    target=prob[ii,Y].copy()
                    prob[ii,Y]=-np.inf
                    margin=target-prob.max(1)
                    # Inverse followed by rounding to the known input lattice
                    # recovers clean inputs exactly (verified separately).
                    recovered=hit if abs(k)>=1-1e-10 else clean[h]==Y
                    stats.append([hit.mean(),hit[diff].mean(),mismatch.mean(),margin.mean(),
                                  recovered.mean(),np.any((inp<X.min(0))|(inp>X.max(0)),axis=1).mean(),
                                  np.linalg.norm(inp-X,axis=1).mean(),k,margin[mismatch].sum(),mismatch.sum()])
                    if h=='local' and side=='both' and grid in ('A','C'):
                        extra.setdefault(grid,[]).append((guess,margin))
                hits=np.array(hits).reshape(64,1536,2)
                result[name]=np.array([hits[s].mean((0,2)) for s in sets.values()])
                curves[name]=np.asarray(stats)
    # Paired C-A disagreements per gap
    a,ma=map(np.stack,zip(*extra['A']))
    c,mc=map(np.stack,zip(*extra['C']))
    d=a!=c
    disagreements=np.stack([d.sum(1),(ma*d).sum(1),(mc*d).sum(1),
                            ((a==Y)&d).sum(1),((c==Y)&d).sum(1)],axis=1)
    return result,curves,disagreements,{h:(p==Y).mean() for h,p in clean.items()}

def summarize(results,curves,disagreements,clean):
    names=list(results)
    A=lambda arm,h='local',side='both':results[arm+'/'+h+'/'+side]
    D=np.mean([results[n] for n in names if n.startswith('D')],axis=0)
    contrasts={'C-A':A('C')-A('A'),'C-B':A('C')-A('B'),'C-Dmean':A('C')-D,
               'B-A':A('B')-A('A'),'phase_C-A':A('C','phase')-A('A','phase'),
               'sine_C-A':A('C','sine')-A('A','sine')}
    all_d=np.stack(list(contrasts.values()),-1)*100
    primary_d=all_d[:,0].reshape(32,3,512,-1)
    rng=np.random.default_rng(53091)
    boot=[]
    for i in range(50):
        s=rng.multinomial(32,np.ones(32)/32,size=200)
        roots=rng.multinomial(512,np.ones(512)/512,size=(200,3))
        boot.append(cross_means(primary_d,s,roots).mean(1))
    boot=np.concatenate(boot)
    summary={'discordant_pairs':int(diff.sum()//2),'clean_pct':clean,'grid_pct':{},
             'contrasts_pp':{},'disagreements':{}}
    for n,a in {**results,'Dmean':D}.items():
        summary['grid_pct'][n]=dict(zip(sets,(100*a.mean((0,2))).tolist()))
    for i,n in enumerate(contrasts):
        seed=primary_d[...,i].mean((1,2))
        half=t.ppf(.975,31)*seed.std(ddof=1)/np.sqrt(32)
        panel=primary_d[...,i].mean((0,2))
        summary['contrasts_pp'][n]=dict(means=dict(zip(sets,all_d[...,i].mean((0,2)).tolist())),
            primary_ci=np.percentile(boot[:,i],[2.5,97.5]).tolist(),
            panels=panel.tolist(),seed_ci=[seed.mean()-half,seed.mean()+half],
            wtl=[int(x.sum()) for x in (seed>0,seed==0,seed<0)])
    for key,s in sets.items():
        num,a,c,wa,wc=disagreements[:,s].sum((0,1))
        summary['disagreements'][key]=dict(count=int(num),A_margin=a/num,C_margin=c/num,A_hits=int(wa),C_hits=int(wc))
    p=summary['contrasts_pp']['C-A']
    lo,hi=p['primary_ci']
    summary['decision']='pass' if lo>.5 and min(p['panels'])>0 and p['means']['long']>0 else (
       'harm' if hi<0 else 'below threshold' if hi<.5 else 'unresolved')
    with (OUT/'curves.csv').open('w') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerow(['arm/head/side','gap','accuracy','discordant_accuracy','flip_vs_clean','margin','inverse_with_fallback','outside_clean_coordinate_range','mean_state_error','K','margin_on_flips'])
        for n,vals in curves.items():
            for g,row in enumerate(vals,1):
                writer.writerow([n,g,*row[:8],row[8]/row[9] if row[9] else ''])
    (OUT/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
    np.savez_compressed(OUT/'scores.npz',names=names,windows=list(sets),rates=np.stack(list(results.values())),
                        bootstrap_pp=boot,contrasts=list(contrasts),disagreements=disagreements)
    print(p,summary['decision'])

if __name__=='__main__':
    check()
    OUT.mkdir(exist_ok=True)
    start=time.perf_counter()
    (OUT/'geometry.json').write_text(json.dumps(verify_geometry(),indent=2)+'\n')
    print('geometry passed',flush=True)
    with ProcessPoolExecutor(4) as pool:
        rows=[]
        for i,row in enumerate(pool.map(score,range(3001,3033)),1):
            rows.append(row)
            if i%4==0: print(i,'starts',round(time.perf_counter()-start,1),'s',flush=True)
    results={n:np.stack([a[n] for a,b,d,r in rows]) for n in rows[0][0]}
    curves={n:np.mean([b[n] for a,b,d,r in rows],axis=0) for n in results}
    summarize(results,curves,np.stack([d for a,b,d,r in rows]),
              {h:100*np.mean([r[h] for a,b,d,r in rows]) for h in train.TRAINED})
