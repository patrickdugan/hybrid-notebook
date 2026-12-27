"""Frozen D2 contrasts and interleaved-depth model test."""
import itertools
import json
from pathlib import Path
import math
import numpy as np

HERE = Path(__file__).resolve().parent
TRAIN = (2,4,8,16)
TEST = (6,12,24,32)
EXTRA = (4,8,16,32)


def check(ok, why):
    if not ok:
        raise ValueError(why)


def scores(signal, wait):
    """Least squares on four depths. Neither held-out depth nor echo informs the fits."""
    ds=np.array(TRAIN)
    u=np.array([signal[d] for d in TRAIN])
    w=np.array([wait[d] for d in TRAIN])
    rates=np.arange(1001)/1000
    angles=np.arange(-512,512)*np.pi/1024
    losses=np.zeros((len(rates),len(angles)))
    for t,x,y in zip(ds,u,w):
        decay=np.exp(-rates*t)[:,None]
        phase=np.exp(1j*angles*t)[None,:]
        losses+=abs(x-y*decay*phase)**2
    def report(i,j):
        g,theta=float(rates[i]),float(angles[j])
        pred=lambda d: wait[d]*np.exp(complex(-g,theta)*d)
        mse=sum(abs(signal[d]-pred(d))**2 for d in TEST)/len(TEST)
        return dict(gamma=g,theta=theta,train_rmse=float(np.sqrt(losses[i,j]/len(ds))),
                    test_rmse=float(np.sqrt(mse)))
    # Prefer the smallest absolute phase in a numerical tie.
    i,j=min(np.argwhere(losses<=losses.min()+1e-13),key=lambda ij:(abs(ij[1]-512),ij[0],ij[1]))
    return report(np.argmin(losses[:,512]),512),report(i,j)


def corners(v,h):
    return [complex(x,y) for x,y in itertools.product(
            [max(-1,v.real-h),min(1,v.real+h)],[max(-1,v.imag-h),min(1,v.imag+h)])]


def bounds(s,w,h):
    z=[x*y.conjugate() for x in corners(s,h) for y in corners(w,h)]
    return (min(v.imag for v in z),max(v.imag for v in z),
            min(v.real for v in z),max(v.real for v in z))


def norm_bounds(s,h):
    return (math.hypot(max(0,abs(s.real)-h),max(0,abs(s.imag)-h)),
            math.hypot(min(1,abs(s.real)+h),min(1,abs(s.imag)+h)))


def analyze(counts):
    plan=json.loads((HERE/"plan.json").read_bytes())
    rows=plan["schedule"]
    check(set(counts)=={r["key"] for r in rows},"PUB coverage")
    n=rows[0]["shots"]
    raw={}
    for r in rows:
        c=counts[r["key"]]
        check(set(c)<={"0","1"} and all(type(x) is int and x>=0 for x in c.values())
              and sum(c.values())==n==r["shots"],"bad histogram")
        k=tuple(r[t] for t in ["target","mode","depth","arm","axis","block","sign"])
        raw[k]=1-2*c.get("1",0)/n
    labels=list(dict.fromkeys(k[:4] for k in raw))
    m=2*len(labels)
    check(m==196,"coordinate count")
    h=math.sqrt(math.log(2*m/.05)/(2*n))
    vectors={}
    measurements=[]
    for k in labels:
        def vector(b,offset=False):
            def component(axis):
                return (raw[k+(axis,b,1)]+(1 if offset else -1)*raw[k+(axis,b,-1)])/2
            return complex(component("X"),component("Y"))
        a,b=vector(0),vector(1)
        s=vectors[k]=(a+b)/2
        bias=(vector(0,True)+vector(1,True))/2
        measurements.append(dict(target=k[0],mode=k[1],depth=k[2],arm=k[3],
                X=s.real,Y=s.imag,radius=abs(s),block0_X=a.real,block0_Y=a.imag,
                block1_X=b.real,block1_Y=b.imag,X_offset=bias.real,Y_offset=bias.imag))
    contrasts=[]
    models=[]
    for q in (1,7):
        for arm in ("L","R"):
            signal,wait={},{}
            decisions={}
            for mode,depths in (("plain",sorted(TRAIN+TEST)),("echo",EXTRA),("ground",EXTRA)):
                for d in depths:
                    s=vectors[q,mode,d,arm]
                    w=vectors[q,mode,d,"W"]
                    if mode=="plain":
                        signal[d],wait[d]=s,w
                    lo,hi,dl,dh=bounds(s,w,h)
                    sl,sh=norm_bounds(s,h)
                    wl,wh=norm_bounds(w,h)
                    cross=s*w.conjugate()
                    phase=lo>0 or hi<0 or dh<0
                    loss=sh<wl
                    z=dict(target=q,edge=arm,mode=mode,depth=d,
                           relative_phase_rad=math.atan2(cross.imag,cross.real),
                           radius_ratio=abs(s)/abs(w) if abs(w)>0 else None,
                           cross=cross.imag,cross_lo=lo,cross_hi=hi,dot=cross.real,
                           dot_lo=dl,dot_hi=dh,phase_resolved=phase,loss_resolved=loss,
                           loss_lo=wl-sh,loss_hi=wh-sl)
                    decisions[mode,d]=z
                    contrasts.append(z)
            null,rot=scores(signal,wait)
            hits=sum(decisions["plain",d]["phase_resolved"] for d in TRAIN+TEST)
            dips=sum(decisions["plain",d]["loss_resolved"] for d in TRAIN+TEST)
            echoes=[]
            for d in EXTRA:
                a,b=decisions["plain",d],decisions["echo",d]
                if (b["dot_lo"]>0 and (a["dot_hi"]<0 or
                        max(a["cross_lo"],-a["cross_hi"])>max(abs(b["cross_lo"]),abs(b["cross_hi"])))):
                    echoes.append(d)
            rotation=hits>=2 and rot["test_rmse"]<.5*null["test_rmse"]
            decay=hits==0 and dips>=2 and null["test_rmse"]<=.12 and null["test_rmse"]<=rot["test_rmse"]+.03
            models.append(dict(target=q,edge=arm,phase_hits=hits,loss_hits=dips,
                       decay_rate=null["gamma"],decay_test_rmse=null["test_rmse"],
                       theta=rot["theta"],rot_rate=rot["gamma"],rot_test_rmse=rot["test_rmse"],
                       echo_depths=echoes,classification="rotation supported" if rotation else
                       "attenuation compatible" if decay else "mixed or unresolved"))
    return dict(coordinates=m,half_width=h,measurements=measurements,contrasts=contrasts,models=models)
