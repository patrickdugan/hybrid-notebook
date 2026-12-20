"""Check cached labels, independent counts, analytic gradients, ideal readouts and totals."""
import csv, unittest, subprocess, tempfile
from collections import Counter
from decoder import *
from base import forward,backward
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
sys.path.insert(0,str(Path('../QTP-07').resolve()))
import run as q7
os.environ.pop('CACHE64',None)

def derivative(fun,w):
    fd=np.array([(fun(w+d)[0]-fun(w-d)[0])/2e-6 for d in np.eye(len(w))*1e-6])
    np.testing.assert_allclose(fun(w)[1],fd,atol=2e-8,rtol=1e-5)

class Study(unittest.TestCase):
    def setUp(self):
        r=np.random.default_rng(23)
        self.x=r.normal(size=(19,13))
        self.p,self.q=softmax(r.normal(size=(2,19,8)),axis=2)
        self.y=r.integers(0,8,19)
        self.r=r

    def test_gate_gradients(self):
        x,p,q=self.x,self.p,self.q
        for h in ('phase','matched','refit'):
            w=self.r.normal(size=13 if h=='refit' else 26)
            derivative(lambda w:loss(w,x,p[:,0],q[:,0],np.sqrt(p*q).sum(1),h),w)
        derivative(lambda w:product_loss(w,np.log(p),np.log(q),self.y),np.array([.3,.45]))

    def test_conditional_gradients(self):
        for h in q7.variants:
            tok=q7.tokens(self.p,self.q,h)
            derivative(lambda w:q7.objective(w,self.x,tok,self.y,.001),self.r.normal(0,.25,13*len(tok)))

    def test_neural_gradient(self):
        x=self.r.integers(0,4,(9,3)); y=self.y[:9]%4
        w=[self.r.normal(size=s)*.2 for s in [(4,16),(48,5),(5,),(5,4),(4,)]]
        grads=backward(w,x,y,*forward(w,x))
        ds=[self.r.normal(size=s.shape) for s in w]
        def val(h):
            p=forward([a+h*b for a,b in zip(w,ds)],x)[-1]
            return -np.log(p[np.arange(len(y)),y]).mean()
        self.assertAlmostEqual((val(1e-6)-val(-1e-6))/2e-6,sum((g*d).sum() for g,d in zip(grads,ds)),places=7)

    def test_postselection(self):
        x,p,q=self.x,self.p,self.q
        w=self.r.normal(0,.3,26)
        a,b,c,_=signals(w,x,'phase')
        expected=probabilities('phase',w,x,p,q)
        for i in range(len(p)):
            state=np.r_[np.sqrt(a[i]*p[i]),np.sqrt(b[i]*q[i])]/np.sqrt(a[i]+b[i])
            qc=QuantumCircuit(4)
            qc.initialize(state,range(4))
            qc.p(np.arccos(c[i]),3)
            qc.h(3)
            post=Statevector.from_instruction(qc).probabilities()[:8]
            np.testing.assert_allclose(post/post.sum(),expected[i],atol=1e-12,rtol=0)

    def test_observables(self):
        _,_,z,x=q7.tokens(self.p,self.q,'bloch')
        np.testing.assert_allclose(z*z+x*x,1.,atol=2e-14)
        for i in range(19):
            a,b=self.p[i,2],self.q[i,2]
            psi=Statevector(np.sqrt(np.array([a,b])/(a+b)))
            qc=QuantumCircuit(1);qc.h(0)
            self.assertAlmostEqual(z[i,2],np.diff(psi.probabilities())[-1]*-1,places=13)
            self.assertAlmostEqual(x[i,2],-np.diff(psi.evolve(qc).probabilities())[-1],places=13)

    def test_counter_and_causality(self):
        # No held-out update. Changing a target must leave its prediction identical.
        d=self.r.integers(0,5,1231,dtype='u1')
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp)
            def collect(a):
                a.tofile(out/'input')
                subprocess.run([str((root/'notebook').resolve()),str(out/'input'),'5',str(out/'p'),str(out/'c')],check=True)
                return np.fromfile(out/'p',dtype='f').reshape(-1,5)
            actual=collect(d)
            n=len(d)
            parts=np.split(d,[6*n//10,8*n//10,9*n//10]);a=parts[0]
            rows=[]
            for part in parts[1:]:
                for t in range(12,len(part)):
                    for k in range(9):
                        ids=[j for j in range(12,len(a)) if bytes(a[j-k:j])==bytes(part[t-k:t])]
                        if not ids:break
                        counts=np.bincount(a[ids],minlength=5)
                        T=np.count_nonzero(counts)
                        p=(counts+T*p)/(len(ids)+T) if k else (counts+.5)/(len(ids)+2.5)
                    rows.append(p)
            np.testing.assert_allclose(actual,rows,atol=4e-8)
            idx=6*n//10+12
            d[idx]=(d[idx]+1)%5
            tmp2=collect(d)
            np.testing.assert_array_equal(tmp2[0],actual[0])
            np.testing.assert_array_equal(tmp2[13:],actual[13:])

    def test_published_metrics(self):
        for folder,corpora in [(Path('results'),works),(Path('../QTP-07/results'),q7.works)]:
            s=json.loads((folder/'summary.json').read_text())
            for work in corpora:
                scores=[]
                for seed in seeds:
                    d=json.loads((folder/f'{work}{seed}.json').read_text())
                    with np.load(folder/f'{work}{seed}_blocks.npz') as f:
                        totals=f['sums'].sum(1)/f['lengths'].sum()
                        names=f['heads'].tolist()
                    for (bpc,acc),h in zip(totals,names):
                        self.assertAlmostEqual(bpc,d['test'][h]['bpc'],places=9)
                        self.assertAlmostEqual(acc,d['test'][h]['top1'],places=10)
                    scores.append(totals)
                for a,name in zip(np.mean(scores,axis=0),names):
                    self.assertAlmostEqual(a[0],s[work][name]['bpc'],places=9)

if __name__=='__main__':
    unittest.main(verbosity=2)
