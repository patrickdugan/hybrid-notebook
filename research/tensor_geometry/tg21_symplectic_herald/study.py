"""TGB-21: phase-safe binary symplectic herald locality and exact cost pilots."""
from dataclasses import dataclass
from fractions import Fraction as Q
from itertools import product
from pathlib import Path
import json, random, sys, unittest
import parent as old


def parity(v): return v.bit_count() & 1


@dataclass(frozen=True)
class Affine:
    rank: int
    x: int | None
    kernel: tuple
    contradiction: int = 0


def solve(rows, rhs, m):
    """Solve row masks dot x = rhs over GF(2), tracking a dual certificate."""
    assert len(rows) == len(rhs)
    a = [[r, b, 1 << i] for i, (r, b) in enumerate(zip(rows, rhs))]
    pivots = []
    for c in range(m):
        k = len(pivots)
        i = next((i for i in range(k, len(a)) if a[i][0] >> c & 1), None)
        if i is None: continue
        a[k], a[i] = a[i], a[k]
        for j in range(len(a)):
            if j != k and a[j][0] >> c & 1:
                a[j] = [u ^ v for u, v in zip(a[j], a[k])]
        pivots.append(c)
    rank = len(pivots)
    for r, b, cert in a[rank:]:
        assert r == 0
        if b: return Affine(rank, None, (), cert)
    x = sum(a[i][1] << c for i, c in enumerate(pivots))
    kernel = tuple((1 << f) | sum(((a[i][0] >> f) & 1) << c for i,c in enumerate(pivots))
                   for f in range(m) if f not in pivots)
    return Affine(rank, x, kernel)


def certifies(rows, rhs, m, s):
    if s.x is None:
        r = b = 0
        for i in range(len(rows)):
            if s.contradiction >> i & 1: r ^= rows[i]; b ^= rhs[i]
        return r == 0 and b == 1
    return (s.x < 1 << m and len(s.kernel) == m-s.rank
            and all(parity(r & s.x)==b for r,b in zip(rows,rhs))
            and all(parity(r & k)==0 for r in rows for k in s.kernel))


def mask(p):
    n = len(p[1]); x = z = 0
    for i,c in enumerate(p[1]):
        if c in 'XY': x |= 1<<i
        if c in 'ZY': z |= 1<<i
    return x | (z<<n)


def symp(a,b,n):
    low = (1<<n)-1
    return parity(((a&low)&(b>>n)) ^ ((a>>n)&(b&low)))


def xor_word(vectors,x):
    out = 0
    while x:
        bit = x & -x; out ^= vectors[bit.bit_length()-1]; x ^= bit
    return out


def signed(p,gens,x):
    while x:
        bit = x & -x; p = old.mul(p,gens[bit.bit_length()-1]); x ^= bit
    return p


def equations(p,gens,loc,site,phase=True):
    n=len(loc); pv=mask(p); gs=[mask(g) for g in gens]
    coords=[i+k*n for k in (0,1) for i,s in enumerate(loc) if s!=site]
    rows=[sum(((g>>i)&1)<<j for j,g in enumerate(gs)) for i in coords]
    rhs=[(pv>>i)&1 for i in coords]
    if phase: # pS is Hermitian iff [p,S]=0; linear because S is abelian.
        rows.append(sum(symp(pv,g,n)<<j for j,g in enumerate(gs))); rhs.append(0)
    return rows,rhs


def locality(p,gens,loc,site):
    rows,rhs=equations(p,gens,loc,site); s=solve(rows,rhs,len(gens))
    assert certifies(rows,rhs,len(gens),s)
    if s.x is not None:
        q=signed(p,gens,s.x)
        assert q[0] in (0,2) and all(c=='I' or a==site for c,a in zip(q[1],loc))
    return s


def affine_words(s):
    if s.x is None: return
    # Gray walk; only one kernel basis vector changes between solutions.
    x=s.x; yield x
    for i in range(1,1<<len(s.kernel)):
        x ^= s.kernel[(i&-i).bit_length()-1]; yield x


def probability(p,gens,e):
    n=len(p[1]); t=e*e; pv=mask(p); gs=[mask(g) for g in gens]
    if any(symp(pv,g,n) for g in gs): return (1+t)/2
    rows=[sum(((g>>i)&1)<<j for j,g in enumerate(gs)) for i in range(2*n)]
    s=solve(rows,[(pv>>i)&1 for i in range(2*n)],len(gens))
    if s.x is not None:
        q=signed(p,gens,s.x); assert q[1]=='I'*n
        return Q(1) if q[0]==0 else t
    return t


def itinerary(f):
    # Same physical ledger as TGB-20, without constructing stabilizer groups.
    loc=tuple(f['loc']); n=len(loc); sites=tuple(sorted(set(loc)|{op[2] for op in f['ops'] if op[0]=='send'}))
    pre=[(0,)*5]; locations=[loc]; gs=[tuple(old.single(n,i,'Z') for i in f['anc'])]
    for op in f['ops']:
        k,a,*rest=op; w,q=1,0
        assert 0<=a<n
        if k=='send':
            q=d=old.distance(loc[a],rest[0]); assert d>0; w=0
            loc=loc[:a]+(rest[0],)+loc[a+1:]
        elif k=='CX':
            assert a!=rest[0] and loc[a]==loc[rest[0]]; d=3
        else: assert k in ('H','S','D','X','Z'); d=1
        pre.append(old.add(pre[-1],(w,n*d,d,q,0))); locations.append(loc)
        gs.append(tuple(old.conj(g,op) for g in gs[-1]))
    p=f['target']; assert old.local_sites(p,locations[-1],sites)
    pulled=[p]
    for op in reversed(f['ops']): p=old.conj(p,op,True); pulled.append(p)
    return sites,locations,pre,gs,list(reversed(pulled))


def candidates(f,e,cap=20):
    """Exact only below cap. Return explicit blocker instead of a partial frontier."""
    assert 0<e<=1
    sites,loc,pre,gs,pulled=itinerary(f); n=len(f['loc']); prob=probability(pulled[0],gs[0],e)
    out=[]
    for j,(p,ls,g) in enumerate(zip(pulled,loc,gs)):
        for site in sites:
            if e==1: reps=[(0,'I'*n)]
            else:
                a=locality(p,g,ls,site)
                if a.x is None: continue
                if len(a.kernel)>cap: raise ValueError('EXACT_FRONTIER_NULLITY_CAP')
                reps=(signed(p,g,x) for x in affine_words(a))
            for r in reps:
                fail=old.add(pre[j],old.gadget(r,site,sites,n)); tail=tuple(x-y for x,y in zip(pre[-1],pre[j]))
                exp=tuple(Q(x)/prob+y for x,y in zip(fail,tail))
                out.append(dict(boundary=j,pauli=r,site=site,p=prob,failure=fail,success=old.add(fail,tail),expected=exp,score=sum(exp[i] for i in (0,1,2,4))))
    return pulled,out


def syndrome_dp(columns,target):
    """Minimum Hamming weight, positive Z-only. One-use columns, exact DP."""
    best={0:(0,0)} # syndrome -> (weight, word)
    for i,c in enumerate(columns):
        nxt=best.copy()
        for s,(w,x) in best.items():
            y=s^c; cand=(w+1,x|(1<<i))
            if y not in nxt or cand<nxt[y]: nxt[y]=cand
        best=nxt
    if target not in best: raise ValueError('unreachable syndrome')
    return best[target],len(best)


def z_optimize(p,gens,loc,site,rank_cap=16):
    """Exact min support for positive Z coset at fixed site; no signed/X/Y claims."""
    if any(q[0]!=0 or set(q[1])-set('IZ') for q in (p,*gens)):
        raise ValueError('POSITIVE_Z_ONLY')
    a=locality(p,gens,loc,site)
    if a.x is None: return None
    indices=[i for i,s in enumerate(loc) if s==site]
    n=len(loc); m=len(indices); gm=[mask(g)>>n for g in gens]
    def project(v): return sum(((v>>i)&1)<<j for j,i in enumerate(indices))
    base=project((mask(p)>>n)^xor_word(gm,a.x))
    basis=[project(xor_word(gm,k)) for k in a.kernel]
    # H rows form a basis of the orthogonal complement of the local direction space.
    h=solve(basis,[0]*len(basis),m).kernel
    if len(h)>rank_cap: raise ValueError('SYNDROME_RANK_CAP')
    columns=[sum(((r>>i)&1)<<j for j,r in enumerate(h)) for i in range(m)]
    target=xor_word(columns,base)
    (weight,word),states=syndrome_dp(columns,target)
    assert xor_word(columns,word)==target and word.bit_count()==weight
    q=(0,''.join('Z' if i in {indices[j] for j in range(m) if word>>j&1} else 'I' for i in range(n)))
    # Recover a coefficient witness for the actual optimum, not just a syndrome.
    delta=mask(q)^mask(p); gv=[mask(g) for g in gens]
    rows=[sum(((v>>i)&1)<<j for j,v in enumerate(gv)) for i in range(2*n)]
    witness=solve(rows,[(delta>>i)&1 for i in range(2*n)],len(gens))
    assert witness.x is not None and signed(p,gens,witness.x)==q
    return dict(weight=weight,pauli=q,coefficients=witness.x,particular_weight=base.bit_count(),nullity=len(a.kernel),syndrome_rank=len(h),states=states)


def zword(v,n): return 0,''.join('Z' if v>>i&1 else 'I' for i in range(n))


def high_nullity(n,r):
    # All columns have <=2 ones. Target all-ones, so optimum >=ceil(r/2), attained.
    pool=[(1<<i)|(1<<j) for i in range(r) for j in range(i+1,r)]
    cols=[1<<i for i in range(r)]+[pool[i%len(pool)] for i in range(n-r)]
    h=[sum(((c>>i)&1)<<j for j,c in enumerate(cols)) for i in range(r)]
    gs=[zword(v,n) for v in solve(h,[0]*r,n).kernel]; p=zword((1<<r)-1,n)
    out=z_optimize(p,gs,'A'*n,'A'); assert out['weight']==(r+1)//2
    return dict(n=n,generators=len(gs),**out)


def scale(n):
    # Repetition-code pairs, full-rank outside constraint, planted local Z on A.
    k=n//2; gs=[zword((1<<i)|(1<<(i+k)),n) for i in range(k)]
    coefficients=sum(1<<i for i in range(k) if i%3==0)
    q=zword(1,n); p=signed(q,gs,coefficients); s=locality(p,gs,'A'*k+'B'*k,'A')
    assert s.x==coefficients and s.kernel==() and signed(p,gs,s.x)==q
    # A target containing an uncancellable X on both halves is impossible on either site.
    nonlocal_p=(0,'X'+'I'*(k-1)+'X'+'I'*(k-1))
    bad=[locality(nonlocal_p,gs,'A'*k+'B'*k,a) for a in 'AB']
    assert all(t.x is None for t in bad)
    return dict(n=n,generators=k,rank=s.rank,nullity=len(s.kernel),naive_coset_size=1<<k,coefficients=s.x,dual_certificates=[a.contradiction for a in bad])


def rowkeys(rows): return {(r['boundary'],r['pauli'],r['site']):r for r in rows}


def random_fixtures():
    rng=random.Random(20261214)
    for _ in range(96):
        anc=[q for q in range(3) if rng.randrange(2)]
        ops=[(rng.choice(('H','S','D','X','Z')),rng.randrange(3)) for _ in range(3)]+[('CX',0,1),('send',2,'A'),('CX',2,0)]
        yield old.fixture('AAB',anc,ops,(rng.choice((0,2)),''.join(rng.choice('IXYZ') for _ in range(3))))


def study():
    fixtures={}
    for name,f in old.FIX.items():
        p,rows=candidates(f,Q(1,4)); op,orr=old.candidates(f,Q(1,4))
        assert p==op and rowkeys(rows)==rowkeys(orr)
        best=min(rows,key=lambda r:(r['score'],r['boundary'],r['pauli'],r['site']))
        fixtures[name]=dict(candidate_count=len(rows),best_score=str(best['score']),best_boundary=best['boundary'],pareto_count=len(old.frontier(rows)))
    # Omitting the Hermiticity equation produces a false positive on A.
    p=(0,'XZ'); gs=[(0,'ZZ')]; loc='AB'; rows,rhs=equations(p,gs,loc,'A',False)
    loose=solve(rows,rhs,1); strict=locality(p,gs,loc,'A')
    assert loose.x==1 and signed(p,gs,loose.x)==(3,'YI') and strict.x is None
    return dict(fixtures=fixtures,phase_control=dict(unsigned_coefficients=loose.x,imaginary_pauli=signed(p,gs,loose.x),dual_certificate=strict.contradiction),
                locality_scale=[scale(n) for n in (32,64,128,256)],syndrome_scale=[high_nullity(n,r) for n,r in ((32,6),(128,8),(256,12))],qpu_seconds=0)


class Tests(unittest.TestCase):
    def test_linear_exhaustive(self):
        rng=random.Random(73)
        for m in range(7):
            for _ in range(100):
                rows=[rng.randrange(1<<m) for _ in range(rng.randrange(10))]; rhs=[rng.randrange(2) for _ in rows]
                s=solve(rows,rhs,m); assert certifies(rows,rhs,m,s)
                self.assertEqual(set(affine_words(s)),{x for x in range(1<<m) if all(parity(x&r)==b for r,b in zip(rows,rhs))})
    def test_parent_fixed(self):
        for f in old.FIX.values():
            for e in (Q(1,4),Q(1)):
                p,r=candidates(f,e); op,orr=old.candidates(f,e)
                self.assertEqual(p,op); self.assertEqual(rowkeys(r),rowkeys(orr)); self.assertEqual(set(rowkeys(r)),old.oracle(f,e))
    def test_parent_random(self):
        for f in random_fixtures():
            for e in (Q(1,4),Q(1)):
                p,r=candidates(f,e); op,orr=old.candidates(f,e)
                self.assertEqual(p,op); self.assertEqual(rowkeys(r),rowkeys(orr)); self.assertEqual(set(rowkeys(r)),old.oracle(f,e))
                self.assertTrue(all(q['p']==old.probability_oracle(f,e) for q in r))
    def test_phase(self):
        r=study(); self.assertEqual(r['phase_control']['imaginary_pauli'],(3,'YI'))
    def test_z_dp(self):
        rng=random.Random(11)
        for n in range(1,10):
            for _ in range(30):
                h=[rng.randrange(1<<n) for _ in range(rng.randrange(n+1))]
                gs=[zword(x,n) for x in solve(h,[0]*len(h),n).kernel]; p=zword(rng.randrange(1<<n),n)
                loc=''.join(rng.choice('AB') for _ in range(n))
                for site in 'AB':
                    reps=[old.mul(p,s) for s in old.group(gs,n)]; ws=[q[1].count('Z') for q in reps if all(c=='I' or a==site for c,a in zip(q[1],loc))]
                    got=z_optimize(p,gs,loc,site)
                    self.assertEqual(None if got is None else got['weight'],min(ws) if ws else None)
    def test_cap(self):
        f=old.fixture('AAAA',[0,1,2,3],[],(0,'IIII'))
        with self.assertRaisesRegex(ValueError,'EXACT_FRONTIER_NULLITY_CAP'): candidates(f,Q(1,4),cap=2)
        with self.assertRaisesRegex(ValueError,'POSITIVE_Z_ONLY'): z_optimize((2,'Z'),[],'A','A')
        with self.assertRaisesRegex(ValueError,'SYNDROME_RANK_CAP'): z_optimize((0,'ZZ'),[],'AA','A',rank_cap=1)
    def test_receipt(self):
        self.assertEqual(json.loads(json.dumps(study())),json.loads(Path(__file__).with_name('receipt.json').read_text()))


if __name__=='__main__':
    if '--write' in sys.argv: Path(__file__).with_name('receipt.json').write_text(json.dumps(study(),indent=2,sort_keys=True)+'\n')
    else: unittest.main()
