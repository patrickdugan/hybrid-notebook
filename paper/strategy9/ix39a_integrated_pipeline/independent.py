"""Independent bounded direct unit-sum validation; no shell or Radon code."""
from collections import Counter
from math import isqrt
import argparse
import hashlib
import json
from pathlib import Path
from fixtures import toy, generic

S=1<<96

def roots(L):
    b=[(S,S),(0,0)];old=4
    while old<L:
        out=[]
        for j in range(old//2+1):
            if j%2==0:out.append(b[j//2]);continue
            l,h=b[j] if j<=old//4 else (-b[old//2-j][1],-b[old//2-j][0])
            a=(S+l)*S//2;c=(S+h)*S//2
            lo,hi=isqrt(a),isqrt(c)
            out.append((lo,hi+(hi*hi<c)))
        b=out;old*=2
    return b

def exact(c):
    name,L,dirs,weights,qs,prob=c
    assert L<=64
    B=roots(L)
    for H,dc,D,sign,ix in qs:
        A=[0]*(L//4);A[0]=dc
        for (M,a,b),w in zip(dirs,weights):
            bins=Counter((a*(j%L)+b*(j//L))%M for j in ix)
            for t,wt in enumerate(w):
                if not wt:continue
                u=pow(5,t,M)
                for r,n in bins.items():
                    k=u*r%M;z=sign*n*wt
                    if M==2:A[0]+=z if k==0 else -z;continue
                    k=min(k,M-k)
                    if k==M//4:continue
                    if k>M//4:k=M//2-k;z=-z
                    A[k*(L//M)]+=z
        lo=sum(a*(B[k][0] if a>=0 else B[k][1]) for k,a in enumerate(A))
        hi=sum(a*(B[k][1] if a>=0 else B[k][0]) for k,a in enumerate(A))
        if prob:lo=max(0,lo);hi=min(S*D,hi)
        yield lo,hi,S*D

def main():
    p=argparse.ArgumentParser();p.add_argument('mode',choices=['cal','confirm','toy']);p.add_argument('receipt',type=Path);a=p.parse_args()
    refs={}
    for line in a.receipt.read_text().splitlines():
        if line.startswith('R '):
            _,name,q,l,h,D=line.split();refs[name,int(q)]=(int(l),int(h),int(D))
    n=0;batches=0;lines=[]
    for c in (toy() if a.mode=='toy' else generic(a.mode)):
        if c[1]>64:continue
        batches+=1
        for j,v in enumerate(exact(c)):
            assert v==refs[c[0],j],(c[0],j,v,refs[c[0],j])
            n+=1;lines.append(f'R {c[0]} {j} {v[0]} {v[1]} {v[2]}\n')
    print(json.dumps({'mode':a.mode,'batches':batches,'queries':n,'max_L':64,'reference_sha256':hashlib.sha256(''.join(lines).encode()).hexdigest()}))
if __name__=='__main__':main()
