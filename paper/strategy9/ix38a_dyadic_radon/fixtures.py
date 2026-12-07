"""Frozen small toy masks and independent generic projection controls."""
import importlib.util
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PARENT = HERE.parent / 'ix37a_native_precision' / 'fixtures.py'
if not PARENT.exists():
    PARENT = HERE.parent / 'ix37a' / 'fixtures.py'
spec = importlib.util.spec_from_file_location('parent_fixtures', PARENT)
parent = importlib.util.module_from_spec(spec)
spec.loader.exec_module(parent)

def toy_cases():
    original = parent.hist
    captured = []
    def capture(L, M, rep, ix, sign):
        h = original(L, M, rep, ix, sign)
        captured.append((L, M, rep, tuple(ix), sign, h))
        return h
    parent.hist = capture
    try:
        for name, L, states, qs, prob in parent.toy():
            k = len(states)
            assert len(captured) == 2*k and prob
            for r in range(2):
                chunk = captured[r*k:(r+1)*k]
                ix, sign = chunk[0][3:5]
                dirs = []
                for l, M, rep, cells, s, h in chunk:
                    q = L//M
                    assert l == L and cells == ix and s == sign
                    assert rep%L%q == 0 and (rep//L)%q == 0
                    dirs.append((M, (rep%L)//q, (rep//L)//q))
                assert [h for *_, h in chunk] == qs[r][3]
                yield (f'{name}-{r}', L, sign, list(ix), dirs), qs[r][3], (name, L, states, qs, prob)
            captured.clear()
    finally:
        parent.hist = original

def primitive(M):
    return [(M, 1, t) for t in range(M)] + [(M, t, 1) for t in range(0,M,2)]

def synthetic():
    # All seeds and masks depend only on the named synthetic geometry.
    for L in [32,64,128,256,512]:
        for geom in ['irregular','rectangle','sparse']:
            rng = random.Random(380517+L*17+len(geom))
            if geom=='irregular': ix=[i for i in range(L*L) if rng.getrandbits(1)]
            elif geom=='rectangle': ix=[x+L*y for y in range(L//2) for x in range(L//2)]
            else: ix=sorted(rng.sample(range(L*L), L))
            for shape in ['full','cluster','few','multiscale']:
                if L==512 and (geom!='irregular' or shape not in ['full','few']):continue
                if shape=='full': dirs=primitive(L)
                elif shape=='cluster': dirs=[(L,1,t) for t in range(0,L,4)]
                elif shape=='few': dirs=rng.sample(primitive(L), min(12,3*L//2))
                else: dirs=[d for m in [2**i for i in range(1,L.bit_length())] for d in primitive(m)]
                # The projection algorithm accepts arbitrary primitive directions;
                # multiply by an odd unit to test reindexing back from chart slopes.
                dirs=[(m,(a*u)%m,(b*u)%m) for (m,a,b) in dirs for u in [rng.randrange(1,m,2)]]
                yield f'scale-{L}-{geom}-{shape}',L,1,ix,dirs

def controls():
    L=16
    dirs=[d for m in [2,4,8,16] for d in primitive(m)]
    # Include repeated normalized directions with different odd-unit multipliers.
    dirs += [(16,3,9),(16,5,15),(8,3,1),(2,1,1)]
    for name,ix,sign in [('empty',[],1),('full',list(range(L*L)),1),
                         ('singleton',[37],1),('negative',[0,1,17,255],-1),
                         ('parity',[j for j in range(L*L) if (j%L+j//L)%2==0],1)]:
        yield f'control-{name}',L,sign,ix,dirs

def emit(c):
    name,L,s,ix,dirs=c
    print(name,L,s,len(ix),len(dirs))
    print(*ix)
    for d in dirs:print(*d)

if __name__=='__main__':
    mode=sys.argv[1] if len(sys.argv)>1 else 'toy'
    if mode=='toy':
        for c,_,_ in toy_cases():emit(c)
    elif mode=='scale':
        for c in synthetic():emit(c)
    elif mode=='controls':
        for c in controls():emit(c)
    else:raise ValueError(mode)
