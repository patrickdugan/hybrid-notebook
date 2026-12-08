"""Check immutable downloaded artifact members and tested source files."""
import hashlib,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def git_blob(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
m=json.loads((HERE/"ci-receipt.json").read_text())
ck(m["conclusion"]=="success" and m["qpu_seconds"]==0 and m["artifact"]["download_sha256_verified"] and m["artifact"]["zip_crc_verified"],"archive source status")
for n,s in m["artifact"]["members"].items():
    b=(HERE/n).read_bytes()
    ck(len(b)==s["bytes"] and hashlib.sha256(b).hexdigest()==s["sha256"] and git_blob(b)==s["git_blob"],"member "+n)
for n,h in m["source_blobs"].items():
    ck(git_blob((ROOT/n).read_bytes())==h,"source "+n)
r=json.loads((HERE/"receipt.json").read_text());t=json.loads((HERE/"timing.json").read_text())
ck(r["certificate_sha256"]==m["artifact"]["members"]["admission.lean"]["sha256"],"certificate")
ck(r["kernel_checked_cases"]==15 and r["direct_aliases"]==11 and r["exact_workload_comparisons"]==20304 and r["qpu_seconds"]==0,"fixed roster")
ck(len(r["rational_queries"])==11 and len(r["workloads"])==5,"workload roster")
for w in r["workloads"]:
    for a in w["arms"].values():
        ck(a["requests"]==w["requests"]==a["hits"]+a["misses"] and a["misses"]==a["evaluations"],"ledger")
        ck(a["retained_entries"]<=w["capacity"] and a["cross_spelling_hits"]<=a["hits"],"capacity")
ck(all(x["best_uncertified_minus_certified_ns"]<0 and x["illustrative_identical_sessions_to_amortize"] is None for x in t["workloads"]),"original negative timing")
log=(HERE/"kernel.log").read_text()
ck(sum(l.startswith("'admit_") for l in log.splitlines())==15 and not any(x in log for x in ("sorryAx","ofReduceBool","native_decide")),"axiom inventory")
print(json.dumps({"archive_members_verified":4,"tested_source_blobs":len(m["source_blobs"]),"proofs":15,"exact_comparisons":20304,"original_negative_timing_preserved":True,"qpu_seconds":0},sort_keys=True))
