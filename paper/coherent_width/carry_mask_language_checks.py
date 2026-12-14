#!/usr/bin/env python3
"""Exact bounded-block lift language. No temporal dense-rank or Gram sweep.
Uses the pinned carry_full_primitive_checks.py dependency; standard library only.
"""
from collections import Counter
from functools import lru_cache
from hashlib import sha256
from itertools import product
import json
import sys
from carry_full_primitive_checks import B, V, ELL, I, canonical, null, mm, tr, product_step

PARENT = 'd83b948ccd6192826149cc5ad73980a3be2415fa'


def digest(obj):
    return sha256(json.dumps(obj, sort_keys=True, separators=(',', ':'), default=str).encode()).hexdigest()


def orbit(step, initial, cap):
    S = [initial]; ids = {initial: 0}; T = []
    for s in S:
        row = []
        for a in range(4):
            t = step(s, a)
            if t not in ids:
                assert len(S) < cap
                ids[t] = len(S); S.append(t)
            row.append(ids[t])
        T.append(row)
    return S, T


@lru_cache(None)
def products(n):
    """All incoming-history tuples of 2^n physical matrices, outgoing words in lex order."""
    words = list(product(range(2), repeat=n))
    ans = []
    for c in words:
        row = []
        for d in words:
            U = I
            for a, b in zip(c, d):
                U = mm(B[a][b], U)
            row.append(U)
        ans.append(tuple(row))
    return tuple(ans)


@lru_cache(None)
def image_annihilator(n, S, forward):
    """Annihilator of the exact block-lift row span, at most 32 columns."""
    rows = []
    for matrices in products(n):
        for s in S:
            rows.append(tuple(x for U in matrices for x in mm((s,), tr(U) if forward else U)[0]))
    return null(rows, 4*(2**n))


@lru_cache(None)
def block_lift(word, S, forward):
    if not S:
        return ()
    ell = (1,)
    for a in word:
        ell = tuple(x*y for x in ell for y in ELL[a])
    rows = [tuple(sum(e*r[4*j+i] for j,e in enumerate(ell)) for i in range(4))
            for r in image_annihilator(len(word), S, forward)]
    return canonical(null(rows, 4))


def lift_orbit(k, forward):
    def step(state, a):
        spaces, tail = state; w = tail+(a,); q = ()
        for j in range(1, min(k, len(w), len(spaces))+1):
            block = w[-j:]
            if not forward:
                block = block[::-1]
            q = canonical(q + block_lift(block, spaces[-j], forward))
        return (spaces+(q,))[-k:], w[-(k-1):] if k>1 else ()
    return orbit(step, ((I,), ()), 1000)


def graph(k, PT, z, split=False):
    LS, LT = lift_orbit(k, True); RS, RT = lift_orbit(k, False)
    accepting = [bool(spaces[-1]) for spaces, _ in RS]
    if split:
        overlap = [sum(1<<i for i,(R,_) in enumerate(RS)
                    if any(sum(x*y for x,y in zip(a,b)) for a in L[-1] for b in R[-1]))
                   for L,_ in LS]
    else:
        overlap = [0]*len(LS)
    F0 = (0, sum(1<<i for i,b in enumerate(accepting) if b))
    @lru_cache(None)
    def step(f, a):
        l, r = f
        ll = LT[l][a]
        return ll, overlap[ll] | sum(1<<i for i,row in enumerate(RT) if (r >> row[a]) & 1)
    def accept(f):
        return (not split and bool(LS[f[0]][0][-1])) or bool(f[1]&1)
    def dead(f):
        return not any(LS[f[0]][0]) and not f[1]
    @lru_cache(None)
    def excl(S, a):
        return frozenset(PT[i][b] for i in S for b in range(4) if a!=b)
    # A state records the lift tests for the whole prefix, those for the
    # prefix with its first letter deleted, and all compatible physical states.
    states=[]; ids={}; T=[]; initial=[]
    for a in range(4):
        s=(step(F0,a), F0, excl(frozenset([0]),a))
        if s not in ids:
            ids[s]=len(states); states.append(s)
        initial.append(ids[s])
    for f,g,S in states:
        row=[]
        for a in range(4):
            H=excl(S,a); gg=step(g,a); ff=step(f,a)
            if z in H:
                row.append(-2 if accept(f) and accept(gg) else -1)
                continue
            if not split and dead(ff) and dead(gg):
                row.append(-1); continue
            s=(ff,gg,H)
            if s not in ids:
                assert len(states)<20000
                ids[s]=len(states); states.append(s)
            row.append(ids[s])
        T.append(row)
    live={-2}
    while True:
        new=live | {i for i,row in enumerate(T) if any(j in live for j in row)}
        if live==new:break
        live=new
    # Exact repeat of the entire count vector proves eventual periodicity.
    a=Counter(i for i in initial if i in live); seen={}; counts={1:0}; L=1
    while tuple(sorted(a.items())) not in seen:
        seen[tuple(sorted(a.items()))]=L
        b=Counter(); c=0
        for i,n in a.items():
            for j in T[i]:
                if j==-2:c+=n
                elif j in live:b[j]+=n
        L+=1; counts[L]=c; a=b
        assert L<1000
    start=seen[tuple(sorted(a.items()))]; period=L-start
    expected=({1:(16,16,7671,131,228),2:(75,75,9466,310,553),3:(332,332,14444,634,1494)} if split else {1:(16,16,640,54,12),2:(75,75,2016,73,17),3:(332,332,6260,83,44)})[k]
    assert (len(LS),len(RS),len(states),len(live),max(counts.values()))==expected, (k,split,len(LS),len(RS),len(states),len(live),max(counts.values()),expected)
    assert period==12
    # Counts emitted on transitions, so the repeated vector at start
    # fixes all counts from start+1 onward.
    result=dict(block_cap=k,split=split,forward_states=len(LS),backward_states=len(RS),
        forward_transition_sha256=digest(LT),backward_transition_sha256=digest(RT),
        mask_graph_states=len(states),mask_graph_sha256=digest(T),
        live_states_including_accept=len(live),repeat_vector_start=start,repeat_vector_end=L,
        period=period,maximum_masks=max(counts.values()),counts=counts,
        repeated_vector_sha256=digest(sorted(a.items())))
    # Enumerate just the live paths at any requested degree. This is
    # polynomial-size because the trimmed count vector is periodic.
    @lru_cache(None)
    def words(i, n):
        if n==0:return ('',) if i==-2 else ()
        if i not in live or i==-2:return ()
        return tuple(str(a)+w for a,j in enumerate(T[i]) for w in words(j,n-1))
    def masks(L):
        return tuple(str(a)+w for a,i in enumerate(initial) for w in words(i,L-1))
    def first_mask(L):
        # Reachability by remaining length on trimmed finite graph. Greedy
        # lexicographic recovery avoids a recursion of depth L.
        if L<2:return None
        reachable=[{-2}]
        for _ in range(L-1):
            reachable.append({i for i in live if i>=0 and any(j in reachable[-1] for j in T[i])})
        first=next(((a,i) for a,i in enumerate(initial) if i in reachable[L-1]),None)
        if first is None:return None
        a,i=first; w=[str(a)]
        for n in range(L-2,-1,-1):
            a,i=next((a,j) for a,j in enumerate(T[i]) if j in reachable[n]); w.append(str(a))
        assert i==-2
        return ''.join(w)
    def split_witness(word):
        left=[0]; right=[0]
        for a in word:left.append(LT[left[-1]][int(a)])
        for a in word[::-1]:right.append(RT[right[-1]][int(a)])
        for j in range(len(word)+1):
            for x in LS[left[j]][0][-1]:
                for y in RS[right[len(word)-j]][0][-1]:
                    p=sum(a*b for a,b in zip(x,y))
                    if p:return dict(split=j,ket=[str(a) for a in x],bra=[str(a) for a in y],pairing=str(p))
        raise AssertionError('no split witness')
    def witness(L):
        m=first_mask(L)
        if m is None:return None
        # Find a product null avoiding the mask by backward dynamic programming.
        reach=[{z}]
        for a in m[::-1]:
            reach.append({i for i,row in enumerate(PT) if any(j in reach[-1] for b,j in enumerate(row) if b!=int(a))})
        assert 0 in reach[-1]
        i=0; w=[]; pairing=1
        for k,a in enumerate(m):
            b,i=next((b,j) for b,j in enumerate(PT[i]) if b!=int(a) and j in reach[L-k-1]);w.append(str(b))
            pairing*=sum(x*y for x,y in zip(ELL[int(a)],V[b]))
        assert i==z and pairing
        return dict(degree=L,mask=m,null_word=''.join(w),pairing=str(pairing),
                    deleted_first=split_witness(m[1:]),deleted_last=split_witness(m[:-1]))
    return result, masks, witness


def run():
    PS,PT=orbit(product_step,I,40); z=PS.index(())
    assert len(PS)==30 and z==29
    rows=[]
    for split in (False,True):
        for k in (1,2,3):
            r,masks,witness=graph(k,PT,z,split)
            for L,c in r['counts'].items():
                assert len(masks(L))==c
            rows.append(r)
    assert rows[-1]['repeat_vector_start']==21
    assert all(rows[-1]['counts'][L]>0 for L in range(15,34))
    examples=[]
    for L in (15,21,25,1024,1025):
        v=witness(L); assert v is not None
        examples.append(v if L<100 else dict(degree=L,certificate_sha256=digest(v),deleted_first=v['deleted_first'],deleted_last=v['deleted_last']))
    return dict(status='PASS_EXACT_BOUNDED_BLOCK_MASK_LANGUAGE',parent=PARENT,
        physical_states=len(PS),physical_transition_sha256=digest(PT),results=rows,examples=examples,
        qpu_seconds=0,native_compilations=0)


if __name__=='__main__':
    if len(sys.argv)==3 and sys.argv[1]=='--degree':
        PS,PT=orbit(product_step,I,40)
        _,_,witness=graph(3,PT,PS.index(()),True)
        print(json.dumps(witness(int(sys.argv[2])),indent=2,sort_keys=True))
    else:
        print(json.dumps(run(),separators=(',', ':'),sort_keys=True))
