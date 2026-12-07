"""Recover exact timing CSV, validate frozen hashes and optionally audit counters."""
import base64,csv,gzip,hashlib,io,json,statistics,sys
from pathlib import Path
p=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
for name,h in {'tg05.cpp':'4c61d1b9e66d5e0c78ab63deab4aee3b9abebdca018f9579df5b64f636033a5a','basis.hpp':'efaa275e85494113d1ac98461479d8df3de5444f4ce3621236e9a66ac7945104','gen.py':'82828fa70ffaf333d604b6336364ef9b4aac6ff335ba7c652d0aec5a9f24b827'}.items():
    assert sha((p/name).read_bytes())==h
b=b''.join((p/('receipt.b64.'+suffix)).read_bytes() for suffix in ('aa','ab','ac'))
assert sha(b)=='a957d4db653b982f6b879abe6c6a9de8142399fe65062673bffd5b08d126a6a1'
raw=gzip.decompress(base64.b64decode(b));assert sha(raw)=='a82e1868c3ddab690cb6e61bfde37f07f427a07e3c432923c9f25ed832d593d5'
d=json.loads(raw);arms=d['arms'];shapes=d['shapes'];stats=d['stats'];cols=['n','seed','shape','arm','rep','ns',*stats]; lines=[','.join(cols)];med=[]
assert len(d['cases'])==42 and len(arms)==9
for n,seed,sh,aa,oo in d['cases']:
    assert len(aa)==9 and len(oo)==5
    for rep,o in enumerate(oo):
        assert sorted(o)==list('012345678')
        for j in map(int,o):
            ns,*ss=aa[j];assert len(ns)==5 and len(ss)==len(stats)
            lines.append(','.join(map(str,[n,seed,shapes[sh],arms[j],rep,ns[rep],*ss])))
    med.append((n,seed,shapes[sh],[statistics.median(a[0]) for a in aa]))
raw=('\n'.join(lines)+'\n').encode();assert sha(raw)=='fc199af0c30abc4ab800f06cd53b20c9f4eda3ac0f50218712a7cf29c18b5f89'
if '--csv' in sys.argv:
    sys.stdout.buffer.write(raw);sys.exit(0)
rows=list(csv.DictReader(io.StringIO(raw.decode())));assert len(rows)==1890
key=lambda r:(r['n'],r['seed'],r['shape'],r['arm'])
counters=lambda r:tuple(r[c] for c in stats)
ref={key(r):counters(r) for r in rows if r['rep']=='0'}
assert len(ref)==378 and all(counters(r)==ref[key(r)] for r in rows)
for filename in sys.argv[1:]:
    audit=list(csv.DictReader(open(filename)));assert len(audit)==378
    assert {key(r):counters(r) for r in audit}==ref
for label,pred in [('all',lambda m:True),('stable+burst',lambda m:m[2] in ('stable','burst'))]+[(s,lambda m,s=s:m[2]==s) for s in shapes]:
    print(label,{a:int(sum(m[3][i] for m in med if pred(m))) for i,a in enumerate(arms)})
print('archive byte-identical; deterministic counters verified:',len(ref))
