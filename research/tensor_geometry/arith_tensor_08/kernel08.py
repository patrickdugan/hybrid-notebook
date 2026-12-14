"""Clean, serial Lean checks. Keep dependencies and new theorem counts separate."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
PARENT = [('05','Operators'),('05','Layers'),('06','Instruments')]+[
    ('07',m) for m in ['Private','Histories','Receiver','BellRun','Orbit','Pruning']]
NEW = ['BadPaths','Mixing','Blocks','Window','Paid','Nonflat','Reset']
FILES = PARENT+[('08',m) for m in NEW]
LOG = ROOT/'AXIOMS.txt'


def kernel(build=False,write=False):
    assert __debug__ and (not write or build)
    exe = os.environ.get('LEAN','lean')
    if build:
        assert '4.35.0' in subprocess.check_output([exe,'--version'],text=True)
    old = [] if write else LOG.read_text(encoding='utf8').splitlines()
    log,counts,seen = [],{},set()
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ,LEAN_NUM_THREADS='1',
                   LEAN_PATH=os.pathsep.join([tmp,os.environ.get('LEAN_PATH','')]))
        for stage,module in FILES:
            src = ROOT.parent/('arith_tensor_'+stage)/(module+'.lean')
            s = src.read_text(encoding='utf8')
            assert not re.search(r'\b(sorry|admit|unsafe|axiom|native_decide|sorryAx)\b',s)
            names = re.findall(r'^#print axioms ([\w.]+)$',s,re.M)
            if stage == '08':
                assert names == ['AT08.'+x for x in re.findall(r'^theorem (\w+)',s,re.M)]
            assert names and not seen.intersection(names)
            seen.update(names)
            if build:
                p = subprocess.run([exe,'-j1','-M','2400','-o',str(Path(tmp)/(module+'.olean')),src.name],
                    env=env,cwd=src.parent,encoding='utf8',stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
                lines = p.stdout.splitlines()
                if p.returncode or len(lines) != len(names):
                    raise RuntimeError(src.name+'\n'+p.stdout)
                print('PASS',module,len(names),flush=True)
            else:
                lines = old[len(log):len(log)+len(names)]
            for name,line in zip(names,lines,strict=True):
                assert name.startswith('AT'+stage+'.')
                start = "'"+name+"' "
                assert line.startswith(start)
                rest = line[len(start):]
                if rest != 'does not depend on any axioms':
                    match = re.fullmatch(r'depends on axioms: \[(.+)\]',rest)
                    assert match and set(match[1].split(', ')) <= {'propext','Classical.choice','Quot.sound'}
            counts[module] = len(names)
            log += lines
    data = ('\n'.join(log)+'\n').encode()
    if write:
        LOG.write_bytes(data)
    assert LOG.read_bytes() == data
    n = sum(counts[name] for name in NEW)
    print('PASS Lean',n,'new',len(log)-n,'imported','compiled' if build else 'log only')
    return counts


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Enable assertions')
    kernel(True,sys.argv[1:]==['--write'])
