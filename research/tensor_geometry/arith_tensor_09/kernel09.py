"""Compile the sole imported study module and the AT-09 lift in an empty directory."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
LOG = ROOT/'AXIOMS.txt'
MODULES = [(ROOT.parent/'arith_tensor_08'/'Reset.lean','AT08',5),(ROOT/'Lift.lean','AT09',6)]


def check(build=False,write=False):
    if not __debug__ or (write and not build):
        raise SystemExit('Use assertions and a clean build when regenerating the transcript')
    exe = os.environ.get('LEAN','lean')
    if build:
        assert '4.35.0' in subprocess.check_output([exe,'--version'],text=True)
    stored = [] if write else LOG.read_text(encoding='utf8').splitlines()
    transcript = []
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ,LEAN_NUM_THREADS='1',
                   LEAN_PATH=os.pathsep.join([tmp,os.environ.get('LEAN_PATH','')]))
        for src,namespace,count in MODULES:
            s = src.read_text(encoding='utf8')
            assert not re.search(r'\b(sorry|admit|unsafe|native_decide|axiom|sorryAx)\b',s)
            ids = re.findall(r'^#print axioms ([\w.]+)$',s,re.M)
            assert len(set(ids)) == count
            assert ids == [namespace+'.'+n for n in re.findall(r'^theorem (\w+)',s,re.M)]
            if build:
                cmd = [exe,'-j1','-M','2400','-o',str(Path(tmp)/(src.stem+'.olean')),src.name]
                r = subprocess.run(cmd,cwd=src.parent,env=env,encoding='utf8',
                                   stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
                if r.returncode:
                    raise RuntimeError(r.stdout)
                lines = r.stdout.splitlines()
            else:
                lines = stored[len(transcript):len(transcript)+count]
            for name,line in zip(ids,lines,strict=True):
                assert line == "'"+name+"' depends on axioms: [propext, Classical.choice, Quot.sound]",line
            transcript += lines
    data = ('\n'.join(transcript)+'\n').encode()
    if write:
        LOG.write_bytes(data)
    assert data == LOG.read_bytes()
    print('PASS Lean, 6 new and 5 imported,','compiled' if build else 'transcript only')


if __name__ == '__main__':
    check(True,sys.argv[1:] == ['--write'])
