#!/usr/bin/env python3
"""Six finite public-toy application CPU preflights. No hardware submission."""
import os
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'): os.environ[key]='1'
import argparse, hashlib, json, math, statistics, struct, time
from pathlib import Path
from fractions import Fraction as F
from itertools import product
import numpy as np
from scipy.stats import binom
P=Path(__file__).resolve().parent
MODULI=(7,15,21); QLIST=(16,32,64); ACCEPT=(5,6,10,11)
DATA=json.loads((P/'inputs.json').read_text())
HISTS=np.asarray(list(DATA['synth'].values())+list(DATA['recycle'].values()),dtype=np.int64)
assert HISTS.shape==(20,16) and np.all(HISTS.sum(axis=1)==1024)

def labels(N,Q): return np.array([pow(2,x,N) for x in range(Q)],dtype=np.int64)
def classes(N,Q): return np.eye(N,dtype=np.float64)[labels(N,Q)].T
# Separate dense and FFT formulations; labels are generated from the public multiplication.
def ideal_dense(N,Q):
    X=classes(N,Q); k=np.arange(Q); D=np.exp(-2j*np.pi*np.outer(k,k)/Q)
    return (np.abs(X@D)**2).sum(axis=0)/(Q*Q)
def ideal_fft(N,Q): return (np.abs(np.fft.fft(classes(N,Q),axis=1))**2).sum(axis=0)/(Q*Q)
def ideal_lag(N,Q):
    x=labels(N,Q); a=np.array([np.count_nonzero(x==np.roll(x,j)) for j in range(Q)],dtype=np.float64)
    return np.fft.fft(a).real/(Q*Q)
def tv(a,b): return float(np.abs(a-b).sum()/2)
def accepted(N,Q):
    if N==7 and Q==16:return list(ACCEPT)
    # Toy scoring only: independently determine the order, then nearest bins
    # to nonzero reduced phases. This order is never used in synthesis/evaluation.
    r=next(i for i in range(1,N) if pow(2,i,N)==1)
    return sorted({(2*k*Q+r)//(2*r) for k in range(1,r) if math.gcd(k,r)==1})
def masks(N,Q):
    m=Q.bit_length()-1; y=np.arange(Q); A=np.isin(y,accepted(N,Q))
    return np.array([np.ones(Q,dtype=np.int64),A,*[(y>>i)&1 for i in range(m)],*[(y>>(m-2))==i for i in range(4)]],dtype=np.int64)
def compile_rank(H):
    # Exact elimination with expression of each reduced row in original selected rows.
    rows,cols=H.shape; piv=[]; ids=[]; dec=[]
    for i in range(rows):
        a=[F(int(x)) for x in H[i]]; c=[F(0)]*rows
        for col,v,e in piv:
            t=a[col]; a=[x-t*y for x,y in zip(a,v)]; c=[x+t*y for x,y in zip(c,e)]
        col=next((j for j,z in enumerate(a) if z),None)
        if col is not None:
            t=a[col]; idx=len(ids); ids.append(i); e=[-x/t for x in c];e[idx]=1/t
            piv.append((col,[x/t for x in a],e));c=[F(0)]*rows;c[idx]=F(1)
        dec.append(c)
    B=H[ids]; rational=[x[:len(ids)] for x in dec]; den=math.lcm(*(x.denominator for row in rational for x in row))
    C=np.array([[int(x*den) for x in row] for row in rational],dtype=np.int64)
    assert np.array_equal(C@B,den*H)
    return B,C,den

def summary_special(N,Q,x):
    m=Q.bit_length()-1; cols=[x.sum(axis=1),x[:,accepted(N,Q)].sum(axis=1)]
    for i in range(m): cols.append(x.reshape(len(x),-1,2,1<<i)[:,:,1,:].sum(axis=(1,2)))
    cols.extend(x.reshape(len(x),4,Q//4).sum(axis=2).T)
    return np.stack(cols,axis=1)
def synthetic_hists(N,Q,seed,rows=128):
    p=ideal_fft(N,Q); p=np.maximum(p,0); p/=p.sum(); rng=np.random.default_rng(seed)
    # Asymmetric model: shifted ideal plus nonuniform noise. No hardware prediction.
    out=[]
    for i in range(rows):
        w=.18+.65*((i%17)/16); q=w*np.roll(p,i%3)+(1-w)*rng.dirichlet(np.ones(Q)*2)
        out.append(rng.multinomial(2048,q))
    return np.asarray(out,dtype=np.int64)

def timed(fn,reps=7,inner=1):
    obs=[]; cp=[]
    for _ in range(reps):
        s=time.perf_counter_ns();c=time.process_time_ns()
        for __ in range(inner): result=fn()
        cp.append((time.process_time_ns()-c)/inner);obs.append((time.perf_counter_ns()-s)/inner)
    return {'wall_ns':obs,'cpu_ns':cp,'median_ns':statistics.median(obs)}
def app01(do_timing):
    records=[]; error=0.; checks=0; coeff=0; tv_error=0.
    for N,Q in product(MODULI,QLIST):
        H=masks(N,Q);B,C,den=compile_rank(H);X=synthetic_hists(N,Q,260101+N*100+Q)
        if (N,Q)==(7,16):X=np.vstack([HISTS,X])
        direct=X@H.T; rank=(X@B.T)@C.T;assert np.all(rank%den==0);assert np.array_equal(rank//den,direct) and np.array_equal(summary_special(N,Q,X),direct)
        checks+=2*direct.size;coeff+=H.size
        p=ideal_fft(N,Q);p0=ideal_dense(N,Q);p1=ideal_lag(N,Q)
        error=max(error,float(np.max(abs(p-p0))),float(np.max(abs(p-p1))));tv_error=max(tv_error,tv(p,p0),tv(p,p1));assert abs(p.sum()-1)<1e-12 and min(p)>-1e-12
        # All summary outputs and no per-bin output in this timing stratum. Cold includes plan creation.
        record={'N':N,'Q':Q,'histograms':len(X),'outputs':len(H),'rank':len(B),'den':den,'raw_bytes_per_hist':8*Q,'rank_bytes_per_hist':8*len(B),'summary_bytes_per_hist':8*len(H),'basis_bytes':B.nbytes,'decoder_bytes':C.nbytes,'full_tv_requires_raw':True}
        if do_timing:
            def cold_rank():
                b,c,d=compile_rank(H);return ((X@b.T)@c.T)//d
            methods={'matrix':lambda:X@H.T,'special':lambda:summary_special(N,Q,X),'rank':lambda:((X@B.T)@C.T)//den,'rank_cold':cold_rank}
            # ordinary predeclared result cache is the strongest warm comparator;
            # its output-copy cost is charged equally to rank counter decode.
            records_cache=direct.copy(); stored=X@B.T
            methods.update({'warm_result_cache':lambda:records_cache.copy(),'warm_basis_cache':lambda:(stored@C.T)//den})
            for k,fun in methods.items():assert np.array_equal(fun(),direct)
            record['timing']={k:timed(v,inner=100 if k!='rank_cold' else 2) for k,v in methods.items()}
            record['fourier']={k:timed(lambda fn=fn:fn(N,Q),inner=30) for k,fn in [('dense',ideal_dense),('fft',ideal_fft),('lag_fft',ideal_lag)]}
        records.append(record)
    assert error<1e-12 and tv_error<1e-12
    out={'records':records,'exact_count_checks':checks,'row_coordinate_checks':coeff,'max_probability_error':error,'max_tv_error':tv_error}
    if do_timing:
        s=lambda name:sum(r['timing'][name]['median_ns'] for r in records)
        out['warm_ratio']=s('warm_basis_cache')/s('warm_result_cache');out['cold_ratio']=s('rank_cold')/min(s('matrix'),s('special'));out['gates']=[out['warm_ratio']<=.85,out['cold_ratio']<=1.05]
    return out

def pooled():
    L=[];E=[]
    for context,cmd in product(('static','dynamic'),(0,3)):
        def xy(t):
            v=[DATA['ramsey'][f'{context}_{t}_p{cmd}_{ax}'] for ax in ('X','Y')]
            assert all(sum(x)==256 for x in v)
            return complex(*[(sum(x[:8])-sum(x[8:]))/256 for x in v])
        L.append(xy('late'));E.append(xy('early'))
    L=np.array(L);E=np.array(E);z=np.vdot(L,E)/np.vdot(L,L);return L,E,z
LAWS=('exp','gauss','twofreq','event','alias')
def factor(law,t,r,theta):
    if law=='event':return np.ones_like(r,dtype=complex) if t==0 else r*np.exp(1j*theta)
    amp=r**t if law=='exp' else np.cos(t*np.arccos(r)) if law=='twofreq' else r**(t*t)
    return amp*np.exp(1j*(theta+(2*np.pi if law=='alias' else 0))*t)
def draw_complex(z,n,rng):
    a=np.clip(z.real,-1,1);b=np.clip(z.imag,-1,1)
    return (2*rng.binomial(n,(1+a)/2)/n-1)+1j*(2*rng.binomial(n,(1+b)/2)/n-1)
def app02():
    L,E,z=pooled(); assert abs(abs(z)-.77386176)<1e-7
    # 3 contexts x 2 commands; use archived static/dynamic late directions,
    # clip length to .98 for explicitly hypothetical valid Bloch vectors.
    base=np.array([[.98+.0j,.98+0j],L[:2],L[2:]])
    base=base/np.maximum(1,np.abs(base)/.98);rs=np.clip(abs(z)*np.array([1.12,1.02,.98]),.05,.98)[:,None];ts=np.angle(z)*np.array([.65,.95,1.05])[:,None]
    rng=np.random.default_rng(260202);trials=1024;results=[]
    for n,truth in product((256,1024,4096),LAWS+('mixture',)):
        def mean(t):
            f=.6*factor('gauss',t,rs,ts)+.4*factor('exp',t,rs,ts) if truth=='mixture' else factor(truth,t,rs,ts)
            return base*f
        # new training windows and independent holdout 2T; no observed test input used in fit.
        train={t:draw_complex(np.broadcast_to(mean(t),(trials,3,2)),n,rng) for t in (0,1,1.5)}
        L0=train[0];Z=(np.conj(L0)*train[1]).sum(axis=2,keepdims=True)/np.maximum((abs(L0)**2).sum(axis=2,keepdims=True),1e-9);r=np.clip(abs(Z),.02,1);th=np.angle(Z)
        pred=lambda law,t:L0*factor(law,t,r,th)
        err=np.stack([np.mean(abs(pred(law,1.5)-train[1.5])**2,axis=(1,2)) for law in LAWS],axis=1)
        sel=np.argmin(err,axis=1);allpred=np.stack([pred(law,2) for law in LAWS],axis=1);chosen=allpred[np.arange(trials),sel]
        hold=draw_complex(np.broadcast_to(mean(2),(trials,3,2)),n,rng)
        persistence=train[1.5];linear=2*train[1.5]-train[1];linear=linear/np.maximum(1,abs(linear))
        def mse(v,ref):return float(np.mean(abs(v-ref)**2))
        results.append({'shots_per_cell':n,'truth':truth,'selected':{law:int(np.count_nonzero(sel==i)) for i,law in enumerate(LAWS)},'true_mse':{k:mse(v,mean(2)) for k,v in [('selected',chosen),('persist',persistence),('linear',linear)]},'heldout_mse':{k:mse(v,hold) for k,v in [('selected',chosen),('persist',persistence),('linear',linear)]}})
    # Logical schedule registry: 3 contexts x 2 commands x 4 durations x 2 quadratures x 2 windows.
    registry=[]
    for window,context,cmd,ticks,axis in product((0,1),('idle','static','dynamic'),(0,3),(0,1024,1536,2048),('X','Y')):
        registry.append({'id':f'w{window}_{context}_p{cmd}_{ticks}_{axis}','window':window,'context':context,'command':cmd,'target_gap_ticks':ticks,'axis':axis,'early':ticks>0,'ideal_witness_mean':1 if axis=='X' else 0,'physical_schedule_verified':False})
    assert len(registry)==96
    def sched_gate(reg,obs):
        return set(obs)=={x['id'] for x in reg} and all(abs(obs[x['id']]['gap_ticks']-x['target_gap_ticks'])<=6 and obs[x['id']]['ordering_ok'] and obs[x['id']]['context']==x['context'] for x in reg)
    exact={x['id']:{'gap_ticks':x['target_gap_ticks'],'ordering_ok':True,'context':x['context']} for x in registry};assert sched_gate(registry,exact)
    for field,val in [('gap_ticks',7),('ordering_ok',False),('context','wrong')]:
        wrong={k:v.copy() for k,v in exact.items()};wrong[registry[0]['id']][field]=val;assert not sched_gate(registry,wrong)
    wrong=exact.copy();del wrong[registry[0]['id']];assert not sched_gate(registry,wrong)
    return {'endpoint':[float(z.real),float(z.imag)],'modulus':float(abs(z)),'phase_deg':float(np.angle(z)*180/np.pi),'raw_means':16,'trials_per_cell':trials,'records':results,'logical_registry':registry,'synthetic_schedule_negative_controls':4}

# Retained work register: explicit physical-basis density matrices; no spectator transfer.
PAIRS=((1,2),(1,4),(2,4));ORBIT=(1,2,4)
def pair_state(i,j):
    v=np.zeros(8,complex);v[[i,j]]=1/np.sqrt(2);return np.outer(v,v.conj())
def channel(rho,phase,visibility,leak,mix=0.):
    # Diagonal phase, unitary in-orbit rotation, dephasing, trace-preserving leakage replacement.
    D=np.ones(8,complex);D[list(ORBIT)]=np.exp(1j*np.array(phase));r=D[:,None]*rho*D.conj()[None,:]
    if mix:
        U=np.eye(8,dtype=complex);c,s=np.cos(mix),np.sin(mix);U[1,1]=U[2,2]=c;U[1,2]=-s;U[2,1]=s;r=U@r@U.conj().T
    r=visibility*r+(1-visibility)*np.diag(np.diag(r));w=np.zeros((8,8),complex);w[0,0]=np.trace(r);r=(1-leak)*r+leak*w
    return r
def correction(rho,phase):
    d=np.ones(8,complex);d[list(ORBIT)]=np.exp(1j*np.array(phase));return d[:,None]*rho*d.conj()[None,:]
def witness(r,i,j,axis):
    pop=float((r[i,i]+r[j,j]).real);z=2*r[j,i];mu=float(z.real if axis=='X' else z.imag);p=np.array([(pop+mu)/2,(pop-mu)/2,1-pop]);assert min(p)>-1e-12 and abs(p.sum()-1)<1e-12;return np.maximum(p,0)/np.maximum(p,0).sum()
def counts_witness(r,i,j,axis,n,rng):return rng.multinomial(n,witness(r,i,j,axis))
def signmean(count):return (int(count[0])-int(count[1]))/int(sum(count))
def wrap(x):return float(np.angle(np.exp(1j*x)))
SCENARIOS={
'phase':([0,-1.0,.9],.91,.01,0.,[0,-1.0,.9]),
'leakage':([0,-1.0,.9],.91,.11,0.,[0,-1.0,.9]),
'drift':([0,-1.0,.9],.91,.01,0.,[0,.8,-.8]),
'mixing':([0,-1.0,.9],.88,.02,.62,[0,-1.0,.9]),
'attenuation':([0,-.05,.05],.65,.01,0.,[0,-.05,.05])}
def app03():
    rng=np.random.default_rng(260303);out=[];n=4096;K=18;ed=math.sqrt(4*math.log(2*K/.05)/n);er=math.sqrt(math.log(2*K/.05)/(2*n));checks=0
    for name,(trainphase,vis,leak,mix,testphase) in SCENARIOS.items():
        train=[];angles=[]
        for i,j in PAIRS:
            rho=channel(pair_state(i,j),trainphase,vis,leak,mix);assert np.linalg.eigvalsh(rho).min()>-1e-12;counts=[counts_witness(rho,i,j,a,n,rng) for a in ('X','Y')];z=complex(*(signmean(x) for x in counts));angles.append(float(np.angle(z)));train.append([v.tolist() for v in counts]);checks+=2
        est=[0.,angles[0],angles[1]];closure=wrap(angles[0]+angles[2]-angles[1]);arms={};expected={}
        for arm in ('idle','uncorrected','corrected','sham'):
            means=[]; leaks=[];rows=[];ex=[]
            for i,j in PAIRS:
                r=pair_state(i,j) if arm=='idle' else channel(pair_state(i,j),testphase,vis,leak,mix)
                if arm=='corrected':r=correction(r,-np.array(est))
                if arm=='sham':r=correction(r,est)
                assert np.linalg.eigvalsh(r).min()>-1e-12 and abs(np.trace(r)-1)<1e-12
                x,y=[counts_witness(r,i,j,a,n,rng) for a in ('X','Y')];means.append(signmean(x));leaks.append(int(x[2])/n);rows.append([x.tolist(),y.tolist()]);ex.append([float((2*r[j,i]).real),float((2*r[j,i]).imag),float(1-(r[i,i]+r[j,j]).real)]);checks+=2
            arms[arm]={'X':means,'leak':leaks,'counts':rows};expected[arm]=ex
        improvement=min(arms['corrected']['X'][k]-arms[a]['X'][k]-ed for k in range(3) for a in ('uncorrected','sham'))
        leakage=max(arms['corrected']['leak'])+er;gate=improvement>0 and leakage<=.05 and abs(closure)<=.15
        out.append({'scenario':name,'train_counts':train,'estimated_phases':est,'closure':closure,'arms':arms,'expected':expected,'min_improvement_lower':improvement,'max_leakage_upper':leakage,'gate':bool(gate)})
    return {'shots_per_pub':n,'family':K,'difference_halfwidth':ed,'rate_halfwidth':er,'pair_quadrature_checks':checks,'records':out}

# Exact finite block instrument: repeated-squaring controlled multiplication,
# low output digits measured first, quantum work state retained between blocks.
def mulmat(N,k):
    d=1<<(N-1).bit_length(); U=np.zeros((d,d),complex)
    for x in range(d):U[k*x%N if x<N else x,x]=1
    return U
def kraus(N,Q,offset,size,prefix,outdigit):
    # Count powers at exponent positions from most significant towards least.
    m=Q.bit_length()-1; B=1<<size; shift=m-offset-size; y=prefix+(outdigit<<offset)
    d=1<<(N-1).bit_length();K=np.zeros((d,d),complex)
    for x in range(B):K+=np.exp(-2j*np.pi*x*(1<<shift)*y/Q)*mulmat(N,pow(2,x*(1<<shift),N))/B
    return K
def block_probs(N,Q,sizes,noise=None,fix=None,bit_error=0.):
    assert sum(sizes)==Q.bit_length()-1
    d=1<<(N-1).bit_length();r=np.zeros((d,d),complex);r[1,1]=1;states={0:r};off=0
    for stage,size in enumerate(sizes):
        B=1<<size;new={}
        for prefix,rho in states.items():
            for actual in range(B):
                K=kraus(N,Q,off,size,prefix,actual);R=K@rho@K.conj().T
                if stage==0 and noise is not None:
                    R=channel(R,*noise)
                    if fix is not None:R=correction(R,fix)
                for record in range(B):
                    if stage==0 and bit_error:
                        k=(actual^record).bit_count();p=bit_error**k*(1-bit_error)**(size-k)
                    else:p=float(actual==record)
                    if p:
                        y=prefix+(record<<off);new[y]=new.get(y,np.zeros((d,d),complex))+p*R
        states=new;off+=size
    p=np.array([np.trace(states[i]).real for i in range(Q)]);assert min(p)>-1e-12 and abs(p.sum()-1)<1e-12
    p=np.maximum(p,0);return p/p.sum()
def joint_power(n,p,alpha=.05):
    # Seven registered comparisons: four means, corrected-ref and corrected-over-two controls.
    w=math.sqrt(math.log(14/alpha)/(2*n));wd=math.sqrt(math.log(14/alpha)/n);k=np.arange(n+1);ok=k/n-w>.25
    jmin=math.floor(n*(.25+w))+1;maxref=np.floor(k+n*(.075-wd)+1e-12).astype(int)
    maxctl=np.ceil(k-n*wd-1e-12).astype(int)-1
    ref=np.maximum(0,binom.cdf(maxref,n,p['coherent'])-binom.cdf(jmin-1,n,p['coherent']))
    prob=float(np.sum(binom.pmf(k,n,p['corrected'])*ok*ref*binom.cdf(maxctl,n,p['uncorrected'])*binom.cdf(maxctl,n,p['sham'])))
    return prob

def app04(witness_receipt):
    ideal=ideal_fft(7,16);base=block_probs(7,16,[2,2]);assert tv(base,ideal)<1e-12
    result=[]
    for x in witness_receipt['records']:
        name=x['scenario'];_,vis,leak,mix,phase=SCENARIOS[name];noise=(phase,vis,leak,mix);est=np.array(x['estimated_phases']);arms={'coherent':ideal,'uncorrected':block_probs(7,16,[2,2],noise,None,.02),'corrected':block_probs(7,16,[2,2],noise,-est,.02),'sham':block_probs(7,16,[2,2],noise,est,.02)}
        for background in (0.,.75):
            probs={k:(1-background)*v+background/16 for k,v in arms.items()};p={k:float(v[list(ACCEPT)].sum()) for k,v in probs.items()}
            result.append({'scenario':name,'app03_gate':x['gate'],'uniform_background':background,'acceptance':p,'tv':{k:tv(v,ideal) for k,v in probs.items()},'probabilities':{k:v.tolist() for k,v in probs.items()},'conditional_gate_power':{str(n):joint_power(n,p) for n in (2048,4096,8192,16384)}})
    favorable={'coherent':672/2048,'corrected':.33,'uncorrected':580/2048,'sham':580/2048}
    return {'ideal_two_block_tv':tv(base,ideal),'records':result,'favorable_planning_rates':favorable,'favorable_conditional_power':{str(n):joint_power(n,favorable) for n in (2048,4096,8192,16384)},'hardware_gate':False,'hardware_blocker':'No live SDK, credentials, schedule/charge gate; historical available above reserve 2s.'}

# Exact finite reversible gate lists, each gate = target, tuple of (control, desired bit).
# Toy bound fixed by MODULI. These are logical MCX gates, not native transpilation.
def addgate(out,t,controls=()):
    assert t not in [i for i,b in controls] and len({i for i,b in controls})==len(controls);out.append((t,tuple(controls)))
def transposition(out,reg,a,b,ext=()):
    x=a;path=[a]
    for j in range(len(reg)):
        if (a^b)>>j&1:x^=1<<j;path.append(x)
    assert x==b
    for j in list(range(len(path)-1))+list(range(len(path)-3,-1,-1)):
        v,u=path[j:j+2];i=(v^u).bit_length()-1;addgate(out,reg[i],tuple(ext)+tuple((reg[k],(v>>k)&1) for k in range(len(reg)) if k!=i))
def perm_synth(reg,perm,ext=(),opt=False):
    assert sorted(perm)==list(range(1<<len(reg)));seen=set();g=[]
    for x in range(len(perm)):
        if x in seen:continue
        cycle=[];y=x
        while y not in seen:seen.add(y);cycle.append(y);y=perm[y]
        assert y==x
        if opt and len(cycle)>1:
            p=min(range(len(cycle)),key=lambda j:sum(2*(cycle[j]^u).bit_count()-1 for u in cycle if u!=cycle[j]));cycle=cycle[p:]+cycle[:p]
        for y in cycle[1:]:transposition(g,reg,cycle[0],y,ext)
    return g
def cmul_generic(N,k,opt=False):
    w=(N-1).bit_length();return perm_synth(list(range(1,w+1)),[k*x%N if x<N else x for x in range(1<<w)],[(0,1)],opt),1+w

def swap(g,i,j,ext):
    addgate(g,j,tuple(ext)+((i,1),));addgate(g,i,tuple(ext)+((j,1),));addgate(g,j,tuple(ext)+((i,1),))
def cmul_structured(N,k):
    w=(N-1).bit_length()
    if N!=(1<<w)-1 or k<=0 or k&(k-1):return cmul_generic(N,k,True)
    shift=(k.bit_length()-1)%w;g=[];cur=list(range(w));want=[(j-shift)%w for j in range(w)]
    for j in range(w):
        i=cur.index(want[j]);
        if i!=j:swap(g,j+1,i+1,[(0,1)]);cur[i],cur[j]=cur[j],cur[i]
    return g,1+w

def cmul_arithmetic(N,k):
    # Compute a valid flag, conditionally add constants into clean y,
    # swap registers, subtract inverse product, uncompute flag.
    w=(N-1).bit_length();x=list(range(1,w+1));y=list(range(w+1,2*w+1));v=2*w+1;g=[]
    def valid_flag():
        addgate(g,v,[(0,1)])
        for z in range(N,1<<w):addgate(g,v,[(0,1)]+[(q,(z>>j)&1) for j,q in enumerate(x)])
    valid_flag()
    for j,q in enumerate(x):
        k0=k*(1<<j)%N;g.extend(perm_synth(y,[(z+k0)%N if z<N else z for z in range(1<<w)],[(v,1),(q,1)],True))
    for a,b in zip(x,y):swap(g,a,b,[(v,1)])
    inv=pow(k,-1,N)
    for j,q in enumerate(x):
        k0=(-inv*(1<<j))%N;g.extend(perm_synth(y,[(z+k0)%N if z<N else z for z in range(1<<w)],[(v,1),(q,1)],True))
    valid_flag();return g,2*w+2

def run_gate(g,x):
    for t,cs in g:
        if all((x>>i)&1==b for i,b in cs):x^=1<<t
    return x

def gate_metrics(g,w):
    end=[0]*w;hist={}
    for t,cs in g:
        ids=[t]+[i for i,b in cs];depth=max(end[i] for i in ids)+1
        for i in ids:end[i]=depth
        hist[str(len(cs))]=hist.get(str(len(cs)),0)+1
    return {'logical_gates':len(g),'arity_hist':hist,'logical_depth':max(end,default=0),'width':w}
def app05():
    records=[];checks=0;prob_checks=0;maxTV=0.;circuits=[]
    for N,Q in product(MODULI,QLIST):
        m=Q.bit_length()-1;w=(N-1).bit_length();k=2;rows=[]
        for bit in range(m):
            ans={}
            for arm,fn in [('generic',lambda N,k:cmul_generic(N,k,False)),('optimized_perm',lambda N,k:cmul_generic(N,k,True)),('structured',cmul_structured),('clean_arithmetic',cmul_arithmetic)]:
                g,width=fn(N,k);start=time.perf_counter_ns() # gate verification timing deliberately not used as compilation metric
                for c,x in product((0,1),range(1<<w)):
                    y=k*x%N if c and x<N else x;assert run_gate(g,(x<<1)|c)==((y<<1)|c),(N,k,arm,c,x);checks+=1
                # all listed gate permutations are phase-free with real +1 amplitudes;
                # check the complete logical subspace (including control-off, invalid x, scratch reset).
                ans[arm]=gate_metrics(g,width);circuits.append({'N':N,'Q':Q,'power_bit':bit,'multiplier':k,'arm':arm,'width':width,'gates':g})
            rows.append({'bit':bit,'multiplier':k,'metrics':ans});k=k*k%N
        p=ideal_fft(N,Q);compare=[]
        for block in (1,2,3,m):
            sizes=[block]*(m//block)+([m%block] if m%block else []);got=block_probs(N,Q,sizes);v=tv(got,p);assert v<1e-12;prob_checks+=Q;maxTV=max(maxTV,v);compare.append({'block_sizes':sizes,'tv':v,'logical_width':max(sizes)+w})
        r=next(i for i in range(1,N) if pow(2,i,N)==1);cut=len(set(labels(N,Q)));metrics={a:sum(x['metrics'][a]['logical_gates'] for x in rows) for a in rows[0]['metrics']}
        records.append({'N':N,'Q':Q,'scoring_order':r,'cut_rank':cut,'shared_label_log2':math.log2(cut),'logical_gate_sums':metrics,'powers':rows,'block_equivalence':compare,'ideal_acceptance':float(p[accepted(N,Q)].sum())})
    return {'records':records,'basis_checks':checks,'probability_checks':prob_checks,'maximum_block_tv':maxTV,'logical_circuits':circuits}

# Explicit finite CPU service replay; no actual transport or external runtime.
HEAD=struct.Struct('<4sIIIIII') # magic, N, Q, epoch, seq, profile, update

def requests(N,Q,mode,seed):
    xs=synthetic_hists(N,Q,seed,rows=24)
    if (N,Q)==(7,16):xs=np.vstack([HISTS,xs])
    frames=[];expected=[];H=masks(N,Q);p=ideal_fft(N,Q)
    profiles={'accept':[0]*8,'summary':[1,1,0,1,1,0,1,1],'mixed':[1,0,2,1,2,0,1,2]}[mode]
    for epoch,x in enumerate(xs,1):
        for i,prof in enumerate(profiles):
            frame=HEAD.pack(b'APP6',N,Q,epoch,len(frames)+1,prof,int(i==0))+(x.astype('<i8').tobytes() if i==0 else b'');frames.append(frame)
            values=(H@x)[:2] if prof==0 else H@x
            response=np.asarray(values,dtype='<i8').tobytes()
            if prof==2:response+=x.astype('<i8').tobytes()+struct.pack('<d',tv(x/x.sum(),p))
            expected.append(response)
    return frames,expected

def serve_trace(frames,kind,record=False):
    N=Q=epoch=seq=0;H=B=C=den=p=x=stored=summary=None;cache={};out=[];cold=0;hits=0;matrix=0;decode=0;peak=0;coldns=warmns=0
    for frame in frames:
        t=time.perf_counter_ns();magic,n,q,e,s,prof,up=HEAD.unpack_from(frame);assert magic==b'APP6' and n in MODULI and q in QLIST and s==seq+1 and prof<=2 and up in (0,1)
        assert len(frame)==HEAD.size+up*q*8 and ((up and e==epoch+1) or (not up and e==epoch and (N,Q)==(n,q)))
        if (n,q)!=(N,Q):
            assert up;N,Q=n,q;H=masks(N,Q);p=ideal_fft(N,Q)
            if kind=='notebook':B,C,den=compile_rank(H)
        if up:
            new=np.frombuffer(frame,dtype='<i8',offset=HEAD.size).copy();assert np.all(new>=0) and new.sum()>0;x=new;cache={};stored=summary=None;cold+=1
        epoch=e;seq=s
        if kind!='fresh' and prof in cache:response=cache[prof];hits+=1
        else:
            if kind=='ordinary':
                if summary is None:summary=H@x;matrix+=1
                values=summary[:2] if prof==0 else summary
            elif kind=='notebook':
                if prof==0 and stored is None: values=H[:2]@x;matrix+=1
                else:
                    if stored is None:stored=B@x;matrix+=1
                    if summary is None:summary=(C@stored)//den;decode+=1
                    values=summary[:2] if prof==0 else summary
            else:values=(H[:2] if prof==0 else H)@x;matrix+=1
            response=np.asarray(values,dtype='<i8').tobytes()
            if prof==2:response+=x.astype('<i8').tobytes()+struct.pack('<d',tv(x/x.sum(),p))
            if kind!='fresh':cache[prof]=response
        out.append(response)
        if record:
            mem=sum(v.nbytes for v in (H,p,x,B,C,stored,summary) if isinstance(v,np.ndarray))+sum(len(v) for v in cache.values());peak=max(peak,mem);dt=time.perf_counter_ns()-t
            if up:coldns+=dt
            else:warmns+=dt
    return out,{'epochs':cold,'cache_hits':hits,'matrix_evals':matrix,'decodes':decode,'accounted_payload_peak':peak,'cold_ns':coldns,'warm_ns':warmns}

def app06(do_timing):
    records=[];checks=0
    for N,Q,mode in product(MODULI,QLIST,('accept','summary','mixed')):
        fr,ref=requests(N,Q,mode,260606+N*100+Q);row={'N':N,'Q':Q,'mode':mode,'requests':len(fr),'request_bytes':sum(map(len,fr)),'response_bytes':sum(map(len,ref)),'arms':{}}
        for arm in ('fresh','ordinary','notebook'):
            got,c=serve_trace(fr,arm,True);assert got==ref;checks+=len(ref)
            # Keep timing measurements separate from deterministic memory/count receipts.
            c.pop('cold_ns');c.pop('warm_ns');row['arms'][arm]=c
            if do_timing:
                row['arms'][arm]['timing']=timed(lambda:serve_trace(fr,arm),inner=1)
                phases=[serve_trace(fr,arm,True)[1] for _ in range(5)];row['arms'][arm]['cold_samples_ns']=[z['cold_ns'] for z in phases];row['arms'][arm]['warm_samples_ns']=[z['warm_ns'] for z in phases]
        records.append(row)
    out={'records':records,'exact_response_checks':checks}
    if do_timing:
        group=[r for r in records if r['mode']!='accept'];agg=lambda a,k:sum(statistics.median(r['arms'][a][k]) for r in group)
        out['warm_ratio']=agg('notebook','warm_samples_ns')/min(agg('ordinary','warm_samples_ns'),agg('fresh','warm_samples_ns'));out['cold_ratio']=agg('notebook','cold_samples_ns')/min(agg('ordinary','cold_samples_ns'),agg('fresh','cold_samples_ns'));out['gates']=[out['warm_ratio']<=.85,out['cold_ratio']<=1.05]
    return out

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--timing',action='store_true');parser.add_argument('--out',type=Path,required=True);args=parser.parse_args()
    if hasattr(os,'sched_getaffinity'):os.sched_setaffinity(0,{min(os.sched_getaffinity(0))})
    results={'app01':app01(args.timing),'app02':app02(),'app03':app03()};results['app04']=app04(results['app03']);results['app05']=app05();results['app06']=app06(args.timing)
    args.out.write_text(json.dumps(results,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n')
if __name__=='__main__':main()
