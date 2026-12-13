"""Exact frame optimization for finite one-qubit channel networks.
Only projective Clifford channels and classical routing. No QPU use.
"""
from collections import deque
from itertools import product, combinations

I = (1, 2, 3)
H = (3, -2, 1)
S = (2, -1, 3)

def mul(a, b):
    return tuple(a[abs(x)-1] * (1 if x > 0 else -1) for x in b)

def inv(a):
    return tuple(a.index(j)+1 if j in a else -a.index(-j)-1 for j in I)

def conjugate(g, u):
    return mul(mul(g, u), inv(g))

def words():
    out = {I: ()}
    queue = deque([I])
    while queue:
        u = queue.popleft()
        for name, s in [('H', H), ('S', S), ('Sd', inv(S))]:
            v = mul(s, u)
            if v not in out:
                out[v] = out[u] + (name,)
                queue.append(v)
    return out

WORDS = words()
GROUP = tuple(WORDS)
L = {g: len(w) for g, w in WORDS.items()}
GENS = {'H': H, 'S': S, 'Sd': inv(S)}

def transform(edges, frames):
    return [(a, b, mul(mul(frames[b], u), inv(frames[a])), w)
            for a, b, u, w in edges]

def cost(edges, frames, fees=None):
    return sum(w*L[u] for _, _, u, w in transform(edges, frames)) + sum(
        w*L[frames[a]] for a,w in (fees or {}).items())

def holonomy(edges, path):
    lookup = {(a,b):u for a,b,u,_ in edges}
    lookup.update({(b,a):inv(u) for a,b,u,_ in edges})
    result = I
    for a,b in zip(path,path[1:]):
        result = mul(lookup[a,b], result)
    return result

def exact(n, edges, pins=None, fees=None, domain=GROUP):
    """Min-sum variable elimination; deterministic witness backtracking.
    Factor tables use only exact integers. Peak table arity is reported.
    """
    pins, fees = pins or {}, fees or {}
    domain = tuple(domain)
    ds = {a: (pins[a],) if a in pins else domain for a in range(n)}
    fs = []
    for a,b,u,w in edges:
        assert a != b and w > 0
        fs.append(((a,b), {(x,y): w*L[mul(mul(y,u),inv(x))]
                           for x,y in product(ds[a], ds[b])}))
    for a in range(n):
        fs.append(((a,), {(x,): fees.get(a,0)*L[x] for x in ds[a]}))
    left = set(range(n))
    back, max_arity, evaluated = [],0,0
    while left:
        def neighborhood(a):
            return set().union(*(set(sc) for sc,_ in fs if a in sc)) - {a}
        a = min(left, key=lambda j:(len(neighborhood(j)), j))
        touched = [(sc,t) for sc,t in fs if a in sc]
        fs = [(sc,t) for sc,t in fs if a not in sc]
        nbr = tuple(sorted(neighborhood_from(touched,a)))
        scope = (a,)+nbr
        max_arity = max(max_arity,len(scope))
        maps = [(tuple(scope.index(j) for j in sc),t) for sc,t in touched]
        tab, choices = {},{}
        for vals in product(*(ds[j] for j in nbr)):
            best = None
            for x in ds[a]:
                v = (x,)+vals
                c = sum(t[tuple(v[i] for i in ix)] for ix,t in maps)
                evaluated += 1
                if best is None or c < best[0]:
                    best = (c,x)
            tab[vals],choices[vals] = best
        fs.append((nbr,tab))
        back.append((a,nbr,choices))
        left.remove(a)
    opt = sum(t[()] for sc,t in fs)
    frames = {}
    for a,nbr,choices in reversed(back):
        frames[a] = choices[tuple(frames[j] for j in nbr)]
    assert cost(edges,frames,fees) == opt
    return opt,frames,{'max_factor_arity':max_arity,'assignments_evaluated':evaluated}

def neighborhood_from(touched,a):
    return set().union(*(set(sc) for sc,_ in touched)) - {a}

def brute(n,edges,pins=None,fees=None,domain=GROUP):
    pins = pins or {}
    return min(cost(edges,dict(enumerate(xs)),fees) for xs in product(*[
        (pins[j],) if j in pins else domain for j in range(n)]))

def tree_frames(n,edges,root=0):
    """Greedy maximum-weight spanning tree with root fixed to I."""
    frames = {root:I}
    while len(frames) < n:
        eligible = [(w,-a,-b,a,b,u) for a,b,u,w in edges
                    if (a in frames) != (b in frames)]
        if not eligible:
            raise ValueError('disconnected graph')
        _,_,_,a,b,u = max(eligible)
        if a in frames:
            frames[b] = mul(frames[a],inv(u))
        else:
            frames[a] = mul(frames[b],u)
    return frames

def cycle_formula(edges,path,root_frame=None):
    u = holonomy(edges,path)
    w = min(next(w for a,b,_,w in edges if {a,b}=={i,j})
            for i,j in zip(path,path[1:]))
    choices = GROUP if root_frame is None else (root_frame,)
    return w*min(L[conjugate(g,u)] for g in choices)

def bouquet_bound(edges,paths):
    """Exact on edge/vertex-disjoint cycles meeting only at their common root."""
    hs = [holonomy(edges,p) for p in paths]
    ws = [min(next(w for a,b,_,w in edges if {a,b}=={i,j})
              for i,j in zip(p,p[1:])) for p in paths]
    independent = sum(w*min(L[conjugate(g,h)] for g in GROUP) for w,h in zip(ws,hs))
    joint = min(sum(w*L[conjugate(g,h)] for w,h in zip(ws,hs)) for g in GROUP)
    return independent,joint
