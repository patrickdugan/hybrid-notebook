"""Verify exact downloaded artifact members and tested sources."""
import hashlib,json
from pathlib import Path
H=Path(__file__).resolve().parent
ROOT=H.parents[3]
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def blob(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
m=json.loads((H/"ci-receipt.json").read_text())
ck(m["conclusion"]=="success" and m["qpu_seconds"]==0 and m["artifact"]["download_sha256_verified"] and m["artifact"]["zip_crc_verified"],"source")
for n,s in m["artifact"]["members"].items():
    b=(H/n).read_bytes()
    ck(len(b)==s["bytes"] and hashlib.sha256(b).hexdigest()==s["sha256"] and blob(b)==s["git_blob"],"member "+n)
for n,h in m["source_blobs"].items():
    ck(blob((ROOT/n).read_bytes())==h,"source "+n)
r=json.loads((H/"receipt.json").read_text());t=json.loads((H/"timing.json").read_text())
ck(r["admission_sha256"]==m["artifact"]["members"]["admission.lean"]["sha256"],"certificate")
ck(r["status"]=="passed" and r["local_aliases"]==6 and r["kernel_cases"]==7 and r["exact_trace_comparisons"]==10080 and r["qpu_seconds"]==0,"roster")
ck(r["controls"]["directional_wire_parity_comparisons"]==1024,"directional")
ck(sum(x["requests"]*len(x["arms"]) for x in r["traces"])==10080,"accounting")
for x in r["traces"]:
    for a in x["arms"].values():
        ck(a["requests"]==x["requests"]==a["hits"]+a["misses"] and a["base_calls"]+a["state_expectations"]==a["misses"],"ledger")
        ck(a["entries"]<=x["capacity"],"capacity")
ck(len(t["traces"])==7 and all(x["best_ordinary"]=="state" and x["warm_saving_ns"]<0 and x["sessions_to_amortize"] is None for x in t["traces"]),"negative timing")
logs=(H/"kernel.log").read_text()+(H/"context-axioms.log").read_text()
ck(sum(l.startswith("'admit_") for l in logs.splitlines())==7 and sum(l.startswith("'SignedClifford.") for l in (H/"context-axioms.log").read_text().splitlines())==4,"axiom roster")
ck(not any(x in logs for x in ("sorryAx","ofReduceBool","native_decide")),"axioms")
print(json.dumps({"archive_members":5,"source_blobs":len(m["source_blobs"]),"exact_trace_comparisons":10080,"directional_comparisons":1024,"negative_timing_preserved":True,"qpu_seconds":0},sort_keys=True))
