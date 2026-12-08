#!/usr/bin/env python3
"""Finite public three-bit work-subspace phase substitution audit. CPU only."""
import json, math, argparse
from pathlib import Path
import numpy as np
ORBIT=(1,2,4)
LEAK=(0,3,5,6,7)
# Prior two synthetic settings, zero control, and new fixed angle grid.
ANGLES=[(-1.,.9),(.37,-2.19),(0.,0.)]+[(a*math.pi,b*math.pi) for a,b in ((.25,.5),(.5,-.5),(1.,1.),(.75,-.125),(.125,.125),(-.875,.375))]
ELLS=(0.,.0001,.001,.01,.025,.05,.1,.25,.49)
GRID=1024

def phases(a,b,g):
    full=np.ones(8,complex);full[2]=np.exp(1j*a);full[4]=np.exp(1j*b)
    local=np.array([np.exp(1j*(a*((x>>1)&1)+b*((x>>2)&1)+g*(x.bit_count()-1))) for x in range(8)])
    return full,local

def vertices(a,b,g,ell):
    u,v=phases(a,b,g);z=np.conj(u)*v
    assert np.max(abs(z[list(ORBIT)]-1))<1e-12
    # Convex hull for arbitrary leakage probability at most ell.
    return np.r_[1+0j,1-ell+ell*z[list(LEAK)]]

def sharp(a,b,g,ell):
    assert 0<=ell<.5
    v=vertices(a,b,g,ell)
    best=(1.,0,0,0.)
    for i in range(len(v)):
        for j in range(i,len(v)):
            d=v[j]-v[i];dd=float(abs(d)**2)
            t=0. if not dd else min(1.,max(0.,-float((v[i].conjugate()*d).real)/dd))
            m=float(abs(v[i]+t*d)**2)
            if m<best[0]:best=(m,i,j,t)
    m,i,j,t=best
    return math.sqrt(max(0.,1-m)),i,j,t

def attained(a,b,g,ell,r):
    bound,i,j,t=r;P=np.zeros(8)
    for v,w in ((i,1-t),(j,t)):
        if not v:P[1]+=w
        else:P[1]+=w*(1-ell);P[LEAK[v-1]]+=w*ell
    assert abs(P.sum()-1)<1e-12 and P[list(LEAK)].sum()<=ell+1e-12
    u,v=phases(a,b,g);x=u*np.sqrt(P);y=v*np.sqrt(P)
    distance=float(np.abs(np.linalg.eigvalsh(np.outer(x,x.conj())-np.outer(y,y.conj()))).sum()/2)
    assert abs(distance-bound)<5e-8,(distance,bound)
    return distance

def audit():
    out=[];checks=0;err=0.
    for a,b in ANGLES:
        # Finite grid selection at the registered .05 leakage cap. Zero is included.
        gs=[2*math.pi*k/GRID-math.pi for k in range(GRID)]
        g=min(gs,key=lambda x:(sharp(a,b,x,.05)[0],abs(x),x))
        assert sharp(a,b,g,.05)[0]<=sharp(a,b,0.,.05)[0]+1e-12
        rows=[]
        for ell in ELLS:
            z=[]
            for mode in (0.,g):
                r=sharp(a,b,mode,ell);d=attained(a,b,mode,ell,r)
                err=max(err,abs(r[0]-d));assert r[0]<=2*math.sqrt(ell*(1-ell))+1e-12
                z.append(r[0]);checks+=1
            rows.append({'leakage_cap':ell,'local_sharp':z[0],'grid_gauge_sharp':z[1],'universal':2*math.sqrt(ell*(1-ell))})
        out.append({'angles_rad':[a,b],'grid_gauge_rad':g,'rows':rows})
    alpha=.05/18
    planning=[]
    for delta in (.01,.02,.05,.075):
        ell=(1-math.sqrt(1-delta**2))/2
        n=math.ceil(math.log(alpha)/math.log1p(-ell))
        planning.append({'tv_budget':delta,'universal_leakage_cap':ell,'zero_leak_shots_for_upper_bound':n})
    return {'schema':'app-phase-leakage-v1','scope':'numerical convex-hull bound and attainable pure-state witnesses; synthetic angles only, no hardware gate or new calibration','angles':out,'grid_size':GRID,'attaining_witness_checks':checks,'max_witness_error':err,'zero_leak_planning':planning,'zero_leak_upper_4096':-math.expm1(math.log(alpha)/4096),'one_sided_family':18,'family_alpha':.05,'hardware_ready':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.write_text(json.dumps(audit(),sort_keys=True,separators=(',',':'))+'\n')
