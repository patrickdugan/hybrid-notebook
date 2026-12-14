"""AT-08 serial replay, manifest generation and deterministic packaging."""
from hashlib import sha256, sha1
from io import BytesIO
from pathlib import Path
import argparse
import json
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile, ZipInfo

import audit08
import kernel08
import test08
import verify08

ROOT = Path(__file__).resolve().parent
PREP = '2f4c27bc876ddf3477ea41a6d359e18655d8b300'
MANIFEST_BLOB = 'd86983f35de00188ea5b7775f7a97264df37de5e'
PRIOR = '17011dac74b2a5a860f4fd7fb41e6feedd38c5b3'
PARENT_SHA = '52f1c41d23e2fa0be574bdf7095c552c11eb64bed355d3d054ac4c356bd9bf62'
FILES = sorted([x+'.lean' for x in kernel08.NEW]+"""
AXIOMS.txt RESULTS.md PROOFS.md METHODS.md EVIDENCE.json
supports.py audit08.py channels.py compiler08.py public08.py
constraints.py examples08.py amplify.py boundaries.py regions.py
test08.py kernel08.py verify08.py run08.py
""".split())


def sha(data):
    return sha256(data).hexdigest()


def blob(data):
    return sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()


def package(entries):
    stream = BytesIO()
    with ZipFile(stream,'w') as z:
        for name,data in sorted(entries.items()):
            item = ZipInfo(name)
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            z.writestr(item,data)
    return stream.getvalue()


def prior_sources():
    out = {}
    for i in range(4,8):
        folder = ROOT.parent/('arith_tensor_0'+str(i))
        if i == 4:
            with ZipFile(folder/'arith_tensor_04.zip') as z:
                names = z.namelist()+['arith_tensor_04.zip','BUNDLE.sha256']
        else:
            names = []
            for manifest in (['SHA256SUMS','EXECUTION.sha256'] if i == 7 else ['SHA256SUMS']):
                names += [line.split('  ',1)[1] for line in (folder/manifest).read_text().splitlines()]
                names.append(manifest)
        for name in names:
            assert name and Path(name).name == name and name not in ('.','..')
            key = folder.name+'/'+name
            assert key not in out
            out[key] = (folder/name).read_bytes()
    assert len(out) == 162 and sha(package(out)) == PARENT_SHA
    return out


def check_input(git,parent):
    entries = prior_sources()
    names = json.loads((ROOT/'BLOBS.json').read_bytes())
    names['BLOBS.json'] = MANIFEST_BLOB
    assert len(names) == 8
    for name,h in names.items():
        data = (ROOT/name).read_bytes()
        assert blob(data) == h
        entries[ROOT.name+'/'+name] = data
    if git:
        for a,b in [(PRIOR,PREP),(PREP,'HEAD')]:
            subprocess.run(['git','merge-base','--is-ancestor',a,b],cwd=ROOT,check=True)
        paths = ['arith_tensor_0'+str(i) for i in range(4,9)]
        listing = subprocess.check_output(['git','ls-tree','-r',PREP,'--',*paths],
                                          cwd=ROOT.parent,text=True)
        ids = {row.split('\t')[1]:row.split()[2] for row in listing.splitlines()}
        assert ids == {f:blob(data) for f,data in entries.items()}
    if parent:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'arith_tensor_07_complete.zip'
            cmd = [sys.executable,'-B','-S','finish.py','--parent','--pack',str(path)]
            if git:
                cmd.append('--git')
            subprocess.run(cmd,cwd=ROOT.parent/'arith_tensor_07',check=True)
            assert sha(path.read_bytes()) == PARENT_SHA
    print('PASS original bytes',len(entries),flush=True)
    return entries


def stored(path,content,write):
    if write:
        path.write_bytes(content)
    assert path.read_bytes() == content,path.name


def main():
    if not __debug__:
        raise SystemExit('Enable assertions')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--git',action='store_true',help='check Git ancestry and pinned inputs')
    parser.add_argument('--parent',action='store_true',help='also run all AT-07 regressions')
    parser.add_argument('--lean',action='store_true',help='recompile all listed modules')
    parser.add_argument('--refresh',action='store_true',help='regenerate evidence and hashes')
    parser.add_argument('--pack',type=Path,help='write or compare a reproducibility ZIP')
    args = parser.parse_args()
    entries = check_input(args.git,args.parent)
    js = audit08.prep()
    assert sum(js.values()) == 20
    print('PASS prepared JS',js)
    counts = kernel08.kernel(args.lean)
    suite = unittest.defaultTestLoader.loadTestsFromModule(test08)
    result = unittest.TextTestRunner().run(suite)
    assert result.wasSuccessful() and result.testsRun == 36
    evidence = dict(study='ARITH-TENSOR-08',preparation=PREP,parent=PRIOR,
                    parent_sha256=PARENT_SHA,lean=counts,javascript=js,**test08.study())
    data = (json.dumps(evidence,default=str,indent=2,sort_keys=True,allow_nan=False)+'\n').encode()
    stored(ROOT/'EVIDENCE.json',data,args.refresh)
    checked = verify08.verify_receipt(verify08.load(ROOT/'EVIDENCE.json'))
    assert len(checked) == 12
    print('PASS programs',len(checked),sha(data))
    manifest = ''.join(f'{sha((ROOT/name).read_bytes())}  {name}\n' for name in FILES).encode()
    stored(ROOT/'EXECUTION.sha256',manifest,args.refresh)
    if args.pack:
        for f in FILES+['EXECUTION.sha256']:
            key = ROOT.name+'/'+f
            assert key not in entries
            entries[key] = (ROOT/f).read_bytes()
        archive = package(entries)
        target = args.pack
        assert target.suffix == '.zip'
        digest = f'{sha(archive)}  {target.name}\n'.encode()
        for f,b in [(target,archive),(target.with_suffix('.sha256'),digest)]:
            if not f.exists():
                with f.open('xb') as dest:
                    dest.write(b)
            stored(f,b,False)
        print('PASS archive',len(entries),len(archive),sha(archive))


if __name__ == '__main__':
    main()
