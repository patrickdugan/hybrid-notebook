"""Locked shot-level analysis. No IBM access."""
import json
import math
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
PAIRS = [
    ("near0","solo"), ("near1","quiet1"), ("near0","far0"),
    ("near1","far1"), ("quiet1","solo"), ("near1","near0"),
    ("wide","solo"), ("four","solo"),
    ("selfX","waitX"), ("nearX","waitX"), ("nearX","farX"),
    ("czL","waitCZ"), ("czR","waitCZ")]
ALPHA = .05


def check(ok, why):
    if not ok:
        raise ValueError(why)


def analyze(counts):
    p = json.loads((HERE/"plan.json").read_bytes())
    n = p["schedule"][0]["shots"]
    check(set(counts)=={s["key"] for s in p["schedule"]}, "coverage")
    blocks, pooled, copies = {}, {}, {}
    for s in p["schedule"]:
        k, m, b, q = (s[t] for t in ("key","mode","bit","target"))
        hist = counts[k]
        sites = s["sites"]
        check(sum(hist.values())==n and all(type(v) is int and v>=0 and len(bits)==len(sites)
              and not set(bits)-set("01") for bits,v in hist.items()),"histogram")
        ones = [sum(v for bits,v in hist.items() if bits[-1-i]=="1")/n for i in range(len(sites))]
        blocks[k] = ones
        for site in ([1,7] if m=="wide" else [q]):
            tag = (site,b,m)
            pooled.setdefault(tag,[]).append(ones[sites.index(site)])
            if m.startswith("copy"):
                copies.setdefault(tag,[]).append(ones[1])
    check(all(len(v)==2 for v in pooled.values()), "missing block")
    def error(q,b,m,reporter=False):
        a = sum((copies if reporter else pooled)[q,b,m])/2
        return 1-a if b else a
    summary = []
    for (q,b,m),v in sorted(pooled.items()):
        if m == "spin":
            continue
        summary.append(dict(q=q, input=b, condition=m, error=error(q,b,m),
                            first=abs(v[0]-b), second=abs(v[1]-b),
                            reporter_error=error(q,b,m,True) if m.startswith("copy") else None))
    contrasts = []
    def add(q,b,l,r,x,y,paired=False):
        contrasts.append(dict(q=q,input=b,left=l,right=r,delta=x-y,paired=paired))
    for b in (0,1):
        add(1,b,"solo","solo_q7",error(1,b,"solo"),error(7,b,"solo"))
        for q in (1,7):
            for left,right in PAIRS:
                add(q,b,left,right,error(q,b,left),error(q,b,right))
            for m in ("copyL","copyR"):
                add(q,b,m,m+"_reporter",error(q,b,m),error(q,b,m,True),True)
    for row in contrasts:
        width = math.sqrt((2 if row["paired"] else 1)*math.log(2*len(contrasts)/ALPHA)/(2*n))
        delta = row["delta"]
        row.update(lo=max(-1,delta-width), hi=min(1,delta+width),
                   direction="higher" if delta>width else "lower" if delta < -width else "unresolved")
    spin = []
    refs = json.loads((HERE.parent/"replication/plan.json").read_bytes())["site_references"]["strong-4-2-X"]
    for q in (1,7):
        def means(m,b):
            return [1-sum(blocks[f"{r}-{m}-{b}-{q}"][j] for r in (0,1)) for j in range(4)]
        zero, one = means("four",0), means("four",1)
        direct, flip = means("spin",0), means("spin",1)
        for i,ideal in enumerate(refs):
            offset, gain = (zero[i]+one[i])/2, (zero[i]-one[i])/2
            spin.append(dict(q=q,physical=q-1+i,ideal=ideal,direct=direct[i],flipped=flip[i],
                             intercept=offset, gain=gain, predicted=offset+gain*ideal,
                             direct_residual=direct[i]-offset-gain*ideal,
                             flip_residual=flip[i]-offset+gain*ideal,
                             symmetric=(direct[i]-flip[i])/2,
                             spin_offset=(direct[i]+flip[i])/2))
    return dict(summary=summary, contrasts=contrasts, spin=spin, block_p1=blocks)
