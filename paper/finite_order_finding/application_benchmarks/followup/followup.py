#!/usr/bin/env python3
"""Public toy order-finding producer/consumer transport and finite arithmetic audit.
No credentials, device calls or actual factoring targets. Parent sources pinned.
"""
import os
for k in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'): os.environ[k]='1'
import argparse, hashlib, json, math, socket, statistics, struct, sys, threading, time
from pathlib import Path
from itertools import product
P=Path(__file__).resolve().parent
PARENT=P.parent/'six_stage'
PINS={'suite.py':'6b117a0aa4fd9de30ef5a4d88b40ad21df71dd09824e00f4aef7cea28b720320','inputs.json':'a5ab5cb694ea312a4e762f9259ab2ee02df3d0f395f5c0049b51c30e6d7aad11'}
for name,h in PINS.items():assert hashlib.sha256((PARENT/name).read_bytes()).hexdigest()==h,name
sys.path.insert(0,str(PARENT))
import suite as S
import numpy as np
HEADER=struct.Struct('<4sBBBBIIII')
ARMS=('raw','summary','rank'); PROFILES=('accept','summary','mixed'); RATES=(0,2_000_000)
BATCH=64; NB=4; MODES={'accept':0,'summary':1,'full':2}

def make_plan(N,Q):
    H=S.masks(N,Q); m=Q.bit_length()-1; B=H[:m+3].copy();return H,B

def reconstruct(x,Q):
    m=Q.bit_length()-1
    total=x[:,0]; hi=x[:,m+1]; lo=x[:,m]; p0=x[:,m+2]
    return np.column_stack((x,total-hi-p0,total-lo-p0,hi+lo-total+p0))

def profile_at(profile,t):return profile if profile!='mixed' else ('summary','accept','full','summary')[t]

def rows_fixture(N,Q,seed):
    x=S.synthetic_hists(N,Q,seed,rows=NB*BATCH).copy()
    if (N,Q)==(7,16):x[:20]=S.HISTS
    # Width fallback control: batch 2 has exactly scaled integer histograms;
    # synthetic high-count records, not new hardware shots.
    x[2*BATCH:3*BATCH]*=40
    assert np.min(x)>=0 and int(x.max())<2**32
    return x.reshape(NB,BATCH,Q)

def expected(x,H,profile):
    y=x@H.T
    return y[:,:2] if profile=='accept' else y if profile=='summary' else np.concatenate((x,y),axis=1)

def encode(x,H,B,Q,profile,arm,seq):
    assert x.shape==(BATCH,Q) and np.all(x>=0)
    total=x.sum(axis=1); assert np.all(total<=0xffffffff)
    width=2 if total.max()<=65535 else 4
    raw=arm=='raw' or profile=='full'
    mode=0 if raw else 1 if arm=='summary' or profile=='accept' else 2
    if mode==0:v=x
    elif profile=='accept':v=x@H[:2].T
    elif mode==1:v=x@H.T
    else:v=x@B.T
    assert np.all(v>=0) and np.all(v<=total[:,None])
    data=v.astype('<u2' if width==2 else '<u4',copy=True).tobytes()
    frame=HEADER.pack(b'SA21',Q.bit_length()-1,MODES[profile],mode,width,seq,len(x),len(data),0)+data
    return frame,width,mode

def decode(frame,H,Q,profile,arm,seq):
    assert len(frame)>=HEADER.size
    magic,m,p,mode,w,s,n,size,res=HEADER.unpack_from(frame)
    assert magic==b'SA21' and 1<<m==Q and p==MODES[profile] and s==seq and n==BATCH and res==0 and w in (2,4)
    want=0 if arm=='raw' or profile=='full' else 1 if arm=='summary' or profile=='accept' else 2
    assert mode==want
    cols=Q if mode==0 else 2 if profile=='accept' else len(H) if mode==1 else m+3
    assert size==n*cols*w and len(frame)==HEADER.size+size
    x=np.frombuffer(frame,dtype='<u2' if w==2 else '<u4',offset=HEADER.size).reshape(n,cols).astype(np.int64)
    if mode==0:y=expected(x,H,profile);total=x.sum(axis=1)
    else:
        y=reconstruct(x,Q) if mode==2 else x
        total=y[:,0]
    assert np.all(total<=(65535 if w==2 else 0xffffffff))
    if profile!='full':
        assert np.all(y>=0) and np.all(y<=total[:,None])
        if profile=='summary':assert np.array_equal(y[:,-4:].sum(axis=1),total)
    return y

def recv_exact(s,n):
    out=bytearray(n); v=memoryview(out); pos=0
    while pos<n:
        k=s.recv_into(v[pos:]);assert k>0,'short frame';pos+=k
    return bytes(out)

def solve(N,Q,profile,rate,arm,fixture):
    start=time.perf_counter_ns();cpu=time.process_time_ns();H,B=make_plan(N,Q)
    received=[];err=[];frames=[];times=[];widths=[];modes=[]
    a,b=socket.socketpair()
    def receiver():
        try:
            with b:
                for t in range(NB):
                    head=recv_exact(b,HEADER.size); size=HEADER.unpack(head)[-2]
                    assert size<=BATCH*Q*4
                    frame=head+recv_exact(b,size)
                    received.append(decode(frame,H,Q,profile_at(profile,t),arm,t+1))
                    b.sendall(b'K')
        except BaseException as ex:err.append(ex)
    th=threading.Thread(target=receiver);th.start()
    with a:
        for t,x in enumerate(fixture):
            t0=time.perf_counter_ns(); frame,w,mode=encode(x,H,B,Q,profile_at(profile,t),arm,t+1)
            if rate:time.sleep(len(frame)/rate)
            a.sendall(frame);assert recv_exact(a,1)==b'K';times.append(time.perf_counter_ns()-t0)
            frames.append(len(frame));widths.append(w);modes.append(mode)
    th.join();wall=time.perf_counter_ns()-start;cp=time.process_time_ns()-cpu
    assert not err,err
    # Outer independent result comparisons excluded from wall.
    checks=0; dig=hashlib.sha256()
    for t,y in enumerate(received):
        ref=expected(fixture[t],H,profile_at(profile,t));assert np.array_equal(y,ref)
        checks+=y.size;dig.update(y.astype('<i8',copy=False).tobytes())
    return {'wire_bytes':sum(frames)+NB,'forward_bytes':sum(frames),'ack_bytes':NB,'widths':widths,'modes':modes,'checks':checks,'digest':dig.hexdigest(),'wall_ns':wall,'cpu_ns':cp,'first_ns':times[0],'warm_ns':sum(times[1:]),'plan_bytes':H.nbytes+B.nbytes}

def transport(reps,audit=False):
    out=[];rowchecks=0;codec=0
    for N,Q in product(S.MODULI,S.QLIST):
        H,B=make_plan(N,Q);b,C,den=S.compile_rank(H);assert np.array_equal(B,b)
        assert np.array_equal(reconstruct(B.T,Q).T,H);rowchecks+=H.size
        for profile in PROFILES:
            for cohort in (0,1):
                seed=261301+N*100+Q+cohort*10000;fixture=rows_fixture(N,Q,seed)
                # malformed-frame audit on real encode/decode paths, outside clock.
                if audit:
                    for mode in ARMS:
                        f,w,z=encode(fixture[0],H,B,Q,profile_at(profile,0),mode,1)
                        for i in (0,4,5,6,7,8,12,16,20):
                            bad=bytearray(f);bad[i]^=0xff
                            try:decode(bytes(bad),H,Q,profile_at(profile,0),mode,1)
                            except (AssertionError,ValueError,struct.error):codec+=1
                            else:raise AssertionError(('malformed accepted',i,mode))
                        for bad in (f[:-1],f+b'\0'):
                            try:decode(bad,H,Q,profile_at(profile,0),mode,1)
                            except (AssertionError,ValueError,struct.error):codec+=1
                            else:raise AssertionError('length')
                for rate in (0,) if audit else RATES:
                    for rep in range(reps):
                        order=list(ARMS);np.random.default_rng(seed+rep+rate).shuffle(order)
                        for a in order:
                            z=solve(N,Q,profile,rate,a,fixture)
                            assert z['widths']==[2,2,4,2]
                            out.append(dict(N=N,Q=Q,profile=profile,cohort=cohort,rate=rate,rep=rep,arm=a,**z))
    return {'rows':out,'row_checks':rowchecks,'invalid_frames_rejected':codec}

# Exact reversible finite arithmetic; gates are phase-free controlled X.
def gate(g,t,cs):
    assert t not in [i for i,b in cs] and len({i for i,b in cs})==len(cs)
    g.append((t,tuple(cs)))

def less(g,qs,c,target,controls):
    """XOR (x<c) into target by disjoint lexicographic prefix terms."""
    assert 0<=c<=1<<len(qs)
    if c==1<<len(qs):gate(g,target,controls);return
    for j in range(len(qs)-1,-1,-1):
        if (c>>j)&1:gate(g,target,tuple(controls)+tuple((qs[k],(c>>k)&1) for k in range(j+1,len(qs)))+((qs[j],0),))

def add_constant(qs,c,controls):
    """Constant addition modulo 2^width using suffix increments."""
    g=[];c%=1<<len(qs)
    for j in range(len(qs)):
        if (c>>j)&1:
            for k in range(len(qs)-1,j,-1):gate(g,qs[k],tuple(controls)+tuple((qs[i],1) for i in range(j,k)))
            gate(g,qs[j],controls)
    return g

def modadd(qs,N,c,flag,controls):
    # Domain: extended register starts with 0<=y<N; overflow flag is clean.
    assert 0<=c<N and N<1<<len(qs)
    if not c:return []
    g=add_constant(qs,c,controls)
    gate(g,flag,controls);less(g,qs,N,flag,controls) # active AND y>=N
    g+=list(reversed(add_constant(qs,N,[(flag,1)])))
    less(g,qs,c,flag,controls) # wrapped iff reduced y<c
    return g

def cmul_prefix(N,k):
    w=(N-1).bit_length()
    if k==1:return [],1+w
    x=list(range(1,w+1));y=list(range(w+1,2*w+2));valid=2*w+2;flag=2*w+3;g=[]
    less(g,x,N,valid,[(0,1)])
    for j,q in enumerate(x):g+=modadd(y,N,k*(1<<j)%N,flag,[(valid,1),(q,1)])
    for a,b in zip(x,y):S.swap(g,a,b,[(valid,1)])
    inv=pow(k,-1,N)
    for j,q in enumerate(x):g+=list(reversed(modadd(y,N,inv*(1<<j)%N,flag,[(valid,1),(q,1)])))
    less(g,x,N,valid,[(0,1)])
    return g,2*w+4

def arithmetic(timing):
    rec=[];checks=0;add_checks=0;cmp_checks=0;mod_checks=0
    # Exhaust all constants and register values at the small toy widths.
    for w in (3,4,5,6):
        qs=list(range(w));target=w;active=w+1
        for c in range((1<<w)+1):
            g=[];less(g,qs,c,target,[(active,1)])
            for a,x in product((0,1),range(1<<w)):
                z=x|(a<<active);assert S.run_gate(g,z)==(z|((a and x<c)<<target));cmp_checks+=1
            if c<1<<w:
                g=add_constant(qs,c,[(active,1)])
                for a,x in product((0,1),range(1<<w)):
                    z=x|(a<<active);want=((x+a*c)%(1<<w))|(a<<active)
                    assert S.run_gate(g,z)==want and S.run_gate(list(reversed(g)),want)==z;add_checks+=2
    for N in S.MODULI:
        w=(N-1).bit_length()+1;qs=list(range(w));flag=w;active=w+1
        for c in range(N):
            g=modadd(qs,N,c,flag,[(active,1)])
            for a,x in product((0,1),range(N)):
                z=x|(a<<active);want=(x+a*c)%N|(a<<active)
                assert S.run_gate(g,z)==want and S.run_gate(list(reversed(g)),want)==z;mod_checks+=2
    for N,Q in product(S.MODULI,S.QLIST):
        w=(N-1).bit_length();k=2;arms={a:[] for a in ('generic','structured','permutation_arithmetic','prefix_arithmetic')}
        for i in range(Q.bit_length()-1):
            methods={'generic':lambda:S.cmul_generic(N,k,True),'structured':lambda:S.cmul_structured(N,k),'permutation_arithmetic':lambda:([],1+w) if k==1 else S.cmul_arithmetic(N,k),'prefix_arithmetic':lambda:cmul_prefix(N,k)}
            for a,fn in methods.items():
                g,n=fn()
                for c,x in product((0,1),range(1<<w)):
                    z=(x<<1)|c; want=((k*x%N if c and x<N else x)<<1)|c
                    assert S.run_gate(g,z)==want; checks+=1
                row={'power':i,'k':k,**S.gate_metrics(g,n)}
                if timing:row['compile_samples_ns']=S.timed(fn,reps=5,inner=3)['wall_ns']
                arms[a].append(row)
            k=k*k%N
        rec.append({'N':N,'Q':Q,'arms':arms})
    return {'records':rec,'controlled_basis_checks':checks,'comparator_checks':cmp_checks,'constant_add_checks':add_checks,'modular_add_checks':mod_checks}

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--audit',action='store_true');p.add_argument('--only',choices=('transport','arithmetic','all'),default='all');a=p.parse_args()
    cpus=os.sched_getaffinity(0);os.sched_setaffinity(0,{min(cpus)})
    result={'schema':'shor-app-followup-v1','audit':a.audit,'cpu':min(cpus)}
    if a.only in ('transport','all'):result['transport']=transport(1 if a.audit else 5,a.audit)
    if a.only in ('arithmetic','all'):result['arithmetic']=arithmetic(not a.audit)
    a.out.write_text(json.dumps(result,sort_keys=True,separators=(',',':'))+'\n')
if __name__=='__main__':main()
