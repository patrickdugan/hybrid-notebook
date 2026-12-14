#!/usr/bin/env python3
"""Exact product-null automata and first new linear ideal generators.
Requires Python 3.10+ and NumPy for one depth-eleven rank certificate.
No previous rank campaign is repeated. No numerical eigensolver is used.
"""
from collections import Counter
from fractions import Fraction as F
from functools import lru_cache, reduce
from hashlib import sha256
from math import gcd
import json
import numpy as np

PARENT = "ac7691b606e0a28b6290000051ff247c86501ad9"
V = ((1,0),(0,1),(1,1),(1,-1))
W = tuple(tuple((-1)**((i&j).bit_count()%2) for j in range(4)) for i in range(4))
I = tuple(tuple(int(i==j) for j in range(4)) for i in range(4))
A = np.zeros((2,2,4,4),dtype=np.int32)
for c in range(2):
    for i in range(4):
        x,y=i&1,i>>1
        s=x+y+c
        A[c,s>>1,x+2*(s&1),i]=1
B = [[(sum(v*A[c,d] for d,v in enumerate(vs)) @ np.array(W)).tolist()
      for c in range(2)] for vs in V]


def digest(x):
    return sha256(json.dumps(x,separators=(",",":"),sort_keys=True).encode()).hexdigest()


def primitive(row):
    g=reduce(gcd,row,0)
    if not g:
        return row
    if next(x for x in row if x)<0:
        g=-g
    return [x//g for x in row]


def canonical(rows):
    # Primitive integer version of reduced row echelon form over Q.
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
    states=[I]; index={I:0}; T=[]; words=['']
    for S in states:
        e=[]
        for a in range(4):
            s=step(S,a)
            if s not in index:
                assert len(states)<30, 'orbit changed'
                index[s]=len(states); states.append(s); words.append(words[len(T)]+str(a))
            e.append(index[s])
        T.append(e)
    assert len(states)==30 and len(T)==30
    z=index[()]
    assert len(words[z])==10 and T[z]==[z]*4
    assert max(abs(x) for s in states for r in s for x in r)==1
    return states,T,z,words


def minimize(T,z):
    # All states except z accept. Stable partition refinement.
    cl=[int(i==z) for i in range(len(T))]
    while True:
        ids={}; new=[]
        for i,row in enumerate(T):
            k=(i==z,*(cl[j] for j in row))
            new.append(ids.setdefault(k,len(ids)))
        if new==cl:
            break
        cl=new
    Q=[None]*(max(cl)+1)
    for i,row in enumerate(T):
        e=[cl[j] for j in row]
        assert Q[cl[i]] is None or Q[cl[i]]==e
        Q[cl[i]]=e
    return Q,cl[0],cl[z]


def projected(T,z):
    # Binary word w has a zero product lift iff some path reaches z.
    states=[frozenset([0])]; ids={states[0]:0}; R=[]
    for S in states:
        e=[]
        for letters in ((0,2,3),(1,)):
            t=frozenset(T[i][a] for i in S for a in letters)
            if z in t:
                e.append(-1); continue
            if t not in ids:
                ids[t]=len(states); states.append(t)
            e.append(ids[t])
        R.append(e)
    assert len(states)==50
    dead=len(states)
    R=[[dead if j<0 else j for j in r] for r in R]+[[dead,dead]]
    Q,start,sink=minimize(R,dead)
    assert len(Q)==32
    return Q,start,sink


def walk(T,s,w):
    for a in w:
        s=T[s][int(a)]
    return s


def pump(T,start,z,p,u,q):
    # Prefix/suffix pair: suffix omits the first symbol of the full word.
    a=walk(T,start,p); b=walk(T,start,p[1:])
    assert a!=z and b!=z and u and q
    assert walk(T,a,u)==a and walk(T,b,u)==b
    assert walk(T,a,q[:-1])!=z and walk(T,a,q)==z and walk(T,b,q)!=z
    return dict(prefix=p,loop=u,suffix=q,loop_states=[a,b])


class Space:
    """Exact sparse echelon basis, smallest lexicographic word first."""
    def __init__(self):
        self.rows={}
    def add(self,p):
        p=dict(p)
        while p:
            i=min(p); a=p[i]
            if i not in self.rows:
                self.rows[i]={j:F(v)/a for j,v in p.items()}
                return True
            for j,v in self.rows[i].items():
                x=p.get(j,0)-a*v
                if x:
                    p[j]=x
                elif j in p:
                    del p[j]
        return False


def product_vector(w):
    p={0:1}
    for a in w:
        p={2*i+j:x*y for i,x in p.items() for j,y in enumerate(V[int(a)]) if y}
    return p


def generators(T,z,Q,start,sink):
    @lru_cache(None)
    def words(n,s):
        if not n:
            return ('',) if s==z else ()
        return tuple(str(a)+w for a,j in enumerate(T[s]) for w in words(n-1,j))
    previous=Space(); rows=[]; extra=[]
    assert not words(9,0)
    for L in (10,11,12):
        C=Space(); N=2**(L-1)
        for v in previous.rows.values():
            for b in (0,1):
                C.add({i+b*N:x for i,x in v.items()})
                C.add({2*i+b:x for i,x in v.items()})
        embedded=len(C.rows); new=[]; ws=words(L,0)
        for w in ws:
            if C.add(product_vector(w)):
                new.append(w)
        more=[]
        for i in sorted(C.rows):
            w=f'{i:0{L}b}'
            if walk(Q,start,w)!=sink and not any(p in w for p in extra):
                extra.append(w); more.append(w)
        rows.append(dict(depth=L,null_product_words=len(ws),embedded_dimension=embedded,
                         product_span_dimension=len(C.rows),new_generators=new,
                         extra_leading_words=more))
        previous=C
    assert [(r['embedded_dimension'],r['product_span_dimension']) for r in rows]==[(0,4),(16,21),(68,70)]
    assert len(extra)==6
    return rows,extra


def rank11():
    # Local Gram rank (not a spatial prefix/suffix rank). We only need a
    # modular lower bound, since 21 independent rational nulls are certified.
    L=11; D=1<<L; H=np.array(W,dtype=np.int32); p=1009
    assert all(p%d for d in range(2,32)) and 4**(L-1)<2**31
    X=np.eye(4,dtype=np.int32)[None,None,:,:]
    for j in range(L):
        if j:
            X=H@X
        X=np.concatenate([np.concatenate([A[c,d]@X for d in (0,1)],axis=1)
                          for c in (0,1)],axis=0)
    M=int(np.max(np.abs(X)))
    bound=16*D*M*M
    assert bound<2**53
    G=np.zeros((D,D),dtype=np.float64)
    for o in range(4):
        for i in range(4):
            Y=np.ascontiguousarray(X[:,:,o,i],dtype=np.float64)
            G+=Y.T@Y
    J=G.astype(np.int64)
    assert np.array_equal(J,G) and np.array_equal(J,J.T)
    Z=J%p
    gh=sha256(np.array(Z,dtype='<i8',order='C').tobytes()).hexdigest()
    del X,J,G,Y
    k=0; piv=[]
    for j in range(D):
        nz=np.flatnonzero(Z[k:,j])
        if not len(nz):
            continue
        i=k+int(nz[0]); Z[[k,i]]=Z[[i,k]]; a=int(Z[k,j]); piv.append((i,j,a))
        Z[k,j:]=Z[k,j:]*pow(a,-1,p)%p
        Z[k+1:,j:]=(Z[k+1:,j:]-Z[k+1:,j,None]*Z[None,k,j:])%p
        k+=1
        if k==D:
            break
    assert k==2027
    return dict(depth=L,dimension=D,prime=p,max_tensor_abs=M,exact_accumulator_bound=bound,
                modular_rank=k,gram_sha256=gh,pivots_sha256=digest(piv))


def combined(Q,start,sink,patterns):
    # Product of the projected DFA and ordinary finite-pattern avoidance.
    pref=sorted({''}|{w[:j] for w in patterns for j in range(len(w))},key=lambda w:(len(w),w))
    ids={w:i for i,w in enumerate(pref)}
    R=[]
    for s in pref:
        e=[]
        for a in '01':
            w=s+a
            e.append(-1 if any(w.endswith(p) for p in patterns) else
                     ids[max((t for t in pref if w.endswith(t)),key=len)])
        R.append(e)
    S=[(start,0)]; index={S[0]:0}; C=[]
    for s,r in S:
        e=[]
        for a in (0,1):
            t,b=Q[s][a],R[r][a]
            if t==sink or b<0:
                e.append(-1); continue
            if (t,b) not in index:
                index[t,b]=len(S); S.append((t,b))
            e.append(index[t,b])
        C.append(e)
    assert len(S)==63
    return C,0,-1


def growth(T,start,z,num,constant):
    # Keep nonrejecting states. Matrix action counts paths exactly.
    live=[i for i in range(len(T)) if i!=z]; ids={i:j for j,i in enumerate(live)}
    R=[[ids[j] for j in T[i] if j!=z] for i in live]
    def act(w):
        return [sum(w[j] for j in r) for r in R]
    w=[1]*len(live); counts={}; a=ids[start]
    for n in range(1,65):
        w=act(w)
        if n in (9,10,11,12,13,14,20,22,32,64):
            counts[str(n)]=w[a]
        if n==32:
            wt=w[:]
    margin=min(num*x-100000*y for x,y in zip(wt,act(wt)))
    assert margin>0 and max(wt)<constant*min(wt)
    return dict(live_states=len(live),counts=counts,weights_length=32,weights=wt,
                minimum_margin=margin,growth_numerator=num,growth_denominator=100000,
                prefactor=constant)


def run():
    S,T,z,w=orbit(); Q,start,sink=projected(T,z)
    rows,extra=generators(T,z,Q,start,sink)
    C,a,b=combined(Q,start,sink,extra)
    return dict(status='PASS_EXACT_CARRY_LANGUAGE',parent=PARENT,
                orbit=dict(states=len(S),dimension_counts=dict(Counter(map(len,S))),shortest_null=w[z],
                           transition_hash=digest(T),state_hash=digest(S)),
                four_letter_pump=pump(T,0,z,'0202120','202220','2020'),
                binary_pump=pump(Q,start,sink,'00000001','000001','01'),
                projected=dict(subset_live_states=50,minimized_live_states=31,transition_hash=digest(Q),
                               growth=growth(Q,start,sink,198939,3)),
                generators=rows,rank11=rank11(),
                combined=dict(extra_patterns=extra,transition_hash=digest(C),growth=growth(C,a,b,198664,20)),
                qpu_seconds=0,native_compilations=0)


if __name__=='__main__':
    print(json.dumps(run(),indent=2,sort_keys=True))
