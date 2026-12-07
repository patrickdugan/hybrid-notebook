"""Verify R2 returned hardware receipts and frozen CLI replay (CPU only)."""
import hashlib, json, subprocess, tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
R=HERE/"results"
def load(p): return json.loads(p.read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def ck(x,msg):
    if not x: raise ValueError(msg)
def equal(x,y):
    if type(x) in (int,float) and type(y) in (int,float):return abs(x-y)<1e-12
    if isinstance(x,dict) and isinstance(y,dict):return x.keys()==y.keys() and all(equal(x[k],y[k]) for k in x)
    if isinstance(x,list) and isinstance(y,list):return len(x)==len(y) and all(equal(a,b) for a,b in zip(x,y))
    return x==y
hashes=load(R/"receipt-sha256.json")
for name,digest in hashes.items():
    path=R/name
    ck(path.resolve().is_relative_to(R.resolve()),"receipt path")
    ck(sha(path)==digest,name+" SHA256")
m=load(HERE/"manifest.json")
counts=load(R/"counts.json")
combined={}
batch=load(R/"batch-summary.json")
for g,j in zip(m["job_groups"],batch["jobs"]):
    k=g["job"]; base=R/f"job{k}"
    c=load(base/"counts.json")
    ck(set(c)==set(g["order"]) and not set(c)&set(combined),"job roster")
    combined.update(c)
    inputs=load(base/"provider-inputs.json")
    ck(inputs["job_id"]==j["job_id"] and inputs["shots_per_pub"]==1024,"provider metadata")
    ck(inputs["pub_order"]==g["order"],"provider PUB order")
    ck(inputs["provider_qpy_sha256"]==inputs["frozen_qpy_sha256"]==j["frozen_qpy_sha256"]==sha(R/"frozen"/f"job{k}.qpy"),"provider QPY receipt")
    ck(j["job_status"]=="DONE" and j["billed_qpu_seconds"]==6,"billing")
ck(combined==counts and len(counts)==28 and sum(sum(v.values()) for v in counts.values())==28672,"combined counts")
ck(batch["sum_of_finalized_charges_seconds"]==12 and batch["last_verified_remaining_seconds"]==110,"batch billing")
with tempfile.TemporaryDirectory() as tmp:
    dst=Path(tmp)/"analysis.json"
    subprocess.run(["node",str(HERE/"analyze.mjs"),"analyze",str(R/"counts.json"),str(dst)],check=True,stdout=subprocess.DEVNULL)
    actual=load(dst)
    ck(equal(actual,load(R/"registered-analysis.json")),"frozen CLI replay")
    ck(actual["attenuation"] and actual["clockwise"] and not actual["counterclockwise"],"registered verdict")
print(json.dumps({"receipt_hashes":len(hashes),"combined_shots":28672,"registered_cli_replay":True,"attenuation":True,"clockwise":True,"qpu_seconds_billed":12},sort_keys=True))
