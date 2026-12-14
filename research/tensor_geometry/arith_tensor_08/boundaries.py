"""Countercertificates and private-record regressions, exact over Q[i]."""
from itertools import combinations, product
from channels import (Q, eye, mat, mul, total, adj, tr, ev, psd, margin, scale, sub,
                      kron, diagonal, reference, graph, sg)
from compiler08 import finite


def projector(x):
    return mul(x,adj(x))


def pair_obstruction():
    """A square stochastic matrix with classical TV coefficient 2/3 but
    a reference-assisted measurement difference of at least 4/5.
    The distinguishing effect is used in a norm proof only.
    """
    pairs = list(combinations(range(4),2))
    P = [[Q(int(i in pair),3) for pair in pairs] for i in [0,1,2,3,0,1]]
    assert sg.coefficient(P,'pair') == Q(2,3)
    assert sg.coefficient(P,'reset') == 1
    n = 6
    def block(E,i):
        return kron(E,diagonal([int(i == k) for k in range(n)]))
    plus,minus = [mat([['1/2',s],[s,'1/2']]) for s in ('1/2','-1/2')]
    zero,one = diagonal([1,0]),diagonal([0,1])
    labels = [plus,minus,zero,one]
    x,y = [scale(Q(1,2),total(block(labels[i],i) for i in idx)) for idx in [(0,1),(2,3)]]
    assert all(psd(z) and reference(z,2) == eye(2,Q(1,2)) for z in (x,y))
    # Labels in the two inputs have disjoint support.
    images = [total(block(scale(P[i][j]/2,labels[i]),j)
                    for i in idx for j in range(n)) for idx in [(0,1),(2,3)]]
    assert all(reference(z,2) == eye(2,Q(1,2)) and psd(z) for z in images)
    def test(pair):
        i,j = pair
        if j < 2:
            return eye(2)
        if i >= 2:
            return eye(2,0)
        a,b = (-1)**i*Q(3,5), -(-1)**j*Q(4,5)
        return mat([[(1+b)/2,a/2],[a/2,(1-b)/2]])
    H = total(block(test(p),j) for j,p in enumerate(pairs))
    assert psd(H) and margin(eye(12),H)
    gap = ev(H,sub(*images))
    assert gap == Q(4,5)
    return dict(stochastic=P,inputs=[x,y],outputs=images,effect=H,excess=gap-Q(2,3),
                pair=Q(2,3),joint_lower=gap)


def observation():
    # The menus differ in the classical information supplied before the decision.
    p = dict(reference=1,input=eye(2,Q(1,2)),start='s',nodes=dict(
        s=dict(A=2,B=1,stop={},actions={}),
        t=dict(A=2,B=1,actions={},stop=dict(A=diagonal([1,0]),B=diagonal([0,1])))))
    rows = [diagonal([1,0]),diagonal([0,1])]
    results = {}
    for k,children in [('sealed',[['t',rows]]),('observed',[['t',[x]] for x in rows])]:
        p['nodes']['s']['actions']['sample'] = dict(kind='A',charge=eye(2,0),branches=children)
        _,program = finite(p,1,8)
        value = graph.execute(p,program)['score']
        results[k] = dict(pin=graph.digest(p),program=program,value=value)
        if k == 'sealed':
            try:
                graph.execute(p,[['t','A',[]],['t','B',[]],['s','sample',[0,1]]])
            except (AssertionError,ValueError):
                pass
            else:
                raise AssertionError('hidden index was observable')
    assert results['sealed']['value'] == Q(1,2) and results['observed']['value'] == 1
    return results


def nonflat():
    """Three-label source, Walsh rows, paid unequal lengths and two private filters."""
    t = [Q(2,3),Q(2,3),Q(1,3)]
    sigma = diagonal([v*v for v in t])
    target = mat([[t[i]*int(i==j)] for i,j in product(range(3),repeat=2)])
    assert tr(sigma) == tr(projector(target)) == 1
    # Each vector has implicit common factor 1/sqrt(3).
    def row(mask,h):
        return mat([[int((i+mask)%3 == j)*v*(-1)**((i & h).bit_count())/2]
                    for i,v in enumerate(t) for j in range(3)])
    def density(v):
        return scale(Q(1,3),projector(v))
    raw = [[row(i,h) for h in range(4)] for i in range(3)]
    assert total(density(v) for group in raw for v in group) == kron(sigma,eye(3,Q(1,3)))
    words = ['00','01','100','101','110','111']
    coeffs = [[Q(3,5),Q(4,5),1],[Q(4,5),Q(3,5),0]]
    states,records = [],[]
    for c,w in enumerate(words):
        mask,h = divmod(c,2)
        bob = []
        for j,coeff in enumerate(coeffs):
            W = mat([[int((i+mask)%3 == l)*coeff[i]*(-1)**((i & (2*h)).bit_count())
                      for l in range(3)] for i in range(3)])
            bob.append(mul(adj(W),W))
            T = scale(Q(1,3),projector(W))
            K = kron(eye(3),W)
            Y = total(density(mul(K,v)) for v in raw[mask][2*h:2*h+2])
            D = kron(sigma,T)
            assert psd(Y) and margin(D,Y)
            reward = ev(projector(target),Y)
            budget = ev(projector(target),D)
            assert 0 <= reward <= budget <= max(t)**4*tr(T)
            states.append(Y)
            records.append(dict(word=w,hidden=j,output=tr(Y),f=reward,budget=budget,mass=tr(T)))
        assert total(bob) == eye(3)
    assert reference(total(states),3) == sigma
    tapes = []
    for bits in product('01',repeat=3):
        rows = [r for r in records if ''.join(bits).startswith(r['word'])]
        bill = sum(r['budget'] for r in rows)
        assert sum(r['mass'] for r in rows) == 1 and bill <= max(t)**4
        tapes.append([sum(r['f'] for r in rows), bill])
    actual = sum(r['f']/2**len(r['word']) for r in records)
    assert actual == sum(x for x,_ in tapes)/8
    # Empty transcript and a pure Bob output at a maximizing label attain the cap.
    tight = ev(projector(target),kron(sigma,diagonal([1,0,0])))
    assert tight == max(t)**4 == Q(16,81) > Q(1,9)
    return dict(source=sigma,amplitudes=t,cap=tight,flat=Q(1,9),weighted=actual,
                table=records,tapes=tapes,original_counterexample=postselection())


def postselection():
    # Preserve the two complementary rows of the AT-07 old-seed obstruction.
    s = [Q(1,200),Q(3,10),Q(1,5)]
    initial = s[0]/6
    ratios = [1,1,Q(1,100)]
    good = min(a*b/12 for a,b in zip(s,ratios))
    selected = initial*ratios[-1]
    other = initial-selected
    assert good == Q(1,6000) and selected == Q(1,120000) < good/3 == Q(1,18000)
    assert selected >= good*min(ratios)/sum(ratios) and selected+other == initial
    return dict(selected=selected,other=other,stale=good/3,conditional=good/201)
