"""Native02: fixed synthetic group, exact CPU precision/topology tradeoff.

Uses only the previously frozen seven-point group. No external inputs,
general field arithmetic, QPU credentials, circuit export or execution.
"""
import argparse
import hashlib
import heapq
import importlib.util
import itertools
import json
import statistics
from pathlib import Path
import numpy as np
from qiskit import QuantumCircuit, transpile, __version__
from qiskit.quantum_info import Operator
from qiskit.transpiler import CouplingMap

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def git_blob(path):
    data=path.read_bytes()
    return hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest()
parent=HERE.parent/"native01"/"study.py"
ck(git_blob(parent)==P["parent"]["studyBlob"],"parent study identity")
ck(git_blob(HERE.parent/"pilot.py")==P["parent"]["pilotBlob"],"pilot identity")
spec=importlib.util.spec_from_file_location("native01",parent)
N=importlib.util.module_from_spec(spec);spec.loader.exec_module(N)
S=N.S

def compile4(c,edges,seed):
    coupling=CouplingMap([(a,b) for x,y in edges for a,b in ((x,y),(y,x))])
    return transpile(c,basis_gates=P["basis"],coupling_map=coupling,
                     initial_layout=list(range(4)),optimization_level=P["optimizationLevel"],
                     seed_transpiler=seed)

def metrics(c,edges):
    allowed={frozenset(e) for e in edges}
    counts={}; depths=[0]*4
    def walk(block,qs):
        for inst in block.data:
            op=inst.operation; name=op.name
            loc=[qs[block.find_bit(q).index] for q in inst.qubits]
            if name=="barrier":continue
            counts[name]=counts.get(name,0)+1
            if name=="if_else":
                ck(len(op.blocks)==1,"unexpected else")
                d=max(depths)+1;depths[:]=[d]*4
                walk(op.blocks[0],loc);depths[:]=[max(depths)]*4
            else:
                ck(name in P["basis"]+["measure","reset"],"native basis "+name)
                if name=="cz":ck(frozenset(loc) in allowed,"invalid edge")
                if name in ("measure","reset"):
                    d=max(depths)+1;depths[:]=[d]*4
                elif loc:
                    d=max(depths[q] for q in loc)+1
                    for q in loc:depths[q]=d
    ck(c.num_qubits==4,"width changed")
    walk(c,list(range(4)))
    return {"cz":counts.get("cz",0),"depth":max(depths),"counts":counts}

def append_primitive(c,g):
    t,conds=g
    flips=[q+1 for q,b in conds if not b]
    for q in flips:c.x(q)
    controls=[0]+[q+1 for q,_ in conds]
    if len(controls)==1:c.cx(controls[0],t+1)
    elif len(controls)==2:c.ccx(*controls,t+1)
    else:c.mcx(controls,t+1)
    for q in reversed(flips):c.x(q)

def graph_priced(edges):
    # Finite reversible primitive library (positive and negative work-bit
    # controls). All permutations act on the original eight coordinate labels.
    gates=[]
    for t in range(3):
        for k in range(3):
            for controls in itertools.combinations([i for i in range(3) if i!=t],k):
                for polarities in itertools.product((0,1),repeat=k):
                    gates.append((t,tuple(zip(controls,polarities))))
    maps=[]; costs=[]; records=[]
    for g in gates:
        t,conds=g
        perm=tuple(i^((1<<t) if all(((i>>q)&1)==b for q,b in conds) else 0) for i in range(8))
        c=QuantumCircuit(4);append_primitive(c,g)
        err=float(np.max(abs(Operator(c).data-N.control_matrix(perm))))
        ck(err<P["oracleTolerance"],"primitive truth table")
        native=metrics(compile4(c,edges,P["primitiveSeed"]),edges)
        # Lexicographic sum of isolated CZs, then number of primitives.
        # These are heuristics: isolated routing may change final mapping
        # and whole-circuit optimization changes the actual total.
        costs.append(native["cz"]*1000+1);maps.append(perm)
        records.append({"target":t,"controls":conds,"nativeCZ":native["cz"],"matrixError":err})
    ck(len(gates)==27,"primitive roster")
    ident=tuple(range(8));wanted={tuple(S.translation(p)) for p in S.POINTS}
    dist={ident:0};prev={};heap=[(0,ident)];found=set()
    while heap:
        cost,state=heapq.heappop(heap)
        if dist[state]!=cost:continue
        if state in wanted:
            found.add(state)
            if found==wanted:break
        for j,perm in enumerate(maps):
            dest=tuple(perm[x] for x in state)
            value=cost+costs[j]
            if value<dist.get(dest,10**12):
                dist[dest]=value;prev[dest]=(state,j);heapq.heappush(heap,(value,dest))
    ck(found==wanted,"finite permutation search incomplete")
    oracles={};results=[]
    for point in S.POINTS:
        goal=tuple(S.translation(point));v=goal;seq=[]
        while v!=ident:
            v,j=prev[v];seq.append(gates[j])
        c=QuantumCircuit(4)
        for g in reversed(seq):append_primitive(c,g)
        err=float(np.max(abs(Operator(c).data-N.control_matrix(goal))))
        ck(err<P["oracleTolerance"],"oracle truth table")
        oracles[point]=c
        results.append({"point":point,"columns":16,"matrixError":err,
                        "primitiveCount":len(seq),"isolatedCZQuote":dist[goal]//1000})
    return oracles,{"primitiveReceipts":records,"oracles":results,
                    "settledTargets":len(found),"discoveredPermutations":len(dist)}

def references(m):
    S.BITS=m;S.SIZE=1<<m
    ret={}
    for d in P["syntheticScalars"]:
        public=S.mul(d,S.G)
        full=S.coherent(public)
        rec=S.recycled(public)
        ck(float(np.sum(abs(full-rec))/2)<1e-12,"precision reference parity")
        ret[d]=full
    return ret

def recovery(prob,public):
    return float(sum(prob[x,y] for x in range(S.SIZE) for y in range(S.SIZE)
                     if S.decode(x,y,public)[0]=="verified"))

def run(out):
    ck(__version__==P["qiskit"] and np.__version__==P["numpy"],"version pin")
    out.mkdir(parents=True,exist_ok=False)
    old=N.synthesize_all()
    old_oracles={};old_records=[]
    for point in S.POINTS:
        c,err=N.oracle(point,"reversible_weighted",old)
        old_oracles[point]=c
        old_records.append({"point":point,"columns":16,"matrixError":err})
    refs={m:references(m) for m in P["precisionBits"]}
    precision=[]
    for m in P["precisionBits"]:
        S.BITS=m;S.SIZE=1<<m
        values=[recovery(refs[m][d],S.mul(d,S.G)) for d in P["syntheticScalars"]]
        avg=float(np.mean(values))
        ck(abs(avg-P["expectedPrecisionMeans"][str(m)])<1e-8,"independent precision receipt")
        precision.append({"bits":m,"perKey":values,"mean":avg,"minimum":min(values)})
    results=[];synthesis_receipts={};all_trials=0
    with (out/"progress.jsonl").open("w") as progress:
        for graph,edges in P["graphs"].items():
            priced,detail=graph_priced(edges)
            synthesis_receipts[graph]=detail
            for policy in P["policies"]:
                oracles=old_oracles if policy=="native01_weighted" else priced
                for m in P["precisionBits"]:
                    S.BITS=m;S.SIZE=1<<m
                    instances=[]
                    for d in P["syntheticScalars"]:
                        public=S.mul(d,S.G);expected=refs[m][d]
                        # Keep the original ten classical bits and the second
                        # estimate at bit offset five. Unused positions must
                        # stay zero. Reuse the prior independent native
                        # trajectory evaluator without changing its semantics.
                        c=QuantumCircuit(4,10)
                        N.recycled_round(c,S.G,[1,2,3],0,oracles)
                        N.recycled_round(c,public,[1,2,3],5,oracles)
                        trials=[]
                        for seed in P["seeds"]:
                            q=compile4(c,edges,seed);met=metrics(q,edges)
                            p,lost=N.native_marginal(q)
                            ck(abs(float(p.sum())-1)<1e-9,"normalization")
                            cropped=p[:S.SIZE,:S.SIZE]
                            unused=float(p.sum()-cropped.sum())
                            ck(abs(unused)<1e-12,"unused classical bits nonzero")
                            tv=float(np.sum(abs(cropped-expected))/2)
                            ck(tv<P["marginalTVTolerance"],f"native marginal {graph} {policy} {m} {d}: {tv}")
                            trials.append({"seed":seed,**met,"distributionTV":tv,
                                           "discardedMass":lost,"recovery":recovery(cropped,public)})
                            all_trials+=1
                        best=min(trials,key=lambda x:(x["cz"],x["depth"],x["seed"]))
                        instances.append({"syntheticScalar":d,"selected":best,"trials":trials})
                    maxcz=max(x["selected"]["cz"] for x in instances)
                    maxdepth=max(x["selected"]["depth"] for x in instances)
                    minrec=min(x["selected"]["recovery"] for x in instances)
                    r={"graph":graph,"policy":policy,"bits":m,"maxCZ":maxcz,
                       "medianCZ":statistics.median(x["selected"]["cz"] for x in instances),
                       "minCZ":min(x["selected"]["cz"] for x in instances),
                       "maxDepth":maxdepth,"minRecovery":minrec,
                       "meanRecovery":statistics.mean(x["selected"]["recovery"] for x in instances),
                       "resourcePass":maxcz<=500 and maxdepth<=2500,
                       "jointPass":maxcz<=500 and maxdepth<=2500 and minrec>=.65,
                       "instances":instances}
                    results.append(r);summary={k:v for k,v in r.items() if k!="instances"}
                    print(json.dumps(summary),flush=True)
                    progress.write(json.dumps(summary)+"\n");progress.flush()
    ck(len(results)==24 and all_trials==432,"full roster")
    passed=[r for r in results if r["jointPass"]]
    key=lambda x:(x["maxCZ"],x["medianCZ"],-x["minRecovery"],x["graph"],x["policy"],x["bits"])
    winner=min(passed,key=key) if passed else None
    compact=lambda r:None if r is None else {k:v for k,v in r.items() if k!="instances"}
    baseline=next(r for r in results if (r["graph"],r["policy"],r["bits"])==("path_end","native01_weighted",5))
    ck([x["selected"]["cz"] for x in baseline["instances"]]==[780,766,748,771,733,744],"native01 matched baseline")
    receipt={"schema":"toy-ec-native02-receipt-v1","protocol":P,"precision":precision,
             "originalOracleChecks":old_records,"graphSynthesis":synthesis_receipts,
             "results":results,"nativeTrials":all_trials,"jointPassCount":len(passed),
             "maxDistributionTV":max(t["distributionTV"] for r in results for x in r["instances"] for t in x["trials"]),
             "maxDiscardedMass":max(t["discardedMass"] for r in results for x in r["instances"] for t in x["trials"]),
             "selectedUniversalSetting":compact(winner),"hardwareReady":False,"qpuSeconds":0}
    summary={k:v for k,v in receipt.items() if k not in ("protocol","graphSynthesis","originalOracleChecks","results")}
    summary["settings"]=[compact(r) for r in results]
    for name,value in (("receipt",receipt),("summary",summary)):
        (out/(name+".json")).write_text(json.dumps(value,indent=2,allow_nan=False)+"\n")
    print(json.dumps({k:v for k,v in summary.items() if k not in ("settings","precision")}),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--out",type=Path,required=True)
    run(p.parse_args().out)
