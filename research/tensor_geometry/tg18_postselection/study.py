"""Exact synthetic TGB-18 pilot; Python 3.11+, standard library only."""
from fractions import Fraction as F
from itertools import product
from pathlib import Path
import json
import sys
import unittest


def bell_maps():
    """Return 2*K_ab as integer matrices, rows output B, columns input I.

    Bit order I,A,B. Each unnormalized H contributes a missing 1/sqrt(2).
    Start with A=B=0 and retain both independent input columns.
    """
    out = [[[0, 0], [0, 0]] for _ in range(4)]
    for col in range(2):
        for a, b in product(range(2), repeat=2):
            # H_A, CX_AB, CX_IA, H_I; measure I=a, A=b.
            # The original Bell index is b xor col.
            out[2*a+b][b ^ col][col] += (-1)**(a*col)
    return out


# Bit indices here use B=0, A=1, I=2. H omits 1/sqrt(2).
A = (('H',0,1),('CX',1,0),('CX',2,1),('H',0,2))


def run(v, gates):
    for kind,c,t in gates:
        w = [0]*8
        for i,x in enumerate(v):
            if kind == 'CX':
                w[i ^ ((1<<t) if i & (1<<c) else 0)] += x
            else:
                w[i & ~(1<<t)] += x
                w[i | (1<<t)] += -x if i & (1<<t) else x
        v=w
    return v


def reflect_zero(v, mask):
    return [-x if i & mask == 0 else x for i,x in enumerate(v)]


def amplified_columns():
    """-A R_in A^dagger R_good A; 3 applications of A carry scale 1/8."""
    cols=[]
    for col in range(2):
        v=run([int(i==4*col) for i in range(8)],A)
        v=reflect_zero(v,6)  # I,A = 00
        v=run(v,A[::-1])
        v=reflect_zero(v,3)  # A,B = 00; no reflection of input I
        cols.append([-x for x in run(v,A)])
    return cols


def coherent_schedule():
    # All three input/output interfaces as in the baseline. B makes 3 flights.
    # R_good and R_in are declared native two-wire phase gates at 3 ticks.
    events=[('layout',0,1),('initAB',1,3),('H_A',3,4),('CX_AB',4,7),
            ('sendB',7,10),('CX_IA',7,10),('H_I',10,11),('R_good',11,14),
            ('returnB',14,17),('H_I',14,15),('CX_IA',15,18),('CX_AB',18,21),
            ('H_A',21,22),('R_in',22,25),('H_A',25,26),('CX_AB',26,29),
            ('sendB',29,32),('CX_IA',29,32),('H_I',32,33),('measureIA',33,35),
            ('resetIA',35,36),('send2bits',35,38)]
    live=[('I',7,35),('A',3,35),('B',3,38)]
    work=sum(name.startswith(('H_','CX_','R_')) for name,_,_ in events)
    return {'events':events,'live':live,'ledger':(work,sum(e-s for _,s,e in live),
            max(e for _,_,e in events),sum(e-s for name,s,e in events if name in ('sendB','returnB')),6)}


def corrected(m, a, b):
    # Apply X^b, then Z^a on output, exactly in conventional basis.
    return [[(-1)**(a*r)*m[r ^ b][c] for c in range(2)] for r in range(2)]


def scale(x, s):
    return tuple(a*s for a in x)


def ledger(mask, delay):
    """All 4 outcomes equiprobable. Components: work, live volume, latency,
    quantum distance, classical bit-distance. delay is ticks/native Pauli.
    Fixed layout, no preshared entanglement; physical output frame required.
    Rejecting consumes the input; restart requires fresh reproducible input.
    """
    if not 1 <= mask <= 15 or not isinstance(delay,int) or delay < 1:
        raise ValueError('bad mask/delay')
    rows = []
    for a,b in product(range(2), repeat=2):
        accepted = bool(mask & (1 << (2*a+b)))
        k = a+b if accepted else 0
        # A live [3,13), I [7,13), B [3,16+k*delay).
        # Failure B reset adds one elapsed tick, outside coherent lifetime.
        rows.append((accepted, (4+k,29+k*delay,16+k*delay+int(not accepted),3,6)))
    p = F(sum(ok for ok,_ in rows),4)
    mean = tuple(sum(F(r[i],4) for _,r in rows) for i in range(5))
    conditional = tuple(sum(F(r[i],4)/p for ok,r in rows if ok) for i in range(5))
    delivered = scale(mean,1/p)
    return p, mean, conditional, delivered


def score(row):
    return sum(row[:3])


def frontier(delay):
    rows = [(m,ledger(m,delay)) for m in range(1,16)]
    return {
        'delay':delay,
        'min_accepted_score_masks':[m for m,r in rows if score(r[2]) == min(score(x[2]) for _,x in rows)],
        'min_restart_score_masks':[m for m,r in rows if score(r[3]) == min(score(x[3]) for _,x in rows)],
        'policies':[{'mask':m,'p':str(r[0]),'mean_attempt':[str(v) for v in r[1]],
                     'accepted_only':[str(v) for v in r[2]],'per_delivery':[str(v) for v in r[3]],
                     'restart_score':str(score(r[3]))} for m,r in rows],
    }


def capped(p, mean, n):
    if not 0 < p <= 1 or n < 0:
        raise ValueError('bad probability/cap')
    delivery = 1-(1-p)**n
    return delivery, mean*delivery/p


def filter_bound(singular):
    """Optimal uniform success for a nonzero diagonal linear map, exact F."""
    if not singular or min(singular) < 0 or max(singular) == 0:
        raise ValueError('nonzero nonnegative singular spectrum required')
    return (min(singular)/max(singular))**2


def receipt():
    return {
        'parent':'036ed2c3f8a8b406e3475d69e55339bb75fbad21',
        'scope':'synthetic CPU; reproducible inputs for retry; no QPU',
        'ledger_order':['work','live_qubit_ticks','latency','qubit_distance','classical_bit_distance'],
        'bell_maps_twice_K':bell_maps(),
        'teleportation':[{'delay':d,'best':frontier(d)['min_restart_score_masks'],
                          'scores':{str(m):str(score(ledger(m,d)[3])) for m in (1,7,15)}}
                         for d in (1,24,25,99,100)],
        'amplified_columns_times8':amplified_columns(),
        'coherent_schedule':coherent_schedule(),
        'filter_bounds':{str(e):str(filter_bound([F(1),e])) for e in (F(0),F(1,16),F(1,4),F(1))},
        'tgb17_route':{'attempt_score':205,'p_minus':'(2-sqrt(2))/4','p_plus':'(2+sqrt(2))/4',
                       'minus_score':'820+410*sqrt(2)','plus_score':'820-410*sqrt(2)',
                       'union_score':205,'direct_score':57},
        'capped_example':{'p':'1/4','n':8,'delivery':str(capped(F(1,4),F(199,4),8)[0]),
                          'mean_score':str(capped(F(1,4),F(199,4),8)[1])},
    }


class Tests(unittest.TestCase):
    def test_bell_maps_against_gate_enumeration(self):
        for col in range(2):
            v=run([int(i==4*col) for i in range(8)],A)
            for m in range(4):
                self.assertEqual([bell_maps()[m][r][col] for r in range(2)],v[2*m:2*m+2])

    def test_exact_kraus_and_reference(self):
        for m,K in enumerate(bell_maps()):
            a,b=divmod(m,2)
            self.assertEqual(corrected(K,a,b),[[1,0],[0,1]])
            # Orthogonal columns of K/2 imply p=1/4 on every input/reference.
            self.assertEqual([[sum(K[r][i]*K[r][j] for r in range(2)) for j in range(2)] for i in range(2)],[[1,0],[0,1]])

    def test_oblivious_amplification(self):
        self.assertEqual(amplified_columns(),[[8,0,0,0,0,0,0,0],[0,8,0,0,0,0,0,0]])
        self.assertEqual(coherent_schedule()['ledger'],(14,95,38,9,6))
        self.assertEqual(score(coherent_schedule()['ledger']),147)

    def test_nominal_costs(self):
        p,_,cond,total=ledger(1,1)
        self.assertEqual((p,score(cond),score(total)),(F(1,4),49,199))
        p,_,cond,total=ledger(15,1)
        self.assertEqual((p,score(cond),score(total)),(1,52,52))
        self.assertEqual(total,(5,30,17,3,6))

    def test_all_masks_against_branch_sum(self):
        for d in range(1,121):
            for mask in range(1,16):
                p,mean,cond,total=ledger(mask,d)
                outcomes=[m for m in range(4) if mask & (1<<m)]
                k=sum((m//2)+(m%2) for m in outcomes)
                expected=F(49*len(outcomes)+50*(4-len(outcomes))+(1+2*d)*k,len(outcomes))
                self.assertEqual(score(total),expected)
                self.assertEqual(total,scale(mean,1/p))
                self.assertEqual(total[3],3/p)
                self.assertEqual(total[4],6/p)

    def test_thresholds(self):
        for d in range(1,121):
            self.assertEqual(frontier(d)['min_restart_score_masks'],[15] if d<25 else [7] if d<100 else [1])

    def test_capped_geometric(self):
        for den in range(1,13):
            for num in range(1,den+1):
                p=F(num,den)
                for n in range(13):
                    reach=sum(((1-p)**i for i in range(n)),F(0))
                    self.assertEqual(capped(p,F(7,3),n),(p*reach,F(7,3)*reach))

    def test_filter(self):
        for x in range(1,10):
            for y in range(x+1):
                self.assertEqual(filter_bound([F(x),F(y)]),F(y*y,x*x))
        self.assertEqual(filter_bound([F(1),F(1,4),F(1,2),F(1,8)]),F(1,64))

    def test_invalid(self):
        for m,d in ((0,1),(16,1),(1,0)):
            with self.assertRaises(ValueError): ledger(m,d)
        with self.assertRaises(ValueError): capped(F(0),F(1),2)
        with self.assertRaises(ValueError): filter_bound([F(0)])

    def test_receipt(self):
        self.assertEqual(Path(__file__).with_name('receipt.json').read_text(),encode())


def encode():
    return json.dumps(receipt(),indent=2,sort_keys=True)+'\n'


if __name__ == '__main__':
    if sys.argv[1:] == ['--write']:
        Path(__file__).with_name('receipt.json').write_text(encode())
    else:
        unittest.main()
