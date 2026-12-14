"""Clean serial build, using the frozen AT-08 transcript checker."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent/'arith_tensor_08'))
try:
    import kernel08
finally:
    sys.path.pop(0)

NEW = dict(Rect=7,Choi=9,Bridge=3,Prices=9,Downstream=6,Suffix=4,Views=6)


def check(build=False,write=False):
    if not __debug__:
        raise SystemExit('enable assertions')
    files = [('08','Reset'),('09','Lift')]+[('09',k) for k in NEW]
    old = kernel08.FILES,kernel08.NEW,kernel08.LOG,kernel08.ROOT
    try:
        kernel08.FILES,kernel08.NEW = files,list(NEW)
        kernel08.LOG,kernel08.ROOT = ROOT/'KERNEL.txt',ROOT
        # Check every declaration name including those in the execution.
        for stage,name in files:
            src = ROOT.parent/('arith_tensor_'+stage)/(name+'.lean')
            text = src.read_text(encoding='utf8')
            names = [line.split()[1] for line in text.splitlines() if line.startswith('theorem ')]
            printed = [line.split()[2] for line in text.splitlines() if line.startswith('#print axioms ')]
            assert printed == ['AT'+stage+'.'+n for n in names]
        counts = kernel08.kernel(build,write)
        assert counts == dict(Reset=5,Lift=6,**NEW)
        assert kernel08.LOG.read_bytes().startswith((ROOT/'AXIOMS.txt').read_bytes())
        return counts
    finally:
        kernel08.FILES,kernel08.NEW,kernel08.LOG,kernel08.ROOT = old


if __name__ == '__main__':
    check(True,sys.argv[1:] == ['--write'])
