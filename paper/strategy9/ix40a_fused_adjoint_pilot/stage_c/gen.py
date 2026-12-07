"""Fresh, generic signed scalar workloads only. No recovery-labelled inputs."""
import random
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'ix39a_integrated_pipeline'))
from fixtures import emit, radon

def cases(mode):
    assert mode in ('cal','confirm')
    seed=403117 if mode=='cal' else 403923
    sizes=[16,32,64,128] if mode=='cal' else [32,64,128,256,512]
    for L in sizes:
        for gi,geom in enumerate(['dense','rectangle','sparse']):
            for si,shape in enumerate(['full','cluster','few','multiscale']):
                if L==512 and (geom!='dense' or shape not in ('full','cluster','few','multiscale')):continue
                rng=random.Random(seed+101*L+17*gi+31*si)
                if shape=='full':dirs=radon.primitive(L)
                elif shape=='cluster':dirs=[(L,1,t) for t in range(0,L,4)]
                elif shape=='few':dirs=rng.sample(radon.primitive(L),min(12,3*L//2))
                else:dirs=[d for j in range(1,L.bit_length()) for d in radon.primitive(2**j)]
                dirs=[(m,a*u%m,b*u%m) for m,a,b in dirs for u in [rng.randrange(1,m,2)]]
                # Duplicate a slope with another unit multiplier to exercise accumulation.
                m,a,b=dirs[0]
                dirs.append((m,3*a%m,3*b%m))
                family=['few','dense','near_uniform','uniform'][(gi+si+L.bit_length()+(mode=='cal'))%4]
                weights=[]
                for M,_,_ in dirs:
                    R=max(1,M//4)
                    if family=='uniform':w=[7]*R
                    elif family=='dense':w=[rng.randrange(1,32) for _ in range(R)]
                    elif family=='near_uniform':
                        w=[31]*R
                        for i in rng.sample(range(R),max(1,R//16)):w[i]+=1
                    else:
                        w=[0]*R
                        for i in rng.sample(range(R),min(4,R)):w[i]=rng.randrange(1,32)
                    weights.append(w)
                W=sum(map(sum,weights))
                n=[1,2,4,8][(gi+si+L.bit_length())%4] if L<=128 else 2
                qs=[]
                for j in range(n):
                    if geom=='dense':ix=[i for i in range(L*L) if rng.getrandbits(1)]
                    elif geom=='rectangle':
                        ox,oy=rng.randrange(L),rng.randrange(L)
                        ix=sorted((x+ox)%L+L*((y+oy)%L) for y in range(L//2) for x in range(L//2))
                    else:ix=sorted(rng.sample(range(L*L),L))
                    qs.append((len(ix),0,W*max(1,len(ix)),1 if j%2==0 else -1,ix))
                yield f'{mode}-{L}-{geom}-{shape}-{family}',L,dirs,weights,qs,False

if __name__=='__main__':
    for c in cases(sys.argv[1]):emit(c)
