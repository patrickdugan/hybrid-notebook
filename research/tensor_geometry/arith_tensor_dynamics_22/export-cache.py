"""Export only the checkpoints linked from the pinned campaigns."""
import argparse
from pathlib import Path
import zipfile
from verify import OUT, phase, read, require, sha, blob, check_receipts, check_atoms

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('cache',type=Path)
parser.add_argument('destination',type=Path)
args=parser.parse_args()
cache=args.cache.resolve()
check_receipts()
files=set()
for T in range(13,17):
    suite=read(OUT/f'campaign{T}.json')
    for row in suite:
        for key in ('coefficients','smoother','finite'):
            blob(cache,row[key])
            files.add(row[key]+'.json')
    c=blob(cache,suite[-1]['coefficients'])
    check_atoms(cache,c)
    version=sha(b'\n'.join((phase(21)/(stem+'.cjs')).read_bytes().replace(b'\r',b'')
                           for stem in ['cache','interval']))
    for start in range(0,c['sieveLimit']+1,65536):
        marker=f"atoms-{version}-{c['digits']}-{start}.sha256"
        files.add(marker)
        files.add((cache/marker).read_text().strip()+'.json')
with zipfile.ZipFile(args.destination,'x',zipfile.ZIP_DEFLATED,compresslevel=4) as out:
    for name in sorted(files):
        out.write(cache/name,'cache/'+name)
with zipfile.ZipFile(args.destination) as archive:
    require(archive.testzip() is None,'Archive integrity')
print(len(files),'checkpoint files verified')
