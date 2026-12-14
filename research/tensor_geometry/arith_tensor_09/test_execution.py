"""Adversarial and exact regression tests for the AT-09 execution."""
from copy import deepcopy
import json
import unittest
from unittest.mock import patch
import receipts09 as rec
from receipts09 import layers, team, fresh, cap, EPS
from channels import (Q, graph, diagonal, eye, mat, total, adj, mul,
                      apply, reference, tr, scale)
from exact import add


def wire(z):
    return json.loads(graph.encode(z))


def all_encoders(data):
    """Independent integer calculation, without CP propagation or row merging."""
    rewards=dict.fromkeys([*data,'spy'],Q())
    for i in range(1,5):
        n=2**i
        # Independent classical likelihood in units 1/(25*16^i*20^i).
        den=25*16**i*20**i
        def weight(u,v,z):
            a=u.bit_count() if z else i-u.bit_count()
            b=v.bit_count() if z else i-v.bit_count()
            return (16*15 if z else 9*2**(i-1)*14)*4**a*3**b
        rows=[[(weight(u,v,0),weight(u,v,1)) for v in range(n)] for u in range(n)]
        row=[tuple(map(sum,zip(*r))) for r in rows]
        col=[tuple(map(sum,zip(*r))) for r in zip(*rows)]
        priors=tuple(map(sum,zip(*row)))
        A=sum(map(max,row))
        B=sum(map(max,col))
        both=sum(max(a) for r in rows for a in r)
        # Enumerate every code directly. One bit changes between consecutive codes.
        mass=sum(priors)
        assert Q(mass,den)==Q(9,25)*Q(1,8)**(i-1)*Q(7,8)+Q(16,25)*Q(1,16)**(i-1)*Q(15,16)
        best=B
        split=[0]*n
        diff=[x-y for x,y in col]
        for k in range(1,1<<n):
            a=(k&-k).bit_length()-1
            sign=1 if (k^(k>>1))&(1<<a) else -1
            for j,(x,y) in enumerate(rows[a]):
                split[j]+=sign*(x-y)
            best=max(best,(mass+sum(abs(x)+abs(y-x) for x,y in zip(split,diff)))//2)
        old=Q(9,25)*Q(1,8)**(i-1)+Q(16,25)*Q(1,16)**(i-1)
        comp=dict(alice=A,remote=Q(A+max(priors),2),both=Q(A+B,2),report=Q(A+best,2)-Q(mass,100),spy=both)
        comp['choice']=max(comp['report'],comp['both'])
        for m,x in comp.items():
            rewards[m]+=Q(x,den)-old/200
            if m!='spy': assert rewards[m]==Q(data[m]['curves'][i]['score'])
    assert rewards['spy']==Q(data['both']['spy_at_n'])


class Private(unittest.TestCase):
    def test_block(self):
        p = team.fixture()['menu']
        args = {'first','second'}
        for n,q in [(1,'999/1000'),(2,'1/9')]:
            with self.assertRaises(AssertionError):
                team.block(p,'first',n,args,q)
        self.assertEqual(team.block(p,'first',2,args,'1/8'),4)

    def test_views(self):
        r = rec.private('both')['certificate']['rules'][0]
        self.assertEqual(team.act(r,'both','0','0'),(0,0,0))
        self.assertEqual(team.act(r,'both','1','0'),(1,0,0))
        self.assertEqual(team.act(r,'both','0','1'),(0,0,1))
        self.assertEqual(team.act(r,'both','1','2'),(1,0,0))

    def test_charged_message(self):
        row = rec.private('report')
        r = row['certificate']['rules'][0]
        self.assertEqual(team.act(r,'report','1','0'),(1,1,1))
        self.assertEqual(team.act(r,'report','0','0'),(0,0,0))
        self.assertEqual(row['curves'][-1]['reports'],Q(10239,1024000))
        self.assertEqual(row['curves'][-1]['control'],Q(14003,2560000))

    def test_separation(self):
        rows = {m:rec.private(m) for m in team.MODES}
        all_encoders(rows)
        self.assertLess(rows['remote']['upper'],rows['both']['lower'])
        self.assertLess(rows['both']['upper'],rows['report']['lower'])
        self.assertEqual(rows['choice']['lower'],rows['report']['lower'])
        self.assertLess(rows['choice']['upper'],rows['both']['spy_at_n'])
        for r in rows.values():
            self.assertEqual(r['uniform'],Q(1,4096))
            self.assertEqual(r['gap'],Q(1,10240))
            self.assertEqual(r['depth'],8)
            self.assertEqual(r['curves'][-1]['failed'],diagonal([Q(9,102400),Q(1,102400)]))

    def test_coarsening(self):
        c = wire(rec.private('remote')['certificate'])
        c['rules'][0]['bob']['00'] = 1
        with self.assertRaises(AssertionError):
            team.check(team.fixture(),'remote',c)

    def test_timing_leak(self):
        c = wire(rec.private('choice')['certificate'])
        c['rules'][0]['send'] = {'0':False,'1':True}
        with self.assertRaises(AssertionError):
            team.check(team.fixture(),'choice',c)

    def test_hidden_access(self):
        c = wire(rec.private('both')['certificate'])
        c['rules'][0]['message']['0'] = 1
        with self.assertRaises(AssertionError):
            team.check(team.fixture(),'both',c)

    def test_hidden_split(self):
        p = team.fixture()
        branches = p['menu']['nodes']['first']['actions']['sense']['branches']
        self.assertGreater(len(branches[0][1]),1)
        branches.append(['second',[branches[0][1].pop()]])
        graph.parse(p['menu'])
        with self.assertRaises(AssertionError):
            team.compile_team(p,'both','1/2')

    def test_wrong_owner(self):
        p = team.fixture()
        p['menu']['nodes']['first']['actions']['sense']['kind'] = 'B'
        with self.assertRaises(AssertionError):
            team.compile_team(p,'both','1/2')

    def test_budget(self):
        self.assertEqual(team.compile_team(team.fixture(),'both',EPS,limit=255)['status'],'UNKNOWN')

    def test_finer(self):
        r = team.compile_team(team.fixture(),'both','1/10000')
        self.assertEqual(r['uniform'],Q(1,32768))
        self.assertLess(r['gap'],r['uniform'])
        self.assertLessEqual(rec.private('both')['lower'],r['lower'])
        self.assertLessEqual(r['upper'],rec.private('both')['upper'])

    def test_nonflat(self):
        z = rec.controls()
        self.assertEqual(z['nonflat']['weighted'],Q(7,90))
        self.assertTrue(all(0 <= x <= y <= Q(16,81) for x,y in z['nonflat']['tapes']))


class Fresh(unittest.TestCase):
    def test_all_pairs(self):
        law = fresh.parse(fresh.fixture())
        rows = list(fresh.options(law))
        self.assertEqual(len(rows),81)
        self.assertIn((Q(0),Q(1)),[(w,r) for _,_,w,r,_ in rows])
        self.assertEqual(max(w/(1-r) for a,b,w,r,_ in rows
                             if r < 1 and (a[0] == a[1] or b[0] == b[1])),Q(7,10))

    def test_stationary(self):
        p = fresh.fixture()
        r = fresh.compile_restart(p,EPS)
        self.assertEqual((r['upper'],r['gap']),(Q(3,4),Q(192,390625)))
        self.assertGreater(r['failed'],r['timeout'])
        self.assertEqual(fresh.compile_restart(p,EPS,7)['status'],'UNKNOWN')
        self.assertEqual(r['certificate']['steps'],8)

    def test_stale(self):
        p = fresh.fixture()
        # The averaged one-time distribution is unchanged under this transition.
        p['again'] = [[int(i == j) for i in range(8)] for j in range(8)]
        self.assertEqual([sum(a*b for a,b in zip(p['initial'],col,strict=True))
                          for col in zip(*p['again'])],p['initial'])
        with self.assertRaises(AssertionError):
            fresh.compile_restart(p,EPS)

    def test_price(self):
        p = fresh.fixture()
        c = fresh.compile_restart(p,EPS)['certificate']
        c['price'] = '749/1000'
        with self.assertRaises(AssertionError):
            fresh.check(p,c)


class Paid(unittest.TestCase):
    def test_check_without_solver(self):
        for name,(fixture,_,_) in rec.PAID.items():
            r = rec.paid(name)
            p,_ = fixture()
            with patch.object(layers.public08,'optimize',side_effect=AssertionError):
                verified = layers.verify(wire(p),wire(r['certificate']))
            self.assertEqual(r['run'],verified['run'])
            self.assertLessEqual(r['gap'],r['ledger'])
            self.assertLess(r['ledger'],EPS)
            self.assertGreater(tr(r['run']['failed']),0)
            self.assertEqual(add(r['run']['failed'],r['run']['accepted']),
                             reference(mat(p['input']),p['reference']))

    def test_counts(self):
        s = rec.paid('steered')
        self.assertEqual((s['entries'],s['states'],s['zero_exits']),(40,202,48))
        self.assertEqual((s['payments'],s['depth'],s['records']),(3,135,533))
        self.assertEqual(s['one_side'],Q(37,262144))
        self.assertEqual(s['paid_tail'],Q(1,4096))
        self.assertGreater(s['run']['fee'],Q(7,8))

    def test_custody(self):
        s = rec.paid('links')
        self.assertEqual(s['payments'],2)
        self.assertEqual(s['certificate']['levels'],27)
        self.assertEqual({a for _,a,_ in s['certificate']['program']},
                         {'give','return','claim','coin','!'})
        self.assertLess(s['lower'],Q(3,8))
        self.assertGreater(s['upper'],Q(3,8))

    def test_steering(self):
        p,_ = layers.steered()
        nodes,x = graph.parse(p)
        moves = nodes['q'][2]['pay'][1]
        post = [apply(ks,x) for _,ks in moves]
        self.assertEqual([tr(z) for z in post],[Q(27,80),Q(9,400),Q(16,25)])
        self.assertEqual(reference(total(post),2),reference(x,2))
        self.assertEqual(reference(scale(1/tr(post[1]),post[1]),2),diagonal([1,0]))

    def test_same_probability_wrong_state(self):
        p,_ = layers.steered()
        nodes,_ = graph.parse(p)
        c = wire(rec.paid('steered')['certificate'])
        # Flip the retry output without changing its effect on ANY input.
        p['nodes']['q']['actions']['pay']['branches'][1][1] = [mat([[0,0],['1/4',0]])]
        alt,_ = graph.parse(p)
        def effect(menu):
            return total(mul(adj(k),k) for k in menu['q'][2]['pay'][1][1][1])
        self.assertEqual(effect(nodes),effect(alt))
        c['pin'] = graph.digest(p)
        with self.assertRaises((KeyError,AssertionError)):
            layers.verify(p,c)

    def test_readout(self):
        visible,hidden = rec.readout(False),rec.readout(True)
        self.assertEqual(visible['lower'],Q(1,2))
        self.assertEqual(hidden['lower'],Q(7,50))
        self.assertLess(hidden['upper'],visible['lower'])
        for r in (visible,hidden):
            self.assertEqual(r['run']['fee'],Q(1,2))
            self.assertEqual(tr(r['run']['failed']),0)
            self.assertLess(r['gap'],EPS)

    def test_identical_locals(self):
        p,_ = layers.steer_readout()
        nodes,x = graph.parse(p)
        sides = []
        for _,ks in nodes['q'][2]['sort'][1]:
            y = apply(ks,x)
            state = scale(1/tr(y),y)
            mu = reference(state,2)
            self.assertEqual(state,layers.kron(mu,eye(2,'1/2')))
            sides.append(mu)
        self.assertEqual(sides,[diagonal([1,0]),diagonal([0,1])])

    def test_stale_reference(self):
        p,_ = layers.steered()
        c = wire(rec.paid('steered')['certificate'])
        right = graph.digest(('q',diagonal([1,0,0,0]),2))
        wrong = graph.digest(('q',diagonal(['9/25',0,'16/25',0]),2))
        c['prices'][wrong] = c['prices'].pop(right)
        with self.assertRaises((KeyError,AssertionError)):
            layers.verify(p,c)

    def test_zero_fallback(self):
        p,h = layers.steered()
        p['input'] = diagonal([1,0,0,0])
        r = layers.compile_layers(p,h,'7/8','7/8','1/100')
        plan = r['certificate']['program']
        self.assertEqual(plan[-1][1],'pay')
        self.assertEqual(plan[plan[-1][2][2]],['q','!',[]])
        self.assertLessEqual(r['gap'],Q(1,100))

    def test_rare(self):
        self.assertEqual(rec.controls()['rare']['probability'],Q(1,1000000))

    def test_low_price(self):
        p,_ = layers.steered()
        c = wire(rec.paid('steered')['certificate'])
        c['prices'][graph.digest(('q',p['input'],3))][0] = 0
        with self.assertRaises(AssertionError):
            layers.verify(p,c)

    def test_plan_mutation(self):
        p,_ = layers.links()
        c = wire(rec.paid('links')['certificate'])
        c['program'][-1][1] = '!'
        with self.assertRaises(AssertionError):
            layers.verify(p,c)

    def test_no_hidden_continuations(self):
        p,_ = layers.steered()
        prog = deepcopy(rec.paid('steered')['certificate']['program'])
        pay = next(row for row in prog if row[1] == 'pay')
        pay[2].append(pay[2][0])
        with self.assertRaises(ValueError):
            graph.execute(p,prog)

    def test_bad_tariffs(self):
        p,h = layers.links()
        for d,C in [('1/3','1/2'),('1/4','1/3'),(0,1)]:
            with self.assertRaises(AssertionError):
                layers.compile_layers(p,h,d,C,EPS)

    def test_state_dependent_free_probability(self):
        p,h = layers.steered()
        p['nodes']['q']['actions']['coin']['branches'] = [
            ['q',[diagonal([1,0])]],['q',[diagonal([0,1])]]]
        graph.parse(p)
        with self.assertRaises(AssertionError):
            layers.compile_layers(p,h,'7/8','7/8',EPS)

    def test_invalid_minorant(self):
        p,h = layers.steered()
        h['q']['coin'][0] = diagonal([1,0])
        with self.assertRaises(AssertionError):
            layers.compile_layers(p,h,'7/8','7/8',EPS)

    def test_unsupported(self):
        p,_,_ = rec.cones.rotation(True)
        self.assertEqual(layers.try_compile(p,{},'1/8','1/8',EPS)['status'],'UNKNOWN')
        p,h = layers.steered()
        self.assertEqual(layers.try_compile(p,h,0,1,EPS)['status'],'UNKNOWN')

    def test_full_reset(self):
        p,h = layers.steered()
        for i,branch in enumerate(p['nodes']['q']['actions']['coin']['branches']):
            branch[1] = [scale(Q(1,2),layers.units(2)[2*i+j]) for j in [0,1,0,1]]
            h['q']['coin'][i] = layers.units(2)[3*i]
        r = layers.compile_layers(p,h,'7/8','7/8',EPS)
        self.assertEqual(r['one_side'],0)
        self.assertLess(r['gap'],EPS)

    def test_endpoint(self):
        p,h = layers.steered()
        for d in [1,2]:
            p['nodes']['q']['actions']['pay']['charge'] = eye(2,d)
            r = layers.compile_layers(p,h,d,d,EPS)
            self.assertEqual((r['payments'],r['paid_tail'],r['lower']),(0,0,0))

    def test_budget(self):
        p,h = layers.steered()
        self.assertEqual(layers.compile_layers(p,h,'7/8','7/8',EPS,limit=5)['status'],'UNKNOWN')

    def test_planes_and_disk(self):
        for name,u in [('steered',Q(1,15)),('links',Q(3,8))]:
            p,_ = rec.PAID[name][0]()
            self.assertEqual(graph.upper(p,layers.plane(p))[0],u)
            self.assertTrue(rec.paid(name)['lower'] < u < rec.paid(name)['upper'])
        self.assertEqual(rec.controls()['mixed_disk']['gap'],0)

    def test_constraints(self):
        r = rec.constrained()
        self.assertEqual(r['reward'],Q(9,10))
        self.assertTrue(r['lower'] <= Q(21,25) < r['upper'])
        self.assertLess(r['gap'],EPS)
        self.assertGreater(min(r['slack']),0)

    def test_strictness(self):
        p,_ = layers.steered()
        c = wire(rec.constrained()['certificate'])
        c['strict'] = c['mixture']
        with self.assertRaises(AssertionError):
            cap.check(p,cap.contract(),c)

    def test_omit_work(self):
        p,_ = layers.steered()
        cfg = cap.contract()
        cfg['budgets'][0] = Q(9,10)
        with self.assertRaises(AssertionError):
            cap.check(p,cfg,rec.constrained()['certificate'])


if __name__ == '__main__':
    unittest.main()
