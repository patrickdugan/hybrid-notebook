"""Deterministic native inputs. Toy subgroup and synthetic fixtures only."""
import sys
from collections import defaultdict, Counter
from math import gcd

def orbit_plan(L, lag):
    inv=lambda j: (-j%L)+L*(-(j//L)%L)
    pair={j:lag[j]*(1 if j==inv(j) else 2) for j in sorted(lag) if j and j<=inv(j) and lag[j]}
    seen=set(); out=[]
    for rep in pair:
        if rep in seen: continue
        a,b=rep%L,rep//L; M=L//gcd(gcd(a,b),L); R=max(1,M//4)
        logs={pow(5,k,M):k for k in range(R)}; w=[0]*R
        for t in range(1,M,2):
            j=(t*a)%L+L*((t*b)%L); j=min(j,inv(j))
            if j in pair and j not in seen:
                u=t%M
                if u%4==3:u=M-u
                w[logs[u] if M>=8 else 0]+=pair[j];seen.add(j)
        out.append((M,w,rep))
    assert len(seen)==len(pair)
    return out

def hist(L,M,rep,ix,sign):
    h=[0]*max(1,M//4);q=L//M;a,b=rep%L,rep//L
    for j in ix:
        k=(a*(j%L)+b*(j//L))%L; assert k%q==0;k//=q
        if M==2:h[0]+=sign*(1 if k==0 else -1)
        else:
            k=min(k,M-k)
            if k==M//4:continue
            if k>M//4:h[M//2-k]-=sign
            else:h[k]+=sign
    return h

def toy():
    i=0
    for p,a,n,Ls in [(5,2,7,[8,16]),(17,2,19,[32])]:
        G=(0,1) if p==5 else (5,1)
        def add(P,Q):
            if P is None:return Q
            if Q is None:return P
            x,y=P;u,v=Q
            if x==u and (y+v)%p==0:return None
            s=((3*x*x+a)*pow(2*y,-1,p) if P==Q else (v-y)*pow(u-x,-1,p))%p
            z=(s*s-x-u)%p;return z,(s*(x-z)-y)%p
        group=[None]
        for _ in range(1,n):group.append(add(group[-1],G))
        assert add(group[-1],G) is None and len(set(group))==n
        for L in Ls:
            for d in range(1,n):
                fibres=defaultdict(list)
                for b in range(L):
                    for u in range(L):fibres[add(group[u%n],group[(b*d)%n])].append((u,b))
                lag=Counter((u-v)%L+L*((b-e)%L) for f in fibres.values() for u,b in f for v,e in f)
                plan=orbit_plan(L,lag);qs=[]
                for radius in [0,1]:
                    off=[0] if radius==0 else [0,-1,1];accept=[]
                    for v in range(L):
                        for u in range(L):
                            k=((2*n*u+L)//(2*L))%n;e=((2*n*v+L)//(2*L))%n
                            if any(group[((e+j)*pow((k+t)%n,-1,n))%n]==group[d] for t in off if (k+t)%n for j in off):accept.append(u+L*v)
                    N=L*L;sgn=1 if len(accept)<=N-len(accept) else -1; aset=set(accept);ix=accept if sgn==1 else [j for j in range(N) if j not in aset]
                    qs.append((len(ix),len(accept)*N,N*N,[hist(L,M,rep,ix,sgn) for M,w,rep in plan]))
                yield f'toy-{i}',L,[(M,w) for M,w,_ in plan],qs,True;i+=1

class RNG:
    def __init__(self,s):self.s=s&0xffffffff
    def next(self):self.s=(1664525*self.s+1013904223)&0xffffffff;return self.s

def synth(m,f,extended=False):
    L=1<<m;R=L//4;D=R;r=RNG(340517+m*911+len(f)*173);order=list(range(R));w=[0]*R
    for i in range(R-1,0,-1):j=r.next()%(i+1);order[i],order[j]=order[j],order[i]
    if f=='uniform':w=[7]*R
    elif f=='near_uniform':
        w=[31]*R
        for i in order[:max(1,R//16)]:w[i]+=1
    elif f=='half_paired':
        for i in range(R//2):w[i]=w[i+R//2]=1+r.next()%31
    else:
        k={'singleton':1,'sparse':max(1,R//16),'quarter':max(1,R//4),'dense':R,'few':min(4,R)}[f]
        for i in order[:k]:w[i]=1+r.next()%31
    W=sum(w);qs=[]
    for _ in range(8 if m==13 else 4 if extended else 2):
        h=[r.next()%63-31 for _ in range(D)];H=sum(map(abs,h));qs.append((H,0,max(1,H*W),[h]))
    return f'{"scale" if extended else "synth"}-{m}-{f}',L,[(L,w)],qs,False

def emit(c):
    name,L,states,qs,prob=c
    print(name,L,len(states),len(qs),int(prob))
    for M,w in states: print(M,*w)
    for H,dc,D,hs in qs:
        print(H,dc,D)
        for h in hs:print(*h)

def main():
    mode=sys.argv[1] if len(sys.argv)>1 else 'parent'
    if mode=='parent':
        for c in toy():emit(c)
        for m in range(3,14):
            for f in ['singleton','sparse','quarter','dense','uniform','half_paired','near_uniform']:emit(synth(m,f))
    elif mode=='scale':
        for m,fs in [(14,['few','dense','uniform']),(16,['few','dense','uniform']),(18,['few','uniform']),(20,['few','uniform'])]:
            for f in fs:emit(synth(m,f,True))
    elif mode=='overflow':
        for k,w,h in [('i64',2**25,2**20),('i128',2**50,2**40),('bigint',2**61,2**61)]:
            L=16;v=[h,-h//2,1,-2];H=sum(map(abs,v));emit(('overflow-'+k,L,[(L,[w,0,0,0])],[(H,0,w*H,[v])],False))
    else:raise ValueError(mode)
if __name__=='__main__':main()
