"""Independent synthetic grid calibration and confirmation; frozen toy replay only."""
import importlib.util
import random
import sys
from pathlib import Path

P = Path(__file__).resolve().parent.parent / 'ix38a_dyadic_radon' / 'fixtures.py'
spec = importlib.util.spec_from_file_location('radon_fixtures', P)
radon = importlib.util.module_from_spec(spec)
spec.loader.exec_module(radon)


def toy():
    saved = []
    for c, h, p in radon.toy_cases():
        name,L,sign,ix,dirs=c
        if name.endswith('-0'):
            saved=[c]
        else:
            saved.append(c)
            batch,L,states,qs,prob=p
            assert prob and all(s[0]==d[0] for s,d in zip(states,dirs))
            assert saved[0][-1]==saved[1][-1]
            yield batch,L,dirs,[w for _,w in states],[(q[0],q[1],q[2],m[2],m[3]) for q,m in zip(qs,saved)],True


def generic(phase):
    # The phase seed is disjoint; rules are fitted only on calibration cases.
    # No actual group oracle, key, or recovery predicate is used here.
    phase_seed = 390517 if phase=='cal' else 390923
    Ls=[16,32,64,128] if phase=='cal' else [32,64,128,256,512]
    for L in Ls:
        for gi,geom in enumerate(['irregular','rectangle','sparse']):
            for si,shape in enumerate(['full','cluster','few','multiscale']):
                if phase=='cal' and (L==128 and shape=='full' or L==16 and shape=='multiscale'):continue
                if L==512 and (geom!='irregular' or shape not in ['full','few']):continue
                r=random.Random(phase_seed+L*101+gi*17+si*31)
                if shape=='full':dirs=radon.primitive(L)
                elif shape=='cluster':dirs=[(L,1,t) for t in range(0,L,4)]
                elif shape=='few':dirs=r.sample(radon.primitive(L),min(12,3*L//2))
                else:dirs=[d for m in [2**j for j in range(1,L.bit_length())] for d in radon.primitive(m)]
                dirs=[(m,(a*u)%m,(b*u)%m) for m,a,b in dirs for u in [r.randrange(1,m,2)]]
                family=['few','dense','near_uniform','uniform'][(gi+si+(L.bit_length()-1)+(phase=='cal'))%4]
                if L==512:family='few' if shape=='full' else 'dense'
                weights=[]
                for M,_,_ in dirs:
                    R=max(1,M//4)
                    if family=='uniform':w=[7]*R
                    elif family=='dense':w=[r.randrange(1,32) for _ in range(R)]
                    elif family=='near_uniform':
                        w=[31]*R
                        for i in r.sample(range(R),max(1,R//16)):w[i]+=1
                    else:
                        w=[0]*R
                        for i in r.sample(range(R),min(4,R)):w[i]=r.randrange(1,32)
                    weights.append(w)
                W=sum(map(sum,weights))
                # Vary known batch horizon. Cap large grids at two queries.
                n=4 if L<=128 and shape in ['cluster','few'] else 2
                qs=[]
                for j in range(n):
                    if geom=='irregular':ix=[i for i in range(L*L) if r.getrandbits(1)]
                    elif geom=='rectangle':
                        ox,oy=r.randrange(L),r.randrange(L)
                        ix=sorted((x+ox)%L+L*((y+oy)%L) for y in range(L//2) for x in range(L//2))
                    else:ix=sorted(r.sample(range(L*L),L))
                    # These are normalized signed scalar controls, not probabilities.
                    qs.append((len(ix),0,W*max(1,len(ix)),1 if j%2==0 else -1,ix))
                yield f'{phase}-{L}-{geom}-{shape}-{family}',L,dirs,weights,qs,False


def emit(c):
    name,L,dirs,weights,qs,prob=c
    print(name,L,len(dirs),len(qs),int(prob))
    for d,w in zip(dirs,weights):print(*d,*w)
    for H,dc,D,sign,ix in qs:
        print(H,dc,D,sign,len(ix));print(*ix)

if __name__=='__main__':
    phase=sys.argv[1]
    assert phase in ['cal','confirm','toy']
    for c in (toy() if phase=='toy' else generic(phase)):emit(c)
