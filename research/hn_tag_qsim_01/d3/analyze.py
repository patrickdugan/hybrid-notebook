"""D3 prespecified decisions on direct shots. No fitting."""
import math
from collections import Counter
from design import ARMS, BLOCKS, LIMIT, N, PATHS, REF, require, schedule

RADIUS = math.sqrt(2*math.log(2*26/0.05)/(N*BLOCKS))
PAIR = math.sqrt(2)*RADIUS


def decision(x):
    error = abs(x-REF)
    return ("pass" if error+RADIUS<=LIMIT else
            "fail" if error-RADIUS>LIMIT else "unresolved")


def advantage(control, treatment):
    # |a|-|b| = max(min(a-b,a+b), min(-a+b,-a-b)).
    gain = abs(control-REF)-abs(treatment-REF)
    return dict(gain=gain, lower=gain-PAIR, upper=gain+PAIR)


def sites(c):
    n = sum(c.values())
    return [1-2*sum(k for s,k in c.items() if s[3-j]=="1")/n for j in range(4)]


def mean(x):
    return sum(x)/len(x)


def analyze(counts):
    merged, blocks = {}, {}
    specs = list(schedule())
    require(set(counts)=={r["key"] for r in specs}, "coverage")
    for r in specs:
        c = counts[r["key"]]
        require(all(len(s)==4 and set(s)<=set("01") and type(k) is int and k>=0
                    for s,k in c.items()) and sum(c.values())==N, "bad histogram")
        key = r["layout"],r["arm"],r["flip"]
        merged.setdefault(key,Counter()).update(c)
        blocks.setdefault(key,[]).append(mean(sites(c)))
    results, controls, contrasts = [], [], []
    for p in PATHS:
        zero, one = [sites(merged[p,"basis",f]) for f in (0,1)]
        controls.append(dict(layout=p, p1_given_0=[(1-x)/2 for x in zero],
                             p0_given_1=[(1+x)/2 for x in one]))
        x = {}
        for arm in ARMS:
            direct, flipped = [sites(merged[p,arm,f]) for f in (0,1)]
            sym = [(i-j)/2 for i,j in zip(direct,flipped)]
            x[arm] = m = mean(direct)
            results.append(dict(layout=p, arm=arm, direct=m, error=abs(m-REF),
                                decision=decision(m), direct_sites=direct, flipped_sites=flipped,
                                sym_sites=sym, sym=mean(sym), blocks=blocks[p,arm,0]))
        for arm,sham in (("minus","plus"),("echo","sham")):
            base = advantage(x["bare"],x[arm])
            matched = advantage(x[sham],x[arm])
            crossed = decision(x["bare"])=="fail" and decision(x[arm])=="pass"
            contrasts.append(dict(layout=p, arm=arm, control=sham, vs_bare=base,
                                  vs_control=matched, crossed=crossed,
                                  recovered=crossed and min(base["lower"],matched["lower"])>0))
    return dict(radius=RADIUS, pair_radius=PAIR, results=results,
                controls=controls, contrasts=contrasts)
