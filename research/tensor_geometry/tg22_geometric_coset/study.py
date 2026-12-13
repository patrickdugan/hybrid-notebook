"""Exact signed-Pauli cost decoder by bounded-width factor elimination."""
from itertools import combinations
from fractions import Fraction
from pathlib import Path
import json, random, sys, unittest

ABC = 'IXZY'  # index = x + 2*z
DIST = {('A','B'):3, ('A','C'):4, ('B','C'):5}
MUL = {'XY':1,'YZ':1,'ZX':1,'YX':3,'ZY':3,'XZ':3}


def mul(p,q):
    phase=p[0]+q[0]; word=[]
    for a,b in zip(p[1],q[1],strict=True):
        phase+=MUL.get(a+b,0); word.append(ABC[ABC.index(a)^ABC.index(b)])
    return phase%4,''.join(word)


def representative(p,gs,x):
    for i,g in enumerate(gs):
        if x>>i&1: p=mul(p,g)
    return p


def distance(a,b): return 0 if a==b else DIST[tuple(sorted((a,b)))]


def physical(p,site,sites):
    n=len(p[1]); k=n-p[1].count('I'); b=p[1].count('X')+2*p[1].count('Y'); neg=p[0]//2
    assert p[0] in (0,2)
    if not k and not neg: return (0,)*5
    if not k: w,d,flag=1,5,5
    else: w=2*b+2*k-1+2*neg; d=w+4*(k-1)+6; flag=7
    ds=[distance(site,s) for s in sites]; d+=max(ds)
    return w,n*d+flag,d,0,sum(ds)


def score(vec,prices): return sum(a*b for a,b in zip(vec,prices,strict=True))


def label(p):
    return (p[0]+p[1].count('Y'))%4, tuple(ABC.index(c) for c in p[1])


def zx(a,b): return sum(bool(u&2) and bool(v&1) for u,v in zip(a,b,strict=True))%2


def validate(p,gs,loc,site,sites,prices):
    n=len(loc); assert n>0 and site in sites and set(loc)<=set(sites)
    assert len(prices)==5 and all(type(v)==int and v>=0 for v in prices)
    assert all(q[0] in (0,2) and len(q[1])==n and set(q[1])<=set(ABC) for q in (p,*gs))
    # The stabilizer basis must be independent and commute. Independent labels exclude -I.
    ls=[label(g)[1] for g in gs]; basis={}
    for i,a in enumerate(ls):
        assert all(zx(a,b)==zx(b,a) for b in ls[:i])
        v=sum(c<<(2*j) for j,c in enumerate(a))
        while v and v.bit_length() in basis: v^=basis[v.bit_length()]
        assert v; basis[v.bit_length()]=v


def factors(p,gs,loc,site,prices):
    """Each factor emits (canonical phase contribution, nonempty flag, additive cost)."""
    n=len(loc); w,vol,lat,_,_=prices; d=n*vol+lat
    rp,pp=label(p); gl=[label(g) for g in gs]; specs=[]
    specs.append(((),lambda x:(rp,0,0)))
    for j,(r,a) in enumerate(gl):
        phase=(r+2*zx(pp,a))%4
        if phase: specs.append(((j,),lambda x,t=phase:(t*(x&1)%4,0,0)))
        for i,(_,b) in enumerate(gl[:j]):
            if zx(b,a): specs.append(((i,j),lambda x:(2 if x==3 else 0,0,0)))
    for i,s in enumerate(loc):
        scope=tuple(j for j,(_,a) in enumerate(gl) if a[i]); vals=tuple(gl[j][1][i] for j in scope)
        def local(x,base=pp[i],vals=vals,allowed=s==site):
            a=base
            for j,v in enumerate(vals):
                if x>>j&1: a^=v
            if a and not allowed: return None
            k=int(a!=0); b=int(a==1)+2*int(a==3)
            return (-int(a==3))%4,k,w*(2*b+2*k)+d*(2*b+6*k)
        specs.append((scope,local))
    return specs


def ordering(k,scopes,cap):
    adj={i:set() for i in range(k)}
    for s in scopes:
        if len(s)>cap+1: raise ValueError('INDUCED_WIDTH_CAP')
        for i,j in combinations(s,2): adj[i].add(j); adj[j].add(i)
    order=[]; width=0
    while adj:
        v=min(adj,key=lambda u:(len(adj[u]),u)); near=adj[v]; width=max(width,len(near))
        if width>cap: raise ValueError('INDUCED_WIDTH_CAP')
        for i in near: adj[i].remove(v); adj[i].update(near-{i})
        del adj[v]; order.append(v)
    return order,width


def keep(out,key,candidate):
    if key not in out or candidate<out[key]: out[key]=candidate


def combine(a,b):
    out={}
    for (p,k),(c,x) in a.items():
        for (q,l),(d,y) in b.items():
            assert not x&y
            keep(out,((p+q)%4,k|l),(c+d,x|y))
    return out


def eliminate(specs,order):
    tables=[]; peak=0; assignments=0
    for scope,fun in specs:
        rows=[]
        for x in range(1<<len(scope)):
            value=fun(x); rows.append({} if value is None else {value[:2]:(value[2],0)})
        tables.append((scope,rows))
    for v in order:
        bucket=[(s,t) for s,t in tables if v in s]; tables=[(s,t) for s,t in tables if v not in s]
        scope=tuple(sorted({v}|{j for s,_ in bucket for j in s})); index={j:i for i,j in enumerate(scope)}
        pos=index[v]; rest=scope[:pos]+scope[pos+1:]; rows=[{} for _ in range(1<<len(rest))]
        maps=[([index[j] for j in s],t) for s,t in bucket]
        for a in range(1<<len(scope)):
            assignments+=1; state={(0,0):(0,0)}
            for ids,t in maps:
                idx=sum(((a>>i)&1)<<j for j,i in enumerate(ids)); state=combine(state,t[idx])
                if not state: break
            rid=(a&((1<<pos)-1))|((a>>(pos+1))<<pos)
            for key,(c,x) in state.items(): keep(rows[rid],key,(c,x|(((a>>pos)&1)<<v)))
        peak=max(peak,sum(map(len,rows))); tables.append((rest,rows))
    state={(0,0):(0,0)}
    for s,t in tables:
        assert not s; state=combine(state,t[0])
    return state,peak,assignments


def optimize(p,gs,loc,site,sites=None,prices=(1,1,1,0,1),cap=16):
    """Exact fixed-site minimum for a supplied nonnegative scalar price."""
    sites=tuple(sorted(set(loc))) if sites is None else tuple(sites)
    validate(p,gs,loc,site,sites,prices)
    specs=factors(p,gs,loc,site,prices); order,width=ordering(len(gs),[s for s,_ in specs],cap)
    table,peak,assignments=eliminate(specs,order)
    w,vol,lat,_,cl=prices; d=len(loc)*vol+lat; ds=[distance(site,s) for s in sites]; notice=max(ds); comm=cl*sum(ds)
    opts=[]
    for (phase,nonempty),(cost,x) in table.items():
        if phase%2: continue
        neg=phase//2
        offset=(w*(-1+2*neg)+d*(1+2*neg+notice)+7*vol+comm if nonempty else
                w+d*(5+notice)+5*vol+comm if neg else 0)
        q=representative(p,gs,x); assert q[0]==phase and bool(set(q[1])-{'I'})==bool(nonempty)
        assert all(c=='I' or a==site for c,a in zip(q[1],loc,strict=True))
        vec=physical(q,site,sites); assert score(vec,prices)==cost+offset
        opts.append((cost+offset,x,q,vec))
    if not opts: return None
    cost,x,q,vec=min(opts)
    return dict(cost=cost,coefficients=x,pauli=q,ledger=vec,width=width,peak_entries=peak,assignments=assignments,order=order)


def brute(p,gs,loc,site,sites,prices):
    opts=[]
    for x in range(1<<len(gs)):
        q=representative(p,gs,x)
        if q[0]%2 or any(c!='I' and a!=site for c,a in zip(q[1],loc)): continue
        opts.append((score(physical(q,site,sites),prices),x,q))
    return min(opts) if opts else None


def graph_code(n,edges,missing=()):
    gs=[]
    for i in range(n):
        if i in missing: continue
        a=['I']*n; a[i]='X'
        for u,v in edges:
            if i==u: a[v]='Z'
            if i==v: a[u]='Z'
        gs.append((2*(i%3==0),''.join(a)))
    return gs


def scale(n):
    mid=n//2; gs=graph_code(n,[(i,i+1) for i in range(n-1)],(mid,))
    q=(0,'I'*mid+'Z'+'I'*(n-mid-1)); p=representative(q,gs,sum(1<<i for i in range(len(gs)) if i%3!=1))
    loc='A'*n; r=optimize(p,gs,loc,'A'); assert r['cost']==7*n+15 and r['pauli']==q
    # No identity in coset: nonempty generator selections have a nonzero X label.
    return dict(n=n,generators=len(gs),input_weight=n-p[1].count('I'),input_cost=score(physical(p,'A',('A',)),(1,1,1,0,1)),**{k:v for k,v in r.items() if k not in ('order','pauli','coefficients')},optimum_weight=1)


def many_logicals(n=256):
    missing=tuple(range(1,n-1,3)); gs=graph_code(n,[(i,i+1) for i in range(n-1)],missing)
    q=(0,''.join('Z' if i in missing else 'I' for i in range(n)))
    p=representative(q,gs,sum(1<<i for i in range(len(gs)) if i%3!=1)); loc='A'*n
    r=optimize(p,gs,loc,'A'); k=len(missing)
    # Disjoint triples centered on missing generators: each needs a Z or an X/Y neighbor.
    assert r['pauli']==q and r['cost']==2*k-1+(n+1)*(6*k+1)+7
    return dict(n=n,generators=len(gs),logical_wires=k,input_weight=n-p[1].count('I'),
                input_cost=score(physical(p,'A',('A',)),(1,1,1,0,1)),
                **{a:v for a,v in r.items() if a not in ('order','pauli','coefficients')},optimum_weight=k)


def basis_control(n=32):
    gs=graph_code(n,[(i,i+1) for i in range(n-1)],(n//2,)); p=(0,'I'*(n//2)+'Z'+'I'*(n-n//2-1))
    # Invertible change of generator basis leaves the signed group unchanged.
    dense=[gs[0]]+[mul(gs[0],g) for g in gs[1:]]
    r=optimize(p,gs,'A'*n,'A'); blocker=None
    try: optimize(p,dense,'A'*n,'A',cap=16)
    except ValueError as exc: blocker=str(exc)
    assert blocker=='INDUCED_WIDTH_CAP'
    return dict(n=n,sparse_width=r['width'],dense_clique_lower_bound=len(gs)-1,blocker=blocker)


def study():
    return {'scale':[scale(n) for n in (32,128,256)],'many_logicals':many_logicals(),
            'basis_control':basis_control(),
            'phase_obstruction':optimize((0,'XZ'),[(0,'ZZ')],'AB','A'),'qpu_seconds':0}


def parent_check(path):
    sys.path.insert(0,str(Path(path).resolve())); import study as prev
    import parent as old
    count=0
    for f in list(old.FIX.values())+list(prev.random_fixtures()):
        sites,loc,pre,gs,pulled=prev.itinerary(f); n=len(loc[0]); eps=Fraction(1,4)
        prob=prev.probability(pulled[0],gs[0],eps); prices=(1,1,1,0,1); opt=[]
        _,reference=old.candidates(f,eps)
        for j,(p,g,ls) in enumerate(zip(pulled,gs,loc)):
            for site in sites:
                r=optimize(p,g,ls,site,sites,prices)
                subset=[x for x in reference if x['boundary']==j and x['site']==site]
                assert (r is None)==(not subset)
                if r is None: continue
                assert tuple(r['ledger'])==old.gadget(r['pauli'],site,sites,n)
                fail=old.add(pre[j],r['ledger']); tail=tuple(a-b for a,b in zip(pre[-1],pre[j]))
                val=score(tuple(Fraction(a)/prob+b for a,b in zip(fail,tail)),prices)
                assert val==min(x['score'] for x in subset); opt.append(val)
        assert min(opt)==min(x['score'] for x in reference); count+=1
    print('Parent physical ledger: %d circuit optima matched'%count)


class Tests(unittest.TestCase):
    def test_random(self):
        rng=random.Random(20261214)
        for n in range(1,9):
            for _ in range(50):
                gs=graph_code(n,[(i,j) for i,j in combinations(range(n),2) if rng.randrange(4)==0],tuple(i for i in range(n) if rng.randrange(3)==0))
                p=(rng.choice((0,2)),''.join(rng.choice(ABC) for _ in range(n))); loc=''.join(rng.choice('AB') for _ in range(n))
                for site in 'AB':
                    prices=tuple(rng.randrange(4) for _ in range(5)); r=optimize(p,gs,loc,site,'AB',prices); b=brute(p,gs,loc,site,'AB',prices)
                    self.assertEqual(None if r is None else (r['cost'],r['coefficients'],r['pauli']),b)
    def test_phase(self):
        self.assertIsNone(optimize((0,'XZ'),[(0,'ZZ')],'AB','A'))
        for p in [(0,'Y'),(2,'Y'),(2,'I'),(0,'I')]:
            r=optimize(p,[],'A','A'); self.assertEqual(r['pauli'],p)
        # Signed identity is distinct: negative stabilizer gives positive identity via multiplication.
        self.assertEqual(optimize((2,'Z'),[(2,'Z')],'A','A')['cost'],0)
        self.assertEqual(optimize((2,'ZI'),[(2,'ZZ')],'AA','A')['pauli'],(0,'IZ'))
        self.assertEqual(optimize((0,'XI'),[(0,'XZ')],'AA','A')['pauli'],(0,'IZ'))
    def test_width_cap(self):
        gs=graph_code(8,list(combinations(range(8),2)))
        with self.assertRaisesRegex(ValueError,'INDUCED_WIDTH_CAP'): optimize((0,'Z'*8),gs,'A'*8,'A',cap=2)
    def test_scale(self):
        self.assertEqual([scale(n)['width'] for n in (32,128,256)],[2,2,2])
    def test_many_logicals_and_basis(self):
        self.assertEqual(many_logicals()['optimum_weight'],85)
        self.assertEqual(basis_control()['dense_clique_lower_bound'],30)
    def test_receipt(self):
        self.assertEqual(json.loads(json.dumps(study())),json.loads(Path(__file__).with_name('receipt.json').read_text()))


if __name__=='__main__':
    if '--write' in sys.argv: Path(__file__).with_name('receipt.json').write_text(json.dumps(study(),indent=2,sort_keys=True)+'\n')
    elif '--parent-check' in sys.argv: parent_check(sys.argv[sys.argv.index('--parent-check')+1])
    else: unittest.main()
