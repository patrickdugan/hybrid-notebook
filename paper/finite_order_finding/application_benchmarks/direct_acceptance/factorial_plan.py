#!/usr/bin/env python3
"""Conditional finite-shot planning for four public toy order-finding designs. CPU only."""
import argparse, itertools, json, math
from pathlib import Path
import numpy as np
from scipy.stats import binom

ALPHA=.05
FLOOR=.25
MARGIN=.075
EXTRA=.025
SHOTS=(512,1024,2048,4096,8192,16384,32768)
P7=672/2048
P5=580/2048
SCENARIOS={
 'archive_no_extra_loss':(P7,P5,P5),
 'archive_four_improves':(P7,P5,.31),
 'archive_four_loses_two_points':(P7,P5,P5-.02),
 'both_favorable':(P7,.33,.33),
 'four_vs_seven_boundary':(P7,P5,P7-MARGIN),
 'four_vs_five_boundary':(P7,P5,P5-EXTRA),
 'five_vs_seven_boundary':(P7,P7-MARGIN,P5),
 'four_floor_boundary':(P7,P5,FLOOR),
 'four_harm':(P7,P5,.23),
}

def limits(n):
    e=math.sqrt(math.log(1/ALPHA)/(2*n))
    h=math.sqrt(math.log(1/ALPHA)/n)
    lo=next((i for i in range(n+1) if i/n-e>FLOOR),n+1)
    def cutoff(m):return next((i for i in range(-n,n+1) if i/n-h>=-m),n+1)
    return lo,cutoff(MARGIN),cutoff(EXTRA)

def power(n,p):
    """One pass over each count grid; no Monte Carlo or fitted physical rates."""
    lo,c,d=limits(n);a,b,z=[binom.pmf(np.arange(n+1),n,t) for t in p]
    a[:lo]=0;b[:lo]=0;z[:lo]=0
    def prefix(x):return np.r_[0.,np.cumsum(x)]
    def get(pref,k):return pref[max(0,min(n+1,k+1))]
    pa,pb=prefix(a),prefix(b)
    g=np.array([get(pa,i-c) for i in range(n+1)])
    pbg=prefix(b*g)
    def conditional(i,cap):
        cap=min(n,cap)
        j=min(i,cap)
        # On j5<=i4, reference cap is j5-c; otherwise i4-c.
        return get(pbg,j)+g[i]*(get(pb,cap)-get(pb,j))
    primary=float(np.sum(b*g))
    extension=float(sum(z[i]*conditional(i,n) for i in range(lo,n+1)))
    strict=float(sum(z[i]*conditional(i,i-d) for i in range(lo,n+1)))
    assert -1e-12<=strict<=extension+1e-12<=primary+2e-12<=1+3e-12
    return [min(1.,max(0.,x)) for x in (primary,extension,strict)]

def brute(n,p):
    e=math.sqrt(math.log(1/ALPHA)/(2*n));h=math.sqrt(math.log(1/ALPHA)/n)
    m=[binom.pmf(np.arange(n+1),n,t) for t in p];o=np.zeros(3);checks=0
    for i,j,k in itertools.product(range(n+1),repeat=3):
        a=i/n;b=j/n;c=k/n
        # Use integer differences, equivalent to the declared sample mean bounds.
        g=a-e>FLOOR and b-e>FLOOR and (j-i)/n-h>=-MARGIN
        t=g and c-e>FLOOR and (k-i)/n-h>=-MARGIN
        u=t and (k-j)/n-h>=-EXTRA
        o+=m[0][i]*m[1][j]*m[2][k]*np.array([g,t,u]);checks+=3
    return o,checks

def audit():
    checks=0;err=0.
    for n,p in itertools.product((3,8,19),((.3,.3,.3),(.8,.8,.8),(.99,.99,.99))):
        want,k=brute(n,p);e=float(np.max(abs(want-power(n,p))));assert e<1e-12;checks+=k;err=max(err,e)
    records=[]
    for name,p in SCENARIOS.items():
        for n in SHOTS:
            g=power(n,p)
            if name=='five_vs_seven_boundary':assert g[0]<=ALPHA+1e-12
            if name in ('four_vs_seven_boundary','four_floor_boundary','four_harm'):assert g[1]<=ALPHA+1e-12
            if name=='four_vs_five_boundary':assert g[2]<=ALPHA+1e-12
            records.append({'scenario':name,'rates_7_5_4':p,'shots_per_arm':n,'primary_5v7':g[0],'extension_4v7':g[1],'incremental_4v5':g[2],'four_arm_algorithm_shots':4*n,'proposed_control_shots':16384,'total_proposed_shots':4*n+16384})
    return {'schema':'app04-finite-width-factorial-planning-v1','scope':'hypothetical independent iid Bernoulli power only; no QPU, physical rates, schedule or charge estimate','alpha':ALPHA,'floor':FLOOR,'margin_vs_7':MARGIN,'additional_margin_4_vs_5':EXTRA,'six_wire_role':'descriptive factorial control; does not enter gate','brute_gate_checks':checks,'maximum_brute_error':err,'records':records,'hardware_ready':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.write_text(json.dumps(audit(),sort_keys=True,separators=(',',':'),allow_nan=False)+'\n')
