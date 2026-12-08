"""First gate: kernel-check fixtures and exact archived Clifford slices."""
import argparse
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import zipfile
from checker import (HERE, HEADER, LOCAL, ONE, TWO, analyze, declaration, promote,
                     verify_declarations, git_blob, ck, pullback, gate_mat, word_mat, matmul)
ROOT=HERE.parents[1]
def load(p):return json.loads(p.read_text())
def archive_cases():
    m=load(HERE/"archive_selection.json")
    registries={}
    for key,s in m["sources"].items():
        p=ROOT/s["path"];raw=p.read_bytes()
        ck(git_blob(raw)==s["git_blob"],"pinned archive "+key)
        if "sha256" in s:ck(hashlib.sha256(raw).hexdigest()==s["sha256"],"archive SHA "+key)
        if s["format"]=="gzip_json":reg=json.loads(gzip.decompress(raw))
        else:
            with zipfile.ZipFile(p) as z:reg=json.loads(z.read("registry.json"))
        registries[key]=reg
    out=[]
    for s in m["selection"]:
        spec=m["sources"][s["source"]]
        r=next(x for x in registries[s["source"]]["registry_rows"] if x["name"]==s["pub"])
        seq=r[spec["row_key"]];original=seq[s["start"]:s["stop"]]
        ck(original==s["expected_ops"] and len(original)==2,"exact archived slice "+s["id"])
        ck(all(g["op"] in ONE|TWO and not g["c"] and not g["params"] for g in original),"unparameterized Clifford only")
        ck(not set(original[0]["q"])&set(original[1]["q"]),"disjoint rewrite fixture")
        sites=sorted({q for g in original for q in g["q"]});mapping={q:i for i,q in enumerate(sites)}
        a=[[g["op"],*[mapping[q] for q in g["q"]]] for g in original]
        out.append({"id":s["id"],"input":{"n":len(sites),"original":a,"rewritten":list(reversed(a))},
                    "expected":"EQUIVALENT","provenance":{"source_commit":m["source_commit"],"source_path":spec["path"],
                     "source_blob":spec["git_blob"],"pub":s["pub"],"top_level_indices_half_open":[s["start"],s["stop"]],
                     "physical_sites_in_local_order":sites,"original_ops":original,"rewrite":"exchange two disjoint native gates",
                     "scope":"only this contiguous unitary slice; no parameter normalization, no circuit replacement"}})
    return out
def local_oracle():
    checks=0
    for g in [[op,0] for op in sorted(ONE)]+[[op,0,1] for op in sorted(TWO)]:
        n=len(g)-1
        u=gate_mat(n,g)
        for letters in itertools.product("IXYZ",repeat=n):
            for sign in (False,True):
                p={"negative":sign,"letters":"".join(letters)}
                q=pullback([g],p["letters"],sign)
                ck(matmul(word_mat(n,p),u)==matmul(u,word_mat(n,q)),"local signed matrix oracle "+str((g,p,q)))
                checks+=1
    return checks
def main():
    a=argparse.ArgumentParser();a.add_argument("--out",type=Path,required=True);args=a.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    cases=load(HERE/"fixtures.json")+archive_cases()
    results=[];decls=[];count=0
    for case in cases:
        result=analyze(case["input"])
        ck(result["status"].removeprefix("CANDIDATE_")==case["expected"],"case "+case["id"])
        if result["status"].startswith("CANDIDATE_"):
            decls.append(declaration(case["input"],result,"fixture_"+case["id"]))
            count+=result["comparison_count"]
        results.append({"id":case["id"],"input":case["input"],"expected":case["expected"],
                        "result":result,**({"provenance":case["provenance"]} if "provenance" in case else {})})
    dz=next(x["result"] for x in results if x["id"]=="dropped_z")
    w=dz["witness"]
    ck(w["input_axes"]=="X" and w["observable"]=="X" and w["original_expectation"]==-1 and w["rewritten_expectation"]==1,"required sign-flip witness")
    ck([r["letters"] for r in dz["original_images"]]==[r["letters"] for r in dz["rewritten_images"]],"unsigned false positive")
    checks=local_oracle()
    ck(checks==160,"signed local oracle roster")
    source=HEADER+"\n".join(decls)
    (args.out/"Fixtures.lean").write_text(source,encoding="utf8")
    log=verify_declarations(source)
    (args.out/"kernel.log").write_text(log,encoding="utf8")
    for r in results:
        if r["result"]["status"].startswith("CANDIDATE_"):promote(r["result"])
    totals={s:sum(r["result"]["status"]==s for r in results) for s in sorted({r["result"]["status"] for r in results})}
    receipt={"id":"SIGNED-CLIFFORD-01","status":"passed","qpu_seconds":0,
             "lean_toolchain":(HERE/"lean-toolchain").read_text().strip(),
             "local_signed_matrix_oracle_checks":checks,"signed_generator_comparisons":count,
             "kernel_checked_cases":len(decls),"archive_slices":sum("provenance" in r for r in results),
             "totals":totals,"fixture_sha256":hashlib.sha256(source.encode()).hexdigest(),"results":results}
    (args.out/"receipt.json").write_text(json.dumps(receipt,indent=2,sort_keys=True)+"\n")
    print("SIGNED_CLIFFORD_RECEIPT "+json.dumps(receipt,separators=(",",":")))
if __name__=="__main__":main()
