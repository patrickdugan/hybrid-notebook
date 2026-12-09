"""Analyze fixed noncryptographic diagnostic records with simultaneous intervals."""
import argparse,hashlib,json,math
from pathlib import Path
HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
N=P["shotsPerPub"];BITS=P["measurementBits"];ROWS={x["name"]:x for x in P["roster"]}
def ck(ok,m):
    if not ok:raise ValueError(m)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def decode(key):
    ck(isinstance(key,str) and len(key)==10 and set(key)<={"0","1"},"count key")
    z=int(key,2);ck(not z&528,"unused bits")
    return [(z>>b)&1 for b in BITS]
def parse(counts,order):
    ck(isinstance(counts,dict) and set(counts)==set(order),"roster")
    out={}
    for name in order:
        row=ROWS[name];v=row["prepared"];h=counts[name]
        ck(isinstance(h,dict) and h and all(type(n) is int and n>=0 for n in h.values()) and sum(h.values())==N,"shots")
        words=[(decode(key),count) for key,count in h.items()]
        err=[sum(n for x,n in words if x[i]!=v) for i in range(8)]
        prev=[None]+[sum(n for x,n in words if x[i-1]==v) for i in range(1,8)]
        drop=[None]+[sum(n for x,n in words if x[i-1]==v and x[i]!=v) for i in range(1,8)]
        transition=[None]+[sum(n for x,n in words if x[i-1]!=x[i]) for i in range(1,8)]
        out[name]={"errors":err,"previousCorrect":prev,"newErrorsGivenPreviousCorrectCount":drop,"transitions":transition,
            "exact":sum(n for x,n in words if all(b==v for b in x))}
    return out
def contrasts(windows):
    m=P["statistics"]["familySize"];a=P["statistics"]["alpha"]
    n=len(windows)*4*N
    half=math.sqrt(math.log(2*m/a)/n)
    rows=[]
    for v in P["preparedBits"]:
        for axis in ("site_visit","position"):
            strata=[(q,k) for q in P["siteOrder"] for k in (1,2)] if axis=="site_visit" else list(range(1,9))
            for s in strata:
                per={}
                for mode in P["policies"]:
                    values=[]
                    for w in windows:
                        total=0
                        for row in P["roster"]:
                            if row["mode"]!=mode or row["prepared"]!=v:continue
                            i=([j for j,q in enumerate(row["sites"]) if q==s[0]][s[1]-1] if axis=="site_visit" else s-1)
                            total+=w[row["name"]]["errors"][i]
                        values.append(total/(4*N))
                    per[mode]=values
                for a1,a2 in (("copy","reprepare"),("reprepare","repeat_read")):
                    delta=[x-y for x,y in zip(per[a1],per[a2],strict=True)];mean=sum(delta)/len(delta)
                    rows.append({"prepared":v,"axis":axis,"stratum":s,"contrast":a1+"-minus-"+a2,
                        "windowErrorRates":per,"windowDifferences":delta,"estimate":mean,
                        "simultaneous95":[max(-1.,mean-half),min(1.,mean+half)] if len(windows)==2 else None,
                        "nPerArm":n})
    ck(len(rows)==m,"contrast family")
    return {"schema":"fez-copy01-analysis-v1","windows":windows,"complete":len(windows)==2,
        "intervalsConditionalOnIndependentShots":True,"halfwidth":half if len(windows)==2 else None,
        "contrasts":rows,"scope":"Fresh diagnostic effects, not a causal decomposition of device error. Within-shot recorded transitions are descriptive."}
def selftest():
    def counts(error):
        out={}
        for name,row in ROWS.items():
            good="0111101111" if row["prepared"] else "0000000000"
            # Deliberately inject error at the second visit to site 16 in copy-one.
            if error and row["mode"]=="copy" and row["prepared"]:
                i=[i for i,q in enumerate(row["sites"]) if q==16][1];bad=format(int(good,2)^(1<<BITS[i]),"010b")
                out[name]={good:N-192,bad:192}
            else:out[name]={good:N}
        return out
    a=parse(counts(False),P["window1"])
    ck(all(x["estimate"]==0 for x in contrasts([a,a])["contrasts"]),"ideal")
    b=parse(counts(True),P["window2"]);r=contrasts([b,b])
    focal=next(x for x in r["contrasts"] if x["prepared"]==1 and x["axis"]=="site_visit" and x["stratum"]==(16,2) and x["contrast"]=="copy-minus-reprepare")
    ck(focal["estimate"]==.25 and focal["simultaneous95"][0]>0,"injected site error")
    ck(contrasts([b])["halfwidth"] is None,"partial window")
    try:decode("0000010000")
    except ValueError:pass
    else:raise ValueError("unused bit")
    c=counts(False);c.pop(next(iter(c)))
    try:parse(c,P["window1"])
    except ValueError:pass
    else:raise ValueError("missing roster")
    return {"checks":5}
def binding(path,execution,order,bundle):
    e=json.loads(execution.read_text());r=json.loads((bundle/"receipt.json").read_text())
    ck(r["protocolSha256"]==sha(HERE/"protocol.json") and r["compactQpySha256"]==sha(bundle/"compact.qpy"),"bundle identity")
    ck(e.get("backend")=="ibm_fez" and e.get("status")=="DONE" and isinstance(e.get("job_id"),str) and e["job_id"],"job")
    ck(e.get("pub_order")==order and e.get("shots_per_pub")==N and e.get("total_shots")==P["shotsPerWindow"],"provider roster")
    ck(e.get("physical_sites")==P["siteOrder"],"physical sites")
    ck(e.get("compact_qpy_sha256")==r["compactQpySha256"] and e.get("counts_sha256")==sha(path),"receipt hashes")
    ck(all(e.get(k) is True for k in ("provider_fingerprints_verified","provider_parameters_equal_submitted","counts_verified","one_guarded_submission")),"provider checks")
    ck(type(e.get("actual_billed_qpu_seconds")) in (float,int) and 0<=e["actual_billed_qpu_seconds"]<=P["hardware"]["proposedCapEachSeconds"],"bill")
    return e
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("mode",choices=["selftest","analyze"]);p.add_argument("--counts",nargs="+",type=Path);p.add_argument("--execution",nargs="+",type=Path);p.add_argument("--bundle",type=Path);p.add_argument("--out",type=Path);a=p.parse_args()
    if a.mode=="selftest":r=selftest()
    else:
        ck(a.bundle and a.counts and a.execution and a.out and 1<=len(a.counts)==len(a.execution)<=2,"arguments")
        orders=[P["window1"],P["window2"]];windows=[];es=[]
        for i,(c,e) in enumerate(zip(a.counts,a.execution,strict=True)):
            es.append(binding(c,e,orders[i],a.bundle));windows.append(parse(json.loads(c.read_text()),orders[i]))
        ck(len({e["job_id"] for e in es})==len(es),"distinct jobs")
        r=contrasts(windows);r["jobs"]=[e["job_id"] for e in es];r["billedQpuSeconds"]=sum(e["actual_billed_qpu_seconds"] for e in es)
    if a.out:a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+"\n")
    print(json.dumps(r,allow_nan=False))
