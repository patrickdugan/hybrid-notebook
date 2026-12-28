"""D4 locked equal-shot estimates and simultaneous recovery tests."""
import math
from collections import Counter
from design import BLOCKS, CELLS, LIMIT, N, PATHS, REF, require, schedule

COMBO = "minus.sym"
TOTAL = 2*N*BLOCKS
FAMILY = len(PATHS)*(len(CELLS)+2*(len(CELLS)-1))
H = math.sqrt(2*math.log(2*FAMILY/.05)/TOTAL)
G = math.sqrt(2)*H


def decision(x):
    error = abs(x-REF)
    return ("pass" if error+H<=LIMIT else
            "fail" if error-H>LIMIT else "unresolved")


def sites(c):
    n = sum(c.values())
    return [1-2*sum(k for s,k in c.items() if s[3-j]=="1")/n for j in range(4)]


def estimate(a,b,sym):
    return [(x+(-y if sym else y))/2 for x,y in zip(a,b,strict=True)]


def mean(v):
    return sum(v)/len(v)


def compare(p,x):
    rows = []
    for cell in CELLS:
        if cell==COMBO:
            continue
        gain = abs(x[cell]-REF)-abs(x[COMBO]-REF)
        rows.append(dict(layout=p,control=cell,gain=gain,lower=gain-G,upper=gain+G))
    crossed = decision(x["bare.direct"])=="fail" and decision(x[COMBO])=="pass"
    return rows, dict(layout=p,crossed=crossed,
                      recovered=crossed and all(r["lower"]>0 for r in rows))


def analyze(counts):
    specs = list(schedule())
    require(set(counts)=={r["key"] for r in specs},"coverage")
    merged = {}
    for r in specs:
        c = counts[r["key"]]
        require(all(len(s)==4 and set(s)<=set("01") and type(k) is int and k>=0
                    for s,k in c.items()) and sum(c.values())==N,"invalid counts")
        key = r["layout"],r["cell"],r["part"]
        merged.setdefault(key,Counter()).update(c)
    results, contrasts, controls, decisions = [], [], [], []
    for p in PATHS:
        zero,one = [sites(merged[p,"basis",j]) for j in (0,1)]
        controls.append(dict(layout=p,p1_given_0=[(1-x)/2 for x in zero],
                             p0_given_1=[(1+x)/2 for x in one]))
        x = {}
        for cell in CELLS:
            sym = cell.endswith(".sym")
            first,second = [sites(merged[p,cell,j]) for j in (0,1)]
            v = estimate(first,second,sym)
            x[cell] = m = mean(v)
            blocks = []
            for b in range(BLOCKS):
                parts = [sites(counts[f"{b}.{p}.{cell}.{j}"]) for j in (0,1)]
                blocks.append(mean(estimate(*parts,sym)))
            require(abs(mean(blocks)-m)<1e-12,"block mismatch")
            e = abs(m-REF)
            results.append(dict(layout=p,cell=cell,value=m,sites=v,part0=first,part1=second,
                                error=e,lower=max(0,e-H),upper=e+H,decision=decision(m),
                                blocks=blocks))
        rows, verdict = compare(p,x)
        contrasts.extend(rows)
        decisions.append(verdict)
    return dict(shots_per_cell=TOTAL,family=FAMILY,radius=H,gain_radius=G,
                results=results,contrasts=contrasts,controls=controls,decisions=decisions)
