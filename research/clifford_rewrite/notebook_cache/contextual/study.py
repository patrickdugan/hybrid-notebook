"""Generic finite contextual proof reuse; no hardware access."""
import argparse
from dataclasses import replace
import hashlib,json,random,statistics
from pathlib import Path
from time import perf_counter_ns
from contextual import *
HERE=Path(__file__).resolve().parent
PARENT=HERE.parents[1]
def canon(x):return json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False)
def digest(x):return hashlib.sha256(canon(x).encode()).hexdigest()
def frac(x):return [x.numerator,x.denominator]
def roster():
    fs=json.loads((PARENT/"fixtures.json").read_text())
    names=["cancel_h","cancel_s","sx_squared","commute_control_z","cz_via_cx","global_phase_xz","dropped_z"]
    return [next(x for x in fs if x["id"]==k) for k in names]
def base_for(n,depth,seed):
    rng=random.Random(seed);gs=[]
    for i in range(depth):
        p="".join(rng.choice(LET) for _ in range(n))
        if set(p)=={"I"}:p="X"+p[1:]
        a,b,d=rng.choice(((3,4,5),(4,3,5),(5,12,13),(12,-5,13)))
        gs.append((p,a,b,d))
    return Base(n,("XYZ"*((n+2)//3))[:n],f"seed:{seed}",tuple(range(100,100+n)),tuple(gs))
def tail_for(case,n,which):
    x=case["input"];w=(n-1,) if x["n"]==1 else (n-1,1)
    return Tail(x["n"],w,tuple(tuple(g) for g in x[which]))
def trace(base,cases,kind,seed,limit):
    rng=random.Random(seed)
    words=set()
    while len(words)<limit:words.add("".join(rng.choice(LET) for _ in range(base.n)))
    words=sorted(words)
    req=[]
    for case in cases:
        a=tail_for(case,base.n,"original");b=tail_for(case,base.n,"rewritten")
        req.extend((base,a,w) for w in words)
        if kind=="same":b=a
        next_base=replace(base,epoch=base.epoch+":new") if kind=="epoch" else base
        req.extend((next_base,b,w) for w in words)
    return req
def truth(req):
    states={};out=[]
    # Reference uses exact gate matrices for the small local tail itself,
    # embedded into each n-qubit amplitude fiber, instead of the Pauli
    # pullback table used by the evaluated arms.
    tails={};outputs={}
    for base,tail,w in req:
        if base not in states:states[base]=prepared(base)
        key=(base,tail)
        if key not in outputs:
            if tail not in tails:tails[tail]=checker.circuit_mat(tail.local_n,tail.gates)
            mat,fac=tails[tail]
            vec,den=states[base];v=[Z]*len(vec)
            mask=sum(1<<q for q in tail.wires)
            for j,x in enumerate(vec):
                col=sum(((j>>q)&1)<<i for i,q in enumerate(tail.wires))
                for row in range(1<<tail.local_n):
                    k=(j&~mask)|sum(((row>>i)&1)<<q for i,q in enumerate(tail.wires))
                    v[k]=add(v[k],mul(mat[row][col],x))
            ck(sum(checker.norm2(a) for a in v)==den*fac,"embedded tail norm")
            outputs[key]=(v,den*fac)
        out.append(direct_expectation(outputs[key],w))
    return out
def run(mode,book,req,capacity):
    s=Store(mode,book,capacity);v=[s.query(*r) for r in req]
    return v,s.snapshot()
def main():
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);p.add_argument("--replay",action="store_true");a=p.parse_args();a.out.mkdir(parents=True,exist_ok=False)
    cases=roster();book=AliasBook(cases)
    ck(book.alias_count==6 and all(x["result"]["status"]==c["expected"] for x,c in zip(book.records,cases,strict=True)),"local admission")
    modes=["fresh","syntax","certified","pulled","memo","state"]
    specs=[("cross_4",4,8,7901,16,"cross",4096),
           ("cross_6",6,12,7902,24,"cross",4096),
           ("cross_8",8,15,7903,24,"cross",4096),
           ("same_6",6,12,7902,24,"same",4096),
           ("epoch_6",6,12,7902,24,"epoch",4096),
           ("tight_6",6,12,7902,24,"cross",8),
           ("rejected_6",6,12,7902,24,"reject",4096)]
    rows=[];timing=[];comparisons=0
    for name,n,depth,seed,count,kind,capacity in specs:
        b=base_for(n,depth,seed);selected=cases[-1:] if kind=="reject" else cases[:-1]
        req=trace(b,selected,kind,seed+101,count);ref=truth(req)
        arms={};times={m:[] for m in modes}
        # 3 complete cold-store runs with interleaved orders. Reference
        # checks outside timed region; all evaluator setup inside.
        for rep in range(3):
            for i in range(len(modes)):
                m=modes[(rep+i)%len(modes)];start=perf_counter_ns()
                val,s=run(m,book,req,capacity);elapsed=perf_counter_ns()-start
                ck(val==ref,"independent exact oracle "+name+" "+m)
                if rep==0:arms[m]=s;comparisons+=len(val)
                else:ck(s==arms[m],"deterministic work ledger")
                times[m].append(elapsed)
        if kind=="reject":
            ck(arms["certified"]["alias_requests"]==0 and arms["certified"]["hits"]==arms["syntax"]["hits"],"rejected pair no alias")
        # Scope the basic gain to requested pairs. Distinct local syntax
        # may recur in multiple cases; report the actual stronger controls.
        med={m:statistics.median(t) for m,t in times.items()}
        best=min((m for m in modes if m!="certified"),key=lambda m:med[m])
        gain=med[best]-med["certified"]
        timing.append({"name":name,"samples_ns":times,"median_ns":med,"best_ordinary":best,
            "warm_saving_ns":gain,"setup_inclusive_certified_ns":book.setup_ns+med["certified"],
            "sessions_to_amortize":(book.setup_ns+gain-1)//gain if gain>0 else None})
        rows.append({"name":name,"n":n,"depth":depth,"seed":seed,"capacity":capacity,"requests":len(req),
                     "truth_sha256":digest([frac(x) for x in ref]),"arms":arms})
    # Non-equivalent tails can share a pulled observable with opposite
    # sign. This stronger ordinary baseline is safe and can reuse beyond
    # equivalence classes. Test nonzero value, changed wire map, and
    # exact full base identity (same epoch but changed rotation data).
    z=Base(4,"XXXX","target",(0,1,2,3),())
    c=Tail(1,(3,),(("z",0),));e=Tail(1,(3,),())
    s=Store("pulled")
    ck(s.query(z,c,"IIIX")==-1 and s.query(z,e,"IIIX")==1 and s.snapshot()["hits"]==1,"signed pulled reuse")
    h=Tail(1,(3,),(("h",0),("h",0)));cstore=Store("certified",book)
    ck(cstore.query(z,h,"IIIX")==1 and cstore.query(z,e,"IIIX")==1 and cstore.snapshot()["hits"]==1,"embedded cancellation")
    before=cstore.snapshot()["hits"]
    ck(cstore.query(z,replace(e,wires=(1,)),"IIIX")==1 and cstore.snapshot()["hits"]==before,"ordered embedding isolation")
    before=cstore.snapshot()["hits"]
    changed=replace(z,rotations=(("IIIZ",3,4,5),))
    ck(cstore.query(changed,e,"IIIX")==Fraction(-7,25) and cstore.snapshot()["hits"]==before,"exact changed base isolation")
    # Reversed ordered local map for a directional two-site gate.
    cnot=Tail(2,(3,1),(("cx",0,1),))
    zprep=replace(z,axes="ZZZX")
    rev=replace(cnot,wires=(1,3))
    # Exhaust all Pauli observables on the directional pair; require a
    # distinguishing result and exact parity under both key regimes.
    test=[(zprep,t,w) for t in (cnot,rev) for w in map("".join,itertools.product(LET,repeat=4))]
    tr=truth(test)
    ck(tr[:256]!=tr[256:],"ordered wire direction witness")
    for m in ("certified","pulled"):
        v,_=run(m,book,test,4096);ck(v==tr,"wire direction parity")
    r={"id":"CLIFFORD-CONTEXTUAL-BOUNDARY-02","status":"passed","scope":"finite generic ideal rational-rotation prefix and independently certified local Clifford suffixes; no production journal or hardware change",
       "local_aliases":book.alias_count,"kernel_cases":sum(x["result"]["lean_verified"] for x in book.records),"admission_sha256":book.certificate_sha256,
       "candidate_records":list(book.records),"exact_trace_comparisons":comparisons,"traces":rows,
       "controls":{"signed_pulled_reuse":True,"same_epoch_changed_base_miss":True,"ordered_embedding_miss":True,
                   "directional_wire_parity_comparisons":1024,"embedded_cancellation":True},"qpu_seconds":0}
    t={"scope":"exploratory one hosted CPU process, three interleaved cold store measurements, separate full local certificate setup, no hardware timing",
       "setup_ns":book.setup_ns,"kernel_ns":book.kernel_ns,"preflight_ns":book.preflight_ns,"traces":timing}
    (a.out/"receipt.json").write_text(json.dumps(r,indent=2,sort_keys=True)+"\n")
    (a.out/"timing.json").write_text(json.dumps(t,indent=2,sort_keys=True)+"\n")
    (a.out/"admission.lean").write_text(book.source,encoding="utf8")
    (a.out/"kernel.log").write_text(book.kernel_log,encoding="utf8")
    if a.replay:
        ck(r==json.loads((HERE/"receipt.json").read_text()),"receipt replay")
        ck(book.source==(HERE/"admission.lean").read_text(),"declaration replay")
    print("CONTEXTUAL_RECEIPT "+canon(r))
    print("CONTEXTUAL_TIMING "+canon(t))
if __name__=="__main__":main()
