"""Byte-preserving AT-09 preparation replay. No packages are downloaded."""
from pathlib import Path
import argparse
import subprocess
import sys
import tempfile
import unittest

import kernel09
import test09
from private09 import graph

ROOT = Path(__file__).resolve().parent
PARENT = ROOT.parent/'arith_tensor_08'
PIN = '3cd4e797678ba51bce3e36830fccdeaabff4456a'
TAG_COMMIT = '1c4c1b763192d2fac77fba7610707f0d2e45ce75'
DIGEST = '01da1ad23b299e3c3d7ae18e3572b13238e9dccc647d204441d11b33725ef781'
FILES = sorted("""README.md CONTINUATION.md PILOT.md Lift.lean AXIOMS.txt kernel09.py
    private09.py paid09.py test09.py replay09.py PREPARATION.json""".split())

sys.path.insert(0,str(PARENT))
try:
    import run08
    import verify08
finally:
    sys.path.pop(0)


def parent_files(git=False):
    entries = run08.check_input(git,False)
    for name in run08.FILES+['EXECUTION.sha256']:
        entries[PARENT.name+'/'+name] = (PARENT/name).read_bytes()
    assert len(entries) == 197 and run08.sha(run08.package(entries)) == DIGEST
    if git:
        subprocess.run(['git','merge-base','--is-ancestor',PIN,'HEAD'],check=True,cwd=ROOT)
        folders = ['arith_tensor_0'+str(i) for i in range(4,9)]
        rows = subprocess.check_output(['git','ls-tree','-r',PIN,'--',*folders],
                                       cwd=ROOT.parent,text=True)
        expected = {row.split('\t')[1]:row.split()[2] for row in rows.splitlines()}
        assert expected == {k:run08.blob(b) for k,b in entries.items()}
    print('PASS AT-08 source archive',len(entries),DIGEST,flush=True)
    return entries


def pack(target,entries):
    assert target.suffix == '.zip'
    for f in FILES+['SHA256SUMS']:
        entries[ROOT.name+'/'+f] = (ROOT/f).read_bytes()
    data = run08.package(entries)
    sha = run08.sha(data)
    for p,b in [(target,data),(target.with_suffix('.sha256'),f'{sha}  {target.name}\n'.encode())]:
        if not p.exists():
            with p.open('xb') as out:
                out.write(b)
        assert p.read_bytes() == b
    print('PASS preparation archive',len(entries),len(data),sha)


def main():
    if not __debug__:
        raise SystemExit('Enable assertions')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--git',action='store_true',help='check pinned parent blobs and ancestry')
    parser.add_argument('--parent',action='store_true',help='also run the full parent test suite')
    parser.add_argument('--lean',action='store_true',help='compile Reset and Lift from source')
    parser.add_argument('--write',action='store_true',help='regenerate the preparation receipt and hashes')
    parser.add_argument('--pack',type=Path,help='build or byte-compare ZIP and detached SHA-256')
    parser.add_argument('--verify-only',action='store_true',help='check the three saved programs without synthesis')
    args = parser.parse_args()
    assert not (args.verify_only and args.write)
    entries = parent_files(args.git)
    if args.parent:
        with tempfile.TemporaryDirectory() as tmp:
            archive = Path(tmp)/'arith_tensor_08_complete.zip'
            cmd = [sys.executable,'-B','-S','run08.py','--parent','--pack',str(archive)]
            if args.git:
                cmd.append('--git')
            subprocess.run(cmd,cwd=PARENT,check=True)
            assert run08.sha(archive.read_bytes()) == DIGEST
    kernel09.check(args.lean)
    receipt = ROOT/'PREPARATION.json'
    if args.verify_only:
        data = verify08.load(receipt)
        assert data['base'] == PIN and data['archive_sha256'] == DIGEST
        test09.verify_receipt(data['cases'])
    else:
        suite = unittest.defaultTestLoader.loadTestsFromModule(test09)
        result = unittest.TextTestRunner().run(suite)
        assert result.testsRun == 17 and result.wasSuccessful()
        data = dict(study='ARITH-TENSOR-09 preparation',base=PIN,archive_commit=TAG_COMMIT,
                    archive_sha256=DIGEST,cases=test09.evidence())
        run08.stored(receipt,graph.encode(data),args.write)
    print('PASS three certificates',run08.sha(receipt.read_bytes()))
    hashes = ''.join(f'{run08.sha((ROOT/f).read_bytes())}  {f}\n' for f in FILES).encode()
    run08.stored(ROOT/'SHA256SUMS',hashes,args.write)
    if args.pack:
        pack(args.pack,entries)


if __name__ == '__main__':
    main()
