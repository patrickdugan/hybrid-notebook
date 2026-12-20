"""QTP-07 interactive next-character prediction. See README for setup."""
import sys,os,subprocess,tempfile,argparse,time,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'QTP-06'))
from run import *
from base import forward, root
ALPHABET=np.array([9,10,13,*range(32,127)],dtype='u1')
def ids(b):
    b=np.frombuffer(b,dtype='u1')
    z=np.searchsorted(ALPHABET,b)
    if np.any(z>=len(ALPHABET)) or np.any(ALPHABET[z]!=b):
        raise ValueError('Use printable ASCII, tab, CR or LF')
    return z.astype('u1')

class Notebook:
    def __init__(self,book):
        self.path=root/(book+'.index')
        if not self.path.exists():
            file=here/'data'/(book+'.txt')
            sha={s.split()[1]:s.split()[0] for s in (here/'PLAN.sha256').read_text().splitlines()}
            assert hashlib.sha256(file.read_bytes()).hexdigest()==sha['data/'+file.name]
            with tempfile.TemporaryDirectory(dir=root) as d:
                encoded=Path(d)/'encoded'
                ids(file.read_bytes()).tofile(encoded)
                exe=Path(d)/'index'
                subprocess.run(['g++','-O3','-std=c++17',str(here.parent/'QTP-06/notebook.cpp'),'-o',exe],check=True)
                tmp=Path(d)/'built'
                subprocess.run([exe,encoded,str(len(ALPHABET)),tmp],check=True)
                tmp.replace(self.path)
        n,m=map(int,np.fromfile(self.path,dtype='u8',count=2))
        assert self.path.stat().st_size==16+8*n+4*(n+1+m)
        def mmap(dtype,off,size):
            return np.asarray(np.memmap(self.path,dtype=dtype,mode='r',offset=off,shape=(size,)))
        self.keys=mmap('u8',16,n)
        self.start=mmap('u4',16+n*8,n+1)
        self.edges=mmap('u4',16+n*8+4*(n+1),m)
    def lookup(self,h):
        keys=[1]
        v=0
        for j,b in enumerate(h[-8:][::-1]):
            v+=int(b)<<(7*j)
            keys.append((1<<(7*(j+1)))+v)
        rows=self.keys.searchsorted(np.asarray(keys,dtype='u8'))
        q=np.zeros(len(ALPHABET))
        for k,(key,i) in enumerate(zip(keys,rows)):
            if i==len(self.keys) or key!=self.keys[i]:break
            edge=self.edges[self.start[i]:self.start[i+1]]
            count=edge>>7
            n,types=int(count.sum()),len(count)
            denom=n+(types if k else len(q)*.5)
            if k: q*=types/denom
            else: q.fill(.5/denom)
            q[edge&127]+=count/denom
            stat=(k,n,types)
        return q.astype('f'),stat

class Model:
    def __init__(self,book,seed):
        name=book+str(seed)
        self.notebook=Notebook(book)
        with np.load(here/'results'/(name+'.npz')) as a:
            self.w=list(a.values())
        r=json.loads((here/'results'/(name+'.json')).read_text())
        self.mu=np.array(r['mean']);self.sd=np.array(r['std'])
        self.coef={k:np.array(s['weights']) for k,s in r['fit'].items()}
    def predict(self,prefix,head='bloch'):
        if len(prefix)<12: raise ValueError('Provide at least 12 characters')
        h=ids(prefix[-12:])
        p=forward(self.w,h[None],True)[-1]
        if head=='neural':return p[0]
        raw,ctx=self.notebook.lookup(h)
        q=normalized(raw[None])
        if head=='notebook':return q[0]
        x=np.ones((1,1)) if head=='static' else np.clip((context(p,q,np.array([ctx]))-self.mu)/self.sd,-5,5)
        return softmax(logits(self.coef[head],x,tokens(p,q,head))[0])

def benchmark(book):
    model=Model(book,6001)
    buf=(here/'data'/(book+'.txt')).read_bytes()
    (n,k,l),y,ctx,p0,q0=cached(book,6001)
    start=len(buf)-l
    rng=np.random.default_rng(70771)
    arms=['neural','notebook','static','adaptive','bloch','polynomial','periodic']
    vals={k:[] for k in arms}
    for j,i in enumerate(rng.choice(l,1088,replace=False)):
        prefix=buf[start+i-12:start+i]
        q,s=model.notebook.lookup(ids(prefix))
        np.testing.assert_array_equal(q,q0[n+k+i])
        np.testing.assert_array_equal(s,ctx[n+k+i])
        for arm in rng.permutation(arms):
            begin=time.perf_counter_ns()
            p=model.predict(prefix,arm)
            choice=p.argmax()
            elapsed=time.perf_counter_ns()-begin
            if j>=64:vals[arm].append(elapsed)
            if arm=='bloch':
                a=normalized(p0[n+k+i:n+k+i+1]);b=normalized(q[None])
                x=np.clip((context(a,b,np.array([s]))-model.mu)/model.sd,-5,5)
                ref=softmax(logits(model.coef[arm],x,tokens(a,b,arm))[0])
                # Float32 GEMV/GEMM rounding on single vs batched neural evaluation.
                np.testing.assert_allclose(p,ref,rtol=0,atol=2e-5)
    return {'index_bytes':model.notebook.path.stat().st_size,
        'timing_us':{n:(np.percentile(t,[50,95])/1000).tolist() for n,t in vals.items()}}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('prefix',nargs='?',default='Call me Ishmael')
    parser.add_argument('--book',choices=works,default='moby')
    parser.add_argument('--seed',type=int,choices=seeds,default=6001)
    parser.add_argument('--head',choices=(*variants,'neural','notebook'),default='bloch')
    parser.add_argument('--benchmark',action='store_true')
    opt=parser.parse_args()
    with threadpool_limits(limits=1):
        if opt.benchmark:
            timing={b:benchmark(b) for b in works}
            print(timing)
            (here/'results'/'inference.json').write_text(json.dumps(timing,indent=2)+'\n')
        else:
            model=Model(opt.book,opt.seed)
            p=model.predict(opt.prefix.encode('ascii'),opt.head)
            for i in p.argsort()[::-1][:5]:
                print(repr(chr(ALPHABET[i])),f'{p[i]:.3%}')
