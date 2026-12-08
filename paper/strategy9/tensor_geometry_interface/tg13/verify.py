#!/usr/bin/env python3
"""Verify TG-13 source pins, lossless timing archive and optional fresh replays."""
import base64, gzip, hashlib, json, os, statistics, sys
from itertools import product
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha((p/'tg13.js').read_bytes())=='fc756f8c7f1cb51b788c4361fafb50b138b6371dfa4647e3f55decc3e4e90a77'
k=Path(os.environ.get('TG13_KERNEL',str(p/'../../ix48_lifetime_admission/kernel.js')))
assert sha(k.read_bytes())=='e3113aca63c0073dea65e0f6be49f5766c4fcccc576f9f67e39c3b508123a14e'
b=b''.join((p/f'receipt.b64.{i:02d}').read_bytes() for i in range(5))
assert sha(b)=='d21820dae2b0ae5fec40420fd2045224ed1e4046a30c83a6fd247703a1d27cc2'
raw=gzip.decompress(base64.b64decode(b));assert sha(raw)=='03cc9447e5e675e929b4eb0b3b7b14452992df806fb2881bbe445629804c75cd'
r=json.loads(raw);a=r['arms'];rows=r['rows'];cf=r['cfields'];vf=r['vfields'];t=r['theory']
assert r['schema']=='tg13-archive-v1'
assert a==['forward','guard','memo','eager','lazy','declared_exact','declared_bound','discover_exact','discover_bound']
assert t==dict(schema='tg13-theory-v1',cases=576,coeffChecks=55296,intervalChecks=27648,rejections=192,rankCounts=[192,192,192],permutations=768)
roster=set(product((128,512),(130801,130802),('dense2','sparse2','rational2','proportional','full','latefail','mixed','repeat')))
assert len(rows)==32 and {tuple(x[:3]) for x in rows}==roster
ref={}
for d,s,h,q,ds,rs in rows:
    assert q==48 and len(rs)==9 and len(set(ds))==len(ds)
    for m,z in zip(a,rs):
        ns,cpu,c,v,di,at,ac=z
        assert len(ns)==len(cpu)==3 and min(ns+cpu+[at,ac])>0
        assert len(c)==len(cf) and len(v)==len(vf) and all(x>=0 for x in c+v)
        cc,vv=dict(zip(cf,c)),dict(zip(vf,v));digest=ds[di]
        assert len(digest)==64 and vv['exact']+vv['loose']==q and vv['zero']==0
        if m in ('forward','guard','memo','declared_exact','discover_exact'):
            assert vv['exact']==q and digest==ds[rs[0][4]]
        if m.startswith('discover'):
            assert cc['rank0']+cc['rank1']+cc['rank2']+cc['rejected']==8
        if m.startswith('declared'):
            assert cc['rank0']+cc['rank1']+cc['rank2']+cc['rejected']+cc['noHint']==8
        ref[d,s,h,m]=dict(c=cc,v=vv,hash=digest)
    assert ds[rs[3][4]]==ds[rs[4][4]] and ds[rs[6][4]]==ds[rs[8][4]]
assert sum(ref[k]['c']['rank2'] for k in ref if k[-1]=='discover_exact')==104
assert sum(ref[k]['c']['rank1'] for k in ref if k[-1]=='discover_exact')==72
assert sum(ref[k]['c']['rejected'] for k in ref if k[-1]=='discover_exact')==80
seen=set();theory_replayed=False
for f in sys.argv[1:]:
    x=json.loads(Path(f).read_text())
    if x['schema']=='tg13-theory-v1':assert x==t;theory_replayed=True;continue
    assert x['schema']=='tg13-timing-v1' and x['reps']==1
    for z in x['rows']:
        for m,y in z['rec'].items():
            key=z['d'],z['seed'],z['shape'],m
            assert key not in seen and y['det']==ref[key];seen.add(key)
if seen:assert seen==set(ref)
def sums(rs):return {m:sum(statistics.median(x[5][i][0]) for x in rs) for i,m in enumerate(a)}
all=sums(rows);dep=sums([x for x in rows if x[2] in ('dense2','sparse2','rational2')]);best=min(all[m] for m in a[:5]);gates=[dep['discover_exact']/dep['guard']<=.85,all['discover_bound']/best<=1.05]
assert gates==[True,False]
print('timing sums ns',all,'rank-two sums ns',dep,'gates',gates)
print('timed interval comparisons',32*9*3*48*4,'replay comparisons',32*9*48*4)
print('fresh replay matched',len(seen),'case-arm records, theory replay',theory_replayed)
print('PASS: source pins, archive integrity, roster, exact/enclosing radius receipts, deterministic replay')
