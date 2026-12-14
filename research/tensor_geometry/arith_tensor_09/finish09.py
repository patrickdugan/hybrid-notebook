"""Deterministic local AT-09 execution. No installation, remote or accelerator use."""
import argparse
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import kernel_study
import receipts09
import replay09
import test_execution
from replay09 import run08, verify08, ROOT, graph

BASE = '923297f682163a663dc339a775fd2cc0a5960581'
INPUT = 'ed3f5999f41b6ef17f6bd1a2e4eddb4a0e06f24f44e95198b75426de68f2021f'
MANIFEST = 'EXECUTION.sha256'
FILES = sorted([f+'.lean' for f in kernel_study.NEW]+"""
    RESULTS.md METHODS.md PROOFS.md KERNEL.txt EVIDENCE.json
    team09.py restart09.py layers09.py ceilings09.py kernel_study.py
    receipts09.py test_execution.py finish09.py""".split())


def tree(rev,entries):
    rows = subprocess.check_output(['git','ls-tree','-r',rev,'--',
        *('arith_tensor_0'+str(i) for i in range(4,10))],cwd=ROOT.parent,text=True)
    assert {row.split('\t')[1]:row.split()[2] for row in rows.splitlines()} == {
        name:run08.blob(data) for name,data in entries.items()}


def baseline(args):
    entries = replay09.parent_files(args.git)
    for name in replay09.FILES+['SHA256SUMS']:
        entries[ROOT.name+'/'+name] = (ROOT/name).read_bytes()
    assert len(entries) == 209 and run08.sha(run08.package(entries)) == INPUT
    if args.git:
        subprocess.run(['git','merge-base','--is-ancestor',BASE,'HEAD'],cwd=ROOT,check=True)
        tree(BASE,entries)
    if args.parent:
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/'arith_tensor_09.zip'
            cmd = [sys.executable,'-B','-S','replay09.py','--parent','--pack',str(path)]
            if args.git:
                cmd.append('--git')
            subprocess.run(cmd,cwd=ROOT,check=True)
            assert run08.sha(path.read_bytes()) == INPUT
    else:
        replay09.test09.verify_receipt(verify08.load(ROOT/'PREPARATION.json')['cases'])
    print('PASS immutable inputs',len(entries),INPUT,flush=True)
    return entries


def package(path,entries):
    assert path.suffix == '.zip'
    data = run08.package(entries)
    digest = run08.sha(data)
    for file,content in [(path,data),(path.with_suffix('.sha256'),
                                     f'{digest}  {path.name}\n'.encode())]:
        if not file.exists():
            with file.open('xb') as f:
                f.write(content)
        assert file.read_bytes() == content,file.name
    print('PASS ZIP',len(entries),len(data),digest)


def main():
    if not __debug__:
        raise SystemExit('enable assertions')
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--parent',action='store_true',help='also run all 171 earlier tests')
    cli.add_argument('--git',action='store_true',help='audit ancestry and all starting blobs')
    cli.add_argument('--committed',action='store_true',help='also compare all entries to HEAD')
    cli.add_argument('--lean',action='store_true',help='clean serial Lean build')
    cli.add_argument('--pack',type=Path,help='create or byte-compare the archive and checksum')
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument('--write',action='store_true',help='regenerate execution evidence and hashes')
    mode.add_argument('--verify-only',action='store_true',help='recheck saved execution without policy iteration')
    args = cli.parse_args()
    args.git |= args.committed
    entries = baseline(args)
    counts = kernel_study.check(args.lean)
    path = ROOT/'EVIDENCE.json'
    metadata = dict(study='ARITH-TENSOR-09 execution',base=BASE,input_sha256=INPUT,lean=counts)
    if not args.verify_only:
        suite = unittest.defaultTestLoader.loadTestsFromModule(test_execution)
        result = unittest.TextTestRunner().run(suite)
        assert result.testsRun == 40 and result.wasSuccessful()
        data = dict(**metadata,cases=receipts09.generate())
        run08.stored(path,graph.encode(data),args.write)
    saved = verify08.load(path)
    receipts09.same({k:v for k,v in saved.items() if k != 'cases'},metadata)
    receipts09.verify(saved['cases'])
    print('PASS execution receipts',run08.sha(path.read_bytes()))
    hashes = ''.join(f'{run08.sha((ROOT/f).read_bytes())}  {f}\n' for f in FILES).encode()
    run08.stored(ROOT/MANIFEST,hashes,args.write)
    for name in FILES+[MANIFEST]:
        key = ROOT.name+'/'+name
        assert key not in entries
        entries[key] = (ROOT/name).read_bytes()
    if args.committed:
        tree('HEAD',entries)
        print('PASS all HEAD blobs',len(entries))
    if args.pack:
        package(args.pack,entries)


if __name__ == '__main__':
    main()
