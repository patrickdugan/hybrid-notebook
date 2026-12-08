"""Prespecified read-only analysis of raw counts for the frozen compact roster."""
import argparse,json,math
from pathlib import Path

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())

def ck(ok,m):
    if not ok: raise ValueError(m)

def analyze(receipt,counts):
    ck(receipt["schema"]=="shor-final10-cpu-v1" and receipt["case"]==P["case"],"wrong receipt")
    mode=receipt["mode"]
    ck(mode in ("paired","single"),"CPU gate blocked")
    registry=receipt["registry"]
    expected=["baseline","selected"] if mode=="paired" else ["selected"]
    names=expected+P["controls"]
    ck([r["name"] for r in registry]==names and set(counts)==set(names),"frozen roster mismatch")
    n=P["shotsPerPub"];m=P["case"]["phaseBits"]
    good=set(receipt["successBins"])
    ck(good=={6,7,13,19,25,26} and n==receipt["shotsPerPub"],"fixed evaluator")
    for name,values in counts.items():
        ck(isinstance(values,dict) and all(isinstance(k,str) and len(k)==m and
          set(k)<={"0","1"} and type(v) is int and v>=0 for k,v in values.items()),"count format "+name)
        ck(sum(values.values())==n,"shot total "+name)
    # All order-finding outcomes, including failed recovery, remain in denominator.
    family=3 if mode=="paired" else 1
    log=math.log(2*family/P["alpha"]);h=math.sqrt(log/(2*n))
    raw={}
    for name in expected:
        accepted=sum(v for k,v in counts[name].items() if int(k,2) in good)
        p=accepted/n
        raw[name]={"accepted":accepted,"shots":n,"recovery":p,
                   "interval":[max(0,p-h),min(1,p+h)],
                   "tvToIdeal":sum(abs(counts[name].get(format(y,f"0{m}b"),0)/n-ref)
                                   for y,ref in enumerate(receipt["idealMarginal"]))/2}
    delta=None
    if mode=="paired":
        x=raw["selected"]["recovery"]-raw["baseline"]["recovery"]
        hd=math.sqrt(log/n)
        delta={"estimate":x,"interval":[max(-1,x-hd),min(1,x+hd)]}
    control={x["name"]:counts[x["name"]].get(x["expected"],0)/n for x in registry if x["kind"]=="control"}
    gate=raw["selected"]["interval"][0]>receipt["uniformRecovery"]
    return {"schema":"shor-final10-analysis-v1","mode":mode,"shots":n*len(names),
            "registeredFamily":family,"alpha":P["alpha"],"raw":raw,"contrast":delta,
            "descriptiveReadoutControls":control,"uniformRecovery":receipt["uniformRecovery"],
            "feasibilityGate":gate,"pairedImprovementGate":bool(gate and delta and delta["interval"][0]>0),
            "scope":"one fixed job; independent shot model; no correction or postselection; controls descriptive"}

def selftest():
    r={"schema":"shor-final10-cpu-v1","case":P["case"],"mode":"paired","successBins":[6,7,13,19,25,26],
       "shotsPerPub":1024,"uniformRecovery":6/32,"idealMarginal":[1/32]*32,
       "registry":[{"name":"baseline","kind":"order"},{"name":"selected","kind":"order"},
                   {"name":"selected_readout_zero","kind":"control","expected":"00000"},
                   {"name":"selected_readout_one","kind":"control","expected":"11111"}]}
    c={"baseline":{"00000":768,"00110":256},"selected":{"00000":512,"00110":512},
       "selected_readout_zero":{"00000":1024},"selected_readout_one":{"11111":1024}}
    a=analyze(r,c);ck(a["pairedImprovementGate"] and a["raw"]["selected"]["recovery"]==.5,"positive control")
    c["selected"]={"00000":1024};ck(not analyze(r,c)["pairedImprovementGate"],"negative control")
    for bad in ({"0000":1024},{"00000":1023},{"00000":1025,"00110":-1}):
        try: analyze(r,{**c,"selected":bad})
        except ValueError: pass
        else: raise ValueError("invalid counts accepted")
    rs={**r,"mode":"single","registry":r["registry"][1:]}
    cs={k:v for k,v in c.items() if k!="baseline"}
    ck(analyze(rs,cs)["contrast"] is None,"single arm cannot claim improvement")
    return {"checks":6,"qpuSeconds":0}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--selftest",action="store_true")
    p.add_argument("--receipt",type=Path);p.add_argument("--counts",type=Path);p.add_argument("--out",type=Path)
    a=p.parse_args()
    if a.selftest:print(json.dumps(selftest()))
    else:
        ck(a.receipt and a.counts and a.out,"receipt/counts/out required")
        r=analyze(json.loads(a.receipt.read_text()),json.loads(a.counts.read_text()))
        a.out.write_text(json.dumps(r,indent=2)+"\n");print(json.dumps(r))
