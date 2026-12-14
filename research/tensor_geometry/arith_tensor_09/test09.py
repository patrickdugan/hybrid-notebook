"""Small exact acceptance and rejection cases for the AT-09 preparation."""
import json
import unittest
from functools import lru_cache

import private09 as private
import paid09 as paid
from private09 import graph, Q, eye, total, diagonal
from channels import reference, tr


def wire(x):
    return json.loads(graph.encode(x))


@lru_cache(None)
def sample(coarse):
    p = private.fixture(coarse)
    r = private.generate(p,'A','3/4','1/1000')
    return dict(problem=p,analytic=private.oracle(coarse,r['depth']),**r)


@lru_cache(None)
def renewal():
    return paid.pilot()


def evidence():
    return dict(private=sample(False),hidden=sample(True),renewal=renewal())


def verify_receipt(data):
    assert set(data) == {'private','hidden','renewal'}
    for name,item in data.items():
        p,c = item['problem'],item['certificate']
        if name == 'renewal':
            assert graph.digest(p) == graph.digest(paid.fixture()[0])
            v = paid.verify(p,c)
        else:
            assert graph.digest(p) == graph.digest(private.fixture(name == 'hidden'))
            v = private.verify(p,'A',c)
        assert graph.encode(v) == graph.encode({k:item[k] for k in v})
        assert v['gap'] < Q(1,1000)


class Local(unittest.TestCase):
    def test_exact(self):
        for coarse,opt in [(False,Q(6291,8192)),(True,Q(21,32))]:
            a = sample(coarse)
            self.assertEqual(a['depth'],25)
            self.assertEqual(a['analytic']['supremum'],opt)
            self.assertEqual(a['lower'],a['analytic']['finite'])
            self.assertLess(a['lower'],opt)
            self.assertLess(opt,a['upper'])
            self.assertEqual(a['gap'],Q(3,4)**25)

    def test_private_is_not_hidden(self):
        self.assertGreater(sample(False)['lower'],sample(True)['upper'])
        # The no-click outcome retains timing information in both models.
        self.assertGreater(sample(True)['lower'],Q(1,2))
        with self.assertRaises((ValueError,AssertionError)):
            graph.execute(private.fixture(True),sample(False)['certificate']['program'])

    def test_owner(self):
        s = sample(False)
        with self.assertRaises(AssertionError):
            private.verify(s['problem'],'B',s['certificate'])
        self.assertEqual(private.generate(s['problem'],'B','3/4','1/1000')['status'],'UNKNOWN')

    def test_marginal(self):
        r = sample(False)['run']
        self.assertEqual(total([r['accepted'],r['failed']]),eye(2,Q(1,2)))
        self.assertEqual(r['failed'],diagonal([Q(3,4)**25/2,Q(1,2)**25/2]))
        self.assertEqual(r['fee'],0)

    def test_steering(self):
        nodes,x = graph.parse(private.fixture())
        rows = nodes['wait'][2]['probe'][1]
        from channels import apply
        z = [reference(apply(ks,x),2) for _,ks in rows]
        self.assertEqual(total(z),eye(2,Q(1,2)))
        self.assertNotEqual(z[0],eye(2,tr(z[0])/2))
        self.assertEqual(z[0],diagonal(['3/8','1/4']))

    def test_survival(self):
        p = private.fixture()
        self.assertEqual(private.generate(p,'A','2/3','1/1000')['status'],'UNKNOWN')
        self.assertEqual(private.generate(p,'A',1,'1/1000')['status'],'UNKNOWN')
        with self.assertRaises(AssertionError):
            private.verify(p,'A',dict(sample(False)['certificate'],continuation='1/2'))

    def test_resource_cut(self):
        self.assertEqual(private.generate(private.fixture(),'A','3/4','1/1000',3)['status'],
                         'UNKNOWN')

    def test_charge(self):
        p = private.fixture()
        p['nodes']['wait']['actions']['probe']['charge'] = eye(2,'1/100')
        self.assertEqual(private.generate(p,'A','3/4','1/1000')['status'],'UNKNOWN')

    def test_prices(self):
        r = wire(sample(False))
        r['certificate']['table'][0][0] = '1/2'
        with self.assertRaises(AssertionError):
            private.verify(r['problem'],'A',r['certificate'])


class Paid(unittest.TestCase):
    def test_rate(self):
        r = renewal()
        self.assertEqual(r['keys'],15)
        self.assertEqual(r['upper'],Q(3073,4097))
        self.assertLess(r['lower'],Q(3,4))
        self.assertLess(r['gap'],r['analytic_width'])
        self.assertLess(r['analytic_width'],Q(1,1000))
        self.assertGreater(r['run']['fee'],Q(3,16))
        self.assertGreater(tr(r['run']['failed']),0)

    def test_replay(self):
        verify_receipt(wire(evidence()))

    def test_identity_retry_is_illegal(self):
        p,_ = paid.fixture()
        # Same failure probability, different conditional quantum state.
        p['nodes']['q']['actions']['try']['branches'][1][1] = [diagonal([0,1])]
        graph.parse(p)
        with self.assertRaises(AssertionError):
            paid.split(p)

    def test_invalid_reset(self):
        p,h = paid.fixture()
        h['q']['coin'][1] = eye(2,'1/2')
        with self.assertRaises(AssertionError):
            paid.ceiling(p,h,2)

    def test_missing_price(self):
        r = wire(renewal())
        r['certificate']['prices'].pop()
        with self.assertRaises(AssertionError):
            paid.verify(r['problem'],r['certificate'])

    def test_optimism(self):
        r = wire(renewal())
        r['certificate']['prices'] = ['3/4']*r['keys']
        with self.assertRaises(AssertionError):
            paid.verify(r['problem'],r['certificate'])

    def test_wrong_menu(self):
        p,_ = paid.fixture()
        p['nodes']['q']['actions']['try']['charge'] = eye(2,'1/8')
        with self.assertRaises(AssertionError):
            paid.verify(p,renewal()['certificate'])

    def test_no_streak(self):
        self.assertEqual(paid.timeout(3,2),1)
        self.assertEqual(paid.timeout(3,3),Q(7,8))
        self.assertEqual(paid.timeout(3,4),Q(13,16))


if __name__ == '__main__':
    unittest.main()
