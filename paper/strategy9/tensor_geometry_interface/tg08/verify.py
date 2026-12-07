#!/usr/bin/env python3
"""TG-08 archive/ledger verifier. Stdlib only; timing is descriptive."""
import csv,hashlib,itertools,statistics,sys
from pathlib import Path
from collections import defaultdict
P=Path(__file__).resolve().parent
HASHES={
 'tg08.cpp':'894ed3615f6cae3522aa0d597d5ed2739d05903f97845b5fe9a59ac007441690',
 '../tg06/tg06.cpp':'6bafeedea742f8b3bc7e0b3bbec060c1fa52b3ac5fe4625e8d036d38359ed950',
 'timed.csv':'9c062159722c1a722dd616ef7c3abc62e1877442367c40e95e1f827d91f3b803',
 'audit.csv':'7ceb9c27ee697d82bf362bc5309fab2a68b0089cd79dc5d34786bcd252ad2dc7',
 'ubsan.csv':'fa3fc7ff34f34ad847df717a1e226f7e1f9938a59e479dcc523ac57548540e5c',
 'raw.csv':'57f776c5b1513663a117d0a92773a78988c4b16dfef3b109fea2e8b307309e84',
 'codec.csv':'98b35699c13cd4ddf582b2723fce836ebcd086d9c5ed258fd290d0d148f6f11b',
}
for f,h in HASHES.items():assert hashlib.sha256((P/f).read_bytes()).hexdigest()==h,f
ARMS=('full','basis','adaptive')
CASES=set(itertools.product((16,64),(20261227,20261228),(1,4),(0,1),(0,1,2),(0,1)))
KEYS=('n','seed','fan','mode','schedule','stall')
RATES=((0,0,0,0),(2000000,)*4,(0,2000000,20000000,2000000))
STATS=('wall_ns','parent_ns','child_ns','ack_wait_ns')
base={}; measured=defaultdict(list)

def fmt(arm,rate,fan):return int(arm=='basis' or (arm=='adaptive' and 0<rate<=5000000*fan))
def ledger(path,reps,kind):
    expected=CASES if kind!='raw' else {k for k in CASES if k[3:]==(0,0,0)}
    arms=ARMS if kind!='raw' else ARMS[:2]
    seen=set(); records=acks=0
    for row in csv.DictReader(open(path)):
        k=tuple(int(row[f]) for f in KEYS); n,s,fan,mode,sched,stall=k;arm=row['arm'];rep=int(row['rep'])
        a=k+(arm,);key=a+(rep,)
        assert k in expected and arm in arms and 0<=rep<reps and key not in seen
        seen.add(key);rates=RATES[sched];fs=[fmt(arm,r,fan) for r in rates]
        sizes=[24+16*(12 if f else 16)*(9 if n==16 else 10) for f in fs]
        pace=sum(fan*((z*10**9+r-1)//r) for z,r in zip(sizes,rates) if r) if kind=='timed' else 0
        terms=sum((12 if f else 16)*(6*(n//4)-2)*16 for f in fs) if mode else 0
        setup=sum(12 if f else 16 for f in set(fs)) if mode else 0
        fields=('forward_bytes','request_bytes','ack_bytes','terms','setup_rows','peak_outstanding_bytes','basis_batches','pace_ns')
        assert tuple(int(row[c]) for c in fields)==(fan*sum(sizes),fan*4*(24+16*8*2),fan*4*32,terms,setup,fan*max(sizes),sum(fs),pace),key
        wall=int(row['wall_ns']);lat=[int(row['lat'+str(i)]) for i in range(4)]
        assert wall>=sum(lat)>=pace and all(z>0 for z in lat) and 0<int(row['ack_wait_ns'])<=wall
        assert all(int(row[c])>0 for c in STATS)
        if kind!='raw':
            assert base.setdefault((n,s,fan),row['digest'])==row['digest']
        else:
            # Each of four equal batch sizes is XORed once per receiver.
            assert int(row['digest'])==0
        if kind=='timed':measured[a].append(tuple(int(row[c]) for c in STATS))
        records+=64*fan;acks+=4*fan
    assert seen=={k+(a,r) for k in expected for a in arms for r in range(reps)}
    print(path.name,'runs',len(seen),'receiver records',records,'ACKs',acks,'expected exact audit checks',records*48 if kind=='audit' else 0)
ledger(P/'timed.csv',3,'timed');ledger(P/'audit.csv',1,'audit');ledger(P/'ubsan.csv',1,'audit');ledger(P/'raw.csv',3,'raw')
for p in sys.argv[1:]:ledger(Path(p),1,'audit')
codec=list(csv.DictReader(open(P/'codec.csv')));seen=set();checks={}
for row in codec:
    k=tuple(int(row[c]) for c in ('n','seed','mode','format'))
    assert k not in seen and int(row['records'])==8192
    seen.add(k);assert all(int(row[c])>0 for c in ('encode_ns','decode_ns'))
    assert checks.setdefault(k[:2],row['digest'])==row['digest']
assert seen==set(itertools.product((16,64),(20261230,20261231),(0,1),(0,1)))
med={k:tuple(statistics.median(v[i] for v in vs) for i in range(len(STATS))) for k,vs in measured.items()}
assert len(med)==288
sums={a:sum(v[0] for k,v in med.items() if k[-1]==a) for a in ARMS}
gates=[]
for sch in range(3):
    s={a:sum(v[0] for k,v in med.items() if k[4]==sch and k[-1]==a) for a in ARMS}
    ratio=s['adaptive']/s['full'];print('schedule',sch,'wall sums ns',s,'adaptive/full',ratio)
    if sch:gates.append(ratio<=.9)
gates.append(sums['adaptive']<=1.05*min(sums['full'],sums['basis']))
print('aggregate',sums,'adaptive/full',sums['adaptive']/sums['full'],'adaptive/strongest fixed',sums['adaptive']/min(sums['full'],sums['basis']))
assert all(gates);print('PASS: hashes, complete ledgers, matching digests, codec controls, prospective gates',gates)
