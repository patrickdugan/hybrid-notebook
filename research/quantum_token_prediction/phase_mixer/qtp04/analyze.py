"""Evaluate the locked fits. All effect sizes in summary.json are proportions."""
import argparse
import csv
import json
from pathlib import Path

import numpy as np
from threadpoolctl import threadpool_limits

import fixture as f
import ideal
import models as m
from qtp03 import analyze as previous, train as oldtrain
from . import panels, train
from .panels import PANELS, SEEDS, ROOTS, SIBLINGS
from .train import HEADS, predict

PAIRS = [('phase','local'), ('phase','drop'), ('phase','sine'),
         ('local','sine'), ('drop','sine'), ('local','drop')]

def evaluate(fits, data, fresh):
    x = np.vstack([fresh[k][0] for k in PANELS])
    y = np.concatenate([fresh[k][1] for k in PANELS])
    probabilities = np.empty((len(SEEDS),len(HEADS),len(x),4))
    rows, conc = [], []
    for i,seed in enumerate(SEEDS):
        weights = train.weights(fits, seed)
        w = weights['phase']
        a = m.encode('phase',w,x)
        # 2|det(amplitude matrix)| after RY-RZ-RZZ-RX. Local unitaries preserve it.
        c = abs(np.sin(a[:,0])*np.sin(a[:,1])*np.sin(w[-1]))
        conc.append(c)
        for j,head in enumerate(HEADS):
            w = weights[head]
            p = predict(head,w,x)
            probabilities[i,j] = p
            record = {'seed':seed,'head':head}
            for k in ('train','dev'):
                xx, yy = data[k][:2]
                pp = predict(head,w,xx)
                record[k] = int((pp.argmax(1)==yy).sum())
                if k=='dev':
                    record['dev_nll'] = float(m.nll(pp,yy))
            counts = (p.argmax(1)==y).reshape(len(PANELS),-1).sum(axis=1)
            record.update(dict(zip(PANELS,counts.tolist())))
            record['pooled'] = int(counts.sum())
            record['mean_concurrence'] = float(c.mean()) if head=='phase' else ('' if head=='sine' else 0.)
            rows.append(record)
    return probabilities, rows, np.array(conc), y

def inference(probs, y, gap):
    pred = probs.argmax(axis=-1)
    hits = (pred==y).transpose(0,2,1).reshape(len(SEEDS),len(PANELS),ROOTS,SIBLINGS,len(HEADS))
    acc = hits.mean(axis=(2,3))
    boot = previous.bootstrap(hits)
    stats, pairs = {}, {}
    for j,h in enumerate(HEADS):
        stats[h] = dict(accuracy=float(acc[:,:,j].mean()),
                        crossed_ci=previous.ci(boot[:,:,j].mean(axis=1)),
                        panels=dict(zip(PANELS,acc[:,:,j].mean(axis=0).tolist())))
    for a,b in PAIRS:
        i,j = HEADS.index(a),HEADS.index(b)
        d = acc[:,:,i]-acc[:,:,j]
        db = boot[:,:,i]-boot[:,:,j]
        item = previous.compare(d,db)
        item['harm'] = bool(item['crossed_ci'][1]<0 and (d.mean(axis=0)<0).all())
        item['disagreements'] = ideal.disagreement(
            probs[:,i].reshape(-1,4),probs[:,j].reshape(-1,4),
            np.tile(y,len(SEEDS)),np.tile(gap,len(SEEDS)))
        # QTP-02 names its first model phase even for a non-phase comparison.
        item['disagreements'] = {k.replace('phase_', 'first_').replace('other_', 'second_'):v
                                 for k,v in item['disagreements'].items()}
        pairs[a+'-'+b] = item
    return {'heads':stats,'pairs':pairs}, boot

def analyze(out):
    files = out/'fits.jsonl', panels.HERE.parent/'qtp03/results/fits.jsonl'
    fits = train.load_fits(files[0])
    archive = oldtrain.load_fits(files[1])
    data, fresh = f.load(), panels.load()
    gap = []
    for name in PANELS:
        for prefix in fresh[name][2]:
            s = sorted(f.scores(f.state(prefix)),reverse=True)
            gap.append(s[0]-s[1])
    probs, rows, conc, y = evaluate(fits,data,fresh)
    summary, boot = inference(probs,y,np.array(gap))
    summary.update(training_sha256=f.digest(),fresh_sha256=f.digest(panels.FILE),
                   fits_sha256=f.digest(files[0]),archive_sha256=f.digest(files[1]),
                   seeds=SEEDS,draws=previous.DRAWS,bootstrap_seed=previous.BOOT_SEED,
                   teacher_ties=gap.count(0),labels=np.bincount(y,minlength=4).tolist(),
                   mean_concurrence=float(conc.mean()),
                   seed_mean_concurrence_range=[float(v) for v in np.percentile(conc.mean(1),[0,100])],
                   nonconverged=[[s,h] for (s,h),r in fits.items() if not r['converged']])
    hybrid = {(s,h): (archive[s,h] if h!='local' else r) for (s,h),r in fits.items()}
    old, _, _, _ = evaluate(hybrid,data,fresh)
    sensitivity, _ = inference(old,y,np.array(gap))
    sensitivity['prediction_changes'] = dict(zip(HEADS,(old.argmax(-1)!=probs.argmax(-1)).sum(axis=(0,2)).tolist()))
    with (out/'hits.csv').open('w',newline='',encoding='utf8') as stream:
        writer = csv.DictWriter(stream,fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
    for name, record in [('summary',summary),('archive_check',sensitivity)]:
        (out/(name+'.json')).write_text(json.dumps(record,allow_nan=False,indent=2)+'\n')
    np.savez_compressed(out/'audit.npz',pred=probs.argmax(-1).astype('uint8'),y=y,
                        heads=HEADS,seeds=SEEDS,panels=PANELS,bootstrap=boot)
    for result in (summary,sensitivity):
        print('accuracy',[(k,v['accuracy']*100) for k,v in result['heads'].items()])
        for k,v in result['pairs'].items():
            print(k,np.round(np.array([v['delta'],*v['crossed_ci'],*v['seed_only_t_ci']])*100,4),
                  v['wins_ties_losses'],[round(r['delta']*100,4) for r in v['splits'].values()])
    print('mean concurrence',summary['mean_concurrence'], 'archived changes',sensitivity['prediction_changes'])

if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    with threadpool_limits(limits=1):
        analyze(parser.parse_args().out)
