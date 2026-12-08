#!/usr/bin/env python3
"""Logical candidate generation and independent statevector branch audit. No provider calls.
OpenQASM templates require a real SDK/parser/transpiler and scheduler audit before use.
"""
import argparse,json,math,time
from pathlib import Path
from itertools import product
import numpy as np
from suite import (P,MODULI,QLIST,PAIRS,ORBIT,ACCEPT,cmul_generic,cmul_structured,cmul_arithmetic,
                   gate_metrics,run_gate,ideal_fft,block_probs,tv,timed)

def op(name,q=None,**kw):return {'op':name,**({'q':q} if q is not None else {}),**kw}
def X(q,cs=()):return op('x',q,controls=list(cs))
def phase(q,angle,cs=()):return op('p',q,angle=angle,controls=list(cs))
def H(q):return op('h',q)
def M(q,c):return op('measure',q,c=c)
def reset(q):return op('reset',q)
def conditional(c,g):return op('if',c=c,body=g)
def barrier(qs):return op('barrier',qs=qs)
def iqft(qs):
    # Little-endian full inverse QFT with output swaps.
    g=[]
    for j in range(len(qs)//2):g.append(op('swap',qs=[qs[j],qs[-j-1]]))
    for j in range(len(qs)):
        for k in range(j):g.append(phase(qs[j],-math.pi/(2**(j-k)),[(qs[k],1)]))
        g.append(H(qs[j]))
    return g

def mapped_multiplier(k,ctrl,work):
    g,_=cmul_structured(7,k);m=[ctrl]+list(work);return [X(m[t],[(m[i],b) for i,b in cs]) for t,cs in g]
def phase_word(word,angle,work=(0,1,2)):
    j=next(i for i in range(len(work)) if (word>>i)&1)
    return phase(work[j],angle,[(work[i],(word>>i)&1) for i in range(len(work)) if i!=j])
def diagonal(sign=1):return [phase_word(2,{'param':'phase2','scale':sign}),phase_word(4,{'param':'phase4','scale':sign})]

def circuit02(context,cmd,ticks,axis,prep=None):
    # Exact previous TG08 logical context; historical padding is a provisional
    # initial template only. It must be recompiled, then measured for each target.
    if prep is None:prep=cmd
    g=[];w=2;angles=(-math.pi/4,-math.pi/2)
    if ticks:g.append(H(w))
    g.append(barrier([0,1,2]))
    if context=='idle':
        for j in range(2):
            if prep>>j&1:g.append(X(j))
        if ticks:g.append(op('delay',w,ticks=ticks))
        g.append(barrier([0,1,2]));
        if not ticks:g.append(H(w))
        if axis=='Y':g.append(phase(w,-math.pi/2))
        g.extend([H(w),M(w,3),M(0,0),M(1,1)])
        return g
    for j in range(2):
        if prep>>j&1:g.append(X(j))
        g.extend([M(j,j),reset(j)])
    g.append(H(1))
    for j,a in enumerate(angles):
        if context=='dynamic':g.append(conditional(j,phase(1,a)))
        elif cmd>>j&1:g.append(phase(1,a))
    g.extend([phase(1,-sum(a for j,a in enumerate(angles) if cmd>>j&1)),H(1),barrier([0,1,2])])
    if not ticks:g.append(H(w))
    if ticks:
        # Prior TG08 nominal padding: do not equate to a fresh provider schedule.
        pad={('static',0):176,('static',3):170,('dynamic',0):6,('dynamic',3):0}[(context,cmd)]+ticks-1024
        if pad:g.append(op('delay',w,ticks=pad))
    g.append(barrier([0,1,2]));
    if axis=='Y':g.append(phase(w,-math.pi/2))
    g.extend([H(w),M(1,2),M(w,3)]);return g

def pair_prepare(i,j):
    diff=i^j;p=(diff&-diff).bit_length()-1;g=[H(p)]
    for k in range(3):
        if k!=p and diff>>k&1:g.append(X(k,[(p,1)]))
    g.extend(X(k) for k in range(3) if i>>k&1)
    return g,p

def pair_readout(i,j,axis):
    g,p=pair_prepare(i,j);g=list(reversed(g[1:]));
    if axis=='Y':g.append(phase(p,-math.pi/2))
    g.append(H(p));g.extend(M(k,4+k) for k in range(3));return g,p

def circuit03(pair,cmd,axis,arm,inject=False):
    # Five logical wires: the three candidate retained work wires plus two counting
    # wires. Deterministic count-prefix context exercises measure/reset/feedback
    # without doing the preceding controlled multiplication. This isolates a
    # boundary witness and does not identify the full entangled application channel.
    i,j=pair;g,p=pair_prepare(i,j);g.append(barrier(list(range(5))))
    if arm=='idle':
        for k in range(2):
            if cmd>>k&1:g.append(X(3+k))
        g.extend(op('delay',k,ticks=1024) for k in range(3));g.extend([M(3,0),M(4,1)])
    else:
        for k in range(2):
            if cmd>>k&1:g.append(X(3+k))
            g.extend([M(3+k,k),reset(3+k),H(3+k)])
        for j0 in range(2):
            for k in range(2):
                a=-2*math.pi*2**(j0+k)/16
                g.append(conditional(k,phase(3+j0,a)))
                if cmd>>k&1:g.append(phase(3+j0,-a))
        g.extend([H(3),H(4),M(3,2),M(4,3)])
    g.append(barrier(list(range(5))))
    if inject:g+=diagonal(1) # synthetic unitary test only, never exported as physical intervention
    if arm=='corrected':g+=diagonal(-1)
    if arm=='sham':g+=diagonal(1)
    read,p=pair_readout(i,j,axis);return g+read,p

def circuit04(width,arm='uncorrected',inject=False):
    assert width in (2,4);g=[X(0)];w=[0,1,2];pows=[pow(2,1<<i,7) for i in range(4)]
    for i in range(0,4,width):
        b=min(width,4-i);qs=list(range(3,3+b))
        if i:
            g.append(barrier(list(range(3+width))))
            if inject:g+=diagonal(1)
            if arm=='corrected':g+=diagonal(-1)
            if arm=='sham':g+=diagonal(1)
            g.append(barrier(list(range(3+width))))
        for j,q in enumerate(qs):
            if i:g.append(reset(q))
            g.append(H(q));g+=mapped_multiplier(pows[4-i-b+j],q,w)
            for k in range(i):g.append(conditional(k,phase(q,-2*math.pi*2**(j+k)/2**(i+b))))
        g+=iqft(qs);g+=[M(q,i+j) for j,q in enumerate(qs)]
    return g

def angle(a,params):return a['scale']*params[a['param']] if isinstance(a,dict) else a

def evolve(v,g,n,params):
    name=g['op'];idx=np.arange(1<<n)
    if name in ('delay','barrier'):return v
    if name=='swap':
        a,b=g['qs'];fl=((idx>>a)^(idx>>b))&1;return v[idx^(fl*((1<<a)|(1<<b)))].copy()
    q=g['q'];select=np.ones(1<<n,dtype=bool)
    for j,b in g.get('controls',[]):select &= ((idx>>j)&1)==b
    if name=='x':return v[idx^((1<<q)*select)].copy()
    if name=='p':
        out=v.copy();out[select&((idx>>q)&1==1)]*=np.exp(1j*angle(g['angle'],params));return out
    if name=='h':
        i=idx[(idx>>q)&1==0];j=i^(1<<q);out=v.copy();out[i]=(v[i]+v[j])/np.sqrt(2);out[j]=(v[i]-v[j])/np.sqrt(2);return out
    raise ValueError(name)

def distribution(g,n,c,params=None):
    if params is None:params={'phase2':0.,'phase4':0.}
    idx=np.arange(1<<n);v=np.zeros(1<<n,complex);v[0]=1;branches=[(v,0)]
    for a in g:
        name=a['op'];new=[]
        for v,bits in branches:
            if name in ('measure','reset'):
                q=a['q']
                for bit in (0,1):
                    x=np.where(((idx>>q)&1)==bit,v,0);p=float(np.vdot(x,x).real)
                    if p<1e-28:continue
                    mem=bits
                    if name=='measure':mem=(bits&~(1<<a['c']))|(bit<<a['c'])
                    elif bit:x=x[idx^(1<<q)]
                    new.append((x,mem))
            elif name=='if':new.append((evolve(v,a['body'],n,params) if bits>>a['c']&1 else v,bits))
            else:new.append((evolve(v,a,n,params),bits))
        branches=new
    p=np.zeros(1<<c)
    for v,bits in branches:p[bits]+=np.vdot(v,v).real
    assert abs(p.sum()-1)<1e-12;return p

def qasm(g,n,c):
    def fmt(a):
        if isinstance(a,dict):return ('-' if a['scale']<0 else '')+a['param']
        return repr(float(a))
    def line(a):
        name=a['op']
        if name=='if':return f"if (c[{a['c']}] == 1) {{ {line(a['body'])} }}"
        if name=='barrier':return 'barrier '+', '.join(f'q[{i}]' for i in a['qs'])+';'
        if name=='swap':return 'swap '+', '.join(f'q[{i}]' for i in a['qs'])+';'
        q=a['q']
        if name=='measure':return f'c[{a["c"]}] = measure q[{q}];'
        if name=='reset':return f'reset q[{q}];'
        if name=='delay':return f'delay[{a["ticks"]}dt] q[{q}];'
        cs=a.get('controls',[]);pre=''.join('ctrl @ ' if b else 'negctrl @ ' for i,b in cs);target=', '.join(f'q[{i}]' for i in [j for j,b in cs]+[q]);gate=f'p({fmt(a["angle"])})' if name=='p' else name
        return f'{pre}{gate} {target};'
    return '\n'.join(['OPENQASM 3.0;','include "stdgates.inc";','// LOGICAL TEMPLATE ONLY. No provider compile/schedule/authorization.','input float[64] phase2;','input float[64] phase4;',f'qubit[{n}] q;',f'bit[{c}] c;']+[line(a) for a in g])+ '\n'

def audit_iqft():
    num=0;err=0.
    for n in (1,2,3,4):
        d=1<<n;g=iqft(list(range(n)));F=np.exp(-2j*np.pi*np.outer(np.arange(d),np.arange(d))/d)/np.sqrt(d)
        for i in range(d):
            v=np.eye(d,dtype=complex)[:,i]
            for a in g:v=evolve(v,a,n,{})
            err=max(err,float(np.max(abs(v-F[:,i]))));num+=d
    assert err<1e-12;return num,err

def supplement(timing=False):
    # Fair diagnostic: identity multipliers can be elided in the arithmetic
    # baseline. The frozen original counts remain untouched.
    records=[];checks=0
    for N,Q in product(MODULI,QLIST):
        k=2;tot=0;times={a:0. for a in ('optimized_perm','structured','arithmetic_elide')};w=(N-1).bit_length()
        for i in range(Q.bit_length()-1):
            def arith():return ([],1+w) if k==1 else cmul_arithmetic(N,k)
            gs,width=arith();tot+=len(gs)
            for c,x in product((0,1),range(1<<w)):
                assert run_gate(gs,(x<<1)|c)==(((k*x%N if c and x<N else x)<<1)|c);checks+=1
            if timing:
                for name,fn in [('optimized_perm',lambda:cmul_generic(N,k,True)),('structured',lambda:cmul_structured(N,k)),('arithmetic_elide',arith)]:times[name]+=timed(fn,reps=5,inner=3)['median_ns']
            k=k*k%N
        row={'N':N,'Q':Q,'clean_arithmetic_identity_elided_gates':tot}
        if timing:row['compile_median_sum_ns']=times
        records.append(row)
    return {'records':records,'identity_elision_basis_checks':checks}

def main():
    pa=argparse.ArgumentParser();pa.add_argument('--out',type=Path,required=True);pa.add_argument('--timing',action='store_true');args=pa.parse_args();rows=[];checks=0;maxerr=0.
    n,e=audit_iqft();checks+=n;maxerr=max(maxerr,e);params={'phase2':-1.,'phase4':.9}
    def verify(g,n,c,expected,params=None):
        nonlocal checks,maxerr
        p=distribution(g,n,c,params);err=float(np.max(abs(p-expected)));assert err<1e-12,(err,g);checks+=len(p);maxerr=max(maxerr,err);return p
    for context,cmd,ticks,axis in product(('idle','static','dynamic'),(0,3),(0,1024,1536,2048),('X','Y')):
        g=circuit02(context,cmd,ticks,axis);expected=np.zeros(16);expected[cmd]=1 if axis=='X' else .5;expected[cmd+8]=0 if axis=='X' else .5
        verify(g,3,4,expected);rows.append({'id':f'app02_{context}_{cmd}_{ticks}_{axis}','n':3,'c':4,'target_ticks':ticks,'qasm':qasm(g,3,4),'ops':g})
    # All forced prefixes, including incorrect control input. Check dynamic vs static phase semantics.
    for context,cmd,prep,axis in product(('static','dynamic'),(0,3),range(4),('X','Y')):
        angles=(-math.pi/4,-math.pi/2);ph=lambda v:sum(a for k,a in enumerate(angles) if v>>k&1);mu=math.cos(ph(prep)-ph(cmd)) if context=='dynamic' else 1.;expected=np.zeros(16)
        for a,b in product((0,1),repeat=2):expected[prep+4*a+8*b]=(1+(1-2*a)*mu)*(1+(1-2*b)*(axis=='X'))/4
        verify(circuit02(context,cmd,1024,axis,prep),3,4,expected)
    for pair,cmd,axis,arm in product(PAIRS,(0,3),('X','Y'),('idle','uncorrected','corrected','sham')):
        g,pivot=circuit03(pair,cmd,axis,arm);expected=np.zeros(128);expected[cmd]=1 if axis=='X' else .5;expected[cmd+(1<<(4+pivot))]=0 if axis=='X' else .5
        verify(g,5,7,expected);rows.append({'id':f'app03_{pair[0]}_{pair[1]}_{cmd}_{axis}_{arm}','n':5,'c':7,'pair':list(pair),'pivot':pivot,'qasm':qasm(g,5,7),'ops':g})
    for pair,axis,arm in product(PAIRS,('X','Y'),('uncorrected','corrected','sham')):
        g,pivot=circuit03(pair,0,axis,arm,True);ph={1:0.,2:params['phase2'],4:params['phase4']};delta=(ph[pair[1]]-ph[pair[0]])*{'uncorrected':1,'corrected':0,'sham':2}[arm];mu=math.cos(delta) if axis=='X' else math.sin(delta);expected=np.zeros(128);expected[0]=(1+mu)/2;expected[1<<(4+pivot)]=(1-mu)/2;verify(g,5,7,expected,params)
    p=ideal_fft(7,16)
    for width,arm in ((4,'coherent'),(2,'uncorrected'),(2,'corrected'),(2,'sham')):
        g=circuit04(width,arm);verify(g,3+width,4,p);rows.append({'id':f'app04_{arm}','n':3+width,'c':4,'qasm':qasm(g,3+width,4),'ops':g})
    for arm in ('uncorrected','corrected','sham'):
        fac={'uncorrected':1,'corrected':0,'sham':2}[arm];expected=block_probs(7,16,[2,2],([0,params['phase2']*fac,params['phase4']*fac],1.,0.,0.));verify(circuit04(2,arm,True),5,4,expected,params)
    for bit in (0,1):
        g=([X(0)] if bit else [])+[M(0,0)]
        for i in range(1,4):g.extend([reset(0),conditional(i-1,X(0)),M(0,i)])
        expected=np.zeros(16);expected[15 if bit else 0]=1;verify(g,1,4,expected);rows.append({'id':f'app04_feedback{bit}','n':1,'c':4,'qasm':qasm(g,1,4),'ops':g})
    r={'templates':rows,'scalar_probability_checks':checks,'max_abs_error':maxerr,'logical_only':True,'qasm_parser_tested':False,'native_compiled':False,'hardware_ready':False,'supplemental_arithmetic':supplement(args.timing)}
    args.out.write_text(json.dumps(r,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n')
if __name__=='__main__':main()
