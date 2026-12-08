"""Synthetic finite notebook boundary stress test. No hardware or timing claims."""
import argparse
from dataclasses import replace
from fractions import Fraction
import hashlib
import itertools
import json
from pathlib import Path
import statistics
from time import perf_counter_ns
from unittest.mock import patch

from adapter import AliasBook, Context, PrefixStore, syntax, ck, checker, KIND
HERE=Path(__file__).resolve().parent
PARENT=HERE.parent
def jdump(x):return json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False)
def sha(x):return hashlib.sha256(jdump(x).encode()).hexdigest()
def words(n):return ["".join(p) for p in itertools.product("IXYZ",repeat=n)]
def candidate_roster():
    fixture=json.loads((PARENT/"fixtures.json").read_text())
    cases=[r for r in fixture if r["expected"] in ("EQUIVALENT","DISTINGUISHABLE","UNSUPPORTED","INVALID","RESOURCE_LIMIT")]
    cases.extend([
        {"id":"synthetic_three_disjoint","input":{"n":3,"original":[["h",0],["cx",1,2],["s",2]],"rewritten":[["cx",1,2],["h",0],["s",2]]},"expected":"EQUIVALENT"},
        {"id":"synthetic_four_cancel","input":{"n":4,"original":[["h",0],["h",0],["cz",2,3]],"rewritten":[["cz",2,3]]},"expected":"EQUIVALENT"}
    ])
    return cases
def ctx(case,which,tag):
    n=case["input"]["n"]
    pattern="XYZ" if which==0 else "ZXY"
    return Context(n,tuple(range(n)),"".join(pattern[q%3] for q in range(n)),case["id"]+":"+str(which)+":"+tag)

def query_case(case,kind):
    obj=case["input"];n=obj["n"];gs=[obj["original"],obj["rewritten"]]
    out=[]
    for which in (0,1):
        c=ctx(case,which,"stable")
        for w in words(n):
            out.append((c,gs[0],w))
        c2=replace(c,epoch=c.epoch+":new") if kind=="epoch_churn" else c
        second=gs[0] if kind=="same_spelling" else gs[1]
        for w in words(n):
            out.append((c2,second,w))
    return out
def mv(a,v):
    return [checker.gsum(checker.mul(x,y) for x,y in zip(row,v,strict=True)) for row in a]
class Oracle:
    """Independent exact Gaussian-integer statevector/matrix reference."""
    def __init__(self):
        self.matrices={};self.vectors={};self.paulis={};self.values={}
    def state(self,context,gs):
        k=syntax(context.n,gs);key=(context,k)
        if key not in self.vectors:
            if k not in self.matrices:self.matrices[k]=checker.circuit_mat(context.n,k[1])
            mat,fac=self.matrices[k]
            def amp(r):
                v=checker.ONE_G
                for q,a in enumerate(context.axes):
                    b=(r>>q)&1
                    v=checker.mul(v,checker.ONE_G if not b or a=="X" else checker.I_G if a=="Y" else checker.ZERO)
                return v
            vec=mv(mat,[amp(r) for r in range(1<<context.n)])
            den=sum(checker.norm2(v) for v in vec)
            ck(den==fac*(1<<sum(x!="Z" for x in context.axes)) and den>0,"exact state norm")
            self.vectors[key]=(vec,den)
        return self.vectors[key]
    def raw(self,context,gs,w):
        key=(context.n,w)
        if key not in self.paulis:self.paulis[key]=checker.word_mat(context.n,{"negative":False,"letters":w})
        vec,den=self.state(context,gs)
        transformed=mv(self.paulis[key],vec)
        num=checker.gsum(checker.mul(checker.conj(a),b) for a,b in zip(vec,transformed,strict=True))
        ck(num[1]==0 and num[0]%den==0 and abs(num[0])<=den,"integral Clifford expectation")
        return num[0],den
    def value(self,context,gs,w):
        key=(context,syntax(context.n,gs),w)
        if key not in self.values:
            a,b=self.raw(context,gs,w);self.values[key]=a//b
        return self.values[key]

def run_arm(mode,book,capacity,requests):
    s=PrefixStore(mode,book,capacity)
    values=[s.query(c,g,w) for c,g,w in requests]
    return values,s.snapshot()

def main():
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);p.add_argument("--replay",action="store_true");args=p.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    cases=candidate_roster();book=AliasBook(cases)
    expected={c["id"]:c["expected"] for c in cases}
    ck(all(x["result"]["status"]==expected[x["id"]] for x in book.records),"frozen fixture decisions")
    positive=[r for r in cases if r["expected"]=="EQUIVALENT"]
    negative=[r for r in cases if r["expected"]=="DISTINGUISHABLE"]
    ck(book.alias_count==len(positive)==11,"direct verified alias roster")
    oracle=Oracle()
    workloads=[
        ("cross_spelling","cross_spelling",positive,4096),
        ("same_spelling","same_spelling",positive,4096),
        ("epoch_churn","epoch_churn",positive,4096),
        ("tight_fifo","cross_spelling",positive,8),
        ("rejected_pairs","cross_spelling",negative,4096),
    ]
    modes=["fresh","syntax","certified"];results=[];timing=[];exact=0
    for name,kind,roster,capacity in workloads:
        requests=[q for c in roster for q in query_case(c,kind)]
        truth=[oracle.value(*q) for q in requests]
        arms={}
        # One complete, identical trace per arm, cold store. Independent
        # reference construction and result checks are outside the timed arm.
        for mode in modes:
            values,stats=run_arm(mode,book,capacity,requests)
            ck(values==truth,"independent exact parity "+name+" "+mode)
            exact+=len(values)
            arms[mode]=stats
        ck(arms["certified"]["cross_spelling_hits"]==0 if name in ("same_spelling","epoch_churn","rejected_pairs") else True,"negative reuse control")
        if name=="cross_spelling":
            ck(arms["certified"]["evaluations"]*2==arms["syntax"]["evaluations"] and
               arms["certified"]["cross_spelling_hits"]==len(requests)//2,"all eligible boundary records reused")
        if name=="epoch_churn":
            ck(arms["certified"]["hits"]==arms["syntax"]["hits"]==0,"epoch isolation")
        if name=="rejected_pairs":
            ck(arms["certified"]["hits"]==arms["syntax"]["hits"]==0,"no equivalence alias for rejected pair")
        if name=="tight_fifo":
            ck(arms["certified"]["evictions"]>0 and arms["certified"]["peak_entries"]==8,"capacity stress")
        elapsed={m:[] for m in modes}
        for rep in range(5):
            for i in range(3):
                m=modes[(rep+i)%3]
                t0=perf_counter_ns()
                values,stats=run_arm(m,book,capacity,requests)
                duration=perf_counter_ns()-t0
                ck(values==truth and stats==arms[m],"timed replay parity")
                elapsed[m].append(duration)
        med={m:statistics.median(v) for m,v in elapsed.items()}
        saving=min(med["fresh"],med["syntax"])-med["certified"]
        timing.append({"workload":name,"samples_ns":elapsed,"median_ns":med,
            "best_uncertified_minus_certified_ns":saving,
            "setup_inclusive_certified_ns":book.setup_ns+med["certified"],
            "illustrative_identical_sessions_to_amortize":(book.setup_ns+int(saving)-1)//int(saving) if saving>=1 else None})
        results.append({"workload":name,"capacity":capacity,"requests":len(requests),"arms":arms,"values_sha256":sha(truth)})
    # Targeted isolation, denominator rebase, and sign witnesses.
    s=PrefixStore("certified",book)
    z=Context(1,(0,),"X","targeted")
    hh=[["h",0],["h",0]]
    ck(s.query(z,hh,"X")==1,"H cancellation")
    before=s.snapshot()
    ck(s.query(z,[],"X")==1 and s.snapshot()["cross_spelling_hits"]==before["cross_spelling_hits"]+1,"cross spelling")
    a,da=oracle.raw(z,hh,"X");b,db=oracle.raw(z,[],"X")
    ck((a,da,b,db)==(8,8,2,2),"raw scale witness")
    ck(s.numerator(z,hh,"X",4)==4 and s.numerator(z,[],"X",1)==1,"caller scale rebase")
    prev=s.snapshot()["hits"]
    ck(s.query(replace(z,axes="Z"),[],"X")==0 and s.snapshot()["hits"]==prev,"changed preparation miss")
    prev=s.snapshot()["hits"]
    ck(s.query(replace(z,sites=(19,)),[],"X")==1 and s.snapshot()["hits"]==prev,"changed site map miss")
    prev=s.snapshot()["hits"]
    ck(s.query(replace(z,epoch="new"),[],"X")==1 and s.snapshot()["hits"]==prev,"changed epoch miss")
    ck(s.query(z,[["z",0]],"X")==-1 and s.query(z,[],"X")==1,"sign mismatch preserved")
    for op in ("t","rz","reset","measure","delay"):
        try:s.query(z,[[op,0]],"X")
        except checker.Refusal as e:ck(e.status=="UNSUPPORTED","unsupported status")
        else:raise AssertionError("unsupported prefix accepted")
    try:Context(1,(0,),"X","targeted","hardware")
    except ValueError:pass
    else:raise AssertionError("hardware context accepted")
    # Fault injection: kernel failure must stop admission without exposing
    # a partially populated registry. The genuine book was built above.
    with patch.object(checker,"verify_declarations",side_effect=RuntimeError("injected kernel failure")):
        try:AliasBook([positive[0]])
        except RuntimeError as e:ck(str(e)=="injected kernel failure","kernel fail closed")
        else:raise AssertionError("proof failure admitted alias")
    # A conflicting direct map cannot use a transitive/ambiguous alias.
    conflict={"id":"conflict","input":{"n":1,"original":hh,"rewritten":[["s",0],["sdg",0]]}}
    try:AliasBook([positive[0],conflict])
    except ValueError as e:ck("conflicting" in str(e),"conflict status")
    else:raise AssertionError("conflicting alias admitted")
    # A small rational separator query exercises the numerator/linear
    # contraction adapter over the very same independently checked leaves.
    rational=[]
    for case in positive:
        q=ctx(case,0,"rational")
        a=case["input"]["original"];b=case["input"]["rewritten"]
        terms=[(Fraction((i%5)-2,7),w) for i,w in enumerate(words(q.n))]
        ref=sum((weight*oracle.value(q,a,w) for weight,w in terms),Fraction(0))
        store=PrefixStore("certified",book)
        va=store.contract(q,a,terms);vb=store.contract(q,b,terms)
        ck(va==vb==ref and store.snapshot()["cross_spelling_hits"]==len(terms),"exact rational boundary query")
        rational.append({"id":case["id"],"terms":len(terms),"value":[ref.numerator,ref.denominator],"reuse":store.snapshot()})
    receipt={"id":"CLIFFORD-CERTIFIED-NOTEBOOK-CACHE-01","status":"passed","scope":"small generic ideal Clifford prefixes and finite rational boundary queries; no hardware or production journal changes",
        "kernel_checked_cases":sum(x["result"].get("lean_verified",False) for x in book.records),
        "direct_aliases":book.alias_count,"candidate_records":list(book.records),"certificate_sha256":book.certificate_sha256,
        "workloads":results,"exact_workload_comparisons":exact,"distinct_oracle_values":len(oracle.values),
        "rational_queries":rational,"targeted":{"raw_original_numerator":8,"raw_original_denominator":8,"raw_rewrite_numerator":2,"raw_rewrite_denominator":2,"caller_numerators":[4,1],"sign_original":-1,"sign_rewrite":1,
        "preparation_isolation":True,"wire_map_isolation":True,"epoch_isolation":True,"unsupported_rejections":5,"hardware_context_rejected":True,"kernel_failure_rejected":True,"conflicting_alias_rejected":True},
        "qpu_seconds":0}
    timing_receipt={"scope":"exploratory single hosted CPU process, actual cold-store trace medians, kernel setup once, no independent host or calibrated memory measurements","preflight_ns":book.preflight_ns,
        "kernel_ns":book.kernel_ns,"setup_ns":book.setup_ns,"workloads":timing}
    (args.out/"admission.lean").write_text(book.source,encoding="utf8")
    (args.out/"kernel.log").write_text(book.kernel_log,encoding="utf8")
    (args.out/"receipt.json").write_text(json.dumps(receipt,indent=2,sort_keys=True)+"\n")
    (args.out/"timing.json").write_text(json.dumps(timing_receipt,indent=2,sort_keys=True)+"\n")
    if args.replay:
        ck(receipt==json.loads((HERE/"receipt.json").read_text()),"deterministic receipt replay")
        ck(book.source==(HERE/"admission.lean").read_text(),"byte-exact declaration replay")
    print("NOTEBOOK_CACHE_RECEIPT "+jdump(receipt))
    print("NOTEBOOK_CACHE_TIMING "+jdump(timing_receipt))
if __name__=="__main__":main()
