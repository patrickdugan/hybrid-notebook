#!/usr/bin/env python3
"""Exact certificate of exponential primitive product-null growth.
Python standard library only. No carry Gram or compiler benchmark replay.
"""
from fractions import Fraction as F
from functools import reduce
from hashlib import sha256
from math import gcd
import json

PARENT = "c0e02e4c5c896b24ed5a71402be671a600ce186e"
V = ((1,0),(0,1),(1,1),(1,-1))
ELL = (V[1], V[0], V[3], V[2])
W = tuple(tuple((-1)**((i&j).bit_count()%2) for j in range(4)) for i in range(4))
I = tuple(tuple(int(i==j) for j in range(4)) for i in range(4))
GENS = ("0202133121", "0203302020", "0203302121", "1212133121",
        "02021202020", "02033033121", "02033133121", "12121202020",
        "12121202121", "020331202020", "121212033121")
NEW = ("020213302133121", "020213303302020", "020213303302121",
       "020213313302020", "020213313302121", "020330213302020",
       "020330213302121", "121213302133121", "121213303302020",
       "121213303302121", "121213313302020", "121213313302121")


def digest(x):
    return sha256(json.dumps(x,sort_keys=True,separators=(",",":")).encode()).hexdigest()


def local(a,c):
    B=[[0]*4 for _ in range(4)]
    for i in range(4):
        x,y=i&1,i>>1
        s=x+y+c
        B[x+2*(s&1)][i]=V[a][s>>1]
    return [[sum(B[i][k]*W[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


B = [[local(a,c) for c in range(2)] for a in range(4)]


def primitive(row):
    g=reduce(gcd,row,0)
    if not g:
        return row
    if next(x for x in row if x)<0:
        g=-g
    return [x//g for x in row]


def canonical(rows):
    rows=[primitive(r) for r in rows if any(r)]
    k=0
    for j in range(4):
        p=next((i for i in range(k,len(rows)) if rows[i][j]),None)
        if p is None:
            continue
        rows[k],rows[p]=rows[p],rows[k]
        v=rows[k][j]
        for i,r in enumerate(rows):
            if i!=k and r[j]:
                rows[i]=primitive([v*x-r[j]*y for x,y in zip(r,rows[k])])
        k+=1
        if k==len(rows):
            break
    return tuple(map(tuple,rows[:k]))


def step(S,a):
    return canonical([[sum(x*y for x,y in zip(r,v)) for r in b]
                      for b in B[a] for v in S])


def orbit():
    S=[I]; ix={I:0}; T=[]
    for s in S:
        row=[]
        for a in range(4):
            t=step(s,a)
            if t not in ix:
                assert len(S)<30
                ix[t]=len(S); S.append(t)
            row.append(ix[t])
        T.append(row)
    assert len(S)==30 and ix[()]==29 and T[29]==[29]*4
    assert digest(T)=="5e1a8f8323af5b33afecc386171ba31071fdd65e03f994435725318e313e8eaf"
    return S,T,29


def walk(T,s,w):
    for a in w:
        s=T[s][int(a)]
    return s


def excluded(T,s,w):
    for b in w:
        s=frozenset(T[i][a] for i in s for a in range(4) if a!=int(b))
    return s


def pairing(mask,word):
    assert len(mask)==len(word)
    n=1
    for b,a in zip(mask,word):
        n*=sum(x*y for x,y in zip(ELL[int(b)],V[int(a)]))
    return n


def infinite_certificate(T,z):
    p,q="000333122","010"
    u,v="121212333","121"
    masks=("112222","221122","222222")
    words=("033033","033133","133033")
    A=excluded(T,{0},p); C=excluded(T,{0},p[1:])
    assert A==frozenset([0,1,2,5,7,8,10,12,13,15,16,18,19,22,25])
    assert C==A-{22} and z not in A
    for b in masks:
        assert excluded(T,A,b)==A and excluded(T,C,b)==C
    before=excluded(T,A,q[:-1]); whole=excluded(T,A,q); suffix=excluded(T,C,q)
    assert z not in before and z in whole and z not in suffix
    s=walk(T,0,u)
    assert s==22 and all(walk(T,s,w)==s for w in words)
    assert walk(T,s,v)==z
    M=[[pairing(b,w) for w in words] for b in masks]
    assert M==[[8,-8,0],[8,0,-8],[16,-16,-16]]
    d=sum(M[0][j]*(M[1][(j+1)%3]*M[2][(j+2)%3]-M[1][(j+2)%3]*M[2][(j+1)%3])
          for j in range(3))
    # Cyclic cofactor form, without a numerical rank calculation.
    assert d==-1024
    assert pairing(p,u)==16 and pairing(q,v)==1
    return dict(mask_prefix=p,mask_suffix=q,product_prefix=u,product_suffix=v,
                mask_loops=masks,product_loops=words,full_state=sorted(A),
                deleted_first_state=sorted(C),before_last=sorted(before),
                whole_final=sorted(whole),deleted_first_final=sorted(suffix),
                physical_loop_state=s,pairing_matrix=M,determinant=d,
                prefix_pairing=16,suffix_pairing=1,
                degree_offset=12,degree_step=6,primitive_dimension_base=3)


def product_vector(w):
    p={0:1}
    for a in w:
        p={2*i+j:x*y for i,x in p.items() for j,y in enumerate(V[int(a)]) if y}
    return p


class Space:
    """Exact sparse echelon basis, leading word in temporal lex order."""
    def __init__(self):
        self.rows={}
    def add(self,p):
        p=dict(p)
        while p:
            i=min(p); a=p[i]; q=self.rows.get(i)
            if q is None:
                self.rows[i]=p if a==1 else {j:F(v)/a for j,v in p.items()}
                return True
            for j,v in q.items():
                x=p.get(j,0)-a*v
                if x:
                    p[j]=x
                elif j in p:
                    del p[j]
        return False
    def prepend(self,N):
        r=Space(); r.rows=self.rows.copy()
        r.rows.update({i+N:{j+N:v for j,v in p.items()} for i,p in self.rows.items()})
        return r
    def hash(self):
        return digest([[i,[[j,str(v)] for j,v in sorted(p.items())]] for i,p in sorted(self.rows.items())])


def finite_modules(S,T,z):
    """Degree-wise left-module closure relative to the eleven-generator ideal.
    All candidates are actual four-letter products; no dense local carry tensor.
    """
    assert all(walk(T,0,w)==z for w in GENS+NEW)
    supers=[[j for j,s in enumerate(S) if len(canonical(list(s)+list(t)))==len(s)] for t in S]
    J=Space(); M=[Space() for _ in S]
    M[0].add({0:1}); new=[[] for _ in S]; new[0]=[""]
    rows=[]
    for d in range(1,16):
        N=1<<(d-1)
        old=J; J=old.prepend(N)
        for p in old.rows.values():
            for a in (0,1):
                J.add({2*i+a:v for i,v in p.items()})
        for g in GENS:
            if len(g)==d:
                J.add(product_vector(g))
        C=[m.prepend(N) for m in M]
        for c in C:
            if len(c.rows)<2*N:
                for p in J.rows.values():
                    c.add(p)
        candidates=[set() for _ in S]
        for i,ws in enumerate(new):
            for w in ws:
                for a in range(4):
                    for j in supers[T[i][a]]:
                        candidates[j].add(w+str(a))
        nxt=[[] for _ in S]
        for i,c in enumerate(C):
            for w in sorted(candidates[i]):
                if c.add(product_vector(w)):
                    nxt[i].append(w)
        assert not nxt[z] if d<15 else tuple(nxt[z])==NEW
        rows.append(dict(degree=d,proposed_ideal_dimension=len(J.rows),product_null_dimension=len(C[z].rows),
                         new_zero_generators=nxt[z],module_new_generator_count=sum(map(len,nxt)),
                         module_dimensions_sha256=digest([len(c.rows) for c in C])))
        M=C; new=nxt
    assert [r['product_null_dimension'] for r in rows[9:]]==[4,21,70,196,504,1244]
    assert len(J.rows)==1232 and len(M[z].rows)==1244
    # Direct recheck of the twelve new nulls modulo the proposed ideal.
    jhash=J.hash()
    for w in NEW:
        assert J.add(product_vector(w))
    assert len(J.rows)==1244
    return dict(degrees=rows,old_ideal_basis_sha256=jhash,product_ideal_basis_sha256=M[z].hash(),
                new_relations=NEW,independent_mod_earlier_product_relations=12)


def run():
    S,T,z=orbit()
    return dict(status="PASS_EXACT_PRIMITIVE_PRODUCT_CERTIFICATES",parent=PARENT,
                state_count=len(S),transition_sha256=digest(T),
                infinite_family=infinite_certificate(T,z),finite_modules=finite_modules(S,T,z),
                qpu_seconds=0,native_compilations=0)


if __name__=="__main__":
    print(json.dumps(run(),sort_keys=True,indent=2))
