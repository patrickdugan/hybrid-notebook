#!/usr/bin/env python3
"""Check the imported immutable directories against their source Git tree IDs."""
import json
import subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=json.loads((root/'provenance/notebook-import.json').read_text())
dirs=p['imported_exact']
assert len(dirs)==27 and len({x['path'] for x in dirs})==27
count=0
total=0
for e in dirs:
    sha=subprocess.check_output(['git','rev-parse','HEAD:'+e['path']],cwd=root,text=True).strip()
    if sha!=e['git_tree']:
        raise SystemExit(f"tree mismatch {e['path']}: {sha}")
    rows=subprocess.check_output(['git','ls-tree','-r','-l',sha],cwd=root,text=True).splitlines()
    for row in rows:
        mode,kind,obj,size=row.split('\t',1)[0].split()
        if kind=='blob':
            count+=1
            total+=int(size)
assert count==p['imported_file_count']==213
assert total==p['imported_bytes']==13321923
print(f"Verified {len(dirs)} exact imported trees, {count} blobs, {total} bytes.")
