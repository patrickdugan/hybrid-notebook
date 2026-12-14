"""Exact Choi maps of the prescribed AT-06 menu. The reference is never an operand."""
from pathlib import Path
import sys
from fractions import Fraction as Q
from math import lcm

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'arith_tensor_07'))
try:
    import cones
    import modulus
    import blind
    from cones import graph
    from exact import (rat, mat, eye, scale, sub, total, mul, adj, kron,
                       tr, psd, margin, reference, ev)
finally:
    sys.path.pop(0)

import supports as sg


def apply(ks, x):
    return total(mul(mul(k, x), adj(k)) for k in ks)


def local_rows(ks, ref):
    # Strip exactly I_ref, keeping all remote/local memory in the input space.
    local = []
    for k in ks:
        a, b = len(k)//ref, len(k[0])//ref
        row = tuple(r[:b] for r in k[:a])
        assert kron(eye(ref), row) == k
        local.append(row)
    return tuple(local)


def units(d):
    return tuple(mat([[int((i,j) == (a,b)) for j in range(d)] for i in range(d)])
                 for a in range(d) for b in range(d))


def choi(blocks, d):
    """Unnormalized, input-major. blocks[i*d+j] is the image of |i><j|."""
    n = len(blocks[0])
    assert len(blocks) == d*d
    return tuple(tuple(blocks[i*d+j][a][b] for j in range(d) for b in range(n))
                 for i in range(d) for a in range(n))


def minorize(J, d, H):
    """The proposed subdensity H need not have full rank."""
    assert len(J) == d*len(H) and reference(J, d) == eye(d)
    assert psd(H) and 0 < tr(H) <= 1 and margin(J, kron(eye(d), H))
    return 1-tr(H)


def diagonal(p):
    return mat([[x if i == j else 0 for j in range(len(p))] for i,x in enumerate(p)])


def stochastic_rows(ks):
    d = len(ks[0])
    J = choi(tuple(apply(ks, x) for x in units(d)), d)
    # Computational-basis transition probabilities alone do not suffice.
    probs = [r[i][0] for i,r in enumerate(J)]
    assert J == diagonal(probs)
    den = lcm(*(p.denominator for p in probs))
    return [[int(p*den) for p in probs[i*d:(i+1)*d]] for i in range(d)]


def support_reset(labels, d, moves, limit=20000):
    raw = [[labels.index(s),labels.index(t),stochastic_rows(ks)]
           for s in labels for _,t,ks in moves[s]]
    g = sg.model(len(labels),d,raw)
    roots = list(range(g.m))
    pair = sg.proof(g,roots,'pair',limit)
    check = sg.check(g,roots,'pair',pair)
    if check['status'] != 'CERTIFIED':
        raise sg.Limit('no uniform pair block')
    # Pair-to-reset avoids determinizing the full family graph.
    b = check['block']*max(1,(d-1).bit_length())
    k = 1-check['q']**b
    evidence = dict(pair=pair, coarse_block=b, coarse_kappa=k)
    try:
        cert = sg.proof(g,roots,'reset',limit)
        r = sg.check(g,roots,'reset',cert)
        assert r['status'] == 'CERTIFIED' and r['block'] <= b
        b, k = r['block'], r['kappa']
        evidence['reset'] = cert
        k = min(k,sg.exact(g, roots,'reset',b,limit))
    except sg.Limit:
        pass
    return b,k,evidence


def block_reset(labels, d, moves, b, H, budget):
    """Compose maps on matrix units, summing every hidden alternative at each step."""
    assert 1 <= sg.nat(b) and sg.nat(budget) and d <= 8
    error = Q(0)
    witnesses = []
    for root in labels:
        todo = [(root, (), units(d))]
        while todo:
            if budget <= 0:
                raise sg.Limit
            budget -= 1
            s,w,blocks = todo.pop()
            if len(w) == b:
                J = choi(blocks,d)
                h = H[root,w] if type(H) is dict else H
                k = minorize(J,d,mat(h))
                error = max(error,k)
                witnesses.append([root, w, graph.digest(J), k])
            else:
                if len(moves[s])+len(todo) > budget:
                    raise sg.Limit
                for a,t,ks in moves[s]:
                    todo.append((t,w+(a,),tuple(apply(ks,x) for x in blocks)))
    return b,error,witnesses


def blind_edge(moves, ref):
    """A visible state-independent coin is erasable here only for identical channels."""
    t = moves[0][0]
    output = None
    first = local_rows(moves[0][1],ref)
    if len(moves) == 1:
        return t,first
    d = len(first[0][0])
    all_rows = []
    for u,rows in moves:
        assert u == t
        ks = local_rows(rows,ref)
        all_rows.extend(ks)
        J = choi(tuple(apply(ks,x) for x in units(d)),d)
        p = tr(J)/d
        assert p > 0 and reference(J,d) == eye(d,p)
        channel = scale(1/p,J)
        assert output is None or output == channel
        output = channel
    return t,tuple(all_rows)


def phase_commutes(ks):
    # For a qubit generator with three distinct eigenvalues on matrix units.
    U = mat([[1,0],[0,['3/5','4/5']]])
    return all(apply(ks,apply([U],x)) == apply([U],apply(ks,x)) for x in units(2))


def classify(problem, levels, rules, delta, ceiling, budget=20000):
    """Each level contains a phase system, a mixing graph, or a single hybrid qubit."""
    nodes,_ = graph.parse(problem)
    assert set(nodes) == set(levels) and 0 < delta <= ceiling
    ref = problem['reference']
    labels = sorted(set(map(sg.nat,levels.values())))
    assert set(rules) == {str(j) for j in labels}
    layers = []
    paid = False
    for j in labels:
        group = sorted(s for s in nodes if levels[s] == j)
        rule = rules[str(j)]
        kind = rule['kind']
        assert kind in ('down','phase','support','choi','hybrid')
        phase = kind in ('phase','hybrid')
        if kind == 'hybrid':
            assert len(group) == 1
        moves = {s:[] for s in group}
        d = nodes[group[0]][0]//ref
        for s in group:
            n,_,menu = nodes[s]
            if kind != 'down':
                assert n == d*ref
            turn = False
            for a,(fee,children) in sorted(menu.items()):
                if fee != eye(n,0):
                    assert margin(fee,eye(n,delta)) and margin(eye(n,ceiling),fee)
                    paid = True
                    continue
                if all(levels[t] < j for t,_ in children):
                    continue
                assert all(t in group for t,_ in children) and kind != 'down'
                if phase:
                    assert d == 2
                    if all(t == s and all(modulus.balanced(k,ref) for k in ks)
                           for t,ks in children):
                        U = kron(eye(ref),mat([[1,0],[0,['3/5','4/5']]]))
                        turn |= len(children) == 1 and children[0][1] == (U,)
                        continue
                    assert kind == 'hybrid'
                t,ks = blind_edge(children,ref)
                if phase:
                    assert phase_commutes(ks)
                moves[s].append((a,t,ks))
            assert not phase or turn
        if kind == 'support':
            b,k,proof = support_reset(group,d,moves,budget)
        elif kind in ('choi','hybrid'):
            b,k,proof = block_reset(group,d,moves,rule['block'],rule['H'],budget)
        else:
            b,k,proof = 0,Q(0),[]
        layers.append(dict(level=j, vertices=group, phase=phase, block=b, kappa=k,
                           evidence=proof))
    return layers,paid
