"""CPU-only audit of R3 returned receipts and frozen analyzer."""
import gzip, hashlib, json, subprocess, tempfile, zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
R=HERE/"results"
def load(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def equal(x,y):
    if type(x) in (int,float) and type(y) in (int,float):return abs(x-y)<1e-12
    if isinstance(x,dict) and isinstance(y,dict):return x.keys()==y.keys() and all(equal(x[k],y[k]) for k in x)
    if isinstance(x,list) and isinstance(y,list):return len(x)==len(y) and all(equal(a,b) for a,b in zip(x,y))
    return x==y
hashes=load(R/"receipt-sha256.json")
ck(len(hashes)==23,"receipt count")
for name,digest in hashes.items():
    p=R/name
    ck(p.resolve().is_relative_to(R.resolve()) and sha(p)==digest,"receipt hash "+name)
source=load(R/"source-verification.json")
hosted=load(HERE/"hosted-preflight.json")
raw=gzip.decompress((R/"frozen/registry.json.gz").read_bytes())
ck(hashlib.sha256(raw).hexdigest()==source["registry_sha256"]==hosted["registry_sha256"],"registry")
reg=json.loads(raw);m=load(HERE/"manifest.json")
ck(reg["manifest_sha256"]==sha(HERE/"manifest.json"),"manifest")
z=R/"frozen/hosted-artifact.zip"
ck(sha(z)==source["hosted_zip_sha256"]==hosted["archive"]["sha256"],"hosted ZIP")
with zipfile.ZipFile(z) as arc:
    for name,expected in [("registry.json",raw),("job1.qpy",(R/"frozen/job1.qpy").read_bytes()),("job2.qpy",(R/"frozen/job2.qpy").read_bytes())]:
        names=[n for n in arc.namelist() if Path(n).name==name]
        ck(len(names)==1 and arc.read(names[0])==expected,"ZIP "+name)
counts=load(R/"counts.json");batch=load(R/"batch-summary.json");combined={}
native={row["name"]:row["ordered_native_sha256"] for row in reg["rows"]}
ck(batch["status"]=="complete" and len(batch["jobs"])==2 and len(reg["groups"])==2,"complete")
for g,j,mg in zip(reg["groups"],batch["jobs"],m["job_groups"]):
    k=g["job"];base=R/f"job{k}";c=load(base/"counts.json");provider=load(base/"provider-inputs.json")
    ck(j["group"]==k and j["status"]=="DONE" and j["billed_qpu_seconds"]==6,"job")
    ck(g["order"]==mg["order"] and set(c)==set(g["order"]) and not set(c)&set(combined),"job counts")
    combined.update(c)
    ck(provider["job_id"]==j["job_id"] and provider["shots_per_pub"]==g["shots_per_pub"] and provider["pub_order"]==g["order"],"provider")
    ck(provider["provider_qpy_sha256"]==provider["frozen_qpy_sha256"]==g["sha256"]==source["qpy_sha256"][str(k)]==sha(R/"frozen"/f"job{k}.qpy"),"provider QPY")
    ck(provider["ordered_native_sha256"]=={n:native[n] for n in g["order"]},"provider native")
ck(combined==counts and len(counts)==52 and sum(sum(c.values()) for c in counts.values())==26624,"combined counts")
ck(batch["total_finalized_qpu_seconds"]==12 and batch["jobs"][-1]["balance_after"]==98,"billing")
with tempfile.TemporaryDirectory() as tmp:
    out=Path(tmp)/"analysis.json"
    subprocess.run(["node",str(HERE/"analyze.mjs"),"analyze",str(R/"counts.json"),str(out)],check=True,stdout=subprocess.DEVNULL)
    actual=load(out)
    ck(equal(actual,load(R/"registered-analysis.json")),"frozen CLI replay")
    ck(not actual["primary_60cz_nonconformal"] and actual["excess_nonconformal_vs_shallow"]==[False,False],"verdict")
print(json.dumps({"receipt_hashes":len(hashes),"combined_shots":26624,"registered_cli_replay":True,"primary_60cz_nonconformal":False,"qpu_seconds_billed":12},sort_keys=True))
