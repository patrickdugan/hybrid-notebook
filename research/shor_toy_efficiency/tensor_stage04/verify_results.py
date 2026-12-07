"""CPU-only audit of archived TG-SHOR-04 result and unchanged analyzer."""
import hashlib,json,math,subprocess,sys,tempfile,zipfile
from pathlib import Path
from verify_payload import verify
HERE=Path(__file__).resolve().parent
R=HERE/"hardware_execution"
def load(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def equal(x,y):
    if type(x) in (int,float) and type(y) in (int,float):return abs(x-y)<1e-12
    if isinstance(x,dict) and isinstance(y,dict):return x.keys()==y.keys() and all(equal(x[k],y[k]) for k in x)
    if isinstance(x,list) and isinstance(y,list):return len(x)==len(y) and all(equal(a,b) for a,b in zip(x,y))
    return x==y
hashes=load(R/"artifact-sha256.json")
ck(len(hashes)==26,"receipt manifest length")
for name,digest in hashes.items():
    path=R/name
    ck(path.resolve().is_relative_to(R.resolve()) and sha(path)==digest,"SHA-256 "+name)
archive=HERE/"live_fez_gate/tg-shor-04-original.zip"
audit=verify(archive)
ck(audit["artifact_verified"] and audit["recursive_native_signatures"]==12,"original artifact audit")
with zipfile.ZipFile(archive) as z:raw=z.read("registry.json")
reg=json.loads(raw)
native={x["name"]:x["ordered_native_sha256"] for x in reg["registry_rows"]}
counts=load(R/"counts.json");ex=load(R/"execution-summary.json")
combined={};prior=92
ck(len(ex)==2 and len(reg["groups"])==2,"two jobs")
for g,e in zip(reg["groups"],ex):
    j=g["job"];b=R/f"job{j}"
    c=load(b/"counts.json");fp=load(b/"provider-input-fingerprints.json")
    intent=load(b/"submission-intent.json");bill=load(b/"billing.json")
    transport=load(b/"transport.json");chunks=load(b/"execution-chunks.json")
    ck(e["job"]==j==intent["job_number"],"job number")
    ck(e["pubs"]==g["pubs"]==6 and e["shots_per_pub"]==g["shots_per_pub"]==intent["shots_per_pub"]==1024,"shot contract")
    ck(set(c)==set(g["order"]) and not set(c)&set(combined),"job count roster")
    combined.update(c)
    ck(intent["pub_order"]==g["order"] and e["qpy_sha256"]==intent["qpy_sha256"]==g["sha256"],"QPY/order")
    ck(fp==intent["recursive_native_fingerprints"]=={n:native[n] for n in g["order"]},"provider fingerprint receipt")
    ck(intent["conservative_pre_submission_timing_gate_overridden"] is True and intent["requested_max_execution_time_s"]==9,"protocol deviation retained")
    ck(transport["posts"]==1 and transport["status_code"]==200,"single submission")
    ck(len(chunks)==e["chunks"]==1 and sorted(x["idx_item"] for x in chunks[0]["parts"])==list(range(6)),"chunk coverage")
    ck(bill["status"]=="DONE" and bill["provider_inputs_verified"] and bill["raw_counts_verified"],"completion")
    ck(bill["job_id"]==e["job_id"] and bill["actual_billed_qpu_seconds"]==e["billed_qpu_seconds"]==4,"billing")
    ck(intent["remaining_before_seconds"]==prior and bill["remaining_account_seconds"]==e["remaining_after_seconds"]==prior-4,"balance")
    prior=e["remaining_after_seconds"]
ck(combined==counts and len(counts)==12 and sum(sum(c.values()) for c in counts.values())==12288 and prior==84,"combined counts and balance")
with tempfile.TemporaryDirectory() as tmp:
    p=Path(tmp);r=p/"registry.json";r.write_bytes(raw);a=p/"analysis.json"
    subprocess.run([sys.executable,str(HERE/"analyze.py"),str(r),"--selftest"],check=True,stdout=subprocess.DEVNULL)
    subprocess.run([sys.executable,str(HERE/"analyze.py"),str(r),"--counts",str(R/"counts.json"),"--out",str(a)],check=True,stdout=subprocess.DEVNULL)
    actual=load(a)
    ck(equal(actual,load(R/"registered-analysis.json")),"frozen CLI result")
    ck(equal(actual,load(R/"analysis-receipt.json")["registered"]),"analysis receipt")
    ck(actual["pilot_advancement"] is False and actual["gate_components"]=={"both_lower_above_uniform":False,"block2_lower_difference_at_least_minus_0p075":False,"block2_active_width_reduction_at_least_15pct":True,"feedback_controls_at_least_90pct":True},"registered gate")
print(json.dumps({"receipt_hashes":len(hashes),"original_artifact_verified":True,"provider_fingerprint_records":12,"combined_shots":12288,"registered_cli_replay":True,"pilot_advancement":False,"timing_override_recorded":True,"qpu_seconds_billed":8,"remaining_seconds":84},sort_keys=True))
