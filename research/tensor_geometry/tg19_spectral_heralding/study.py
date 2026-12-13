"""TGB-19: exact rational CPU witnesses for spectral heralding bounds."""
from fractions import Fraction as F
from itertools import product
from pathlib import Path
import json
import sys
import unittest

PARENT = '003d70de267eef8955b6d997bc9a3f7475b57963'
EDGES = ((0, 1, 3), (0, 2, 4), (1, 2, 5))


def validate(t, b):
    if not 0 < t <= 1 or not 0 <= b <= F(1, 2):
        raise ValueError('need 0<t<=1 and 0<=b<=1/2')


def optimal_alpha(t, b):
    """t=epsilon^2; b=smaller Schmidt probability of consumed pure link."""
    validate(t, b)
    return min(F(1), b * (1 + t) / t)


def bell_scales(t, b):
    validate(t, b)
    # Two phase outcomes per shift; each has weight c/2.
    return (min(1-b, b/t), min(b, (1-b)/t))


def bell_branches(t, b):
    """Simulate basis paths of Bell measurement, correction and Bob filter.

    A nonzero path is (outcome, output index, sign, squared amplitude).
    Each fixed input column and outcome has exactly one initial link index.
    Verify signs explicitly; positive square roots are uniquely determined
    by their exact squares. Rejected maps are diagonal too.
    """
    c = bell_scales(t, b)
    rows = {}
    for col, j, phase in product(range(2), repeat=3):
        shift = j ^ col  # CX from input to Alice's link half
        sign = (-1)**(col*phase)  # H on input, projected onto phase
        out = j ^ shift  # X correction
        sign *= (-1)**(out*phase)  # Z correction
        raw = (b if j else 1-b)/2
        good = c[shift] * (t if col else 1)/2
        if not 0 <= good <= raw:
            raise AssertionError('filter is not a contraction')
        key = (phase, shift, col)
        if key in rows:
            raise AssertionError('unexpected path collision')
        rows[key] = (out, sign, raw, good, raw-good)
    return rows


def tail_witness(t, delta):
    """Unnormalized smaller target Schmidt weight before multiplying alpha."""
    return min(delta, t*(1-delta))


def ghz_paths(t, prefix):
    """A has input, B/C have fresh |0>. CNOT fanout with filter at A.

    prefix counts leaves sent before the herald. Store (basis index, squared
    amplitude, charged qubit-distance). All branch signs are positive.
    Success is the linear isometry/filter, failure has only column 1.
    """
    if not 0 < t <= 1 or prefix not in (0,1,2):
        raise ValueError('bad GHZ contract')
    rows = {}
    for col in range(2):
        state, cost = col << 2, 0
        for _, leaf, length in EDGES[:prefix]:
            state ^= col << (2-leaf)
            cost += length
        rows[col, False] = (state, (1-t) if col else F(0), cost)
        for _, leaf, length in EDGES[prefix:2]:
            state ^= col << (2-leaf)
            cost += length
        rows[col, True] = (state, t if col else F(1), cost)
    return rows


def per_delivery(t, delta, prefix):
    rows = ghz_paths(t, prefix)
    weights = (delta, 1-delta)
    p = sum(weights[i]*rows[i, True][1] for i in range(2))
    mean = sum(weights[i]*rows[i, ok][1]*rows[i, ok][2]
               for i, ok in product(range(2), (False, True)))
    return p, mean, mean/p


def connected(mask):
    seen = {0}
    for _ in range(3):
        for k, (i,j,_) in enumerate(EDGES):
            if mask & (1<<k) and (i in seen or j in seen):
                seen.update((i,j))
    return len(seen) == 3


def matrix_rank(rows):
    a = [list(map(F, r)) for r in rows]
    rank = 0
    for j in range(len(a[0])):
        pivot = next((k for k in range(rank,len(a)) if a[k][j]),None)
        if pivot is None:
            continue
        a[rank], a[pivot] = a[pivot], a[rank]
        x = a[rank][j]
        a[rank] = [v/x for v in a[rank]]
        for k in range(rank+1,len(a)):
            x = a[k][j]
            a[k] = [v-x*w for v,w in zip(a[k],a[rank])]
        rank += 1
    return rank


def ghz_cut_rank(epsilon, site):
    # Compress the local pair (input reference, output A) to its diagonal span.
    rows = [[F(0)]*4 for _ in range(2)]
    rest = [k for k in range(3) if k != site]
    for bits in product(range(2), repeat=3):
        rows[bits[site]][2*bits[rest[0]]+bits[rest[1]]] = (
            F(1) if bits == (0,0,0) else epsilon if bits == (1,1,1) else F(0))
    return matrix_rank(rows)


def receipt():
    t = F(1,16)
    links = []
    for b in (F(0),F(1,256),F(1,64),F(1,17),F(1,2)):
        alpha = optimal_alpha(t,b)
        p = alpha*t
        links.append(dict(b=str(b), alpha=str(alpha), worst_p=str(p),
                          trials=str(1/p) if p else 'infinite',
                          consumed_link_flight3=str(3/p) if p else 'infinite'))
    return dict(parent=PARENT, scope='exact rational CPU; synthetic flight costs',
                qpu_seconds=0, epsilon_squared=str(t), link_cases=links,
                direct_filter_first_flight3='3',
                triangle=dict(edges=EDGES, euclidean_price=6,
                              min_connected_cost=min(sum(d for k,(_,_,d) in enumerate(EDGES)
                                                         if m & (1<<k)) for m in range(8) if connected(m)),
                              cut_ranks=[ghz_cut_rank(F(1,4),i) for i in range(3)],
                              prefix_cases=[dict(prefix=k,p=str(per_delivery(t,F(0),k)[0]),
                                                 mean=str(per_delivery(t,F(0),k)[1]),
                                                 per_delivery=str(per_delivery(t,F(0),k)[2]))
                                            for k in range(3)]))


def encode():
    return json.dumps(receipt(),sort_keys=True,indent=2)+'\n'


class Tests(unittest.TestCase):
    def test_bell_exact_and_complete(self):
        for den in range(1,25):
            for num in range(1,den+1):
                t=F(num,den)
                for j in range(17):
                    b=F(j,32)
                    rows=bell_branches(t,b)
                    scales=bell_scales(t,b)
                    self.assertEqual(sum(scales),optimal_alpha(t,b))
                    for col in range(2):
                        terms=[v for k,v in rows.items() if k[2]==col]
                        self.assertEqual(len(terms),4)
                        self.assertTrue(all(v[0]==col and v[1]==1 for v in terms))
                        self.assertEqual(sum(v[2] for v in terms),1)
                        self.assertEqual(sum(v[3]+v[4] for v in terms),1)
                        self.assertEqual(sum(v[3] for v in terms),optimal_alpha(t,b)*(t if col else 1))
                        for (phase,shift,k),v in rows.items():
                            if k==col:
                                self.assertEqual(v[3],scales[shift]*(t if col else 1)/2)

    def test_tail_bound_and_balancing(self):
        for den in range(1,25):
            for num in range(1,den+1):
                t=F(num,den)
                peak=t/(1+t)
                self.assertEqual(tail_witness(t,peak),peak)
                for k in range(65):
                    delta=F(k,64)
                    self.assertLessEqual(tail_witness(t,delta),peak)
                for j in range(17):
                    b=F(j,32)
                    a=optimal_alpha(t,b)
                    self.assertLessEqual(a*peak,b)
                    if a<1:
                        self.assertEqual(a*peak,b)

    def test_teleportation_and_filter_limits(self):
        for j in range(17):
            b=F(j,32)
            self.assertEqual(optimal_alpha(F(1),b),2*b)
        for k in range(1,33):
            t=F(1,k)
            self.assertEqual(optimal_alpha(t,F(1,2)),1)
            self.assertEqual(optimal_alpha(t,F(0)),0)
            self.assertEqual(optimal_alpha(t,t/(1+t)),1)

    def test_graph_and_fractional_price(self):
        feasible=[]
        for mask in range(8):
            cut_counts=[sum(bool(mask&(1<<k)) and site in (i,j)
                            for k,(i,j,_) in enumerate(EDGES)) for site in range(3)]
            self.assertEqual(connected(mask),all(cut_counts))
            if connected(mask):
                feasible.append(sum(d for k,(_,_,d) in enumerate(EDGES) if mask&(1<<k)))
        self.assertEqual(min(feasible),7)
        self.assertEqual(sum(F(d,2) for _,_,d in EDGES),6)

    def test_cut_ranks(self):
        for i in range(3):
            self.assertEqual(ghz_cut_rank(F(0),i),1)
            for k in range(1,65):
                self.assertEqual(ghz_cut_rank(F(1,k),i),2)

    def test_ghz_maps_and_prefix_law(self):
        for k in range(1,33):
            t=F(1,k)
            for prefix in range(3):
                rows=ghz_paths(t,prefix)
                a=sum(d for _,_,d in EDGES[:prefix])
                for col in range(2):
                    self.assertEqual(rows[col,True],(7*col,t if col else 1,7))
                    self.assertEqual(rows[col,False][1]+rows[col,True][1],1)
                    self.assertEqual(rows[col,False][2],a)
                for j in range(17):
                    delta=F(j,16)
                    p,mean,total=per_delivery(t,delta,prefix)
                    self.assertEqual(p,delta+(1-delta)*t)
                    self.assertEqual(mean,a+(7-a)*p)
                    self.assertEqual(total,a/p+7-a)

    def test_finite_cap(self):
        # Independent enumeration of all attempt-success strings through cap 8.
        for p in (F(1,16),F(1,4),F(2,3),F(1)):
            for n in range(1,9):
                for a in (0,3,7):
                    cost=delivery=F(0)
                    for bits in product((0,1),repeat=n):
                        prob=p**sum(bits)*(1-p)**(n-sum(bits))
                        tries=bits.index(1)+1 if 1 in bits else n
                        cost+=prob*(a*tries+(7-a)*int(1 in bits))
                        delivery+=prob*int(1 in bits)
                    self.assertEqual(delivery,1-(1-p)**n)
                    self.assertEqual(cost,delivery*(a/p+7-a))

    def test_invalid(self):
        for t,b in ((F(0),F(1,4)),(F(2),F(1,4)),(F(1),F(3,4)),(F(1),F(-1))):
            with self.assertRaises(ValueError):
                optimal_alpha(t,b)
        with self.assertRaises(ValueError):
            ghz_paths(F(1),3)

    def test_receipt(self):
        self.assertEqual(Path(__file__).with_name('receipt.json').read_text(),encode())


if __name__=='__main__':
    if sys.argv[1:]==['--write']:
        Path(__file__).with_name('receipt.json').write_text(encode())
    else:
        unittest.main()
