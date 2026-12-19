import csv
import json
import tempfile
import unittest
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

import fixture as f
import models as m
from qtp03 import analyze as old
from . import panels, train, diagnostic

OUT = panels.HERE/'results'

def circuit(w, x):
    angles = w[:30].reshape(6,5) @ np.r_[x,1.]
    qc = QuantumCircuit(2)
    for q in range(2):
        qc.ry(angles[q],q)
        qc.rz(angles[2+q],q)
    if len(w)==31:
        qc.rzz(w[-1],0,1)
    for q in range(2):
        qc.rx(angles[4+q],q)
    return qc

class Frozen(unittest.TestCase):
    def test_regeneration(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp)/'check.csv'
            panels.generate(target)
            self.assertEqual(f.digest(target),f.digest(panels.FILE))

    def test_leakage_and_labels(self):
        eligible, prior = panels.history()
        seen = {f.state(p) for p in prior}
        seven = {p[:7] for p in prior}
        used, eight = set(),set()
        with panels.FILE.open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(len(rows),3072)
        for x,y,ps in panels.load().values():
            roots = {p[:6] for p in ps}
            self.assertEqual(len(roots),512)
            self.assertTrue(used.isdisjoint(roots))
            used.update(roots)
            for xx,yy,p in zip(x,y,ps,strict=True):
                self.assertEqual(len(p),10)
                self.assertNotIn(p[:7],seven)
                self.assertNotIn(p[:8],eight)
                eight.add(p[:8])
                h = f.state(p)
                self.assertNotIn(h,seen)
                seen.add(h)
                np.testing.assert_array_equal(xx*f.SCALE,h)
                s = f.scores(h)
                self.assertEqual(s.index(max(s)),yy)
        self.assertEqual(used,set(eligible))
        self.assertEqual(len(seen),10240)
        for row in rows:
            s = sorted(f.scores(f.state(row['prefix'])),reverse=True)
            self.assertEqual(int(row['gap']),s[0]-s[1])

class Ablation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fits = train.load_fits(OUT/'fits.jsonl')
        cls.fresh = panels.load()

    def test_pairing(self):
        for seed in panels.SEEDS:
            w = train.weights(self.fits,seed)
            np.testing.assert_array_equal(m.initial('phase',seed),m.initial('mixer',seed))
            np.testing.assert_array_equal(w['drop'],w['phase'][:-1])
            self.assertEqual([len(w[h]) for h in train.HEADS],[31,30,31,30])
            np.testing.assert_array_equal(train.nozz(w['drop'])[10:20],w['phase'][10:20])

    def test_local_gradient(self):
        x,y = self.fresh['A'][:2]
        w = m.initial('phase',3013)[:30]
        fun = lambda v: train.objective(v,x[:27],y[:27])
        d = 1e-6*np.eye(30)
        fd = [(fun(w+t)[0]-fun(w-t)[0])/2e-6 for t in d]
        np.testing.assert_allclose(fun(w)[1],fd,rtol=1e-5,atol=2e-8)

    def test_statevectors_and_concurrence(self):
        for i,seed in enumerate(panels.SEEDS):
            w = train.weights(self.fits,seed)
            w['product_gate'],_ = diagnostic.product_weights(w['phase'])
            for x,_,_ in self.fresh.values():
                xx=x[31*i]
                for h in ('phase','local','drop','product_gate'):
                    qc = circuit(w[h],xx)
                    self.assertEqual(qc.count_ops().get('rzz',0),int(h=='phase'))
                    self.assertEqual(qc.count_ops()['rz'],2)
                    state = Statevector.from_instruction(qc)
                    name = 'local' if h=='product_gate' else h
                    np.testing.assert_allclose(state.probabilities(),
                        train.predict(name,w[h],xx[None])[0],atol=2e-14,rtol=0)
                    c = 2*abs(np.linalg.det(state.data.reshape(2,2)))
                    expected = 0.
                    if h=='phase':
                        a = m.encode('phase',w[h],xx[None])[0]
                        expected = abs(np.sin(a[0])*np.sin(a[1])*np.sin(w[h][-1]))
                    self.assertAlmostEqual(c,expected,places=13)

    def test_all_local_probabilities(self):
        x = np.vstack([d[0] for d in self.fresh.values()])
        for seed in panels.SEEDS:
            weights = train.weights(self.fits,seed)
            for h in ('local','drop'):
                w = weights[h]
                a = np.column_stack([x,np.ones(len(x))]) @ w.reshape(6,5).T
                ry,rz,rx = np.split(a,3,axis=1)
                z = np.cos(ry)*np.cos(rx) + np.sin(ry)*np.sin(rz)*np.sin(rx)
                p = (1+z[:,0,None]*m.Z[0])*(1+z[:,1,None]*m.Z[1])/4
                np.testing.assert_allclose(p,train.predict(h,w,x),atol=3e-14,rtol=0)

class Results(unittest.TestCase):
    def test_paired_summary(self):
        summary = json.loads((OUT/'summary.json').read_text())
        self.assertEqual(f.digest(panels.FILE),summary['fresh_sha256'])
        self.assertEqual(f.digest(OUT/'fits.jsonl'),summary['fits_sha256'])
        with np.load(OUT/'audit.npz') as d:
            pred,y,boot = d['pred'],d['y'],d['bootstrap']
            self.assertEqual(pred.shape,(32,4,3072))
            self.assertEqual(boot.shape,(10000,3,4))
        hits = (pred==y).sum(axis=-1)
        for key,r in summary['pairs'].items():
            a,b = [train.HEADS.index(k) for k in key.split('-')]
            delta = hits[:,a]-hits[:,b]
            self.assertAlmostEqual(r['delta'],delta.mean()/3072)
            self.assertEqual(r['wins_ties_losses'],[(delta>0).sum(),(delta==0).sum(),(delta<0).sum()])
            dis = r['disagreements']
            self.assertEqual(dis['first_wins']-dis['second_wins'],delta.sum())
            self.assertEqual(dis['n'],(pred[:,a]!=pred[:,b]).sum())
            np.testing.assert_allclose(r['crossed_ci'],old.ci((boot[:,:,a]-boot[:,:,b]).mean(1)))
        raw = (pred==y).transpose(0,2,1).reshape(32,3,512,2,4)
        np.testing.assert_array_equal(old.bootstrap(raw,draws=200),boot[:200])

    def test_diagnostic(self):
        summary = json.loads((OUT/'summary.json').read_text())
        d = json.loads((OUT/'diagnostic.json').read_text())
        self.assertEqual(d['drop']['delta'],summary['pairs']['phase-drop']['delta'])
        self.assertEqual(d['drop']['crossed_ci'],summary['pairs']['phase-drop']['crossed_ci'])
        with (OUT/'diagnostic.csv').open() as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(len(rows),32)
        self.assertTrue(all(abs(float(r['residual']))<=np.pi/2 for r in rows))
        self.assertEqual(d['net_hits_all'],sum(int(r['phase'])-int(r['drop']) for r in rows))
