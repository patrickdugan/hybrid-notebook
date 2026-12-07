"""Verify TG-06 archived measurements and exact matrix identities (stdlib)."""
import csv, hashlib, json, re, statistics, sys
from collections import defaultdict, Counter
from itertools import product
from pathlib import Path

P=Path(__file__).resolve().parent
HASHES={
 'tg06.cpp':'6bafeedea742f8b3bc7e0b3bbec060c1fa52b3ac5fe4625e8d036d38359ed950',
 'timed.csv':'7018df795d958b39f88b45d20c4d0cf748a140609af6856976d1b4f5a68f4eca',
 'audit.csv':'c11cadd383dd182071f762d1ae3a0b7a84cb81d7d88ff6b767e65bd56be9e707',
 'ubsan.csv':'e4106feabcb47ab4ed3094c6b6ff4f8eeef4304d4353c598a2f422c2157b0b7a'}
for f,h in HASHES.items(): assert hashlib.sha256((P/f).read_bytes()).hexdigest()==h
src=(P/'tg06.cpp').read_text()
def array(name):
 s=re.search(r'constexpr int '+name+r'\[[^=]+=(\{[^;]+\});',src).group(1)
 return json.loads(s.replace('{','[').replace('}',']'))
ids,miss,rel,V,E=(array(k) for k in ('ids','miss','rel','V','E'))
W=[rel[miss.index(i)] if i in miss else [int(i==j) for j in ids] for i in range(16)]
def mat(A,B): return [[sum(x*y for x,y in zip(r,c)) for c in zip(*B)] for r in A]
assert mat(V,E)==W
print('VE=W: 192 exact integer entries; missing-row terms:',sum(x!=0 for r in rel for x in r))
for n in (16,64):
 k=n//4; A=[[0]*(4*n) for _ in range(16)]
 for x,y in product(range(n),repeat=2):
  for j in (x,n+y,2*n+(x+y)%n,3*n+(x-y)%n): A[4*(x//k)+y//k][j]+=1
 B=[A[i] for i in ids]; D=mat(E,B)
 assert mat(W,B)==A and mat(V,D)==A
 print('N',n,'encoder terms full/basis/signed',*[sum(x!=0 for r in M for x in r) for M in (A,B,D)])

arms=('full16','basis12','basis12pad','signed12')
keys=('n','seed','batch','queries','direct','arm')
fields=('wall_ns','parent_cpu_ns','child_cpu_ns')
roster=set(product((16,64),(20261223,20261224),(1,32,256),(1,32),(0,1),arms))
base={}; timed=defaultdict(list); digests={}
def load(path,reps):
 rows=list(csv.DictReader(open(path))); counts=Counter(); seen=set()
 for r in rows:
  k=tuple(int(r[x]) for x in keys[:-1])+(r['arm'],); rep=int(r['rep'])
  assert k in roster and 0<=rep<reps and (k,rep) not in seen; seen.add((k,rep)); counts[k]+=1
  n,s,b,q,d,a=k
  assert int(r['forward_bytes'])==1024*(256 if a in ('full16','basis12pad') else 192)
  assert int(r['ack_bytes'])==1024//b*8
  det=tuple(r[x] for x in ('forward_bytes','ack_bytes','digest'))
  assert base.setdefault(k,det)==det and digests.setdefault((n,s,q),r['digest'])==r['digest']
  if reps==3: timed[k].append(tuple(int(r[x]) for x in fields))
  assert all(int(r[x])>0 for x in fields)
 assert set(counts)==roster and set(counts.values())=={reps}
 print(path.name,'runs',len(rows),'records',len(rows)*1024,'batch digest checks',sum(1024//int(r['batch']) for r in rows))
load(P/'timed.csv',3); load(P/'audit.csv',1);load(P/'ubsan.csv',1)
for p in sys.argv[1:]: load(Path(p),1)
med={k:tuple(statistics.median(x[j] for x in v) for j in range(3)) for k,v in timed.items()}
for direct in (0,1):
 for batch in (0,1,32,256):
  sums={a:[sum(v[i] for k,v in med.items() if k[4]==direct and (batch==0 or k[2]==batch) and k[5]==a) for i in range(3)] for a in arms}
  print('direct',direct,'batch',batch or 'all','sums_ns',sums,'wall_ratios',{a:round(sums[a][0]/sums['full16'][0],6) for a in arms})
print('PASS: archived hashes, exact matrices, all roster keys, bytes, digests and timing receipts')
