"""Exact CPU regressions. Run with assertions enabled from the AT-08 directory."""
from copy import deepcopy
from fractions import Fraction as Q
from functools import lru_cache
import json
import unittest

import amplify
import audit08
import boundaries
import channels as ch
import compiler08 as cc
import constraints
import examples08
import public08
import regions
import supports as sg
from channels import graph, eye, mat, mul, adj, kron, scale, reference, diagonal

I = [[1,0],[0,1]]
M = [[3,1],[1,3]]
ALT = sg.model(2,2,[[0,1,I],[1,0,M]])
TRI = sg.model(1,3,[[0,0,[[1,1,0],[0,1,1],[1,0,1]]]])


def roundtrip(x):
    return json.loads(graph.encode(x))


def support(g,mode='pair',starts=(0,)):
    return sg.check(g,starts,mode,roundtrip(sg.proof(g,starts,mode)))


@lru_cache(None)
def certificates():
    data = examples08.suite()
    p,h = public08.coin_fixture()
    data['public'] = dict(problem=p,**public08.compile_public(p,h,3,'1/1000'))
    p,b,c = constraints.sample()
    data['constrained'] = dict(problem=p,contract=b,certificate=c,**constraints.check(p,b,c))
    return data


def replay_one(name,item):
    p,c = item['problem'],item['certificate']
    if name in ('lobes','qutrit'):
        return regions.verify(p,c)
    if name == 'public':
        return public08.check(p,c)
    if name == 'constrained':
        return constraints.check(p,item['contract'],c)
    return cc.check(p,c)


@lru_cache(None)
def stress():
    return audit08.cross()


@lru_cache(None)
def amplifier():
    return amplify.regression()


class Support(unittest.TestCase):
    def test_arithmetic(self):
        self.assertEqual(audit08.original()['horizon'],1119)

    def test_random(self):
        r = stress()
        self.assertEqual(r['windows']+r['cycles'],240)
        self.assertGreater(r['larger'],70)
        self.assertEqual(r['product_checks'],r['windows'])

    def test_minimum(self):
        for mode in ('pair','reset'):
            self.assertEqual(support(ALT,mode)['block'],2)
            self.assertEqual(sg.exact(ALT,[0],mode,1),1)
            self.assertEqual(sg.exact(ALT,[0],mode,2),Q(1,2))

    def test_different_windows(self):
        self.assertEqual(support(TRI)['block'],1)
        self.assertEqual(support(TRI,'reset')['block'],2)
        self.assertEqual(sg.exact(TRI,[0],'reset',2),Q(1,4))

    def test_reach(self):
        g = sg.model(2,2,[[0,0,M],[1,1,I]])
        self.assertEqual(support(g)['block'],1)
        self.assertEqual(support(g,starts=[0,1])['status'],'NO_UNIFORM_BLOCK')

    def test_trivial(self):
        self.assertEqual(support(sg.model(1,1,[]),'reset')['block'],1)
        g = sg.model(2,2,[[0,1,I]])
        self.assertEqual(support(g)['block'],2)
        self.assertEqual(sg.exact(g,[0],'pair',2),0)

    def test_prefix_lasso(self):
        g = sg.model(2,2,[[0,1,I],[1,1,[[0,1],[1,0]]]])
        proof = sg.proof(g,[0],'reset')
        self.assertEqual(proof['prefix'],[0])
        self.assertEqual(proof['cycle'],[1])
        sg.check(g,[0],'reset',proof)
        for key in ['prefix','cycle']:
            with self.assertRaises(AssertionError):
                sg.check(g,[0],'reset',{**proof,key:[]})

    def test_alphabet(self):
        g = sg.model(1,2,[[0,0,[[1,1],[1,1]]]])
        self.assertEqual(support(g)['block'],1)
        with self.assertRaises(AssertionError):
            sg.check(g,[0],'pair',dict(root=[0,[[0],[2]]],prefix=[0],cycle=[0]))

    def test_bad_inputs(self):
        for a in [True,'',-1,'-1','0.25',1.0,[],None]:
            with self.assertRaises(AssertionError):
                sg.model(1,1,[[0,0,[[a]]]])
        for m in [[[1,0],[0,0]],[[0,0],[0,0]],[[1,2],[0,1]]]:
            with self.assertRaises(AssertionError):
                sg.model(1,2,[[0,0,m]])

    def test_bad_rank(self):
        c = sg.proof(ALT,[0],'pair')
        for rows in ([],c['rank']*2,c['rank'][1:]):
            with self.assertRaises(AssertionError):
                sg.check(ALT,[0],'pair',dict(rank=rows))
        c['rank'][0][2] += 1
        with self.assertRaises(AssertionError):
            sg.check(ALT,[0],'pair',c)

    def test_limits(self):
        with self.assertRaises(sg.Limit):
            sg.proof(ALT,[0],'pair',1)
        with self.assertRaises(sg.Limit):
            sg.proof(ALT,[0],'pair',arcs=0)
        with self.assertRaises(sg.Limit):
            sg.suffix(ALT,0,[1,0],[[0,1],None],30,budget=5)
        with self.assertRaises(sg.Limit):
            cc.first_power(Q(99,100),Q(1),Q(1,1000),10)

    def test_suffix(self):
        a = sg.suffix(ALT,0,[1,0],[[0,1],None],20)
        self.assertEqual((a['lower'],a['upper']),(Q(1023,2048),Q(1025,2048)))
        self.assertEqual(sg.evaluate(ALT,0,a['word'],[1,0])[1][1],a['lower'])
        g = sg.model(1,2,[[0,0,[[0,1],[1,0]]]])
        self.assertEqual(sg.suffix(g,0,[1,0],[[0,1]],1)['gap'],0)
        self.assertEqual(sg.suffix(g,0,[1,0],[[0,1]],0)['gap'],1)

    def test_shortening(self):
        for k in range(45):
            w = tuple(i%2 for i in range(k))
            for n in range(6):
                l = max(0,k-2*n)
                small = w[:l%2]+w[l:]
                v,x = sg.evaluate(ALT,0,w,[1,0])
                u,y = sg.evaluate(ALT,0,small,[1,0])
                self.assertTrue(v == u and len(small) <= 1+2*n)
                self.assertLessEqual(abs(x[0]-y[0]),Q(1,2)**n)


class Physics(unittest.TestCase):
    def test_fiber(self):
        p,_,_ = examples08.entangled()
        nodes,x = graph.parse(p)
        ks = nodes['q'][2]['cool'][1][0][1]
        z = kron(eye(2),diagonal([1,-1]))
        y = mul(mul(z,x),adj(z))
        u,v = [ch.apply(ks,r) for r in (x,y)]
        self.assertEqual(reference(x,2),reference(y,2))
        self.assertEqual(reference(u,2),reference(v,2))
        self.assertEqual(ch.sub(u,v),scale(Q(1,16),ch.sub(x,y)))
        self.assertEqual(ch.ev(x,ch.sub(u,v)),Q(1,16))

    def test_wrong_fiber(self):
        D = diagonal([1,0])
        a,b = [kron(r,D) for r in [D,diagonal([0,1])]]
        self.assertEqual(ch.ev(a,ch.sub(a,b)),1)
        self.assertNotEqual(reference(a,2),reference(b,2))

    def test_channel_class(self):
        # The computational-basis statistics are uniform. The full unitary is reversible.
        u = mat([[['1/2','1/2'],['1/2','-1/2']],[['1/2','-1/2'],['1/2','1/2']]])
        self.assertEqual(mul(u,adj(u)),eye(2))
        with self.assertRaises(AssertionError):
            ch.stochastic_rows([u])
        J = ch.choi([ch.apply([u],E) for E in ch.units(2)],2)
        with self.assertRaises(AssertionError):
            ch.minorize(J,2,eye(2,Q(1,200)))

    def test_block(self):
        Ks = tuple(examples08.cool()['branches'][0][1])
        moves = {'q':[('go','r',[eye(2)])],'r':[('cool','q',Ks)]}
        b,k,rows = ch.block_reset(['q','r'],2,moves,2,diagonal(['15/16',0]),10)
        self.assertEqual((b,k,len(rows)),(2,Q(1,16),2))
        with self.assertRaises(AssertionError):
            ch.block_reset(['q','r'],2,moves,1,diagonal(['15/16',0]),10)
        with self.assertRaises(sg.Limit):
            ch.block_reset(['q','r'],2,moves,2,diagonal(['15/16',0]),2)

    def test_tamper_H(self):
        p,c,_ = examples08.entangled()
        for H in [eye(2,0),diagonal([1,0]),diagonal([-1,1]),eye(2,Q(1,2))]:
            c['rules']['0']['H'] = H
            with self.assertRaises(AssertionError):
                cc.rate(p,c)

    def test_classical_gap(self):
        self.assertEqual(boundaries.pair_obstruction()['excess'],Q(2,15))

    def test_nonflat(self):
        d = boundaries.nonflat()
        self.assertEqual(d['weighted'],Q(7,90))
        self.assertGreater(d['cap'],d['flat'])
        self.assertEqual(d['original_counterexample']['conditional'],Q(1,1206000))

    def test_private(self):
        self.assertEqual(boundaries.observation()['sealed']['value'],Q(1,2))
        self.assertEqual(amplifier()['low']['limit'],Q(1,2))
        self.assertGreater(amplifier()['high']['limit'],Q(9,10))

    def test_coin(self):
        h = eye(2,Q(1,2))
        self.assertEqual(ch.blind_edge([('q',[h,h]),('q',[h,h])],1)[0],'q')
        with self.assertRaises(AssertionError):
            ch.blind_edge([('q',[diagonal([1,0])]),('q',[diagonal([0,1])])],1)
        p,h = public08.coin_fixture()
        moves = graph.parse(p)[0]['q'][2]['coin'][1]
        with self.assertRaises(AssertionError):
            ch.blind_edge(moves,1)
        self.assertEqual(public08.compile_public(p,h,1,'1/1000')['status'],'UNKNOWN')
        h['q']['coin'][0] = eye(2,Q(1,2))
        with self.assertRaises(AssertionError):
            public08.abstraction(p,h,2)

    def test_phase_boundary(self):
        p,c,_ = examples08.hybrid()
        K = p['nodes']['q']['actions']['cool']['branches'][0][1]
        X = mat([[0,1],[1,0]])
        p['nodes']['q']['actions']['cool']['branches'][0][1] = [mul(X,k) for k in K]
        with self.assertRaises(AssertionError):
            cc.rate(p,c)


class Certificates(unittest.TestCase):
    def test_roundtrip(self):
        for name,item in roundtrip(certificates()).items():
            result = replay_one(name,item)
            for field in ('lower','upper','gap'):
                self.assertEqual(result[field],Q(item[field]),name)
            self.assertLess(result['gap'],Q(1,1000))

    def test_entangled(self):
        r = certificates()['entangled']
        self.assertEqual(r['depth'],27)
        self.assertEqual(r['gap'],Q(101,262144))
        self.assertEqual(r['lower'],Q(1,8)-Q(1,2*16**26))
        self.assertLessEqual(r['lower'],Q(1,8))
        self.assertGreaterEqual(r['upper'],Q(1,8))
        self.assertGreater(ch.tr(r['run']['failed']),0)
        self.assertEqual(ch.total([r['run']['accepted'],r['run']['failed']]),eye(2,Q(1,2)))
        short = certificates()['short']
        self.assertEqual(short['gap'],Q(1,8192))
        self.assertEqual(short['run']['fee'],Q(7,8))

    def test_comparisons(self):
        results = certificates()
        for name,q in [('mixed',Q(7,8)),('rotation',Q(1,2)),('hybrid',Q(3,4)),
                       ('qutrit',Q(1,2)),('lobes',Q(3,4)),('constrained',Q(13,48))]:
            self.assertEqual((results[name]['lower'],results[name]['upper']),(q,q))
        r = results['retry']
        self.assertLess(r['depth'],r['parent_depth'])
        self.assertEqual(r['lower'],Q(3,4)*(1-Q(1,2**52)))
        self.assertGreaterEqual(r['upper'],Q(3,4))
        self.assertEqual(results['retry_planes']['gap'],Q(3,8192))

    def test_undersearch(self):
        p,c = examples08.alternating()
        r = cc.compile_menu(p,c,20)
        self.assertEqual(r['upper'],1)
        self.assertNotIn('table',r['certificate'])
        self.assertEqual(r['status'],'UNKNOWN')
        self.assertEqual(cc.compile_menu(p,c,21,budget=5)['status'],'UNKNOWN')

    def test_charges(self):
        p,c,_ = examples08.entangled()
        for key in ['min_fee','max_fee']:
            b = deepcopy(c)
            b[key] = '1' if key == 'min_fee' else '1/2'
            with self.assertRaises(AssertionError):
                cc.rate(p,b)
        p['nodes']['q']['actions']['cool']['charge'] = eye(2,Q(1,1000))
        self.assertEqual(cc.compile_menu(p,c,1)['status'],'UNKNOWN')

    def test_cap(self):
        self.assertEqual(cc.tails(1,1,0)['sharp'],0)
        for k in range(30):
            t = cc.tails(2,Q(1,4),k)
            self.assertEqual(min(t.values()),t['sharp'])
            self.assertEqual(t['sharp'],2*Q(7,8)**(k+1))
        for s,m in [(0,[1,1]),(1,[0,1]),(1,[1,0])]:
            with self.assertRaises(AssertionError):
                cc.strict_caps(1,0,s,m,[1,1],1)

    def test_endpoint(self):
        p,b,c = constraints.sample()
        b['target'] = 1
        c['mixture'] = [[1,c['strict']]]
        self.assertEqual(constraints.check(p,b,c)['stopping'],'UNKNOWN')
        b.update(target='3/4',budgets=[0,'1/4'])
        self.assertEqual(constraints.check(p,b,c)['stopping'],'UNKNOWN')
        b['budgets'] = ['1/4','1/4']
        c['lambdas'] = [0,0]
        with self.assertRaises(AssertionError):
            constraints.check(p,b,c)

    def test_dual_mutations(self):
        for name in ('short','hybrid','public','entangled','alternating'):
            item = roundtrip(certificates()[name])
            c = item['certificate']
            if name == 'short':
                c['planes']['mixtures']['q'].pop()
            elif name == 'hybrid':
                del c['disk']['transfers']['q']['cool']
            elif name == 'public':
                c['prices'][0] = 0
            elif name == 'entangled':
                c['table'][0][0] = 0
            else:
                c['table'].pop()
            with self.assertRaises((AssertionError,KeyError,ValueError),msg=name):
                replay_one(name,item)

    def test_bounds_pinned(self):
        for name in ('mixed','rotation','public','entangled','qutrit'):
            item = roundtrip(certificates()[name])
            item['certificate']['pin'] = '0'*64
            with self.assertRaises(AssertionError):
                replay_one(name,item)

    def test_shortened_rate(self):
        item = roundtrip(certificates()['entangled'])
        item['certificate']['rate']['horizon'] -= 1
        with self.assertRaises(AssertionError):
            replay_one('entangled',item)

    def test_public_semantics(self):
        item = certificates()['public']
        self.assertLess(item['lower'],Q(3,4))
        self.assertGreater(item['upper'],Q(3,4))
        self.assertEqual(item['states'],15)
        self.assertEqual(item['depth'],92)
        p = item['problem']
        branches = graph.parse(p)[0]['q'][2]['coin'][1]
        self.assertEqual(ch.apply([k for _,ks in branches for k in ks],eye(2,Q(1,2))),eye(2,Q(1,2)))

    def test_regions(self):
        for change in range(6):
            p,c = regions.lobes()
            if change == 0:
                c['upper'] = '74/100'
            if change == 1:
                c['entry'] = 1
            if change == 2:
                c['proof']['b'][0]['swap'][0] = 0
            if change == 3:
                c['proof']['a'][1]['turn'][1][0][1] = -1
            if change == 4:
                c['pieces']['a'][0][0] = eye(4)
            if change == 5:
                p['input'] = [[1,1],[1,0]]
                c['pin'] = graph.digest(p)
            with self.assertRaises(AssertionError):
                regions.verify(p,c)

    def test_original_ellipsoid(self):
        # Reconstruct the JS rotation with homogeneous quadratic pullbacks.
        T = mat([[0,-2,0],['1/2',0,0],[0,0,1]])
        F = diagonal([-1,-4,1])
        regions.implies([F],regions.transport(T,F),[1])
        regions.implies([F],regions.affine([0,'-1/2','1/4']),['1/8'])
        self.assertEqual(mul(T,mat([[1],[0],[1]])),mat([[0],['1/2'],[1]]))
        with self.assertRaises(AssertionError):
            regions.implies([F],regions.affine([0,'-1/2','6/25']),['1/8'])


def study():
    return dict(support=stress(),prepared_rate=audit08.original(),
                private=boundaries.nonflat(),pair_obstruction=boundaries.pair_obstruction(),
                observation=boundaries.observation(),amplifier=amplifier(),
                programs=certificates())


if __name__ == '__main__':
    unittest.main()
