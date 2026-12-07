#!/usr/bin/env python3
"""Verify frozen TG-07 archives, bounds, matched traffic and prospective gates."""
import csv, hashlib, statistics, sys
from collections import defaultdict
from itertools import product
from pathlib import Path

P=Path(__file__).resolve().parent
HASHES={
 'tg07.cpp':'c581eb2a88fc9d68f56c27d602362b5072974b767f8b863c8c900c8f68ef783f',
 '../tg06/tg06.cpp':'6bafeedea742f8b3bc7e0b3bbec060c1fa52b3ac5fe4625e8d036d38359ed950',
 'timed.csv':'ca0ec8bf779046d137009c0c580898791095f768a086ff8610e943f4d9a27205',
 'audit.csv':'e9958fb19aa0c47862e68fa8ccbe186525702d905a0769b6ce9a26a61c7ece17',
 'ubsan.csv':'4c310a89566901a2645c19e0ce0a3a44fc078d181b7c96535015804e791da6cb',
}
for f,h in HASHES.items(): assert hashlib.sha256((P/f).read_bytes()).hexdigest()==h, f
ARMS=('full64','basis64','packedfull','packedbasis','packedpad')
MODES=('prebuilt','materialized','direct')
ROSTER=set(product((16,64),(20261225,20261226),(16,64),(1,4),(0,2000000),MODES,ARMS))
FIELDS=('wall_ns','parent_cpu_ns','child_cpu_ns')
base={}; digest={}; timed=defaultdict(list)

def load(path,reps,audit):
    seen=set(); records=acks=0
    for r in csv.DictReader(open(path)):
        n,s,b,fan,rate,rep=(int(r[x]) for x in ('n','seed','batch','fan','rate','rep'))
        mode,a=r['mode'],r['arm']; key=(n,s,b,fan,rate,mode,a)
        assert key in ROSTER and 0<=rep<reps and (key,rep) not in seen
        seen.add((key,rep)); d=16 if a in ('full64','packedfull') else 12
        slots=16 if a=='packedpad' else d; width=16 if a in ARMS[:2] else (9 if n==16 else 10)
        fwd=(16+b*slots*width)*(128//b)*fan; ack=16*(128//b)*fan
        terms=d*(6*(n//4)-2)*128 if mode=='direct' else 0
        pace=0 if audit or not rate else fwd*500
        assert tuple(int(r[x]) for x in ('forward_bytes','ack_bytes','producer_terms','pace_ns'))==(fwd,ack,terms,pace)
        assert int(r['wall_ns'])>=pace and all(int(r[x])>0 for x in FIELDS)
        det=(fwd,ack,terms,r['digest']); assert base.setdefault(key,det)==det
        assert digest.setdefault((n,s,fan),r['digest'])==r['digest']
        if not audit: timed[key].append(tuple(int(r[x]) for x in FIELDS))
        records+=128*fan; acks+=128//b*fan
    assert seen==set(product(ROSTER,range(reps)))
    print(path.name,'runs',len(seen),'receiver records',records,'batch acks',acks)
    if audit: print('exact component checks expected from successful audit mode',records*32,records*16)

load(P/'timed.csv',3,False)
load(P/'audit.csv',1,True)
load(P/'ubsan.csv',1,True)
for f in sys.argv[1:]: load(Path(f),1,True)
med={k:tuple(statistics.median(v[i] for v in vs) for i in range(3)) for k,vs in timed.items()}
assert len(med)==480

def sums(mode=None,fan=None,rate=None,field=0):
    return {a:sum(v[field] for k,v in med.items() if k[6]==a and (mode is None or k[5]==mode) and (fan is None or k[3]==fan) and (rate is None or k[4]==rate)) for a in ARMS}
passes=[]
for rate in (0,2000000):
    for mode in MODES:
        for fan in (1,4):
            sm=sums(mode,fan,rate); ratio=sm['packedbasis']/sm['packedfull']
            print('rate',rate,mode,'fan',fan,'median sums ns',sm,'basis/full',round(ratio,6))
            if rate: passes.append(ratio<=0.90)
sm=sums('direct',rate=0); unpaced=sm['packedbasis']/sm['packedfull'];passes.append(unpaced<=1.05)
pol=full=wins=ties=0; ratios=[]; worst=None
for k,v in med.items():
    if k[6]!='packedfull': continue
    a='packedbasis' if k[4] or k[5]=='direct' else 'packedfull'
    t=med[k[:6]+(a,)][0]; baseline=v[0]
    pol+=t; full+=baseline; wins+=t<baseline;ties+=t==baseline;ratios.append(t/baseline)
    if worst is None or t/baseline>worst[0]:worst=(t/baseline,k)
print('policy/full',pol/full,'wins',wins,'ties',ties,'worst',worst,'min',min(ratios),'unpaced direct',unpaced)
print('predeclared gate',all(passes),'conditions',passes)
print('PASS: pinned files, complete roster, exact byte/term ledgers and matched digests')
