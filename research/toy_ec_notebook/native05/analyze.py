"""Score the frozen fixed seven-point synthetic matched-width outcomes.
No external keys, hardware access or candidate search."""
import argparse
import hashlib
import json
import math
from pathlib import Path
HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
N=P["shotsPerPub"]
ARMS=list(P["widths"])
LABELS=[((i*7+8)//16)%7 for i in range(16)]
U=sum(sum(LABELS[x]!=0 and (LABELS[y]-d*LABELS[x])%7==0 for x in range(16) for y in range(16))/256 for d in range(1,7))/6
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def accepted(d,b):
    ck(isinstance(b,str) and len(b)==10 and set(b)<={"0","1"},"count key")
    z=int(b,2);ck(not z&528,"unused bit")
    a=LABELS[z&15];v=LABELS[(z>>5)&15]
    return a!=0 and (v-d*a)%7==0

def parse(counts,order):
    ck(isinstance(counts,dict) and set(counts)==set(order),"PUB roster")
    totals={a:0 for a in ARMS};controls={};cases=[]
    for name in order:
        c=counts[name]
        ck(isinstance(c,dict) and c and all(type(v) is int and v>=0 for v in c.values()) and sum(c.values())==N,"shots "+name)
        for b in c:accepted(1,b)
        if name.startswith("control_"):
            expected="0111101111" if name.endswith("one") else "0000000000"
            controls[name]=c.get(expected,0)
        else:
            case,arm=name.split("_",1);d=int(case[3:])
            k=sum(v for b,v in c.items() if accepted(d,b))
            totals[arm]+=k;cases.append({"d":d,"arm":arm,"accepted":k,"shots":N})
    return {"totals":totals,"controls":controls,"qualityPass":all(v>=math.ceil(.8*N) for v in controls.values()),"cases":cases}

def result(windows):
    ck(1<=len(windows)<=2,"number of windows")
    n=6*N*len(windows)
    totals={a:sum(w["totals"][a] for w in windows) for a in ARMS}
    rates={a:k/n for a,k in totals.items()}
    out={"schema":"toy-ec-native05-analysis-v1","windows":windows,"shotsPerArm":n,
         "totalShots":len(windows)*P["shotsPerWindow"],"counts":totals,"rates":rates,"uniform":U,
         "complete":len(windows)==2,"qualityPass":all(w["qualityPass"] for w in windows),
         "replicationPassed":None,"intervals":None,"scope":"fixed synthetic seven-point group; independent-shot inference; no general or optimized-algorithm claim"}
    if len(windows)==2:
        h=math.sqrt(math.log(2*P["primary"]["familySize"]/P["primary"]["alpha"])/n)
        contrasts={"retained4-minus-"+a:(rates["retained4"]-rates[a],h) for a in ARMS if a!="retained4"}
        contrasts["retained4-minus-uniform"]=(rates["retained4"]-U,h/math.sqrt(2))
        intervals={k:{"estimate":v,"interval":[max(-1.,v-e),min(1.,v+e)],
                      "positiveLowerBound":v-e>0,"maxCompatibleLoss":max(0.,e-v)}
                   for k,(v,e) in contrasts.items()}
        out["intervals"]=intervals
        out["replicationPassed"]=out["qualityPass"] and all(intervals[k]["positiveLowerBound"] for k in ("retained4-minus-reset4","retained4-minus-uniform"))
        out["widthSuperiority"]={a:out["qualityPass"] and intervals["retained4-minus-"+a]["positiveLowerBound"] for a in ("sequential7","coherent11")}
    return out

def binding(counts_path,execution_path,bundle,order):
    e=json.loads(execution_path.read_text());b=json.loads((bundle/"receipt.json").read_text())
    ck(b["protocolSha256"]==sha(HERE/"protocol.json") and b["compactQpySha256"]==sha(bundle/"compact.qpy"),"bundle identity")
    ck(e.get("backend")=="ibm_fez" and e.get("status")=="DONE" and isinstance(e.get("job_id"),str) and e["job_id"] and e["job_id"]!="dcc0gc4o36ts73d6io6g","fresh job")
    ck(e.get("pub_order")==order and e.get("shots_per_pub")==N and e.get("total_shots")==P["shotsPerWindow"],"provider roster")
    ck(e.get("compact_qpy_sha256")==b["compactQpySha256"] and e.get("counts_sha256")==sha(counts_path),"receipt hashes")
    ck(all(e.get(k) is True for k in ("provider_fingerprints_verified","provider_parameters_equal_submitted","counts_verified","one_guarded_submission")),"provider checks")
    mapping=e.get("physical_sites")
    ck(isinstance(mapping,list) and len(mapping)==11 and len(set(mapping))==11 and all(type(q) is int and q>=0 for q in mapping),"nested physical map")
    ck(type(e.get("actual_billed_qpu_seconds")) in (int,float) and 0<=e["actual_billed_qpu_seconds"]<=P["hardware"]["capEachSeconds"],"charge")
    return e

def selftest():
    def make(equal=False,good=True):
        out={}
        for name in P["window1"]:
            if name.startswith("control_"):
                val="0111101111" if name.endswith("one") else "0000000000"
                out[name]={val if good else ("0000000000" if val!="0000000000" else "0111101111"):N}
            else:
                case,arm=name.split("_",1);d=int(case[3:])
                hit=next(format(x+(y<<5),"010b") for x in range(16) for y in range(16) if accepted(d,format(x+(y<<5),"010b")))
                k=250 if arm=="retained4" or equal else 100
                out[name]={hit:k,"0000000000":N-k}
        return parse(out,P["window1"])
    a=make()
    ck(result([a,a])["replicationPassed"] and all(result([a,a])["widthSuperiority"].values()),"positive")
    b=make(True);ck(not result([b,b])["replicationPassed"],"equal")
    c=make(False,False);ck(not result([c,c])["qualityPass"],"control failure")
    ck(result([a])["intervals"] is None and result([a])["replicationPassed"] is None,"partial")
    try:accepted(1,"0000010000")
    except ValueError:pass
    else:raise ValueError("unused bit control")
    return {"checks":5,"qpuSeconds":0}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("mode",choices=["selftest","analyze"])
    p.add_argument("--bundle",type=Path);p.add_argument("--counts",type=Path,nargs="+");p.add_argument("--execution",type=Path,nargs="+");p.add_argument("--out",type=Path)
    a=p.parse_args()
    if a.mode=="selftest":r=selftest()
    else:
        ck(a.bundle and a.counts and a.execution and a.out and len(a.counts)==len(a.execution) and len(a.counts)<=2,"arguments")
        orders=[P["window1"],P["window2"]];ws=[];es=[]
        for i,(c,e) in enumerate(zip(a.counts,a.execution,strict=True)):
            es.append(binding(c,e,a.bundle,orders[i]));ws.append(parse(json.loads(c.read_text()),orders[i]))
        ck(len({e["job_id"] for e in es})==len(es) and all(e["physical_sites"]==es[0]["physical_sites"] for e in es),"window identity")
        r=result(ws);r["jobs"]=[e["job_id"] for e in es];r["billedQpuSeconds"]=sum(e["actual_billed_qpu_seconds"] for e in es)
        r["countsSHA256"]=[sha(x) for x in a.counts];r["executionSHA256"]=[sha(x) for x in a.execution]
    if a.out:a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+"\n")
    print(json.dumps(r,allow_nan=False))
