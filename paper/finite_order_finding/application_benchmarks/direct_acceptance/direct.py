#!/usr/bin/env python3
"""Public finite N=7 fixture: direct raw acceptance gate and parity-sector audit.
CPU only. No device, provider, credentials, hidden factoring inputs or recovery.
"""
import os
for key in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'):os.environ[key]='1'
import argparse, hashlib, json, math, sys
from pathlib import Path
from itertools import product
from collections import deque
import numpy as np
from scipy.stats import binom, beta
P=Path(__file__).resolve().parent
PARENT=P.parent/'six_stage'
PINS={'suite.py':'6b117a0aa4fd9de30ef5a4d88b40ad21df71dd09824e00f4aef7cea28b720320','circuits.py':'346d9865bdd9a5b6a892ecefe93c92bf91f1d4cf41fc2cc84fd817de68541204','inputs.json':'a5ab5cb694ea312a4e762f9259ab2ee02df3d0f395f5c0049b51c30e6d7aad11'}
for f,h in PINS.items():assert hashlib.sha256((PARENT/f).read_bytes()).hexdigest()==h,f
sys.path.insert(0,str(PARENT))
import circuits as C
ALPHA=.05; FLOOR=.25; NI=.075; EQ=.05
ACCEPT=(5,6,10,11); ODD=(1,2,4,7)
METHODS=('legacy7','iut_hoeffding','iut_cp_rectangle')
ARMS=('coherent','candidate','uncorrected','sham','full')
NS=(512,1024,2048,4096,8192,16384)

def raw_archive():
    data=json.loads((PARENT/'inputs.json').read_text())['recycle']
    counts={a:[sum(data[f'j{j}_{a}'][i] for i in ACCEPT) for j in (1,2)] for a in ('coherent4','block3','block2','recycle1')}
    assert all(sum(v)==1024 for v in data.values())
    ctrl=[data[f'j{j}_feedback{a}'][15*a] for j in (1,2) for a in (0,1)]
    assert sum(counts['coherent4'])==672 and sum(counts['block2'])==580
    return counts,ctrl

def cp(n,alpha):
    k=np.arange(n+1);lo=np.zeros(n+1);hi=np.ones(n+1)
    lo[1:]=beta.ppf(alpha,k[1:],n-k[1:]+1)
    hi[:-1]=beta.ppf(1-alpha,k[:-1]+1,n-k[:-1])
    assert np.all(np.diff(lo)>=0) and np.all(np.diff(hi)>=0)
    return lo,hi

def bounds(n,method,alpha):
    x=np.arange(n+1)/n
    if method=='iut_cp_rectangle':
        lo,_=cp(n,alpha);a,b=cp(n,alpha/2)
        return x,lo,a,b
    log=math.log((14 if method=='legacy7' else 1)/alpha)
    return x,x-math.sqrt(log/(2*n)),x,x

def diffwidth(n,m,method,alpha):
    return 0. if method=='iut_cp_rectangle' else math.sqrt(math.log((14 if method=='legacy7' else 1)/alpha)*(1/n+1/m)/2)

def rules(ns,method,alpha=ALPHA,floor=FLOOR,ni=NI,eq=EQ):
    # Each pair constraint uses a fixed one-sided bound. CP rectangles require
    # iid Bernoulli observations within an arm. Hoeffding permits independent
    # heterogeneous Bernoulli means when targeting their shot-weighted average.
    b={a:bounds(ns[a],method,alpha) for a in ARMS}; _,rate,L,H=b['candidate']; nc=ns['candidate']
    allowed=rate>floor
    def upper(a,margin,strict):
        w=diffwidth(nc,ns[a],method,alpha)
        # candidate - comparator >= -margin; strict for superiority.
        return np.searchsorted(b[a][3],L+margin-w,side='left' if strict else 'right')-1
    reflo=int(np.searchsorted(b['coherent'][1],floor,side='right'))
    fullwidth=diffwidth(nc,ns['full'],method,alpha)
    return dict(allowed=allowed,reflo=reflo,refhi=upper('coherent',ni,False),unc_hi=upper('uncorrected',0.,True),sham_hi=upper('sham',0.,True),full_hi=upper('full',eq,False),full_lo=np.searchsorted(b['full'][2],H-eq+fullwidth,side='left'))

def pmf(n,p):
    if isinstance(p,(list,tuple)):
        assert len(p)==2 and n%2==0
        a=binom.pmf(np.arange(n//2+1),n//2,p[0]);b=binom.pmf(np.arange(n//2+1),n//2,p[1]);v=np.convolve(a,b)
    else:v=binom.pmf(np.arange(n+1),n,p)
    assert abs(v.sum()-1)<1e-10
    return v/v.sum()

def interval(v,lo,hi):
    c=np.r_[0.,np.cumsum(v)];a=np.clip(lo,0,len(v));b=np.clip(np.asarray(hi)+1,0,len(v));return np.maximum(0.,c[b]-c[a])

def power(ns,ps,method,alpha=ALPHA,floor=FLOOR,ni=NI,eq=EQ):
    if method=='iut_cp_rectangle':assert all(not isinstance(x,(list,tuple)) for x in ps.values())
    d=rules(ns,method,alpha,floor,ni,eq);v={a:pmf(ns[a],ps[a]) for a in ARMS}
    base=v['candidate']*d['allowed']*interval(v['coherent'],d['reflo'],d['refhi'])
    rescue=base*interval(v['uncorrected'],0,d['unc_hi'])*interval(v['sham'],0,d['sham_hi'])
    sub=rescue*interval(v['full'],d['full_lo'],d['full_hi'])
    out=[float(x.sum()) for x in (base,rescue,sub)];assert out[2]>=-1e-12 and out[2]<=out[1]+1e-12 and out[1]<=out[0]+1e-12 and out[0]<=1+1e-12
    return out

def explicit(k,ns,method,alpha=ALPHA,floor=FLOOR,ni=NI,eq=EQ):
    b={a:bounds(ns[a],method,alpha) for a in ARMS}
    def lower(a,bname):return b[a][2][k[a]]-b[bname][3][k[bname]]-diffwidth(ns[a],ns[bname],method,alpha)
    base=b['coherent'][1][k['coherent']]>floor and b['candidate'][1][k['candidate']]>floor and lower('candidate','coherent')>=-ni
    rescue=base and lower('candidate','uncorrected')>0 and lower('candidate','sham')>0
    sub=rescue and lower('candidate','full')>=-eq and lower('full','candidate')>=-eq
    return [bool(x) for x in (base,rescue,sub)]

def audit_rules():
    # Independent exhaustive enumeration for small nontrivial gates; cache
    # exact endpoint arrays outside loops. Includes heterogeneous sample sizes.
    ns=dict(zip(ARMS,(7,8,6,7,8)));alpha=.2;floor=.05;ni=.35;eq=.65
    ps=dict(zip(ARMS,(.4,.7,.15,.2,.65)));checks=0;errors=[]
    vs={a:pmf(ns[a],ps[a]) for a in ARMS}
    for method in METHODS:
        b={a:bounds(ns[a],method,alpha) for a in ARMS};d=rules(ns,method,alpha,floor,ni,eq);tot=np.zeros(3)
        for z in product(*(range(ns[a]+1) for a in ARMS)):
            k=dict(zip(ARMS,z));c=k['candidate'];r=k['coherent'];u=k['uncorrected'];s=k['sham'];f=k['full']
            def lower(a,bn):return b[a][2][k[a]]-b[bn][3][k[bn]]-diffwidth(ns[a],ns[bn],method,alpha)
            base=b['coherent'][1][r]>floor and b['candidate'][1][c]>floor and lower('candidate','coherent')>=-ni
            rescue=base and lower('candidate','uncorrected')>0 and lower('candidate','sham')>0
            sub=rescue and lower('candidate','full')>=-eq and lower('full','candidate')>=-eq
            e=bool(d['allowed'][c] and d['reflo']<=r<=d['refhi'][c]);h=e and u<=d['unc_hi'][c] and s<=d['sham_hi'][c];j=h and d['full_lo'][c]<=f<=d['full_hi'][c]
            assert (base,rescue,sub)==(e,h,j),(method,k);checks+=3
            tot+=math.prod(vs[a][k[a]] for a in ARMS)*np.array([base,rescue,sub])
        want=power(ns,ps,method,alpha,floor,ni,eq);err=float(np.max(abs(tot-want)));assert err<1e-11;errors.append(err)
    return checks,max(errors)

def statistics():
    counts,controls=raw_archive();r=sum(counts['coherent4'])/2048;u=sum(counts['block2'])/2048
    scenarios={
      'archived_rates':dict(zip(ARMS,(r,u,u,u,u))),
      'favorable':dict(zip(ARMS,(r,.33,u,u,.33))),
      'stable_synthetic_rounded':dict(zip(ARMS,(.331692,.320634,.274349,.224526,.320634))),
      'ni_boundary':dict(zip(ARMS,(.40,.325,.20,.20,.325))),
      'floor_boundary':dict(zip(ARMS,(.30,.25,.10,.10,.25))),
      'no_efficacy':dict(zip(ARMS,(r,.33,.33,.20,.33))),
      'equivalence_boundary':dict(zip(ARMS,(r,.33,.20,.20,.38))),
      'harm':dict(zip(ARMS,(r,.22,.20,.20,.22))),
      'window_heterogeneity':dict(zip(ARMS,((.30,.36),(.38,.28),(.26,.30),(.22,.30),(.38,.28))))}
    out=[]
    for name,ps in scenarios.items():
        for n,method in product(NS,METHODS):
            if name=='window_heterogeneity' and method=='iut_cp_rectangle':continue
            z=power(dict.fromkeys(ARMS,n),ps,method)
            out.append(dict(scenario=name,method=method,shots_per_arm=n,primary=z[0],rescue=z[1],substitution=z[2]))
            if method!='legacy7':
                if name in ('ni_boundary','floor_boundary','harm'):assert z[0]<=.05+1e-12
                if name=='no_efficacy':assert z[1]<=.05+1e-12
                if name=='equivalence_boundary':assert z[2]<=.05+1e-12
    allocations=[]
    for name in ('archived_rates','favorable','stable_synthetic_rounded'):
        for total in (2048,4096,8192,16384,32768):
            for frac in (.25,1/3,.5,2/3,.75):
                n=2*round(total*frac/2);ns=dict.fromkeys(ARMS,n);ns['coherent']=total-n
                allocations.append(dict(scenario=name,total=total,candidate_n=n,coherent_n=total-n,primary=power(ns,scenarios[name],'iut_hoeffding')[0]))
    # Preserve original archived failure; retrospective sensitivity only.
    n=2048;old=dict.fromkeys(ARMS,n);k=dict(zip(ARMS,(672,580,580,580,580)))
    historic={m:explicit(k,old,m)[0] for m in METHODS}
    assert not historic['legacy7']
    # Feedback quality under independent fixed controls, conditional planning.
    # Old point-quality criterion retained separately; stronger lower-bound
    # criterion requires all four per-PUB means to exceed .9.
    x=np.arange(1025);q=[]
    for method in METHODS:
        lo=bounds(1024,method,ALPHA)[1];idx=int(np.searchsorted(lo,.9,side='right'))
        q.append({'method':method,'minimum_correct_per_control':idx,'conditional_joint_power':math.prod(float(binom.sf(idx-1,1024,p/1024)) for p in controls)})
    # The full observed histogram does not identify ideal latent recovery
    # from endpoint-only feedback controls. Two deterministic assignment
    # channels agree on 0 and 15, and yield identical observed distribution.
    C0=np.eye(16);C1=np.eye(16);C1[:,5]=C0[:,1];p=np.eye(16)[:,1];q1=np.eye(16)[:,5]
    assert np.array_equal(C0[:,[0,15]],C1[:,[0,15]]) and np.array_equal(C0@p,C1@q1)
    assert p[list(ACCEPT)].sum()==0 and q1[list(ACCEPT)].sum()==1
    checks,err=audit_rules()
    return {'archive_counts':counts,'archive_feedback':controls,'scenarios':scenarios,'power':out,'allocations':allocations,'retrospective_primary_sensitivity':historic,'feedback_quality':q,'threshold_and_bruteforce_checks':checks,'maximum_bruteforce_error':err,'latent_identification_counterexample':{'same_observed_bin':1,'true_acceptance':[0,1],'same_endpoint_control_labels':[0,15]},'hardware_ready':False}

# Exact finite invariant-sector encoding of a public three-bit rotation.
def parity(x):return x.bit_count()%2

def encode(x):return parity(x&6)+2*parity(x&3)+4*parity(x&7)

def perm(x,k):return k*x%7 if x<7 else x

def quotient(k):
    M=[None]*4
    for x in range(8):
        a,b=encode(x),encode(perm(x,k));assert a//4==b//4
        q=a%4;y=b%4
        if M[q] is not None:assert M[q]==y
        M[q]=y
    assert sorted(M)==list(range(4));return tuple(M)

def cxmap(c,t):return tuple(x^(((x>>c)&1)<<t) for x in range(4))

def shortest(M):
    start=tuple(range(4));q=deque([(start,())]);seen={start}
    while q:
        x,path=q.popleft()
        if x==M:return path
        for c,t in ((0,1),(1,0)):
            g=cxmap(c,t);y=tuple(g[v] for v in x)
            if y not in seen:seen.add(y);q.append((y,path+((c,t),)))
    raise ValueError('not binary linear')

def workprep(word,w):return [C.X(i) for i in range(w) if word>>i&1]

def build(width,encoded,arm='uncorrected',word=1,inject=False):
    assert width in (2,4) and word in ODD
    w=2 if encoded else 3;g=workprep(encode(word)%4 if encoded else word,w)
    def diag(sign):
        if not encoded:return C.diagonal(sign)
        return [C.phase_word(encode(x)%4,{'param':'phase'+str(x),'scale':sign},(0,1)) for x in (2,4)]
    powers=[pow(2,1<<i,7) for i in range(4)]
    for i in range(0,4,width):
        b=min(width,4-i);qs=list(range(w,w+b))
        if i:
            g.append(C.barrier(list(range(w+width))))
            if inject:g+=diag(1)
            if arm=='full':g+=diag(-1)
            if arm=='sham':g+=diag(1)
            g.append(C.barrier(list(range(w+width))))
        for j,q in enumerate(qs):
            if i:g.append(C.reset(q))
            g.append(C.H(q));k=powers[4-i-b+j]
            if encoded:g += [C.X(t,[(q,1),(c,1)]) for c,t in shortest(quotient(k))]
            else:g+=C.mapped_multiplier(k,q,[0,1,2])
            for h in range(i):g.append(C.conditional(h,C.phase(q,-2*math.pi*2**(j+h)/2**(i+b))))
        g+=C.iqft(qs);g+=[C.M(q,i+j) for j,q in enumerate(qs)]
    return g,w+width

def independent_fourier(word):
    labels=[perm(word,pow(2,x,7)) for x in range(16)]
    return np.array([sum(abs(sum(np.exp(-2j*np.pi*x*y/16) for x in range(16) if labels[x]==v))**2 for v in set(labels))/256 for y in range(16)])

def unitary_audit():
    checks=0;assert sorted(encode(x) for x in range(8))==list(range(8));powers=[pow(2,1<<i,7) for i in range(4)]
    for k in powers:
        M=quotient(k);path=shortest(M)
        for x,c in product(range(8),(0,1)):
            y=encode(x);q=y%4
            if c:
                for a,b in path:q=cxmap(a,b)[q]
            assert q+4*(y//4)==encode(perm(x,k) if c else x);checks+=1
        # Verify full controlled multiplier restricted by an explicit isometry
        # of the four odd work states; covers arbitrary complex superpositions.
        E=np.zeros((16,8),complex);U=np.zeros((16,16),complex);V=np.zeros((8,8),complex)
        for x,c in product(range(8),(0,1)):U[(perm(x,k) if c else x)+8*c,x+8*c]=1
        for x,c in product(ODD,(0,1)):E[x+8*c,encode(x)%4+4*c]=1
        for x,c in product(range(4),(0,1)):V[(M[x] if c else x)+4*c,x+4*c]=1
        assert np.array_equal(U@E,E@V);checks+=U.shape[0]*E.shape[1]
    return checks

def registry():
    rows=[]
    for width,encoded in product((4,2),(False,True)):
        for arm in (('uncorrected',) if width==4 else ('uncorrected','full','sham')):
            g,n=build(width,encoded,arm);rows.append({'id':f'raw_{width}_{int(encoded)}_{arm}','width':width,'encoded':encoded,'arm':arm,'n':n,'c':4,'ops':g,'qasm':C.qasm(g,n,4)})
    return rows

def sector():
    checks=unitary_audit();probs=0;err=0.;records=[]
    binds=({'phase2':-1.,'phase4':.9},{'phase2':.37,'phase4':-2.19},{'phase2':0.,'phase4':0.})
    for width,word,params,inject in product((4,2),ODD,binds,(False,True)):
        for arm in (('uncorrected',) if width==4 else ('uncorrected','full','sham')):
            a,n=build(width,False,arm,word,inject);b,m=build(width,True,arm,word,inject)
            x=C.distribution(a,n,4,params);y=C.distribution(b,m,4,params);e=float(np.max(abs(x-y)));assert e<1e-12;err=max(err,e);probs+=16
            if width==4 or (not inject and arm=='uncorrected'):
                ref=independent_fourier(word);e=float(np.max(abs(x-ref)));assert e<1e-12;err=max(err,e);probs+=16
            records.append({'width':width,'word':word,'params':params,'inject':inject,'arm':arm,'original':x.tolist(),'quotient':y.tolist()})
    # Match the pinned original circuit templates for the actual |1> input.
    for width in (2,4):
        g,n=build(width,False);assert g==C.circuit04(width,'uncorrected')
    # Opposite parity states map to identical quotient words: no full-space
    # isometry from eight to four states. No device-leakage equivalence claim.
    aliases=[[x,x^7] for x in ODD];assert all(encode(a)%4==encode(b)%4 for a,b in aliases)
    return {'scope':'public known finite invariant sector, not general modular arithmetic or hardware equivalence','mapping':[{ 'word':x,'encoded':encode(x)} for x in range(8)],'parity_aliases':aliases,'unitary_basis_checks':checks,'probability_checks':probs,'maximum_error':err,'records':records,'templates':registry(),'hardware_ready':False}

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();r={'schema':'app-direct-acceptance-v1','statistics':statistics(),'sector':sector(),'hardware_ready':False};a.out.write_text(json.dumps(r,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n')
    print(json.dumps({'stats_checks':r['statistics']['threshold_and_bruteforce_checks'],'sector_checks':r['sector']['unitary_basis_checks'],'probability_checks':r['sector']['probability_checks'],'max_error':r['sector']['maximum_error']}))
if __name__=='__main__':main()
