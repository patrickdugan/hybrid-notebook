"""Frozen synthetic-only offline power and matched retention analysis."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import numpy as np

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
N=P["shotsPerPub"]
ROSTER=P["roster"]
NAMES=[r["name"] for r in ROSTER]
LABELS=[((i*7+8)//16)%7 for i in range(16)]
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def blob(path):
    b=path.read_bytes()
    return hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()
def accepted(d,x,y):
    return LABELS[x]!=0 and (LABELS[y]-d*LABELS[x])%7==0
def uniform(d):
    return sum(accepted(d,x,y) for x in range(16) for y in range(16))/256
U=sum(uniform(d) for d in range(1,7))/6
def bins(key):
    ck(isinstance(key,str) and len(key)==10 and set(key)<={"0","1"},"ten-bit count key")
    v=int(key,2)
    ck(not(v&(1<<4|1<<9)),"unused bit nonzero")
    return v&15,(v>>5)&15
def bounds(n):
    total=6*n
    log=math.log(2*P["statistics"]["familySize"]/P["statistics"]["alpha"])
    return math.sqrt(log/(2*total)),math.sqrt(log/total)
def thresholds(n):
    h1,h2=bounds(n);total=6*n;m=P["statistics"]["margin"]
    return math.ceil((U+m+h1)*total),math.ceil((m+h2)*total)
def binomial_pmf(n,p):
    if p==0:return np.eye(1,n+1,0)[0]
    if p==1:return np.eye(1,n+1,n)[0]
    return np.array([math.exp(math.lgamma(n+1)-math.lgamma(k+1)-math.lgamma(n-k+1)
                   +k*math.log(p)+(n-k)*math.log1p(-p)) for k in range(n+1)])
def count_distribution(ps,n):
    v=np.array([1.])
    for p in ps:
        b=binomial_pmf(n,p);b/=b.sum()
        v=np.convolve(v,b)
    ck(abs(v.sum()-1)<1e-10,"planning distribution mass")
    return v
def power():
    path=HERE.parent/"native03/progress.jsonl"
    ck(blob(path)==P["parent"]["progressBlob"],"planning input blob")
    rows=[json.loads(x) for x in path.read_text().splitlines()]
    out=[]
    for model in ("optimistic","archived_median","archived_plus_wait"):
        a=[r for r in rows if r["model"]==model and r["arm"]=="retained"]
        b=[r for r in rows if r["model"]==model and r["arm"]=="reset_work"]
        ck([x["d"] for x in a]==[1,2,3,4,5,6] and [x["d"] for x in b]==[1,2,3,4,5,6],"planning roster")
        for n in P["planning"]["candidateShots"]:
            A=count_distribution([x["recovery"] for x in a],n)
            B=count_distribution([x["recovery"] for x in b],n)
            k0,delta=thresholds(n)
            ix=np.arange(k0,6*n+1)
            pr=float(A[ix]@(np.cumsum(B)[np.clip(ix-delta,0,6*n)]*(ix>=delta)))
            out.append({"model":model,"shotsPerPub":n,"totalShots":14*n,
                        "minRetainedCount":k0,"minDifferenceCount":delta,
                        "conditionalPower":max(0.,min(1.,pr))})
    candidates=[r for r in out if r["model"]==P["planning"]["model"] and
                r["conditionalPower"]>=P["planning"]["minimumConditionalPower"]]
    chosen=min(candidates,key=lambda x:x["shotsPerPub"])
    ck(chosen["shotsPerPub"]==N and abs(chosen["conditionalPower"]-P["planning"]["expectedPowerAtSelected"])<1e-8,"power gate")
    return {"schema":"toy-ec-native04-power-v1","rows":out,"selected":chosen,
            "uniformMean":U,"conditionalOnControls":True,"qpuSeconds":0}
def analyze_counts(counts):
    ck(isinstance(counts,dict) and set(counts)==set(NAMES),"frozen PUB roster")
    result=[];totals={"retained":0,"reset_work":0};controls={}
    for r in ROSTER:
        name=r["name"];c=counts[name]
        ck(isinstance(c,dict) and c and all(type(v) is int and v>=0 for v in c.values()),"invalid count dictionary")
        decoded=[(k,v,bins(k)) for k,v in c.items()]
        ck(sum(c.values())==N,"shot total")
        if r["kind"]=="control":
            controls[name]=c.get(r["expected"],0)/N
            result.append({"name":name,"kind":"control","exact":c.get(r["expected"],0),"shots":N})
        else:
            k=sum(v for _,v,(x,y) in decoded if accepted(r["d"],x,y))
            totals[r["arm"]]+=k
            result.append({"name":name,"d":r["d"],"arm":r["arm"],"accepted":k,"shots":N,"rate":k/N,"uniform":uniform(r["d"])})
    a,b=totals["retained"]/(6*N),totals["reset_work"]/(6*N)
    h1,h2=bounds(N)
    lower_uniform=a-U-h1;lower_gap=a-b-h2
    k0,delta=thresholds(N)
    quality=all(x>=P["statistics"]["controlMinExact"] for x in controls.values())
    primary=quality and totals["retained"]>=k0 and totals["retained"]-totals["reset_work"]>=delta
    return {"schema":"toy-ec-native04-analysis-v1","totalShots":14*N,"perPub":result,
            "aggregateCounts":totals,"retainedMean":a,"resetMean":b,"uniformMean":U,
            "simultaneous95":{"retainedMinusUniform":{"estimate":a-U,"interval":[max(-1.,lower_uniform),min(1.,a-U+h1)]},
                              "retainedMinusReset":{"estimate":a-b,"interval":[max(-1.,lower_gap),min(1.,a-b+h2)]}},
            "thresholds":{"minRetainedCount":k0,"minDifferenceCount":delta,"margin":P["statistics"]["margin"]},
            "controls":controls,"qualityPass":quality,"primaryPass":primary,
            "scope":"one frozen six-case synthetic matched test; independent-shot assumption; no per-case significance or general cryptographic claim"}
def selftest():
    def make(retained,reset,control=True):
        out={}
        for r in ROSTER:
            if r["kind"]=="control":
                out[r["name"]]={r["expected"] if control else ("0111101111" if r["expected"]=="0000000000" else "0000000000"):N}
            else:
                hit=next((x,y) for x in range(16) for y in range(16) if accepted(r["d"],x,y))
                key=format(hit[0]+(hit[1]<<5),"010b")
                k=retained if r["arm"]=="retained" else reset
                out[r["name"]]={key:k,"0000000000":N-k}
        return out
    pos=make(192,64)
    ck(analyze_counts(pos)["primaryPass"],"positive fixture")
    ck(not analyze_counts(make(96,96))["primaryPass"],"null fixture")
    ck(not analyze_counts(make(192,64,False))["qualityPass"],"control fixture")
    k0,delta=thresholds(N)
    ck((k0,delta)==(838,373),"frozen thresholds")
    for bad in ({"0000000000":N-1},{"0000010000":N},{"0000000000":N+1,"0000000001":-1}):
        try:analyze_counts({**pos,"toy1_retained":bad})
        except ValueError:pass
        else:raise ValueError("invalid count accepted")
    return {"checks":7,"qpuSeconds":0}
def check_execution(e,counts_path,bundle):
    receipt=json.loads((bundle/"receipt.json").read_text())
    ck(receipt["protocolSha256"]==sha(HERE/"protocol.json") and
       receipt["compactQpySha256"]==sha(bundle/"compact.qpy"),"CPU bundle hash")
    ck(e.get("backend")=="ibm_fez" and e.get("status")=="DONE" and
       isinstance(e.get("job_id"),str) and e["job_id"],"fresh provider receipt")
    ck(e["job_id"] not in ("dcbsfdko36ts73d69h4g","dcbt9h247qes73bnbe1g"),"previous job")
    ck(e.get("compact_qpy_sha256")==receipt["compactQpySha256"] and
       e.get("pub_order")==NAMES and e.get("shots_per_pub")==N and e.get("total_shots")==14*N,"execution roster")
    path=e.get("physical_sites")
    ck(isinstance(path,list) and len(path)==4 and len(set(path))==4 and
       all(type(q) is int and q>=0 for q in path),"physical mapping")
    ck(all(e.get(k) is True for k in ("one_guarded_submission","provider_fingerprints_verified",
       "provider_parameters_equal_submitted","counts_verified")),"provider identity checks")
    ck(e.get("counts_sha256")==sha(counts_path),"raw counts binding")
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("mode",choices=["power","selftest","analyze"])
    p.add_argument("--out",type=Path);p.add_argument("--counts",type=Path)
    p.add_argument("--execution",type=Path);p.add_argument("--bundle",type=Path)
    a=p.parse_args()
    if a.mode=="power":r=power()
    elif a.mode=="selftest":r=selftest()
    else:
        ck(a.counts and a.execution and a.bundle and a.out,"execution, counts, bundle, out required")
        e=json.loads(a.execution.read_text());check_execution(e,a.counts,a.bundle)
        r=analyze_counts(json.loads(a.counts.read_text()))
        r.update({"job_id":e["job_id"],"counts_sha256":sha(a.counts),"execution_sha256":sha(a.execution)})
    if a.out:a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+"\n")
    print(json.dumps(r,allow_nan=False))
