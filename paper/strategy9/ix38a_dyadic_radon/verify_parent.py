"""Verify native exact probability intervals from shared Radon histograms."""
import json
import sys
from pathlib import Path
from hashlib import sha256

path, parent = map(Path,sys.argv[1:3])
arch=json.loads(parent.read_text())
expected={(f"toy-{q['fixture']}",q['radius']):(*map(int,q['exact_box']),int(q['denominator'])) for q in arch['toy']}
actual={};raw=[]
for line in path.read_text().splitlines():
    if line.startswith('R '):
        _,name,j,lo,hi,D=line.split();actual[name,int(j)]=int(lo),int(hi),int(D);raw.append(line+'\n')
assert actual==expected and len(actual)==60
print(json.dumps({'native_parent_exact_matches':len(actual),'reference_sha256':sha256(''.join(raw).encode()).hexdigest()}))
