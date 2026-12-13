"""Exact finite herald-hoisting compiler for fixed Clifford itineraries."""
import itertools as it
import json
from fractions import Fraction as Q
from pathlib import Path
import sys
import unittest

# Pauli i**phase times a word, with wire zero the low bit.
MUL = {'XY': (1, 'Z'), 'YZ': (1, 'X'), 'ZX': (1, 'Y'),
       'YX': (3, 'Z'), 'ZY': (3, 'X'), 'XZ': (3, 'Y')}
DIST = {('A', 'B'): 3, ('A', 'C'): 4, ('B', 'C'): 5}
FIELDS = ('work', 'volume', 'latency', 'quantum_distance', 'classical_distance')


def single(n, i, x):
    return 0, 'I'*i + x + 'I'*(n-i-1)


def mul(a, b):
    phase = a[0] + b[0]
    word = []
    for x, y in zip(a[1], b[1], strict=True):
        if x == 'I': z = y
        elif y == 'I': z = x
        elif x == y: z = 'I'
        else:
            p, z = MUL[x+y]
            phase += p
        word.append(z)
    return phase % 4, ''.join(word)


def neg(p):
    return (p[0]+2) % 4, p[1]


def conj(p, op, reverse=False):
    kind, *args = op
    if kind == 'send': return p
    n = len(p[1]); a = args[0]; z = (p[0], 'I'*n)
    for i, x in enumerate(p[1]):
        if x == 'I': continue
        v = single(n, i, x)
        if kind == 'CX':
            c, t = args
            if i == c and x in 'XY': v = mul(v, single(n, t, 'X'))
            if i == t and x in 'YZ': v = mul(single(n, c, 'Z'), v)
        elif i == a:
            if kind == 'H':
                v = single(n, i, {'X':'Z','Z':'X','Y':'Y'}[x]); v = neg(v) if x == 'Y' else v
            elif kind in ('S','D'):
                inverse = (kind == 'D') ^ reverse
                v = single(n, i, {'X':'Y','Y':'X','Z':'Z'}[x])
                if (x == 'X' and inverse) or (x == 'Y' and not inverse): v = neg(v)
            elif kind in ('X','Z') and x != kind: v = neg(v)
        z = mul(z, v)
    assert z[0] in (0, 2)
    return z


def group(gens, n):
    out = [(0, 'I'*n)]
    for g in gens: out += [mul(s, g) for s in out]
    return out


def distance(a,b): return 0 if a == b else DIST[tuple(sorted((a,b)))]


def add(a,b): return tuple(x+y for x,y in zip(a,b,strict=True))


def ledger(f):
    """Return boundary locations, additive prefix ledger and stabilizer group."""
    loc = tuple(f['loc']); n = len(loc); sites = tuple(sorted(set(loc) | {op[2] for op in f['ops'] if op[0]=='send'}))
    prefix = [(0,)*5]; locations = [loc]; gens = [single(n,i,'Z') for i in f['anc']]; stabilizers = [group(gens,n)]
    for op in f['ops']:
        k, a, *rest = op
        assert 0 <= a < n
        w, q = 1, 0
        if k == 'send':
            q = d = distance(loc[a], rest[0]); assert d > 0
            loc = loc[:a]+(rest[0],)+loc[a+1:]; w = 0
        elif k == 'CX':
            assert a != rest[0] and loc[a] == loc[rest[0]]; d = 3
        else:
            assert k in ('H','S','D','X','Z'); d = 1
        prefix.append(add(prefix[-1],(w,n*d,d,q,0)))
        locations.append(loc)
        gens = [conj(g,op) for g in gens]; stabilizers.append(group(gens,n))
    return sites, locations, prefix, stabilizers


def local_sites(p, loc, sites):
    occupied = {s for x,s in zip(p[1],loc,strict=True) if x!='I'}
    return tuple(sorted(occupied)) if len(occupied)==1 else sites if not occupied else ()


def gadget(p,site,sites,n):
    # Serial parity basis changes, controlled Ry, measure/reset, inverse basis.
    k = sum(x!='I' for x in p[1]); negative = int(p[0]==2)
    if k == 0 and not negative: return (0,)*5
    if k == 0: w,d,flag = 1,5,5
    else:
        basis = p[1].count('X')+2*p[1].count('Y'); cx=2*(k-1)
        w=2*basis+cx+2*negative+1
        d=w+2*cx+2+4; flag=7
    ds = [distance(site,s) for s in sites]; notice=max(ds)
    return w,n*(d+notice)+flag,d+notice,0,sum(ds)


def probability(p,stab,eps):
    t=eps*eps
    if p in stab: return Q(1)
    if neg(p) in stab: return t
    if any(mul(p,s)!=mul(s,p) for s in stab): return (1+t)/2
    return t


def candidates(f, eps):
    assert 0 < eps <= 1
    sites,loc,pre,stab=ledger(f); n=len(f['loc']); p=f['target']; pulled=[p]
    assert len(p[1])==n and p[0] in (0,2)
    assert local_sites(p,loc[-1],sites), 'reference herald must be local'
    for op in reversed(f['ops']): p=conj(p,op,True); pulled.append(p)
    pulled.reverse(); prob=probability(pulled[0],stab[0],eps); rows=[]
    for j,(p,ls,gs) in enumerate(zip(pulled,loc,stab,strict=True)):
        reps={mul(p,s) for s in gs} if eps!=1 else {(0,'I'*n)}
        for r in sorted(reps):
            if r[0]%2: continue
            for site in local_sites(r,ls,sites):
                fail=add(pre[j],gadget(r,site,sites,n)); suffix=tuple(x-y for x,y in zip(pre[-1],pre[j],strict=True))
                success=add(fail,suffix)
                expected=tuple(Q(x)/prob+y for x,y in zip(fail,suffix,strict=True))
                rows.append(dict(boundary=j,pauli=r,site=site,p=prob,failure=fail,success=success,expected=expected,
                                 score=sum(expected[i] for i in (0,1,2,4))))
    return pulled,rows


def frontier(rows):
    return [r for r in rows if not any(all(a<=b for a,b in zip(s['expected'],r['expected'])) and s['expected']!=r['expected'] for s in rows)]


# Independent integer-Gaussian state evaluator; H omits its common sqrt(2)
# denominator, identical for all placements of the one nonunitary gadget.
def plus(a,b): return a[0]+b[0],a[1]+b[1]
def times_i(a,k): return (a,(-a[1],a[0]),(-a[0],-a[1]),(a[1],-a[0]))[k%4]

def act(state,op):
    k,a,*rest=op; out=[(0,0)]*len(state)
    if k=='send': return state[:]
    for i,v in enumerate(state):
        bit=(i>>a)&1
        if k=='H':
            out[i & ~(1<<a)]=plus(out[i & ~(1<<a)],v)
            j=i | (1<<a); out[j]=plus(out[j],times_i(v,2*bit)); continue
        j=i; phase=0
        if k=='X': j=i^(1<<a)
        elif k=='Z': phase=2*bit
        elif k=='S': phase=bit
        elif k=='D': phase=-bit
        elif k=='CX': j=i^((1<<rest[0]) if bit else 0)
        else: raise ValueError(k)
        out[j]=times_i(v,phase)
    return out


def apply_p(state,p):
    out=[(0,0)]*len(state)
    for i,v in enumerate(state):
        j=i; phase=p[0]
        for q,x in enumerate(p[1]):
            bit=(i>>q)&1
            if x in 'XY': j^=1<<q
            if x in 'YZ': phase+=2*bit
            if x=='Y': phase+=1
        out[j]=times_i(v,phase)
    return out


def evolve(state,ops):
    for op in ops: state=act(state,op)
    return state


def columns(f):
    n=len(f['loc'])
    for i in range(1<<n):
        if any((i>>a)&1 for a in f['anc']): continue
        s=[(0,0)]*(1<<n); s[i]=(1,0); yield s


def oracle(f,eps):
    """Enumerate all signed local Paulis, compare full maps on every input column."""
    sites,loc,_,_=ledger(f); n=len(f['loc']); cols=list(columns(f)); valid=set()
    want=[apply_p(evolve(c,f['ops']),f['target']) for c in cols]
    for j,ls in enumerate(loc):
        prefix=[evolve(c,f['ops'][:j]) for c in cols]; tail=f['ops'][j:]
        for site in sites:
            domain=['IXYZ' if s==site else 'I' for s in ls]
            for word in it.product(*domain):
                for phase in (0,2):
                    p=(phase,''.join(word))
                    if eps==1: good=p==(0,'I'*n) # trivial identity contract only
                    else: good=all(evolve(apply_p(c,p),tail)==v for c,v in zip(prefix,want,strict=True))
                    if good: valid.add((j,p,site))
    return valid


def probability_oracle(f,eps):
    """Compressed P on input code from exact final columns, independent of stabilizers."""
    cs=[evolve(c,f['ops']) for c in columns(f)]; ps=[apply_p(c,f['target']) for c in cs]
    d=len(cs); norm=2**sum(op[0]=='H' for op in f['ops'])
    def inner(a,b):
        return (sum(x*u+y*v for (x,y),(u,v) in zip(a,b)),
                sum(x*v-y*u for (x,y),(u,v) in zip(a,b)))
    m=[[inner(a,b) for b in ps] for a in cs]
    ident=[[(norm if i==j else 0,0) for j in range(d)] for i in range(d)]
    if m==ident: return Q(1)
    if m==[[(0,0)]*d for _ in cs]: return (1+eps*eps)/2
    # Nonzero compressed Pauli is Hermitian and squares to I.
    for i in range(d):
        for j in range(d):
            real=sum(m[i][k][0]*m[k][j][0]-m[i][k][1]*m[k][j][1] for k in range(d))
            imag=sum(m[i][k][0]*m[k][j][1]+m[i][k][1]*m[k][j][0] for k in range(d))
            assert (real,imag)==(norm*norm if i==j else 0,0)
    assert sum(m[i][i][0] for i in range(d))<d*norm
    return eps*eps


def fixture(loc,anc,ops,target): return dict(loc=tuple(loc),anc=tuple(anc),ops=tuple(ops),target=target)
FIX={
 'ghz':fixture('AAA',[1,2],[('CX',0,1),('CX',0,2),('send',1,'B'),('send',2,'C')],(0,'IZI')),
 'remote_ancilla':fixture('AB',[1],[('send',0,'B'),('CX',0,1)],(0,'IZ')),
 'remote_parity':fixture('AB',[],[('send',1,'A'),('CX',0,1)],(0,'IZ')),
 'round_trip':fixture('AA',[],[('send',1,'B'),('send',1,'A'),('CX',0,1)],(0,'IZ')),
 'late_cheaper':fixture('AA',[],[('CX',0,1)],(0,'IZ')),
 'phase':fixture('AA',[1],[('H',0),('S',0),('CX',0,1),('D',0),('X',1)],(2,'YY')),
 'uniform':fixture('AB',[1],[('H',0),('send',0,'B')],(0,'IX')),
 'scalar':fixture('AB',[1],[('H',0),('send',0,'B')],(0,'IZ')),
 'negative_scalar':fixture('AB',[1],[('H',0),('send',0,'B')],(2,'IZ')),
}


def serialize(x):
    if isinstance(x,Q): return str(x)
    raise TypeError(type(x))


def study():
    out={}
    for name,f in FIX.items():
        eps=Q(1,4); pulled,rows=candidates(f,eps)
        keys={(r['boundary'],r['pauli'],r['site']) for r in rows}
        assert keys==oracle(f,eps)
        assert all(r['p']==probability_oracle(f,eps) for r in rows)
        best=min(rows,key=lambda r:(r['score'],r['boundary'],r['pauli'],r['site']))
        first=min(rows,key=lambda r:(r['boundary'],r['score']))
        last=min((r for r in rows if r['boundary']==len(f['ops']) and r['pauli']==f['target']),key=lambda r:r['score'])
        out[name]=dict(pulled=pulled,candidate_count=len(rows),earliest=first,best=best,original=last,pareto=frontier(rows))
    f=FIX['round_trip']; sweep=[]
    for eps in (Q(1,4),Q(1,2),Q(3,4),Q(9,10)):
        _,rows=candidates(f,eps)
        sweep.append(dict(eps=eps,pareto=frontier(rows),best=min(rows,key=lambda r:r['score'])))
    out['round_trip_sweep']=sweep
    return out


class Tests(unittest.TestCase):
    def test_exhaustive_oracle(self):
        # Full two-wire Pauli conjugation against independent exact matrix action.
        gates=[(k,q) for k in ('H','S','D','X','Z') for q in range(2)]+[('CX',0,1),('CX',1,0)]
        for g in gates:
            for w in it.product('IXYZ',repeat=2):
                for ph in (0,2):
                    p=(ph,''.join(w)); r=conj(p,g); self.assertEqual(conj(r,g,True),p)
                    for c in columns(FIX['late_cheaper']): self.assertEqual(act(apply_p(c,p),g),apply_p(act(c,g),r))
    def test_fixture_oracles(self): study()
    def test_random_oracles(self):
        import random
        rng=random.Random(20261214)
        for _ in range(96):
            loc='AAB'; anc=[q for q in range(3) if rng.randrange(2)]
            ops=[(rng.choice(('H','S','D','X','Z')),rng.randrange(3)) for _ in range(3)]
            ops += [('CX',0,1),('send',2,'A'),('CX',2,0)]
            f=fixture(loc,anc,ops,(rng.choice((0,2)),''.join(rng.choice('IXYZ') for _ in range(3))))
            for eps in (Q(1,4),Q(1)):
                _,rows=candidates(f,eps)
                self.assertEqual({(r['boundary'],r['pauli'],r['site']) for r in rows},oracle(f,eps))
                self.assertTrue(all(r['p']==probability_oracle(f,eps) for r in rows))
    def test_obstructions(self):
        r=study(); self.assertEqual(r['remote_parity']['earliest']['boundary'],1)
        self.assertEqual(r['remote_ancilla']['earliest']['boundary'],0)
        self.assertGreater(r['late_cheaper']['earliest']['score'],r['late_cheaper']['best']['score'])
        self.assertEqual(r['uniform']['best']['p'],Q(17,32)); self.assertEqual(r['scalar']['best']['p'],1)
        self.assertEqual(r['negative_scalar']['best']['p'],Q(1,16))
    def test_crossover(self):
        f=FIX['round_trip']
        for i in range(1,100):
            eps=Q(i,100); t=eps*eps; _,rows=candidates(f,eps)
            self.assertEqual({r['boundary'] for r in frontier(rows)},{0,3})
            best=min(rows,key=lambda r:r['score'])
            self.assertEqual(best['boundary'],0 if t<Q(2,7) else 3)
            for r in rows:
                if r['boundary']==0: self.assertEqual(r['score'],61/t+28)
                if r['boundary']==3: self.assertEqual(r['score'],69/t)
    def test_receipt(self):
        self.assertEqual(json.loads(json.dumps(study(),default=serialize)),json.loads(Path(__file__).with_name('receipt.json').read_text()))


if __name__=='__main__':
    if '--write' in sys.argv:
        Path(__file__).with_name('receipt.json').write_text(json.dumps(study(),default=serialize,indent=2,sort_keys=True)+'\n')
    else: unittest.main()
