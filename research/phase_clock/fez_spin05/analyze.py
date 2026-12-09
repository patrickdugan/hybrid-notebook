"""Analyze the fixed public spin-clock spectral benchmark."""
import argparse,hashlib,json,math
from pathlib import Path
HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text());N=P["shotsPerPub"]
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def run(counts):
    ck(isinstance(counts,dict) and set(counts)==set(P["roster"]),"frozen roster")
    per=[];h={a:[0]*16 for a in P["widths"]};controls={}
    for name in P["roster"]:
        d=counts[name];ck(isinstance(d,dict) and d,"count dictionary")
        ck(all(isinstance(k,str) and len(k)==4 and set(k)<={"0","1"} and type(v) is int and v>=0 for k,v in d.items()),"count keys")
        ck(sum(d.values())==N,"shot total")
        arm=name.split("_")[0]
        if name.endswith(("_a","_b")):
            for k,v in d.items():h[arm][int(k,2)]+=v
            per.append({"name":name,"peakCount":sum(v for k,v in d.items() if int(k,2) in P["peakBins"]),"shots":N})
        else:
            expected="1111" if name.endswith("one") else "0000"
            controls[name]={"exact":d.get(expected,0),"shots":N,"rate":d.get(expected,0)/N}
    n=P["shotsPerArm"]
    ck(all(sum(v)==n for v in h.values()),"pooled shot total")
    rates={a:sum(v[j] for j in P["peakBins"])/n for a,v in h.items()}
    log=math.log(2*P["statistics"]["familySize"]/P["statistics"]["alpha"])
    one=math.sqrt(log/(2*n));two=math.sqrt(log/n)
    contrasts={"hybrid-minus-uniform":(rates["hybrid"]-P["uniformPeakMass"],one),
               "coherent-minus-uniform":(rates["coherent"]-P["uniformPeakMass"],one),
               "hybrid-minus-coherent":(rates["hybrid"]-rates["coherent"],two)}
    return {"schema":"fez-spin05-analysis-v1","totalShots":P["totalShots"],"shotsPerArm":n,
        "histograms":h,"perDataPub":per,"controls":controls,"peakRates":rates,
        "nonzeroPeakRates":{a:sum(v[j] for j in P["peakBins"] if j!=0)/n for a,v in h.items()},
        "intervals":{k:{"estimate":v,"simultaneous95":[max(-1.,v-e),min(1.,v+e)]} for k,(v,e) in contrasts.items()},
        "scope":"Public fixed period-five spin-clock peak mass, not unknown-period recovery. Independent-shot intervals, descriptive instrument controls."}
def selftest():
    d={}
    for name in P["roster"]:
        k="1111" if name.endswith("one") else "0000"
        d[name]={k:N}
    r=run(d);ck(r["peakRates"]=={"hybrid":1.,"coherent":1.},"ideal peak fixture")
    ck(all(x["rate"]==1 for x in r["controls"].values()),"controls")
    u={format(j,"04b"):N//16 for j in range(16)}
    for name in P["roster"]:
        if name.endswith(("_a","_b")):d[name]=u
    r=run(d);ck(all(v==.3125 for v in r["peakRates"].values()),"uniform")
    for bad in ({"00000":N},{"0000":N-1},{"0000":N+1,"0011":-1}):
        e={**d,"hybrid_a":bad}
        try:run(e)
        except ValueError:pass
        else:raise ValueError("invalid record")
    return {"checks":6}
def verify(counts,execution,bundle):
    e=json.loads(execution.read_text());r=json.loads((bundle/"receipt.json").read_text())
    ck(r["protocolSha256"]==sha(HERE/"protocol.json") and r["compactQpySha256"]==sha(bundle/"compact.qpy"),"bundle hashes")
    ck(e.get("backend")=="ibm_fez" and e.get("status")=="DONE" and isinstance(e.get("job_id"),str) and e["job_id"],"provider identity")
    ck(e.get("pub_order")==P["roster"] and e.get("shots_per_pub")==N and e.get("total_shots")==P["totalShots"],"provider roster")
    sites=e.get("physical_sites");ck(isinstance(sites,list) and len(sites)==20 and len(set(sites))==20 and all(type(x) is int and x>=0 for x in sites),"common path")
    ck(e.get("compact_qpy_sha256")==r["compactQpySha256"] and e.get("counts_sha256")==sha(counts),"receipt identity")
    ck(all(e.get(k) is True for k in ("provider_fingerprints_verified","provider_parameters_equal_submitted","counts_verified","one_guarded_submission")),"operator verification")
    ck(type(e.get("actual_billed_qpu_seconds")) in (int,float) and 0<=e["actual_billed_qpu_seconds"]<=15,"budget")
    out=run(json.loads(counts.read_text()))
    out.update({"job_id":e["job_id"],"billedQpuSeconds":e["actual_billed_qpu_seconds"],
                "countsSha256":sha(counts),"executionSha256":sha(execution)})
    ref=r["reference"]["histogram"]
    out["tvToIdeal"]={a:sum(abs(x/P["shotsPerArm"]-y) for x,y in zip(h,ref,strict=True))/2 for a,h in out["histograms"].items()}
    return out
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("mode",choices=["selftest","analyze"]);p.add_argument("--counts",type=Path);p.add_argument("--execution",type=Path);p.add_argument("--bundle",type=Path);p.add_argument("--out",type=Path);a=p.parse_args()
    if a.mode=="selftest":r=selftest()
    else:
        ck(a.counts and a.execution and a.bundle and a.out,"arguments");r=verify(a.counts,a.execution,a.bundle)
    if a.out:a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+"\n")
    print(json.dumps(r,allow_nan=False))
