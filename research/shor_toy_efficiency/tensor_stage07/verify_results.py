"""Read-only archive audit and original TG-SHOR-07 analyzer replay."""
import ast,csv,gzip,hashlib,json,math,subprocess,sys,tempfile,zipfile
from io import StringIO
from pathlib import Path
from verify_payload import verify
HERE=Path(__file__).resolve().parent
R=HERE/"hardware_execution"
def load(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def gitblob(p):
    b=p.read_bytes()
    return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def equal(a,b):
    if isinstance(a,bool) or isinstance(b,bool):return a==b
    if isinstance(a,(int,float)) and isinstance(b,(int,float)):return abs(a-b)<1e-12
    if isinstance(a,dict) and isinstance(b,dict):return a.keys()==b.keys() and all(equal(a[k],b[k]) for k in a)
    if isinstance(a,list) and isinstance(b,list):return len(a)==len(b) and all(equal(x,y) for x,y in zip(a,b))
    return a==b
rec=load(R/"analysis-receipt.json")
for name,h in rec["input_blobs"].items():ck(gitblob(HERE/name)==h,"input Git blob "+name)
ck(gitblob(HERE/"analyze.py")=="f09c8bfb3a38c86faf82e4597ea8e318079b17e5","original analyzer")
ck(gitblob(HERE/"check_schedule.py")=="a03946d5a7bead231fcf6d96d6dfa91dd5125b33","original schedule auditor")
hashes=load(R/"artifact-sha256.json")
ck(len(hashes)==15,"archive manifest")
for name,digest in hashes.items():
    p=R/name
    ck(p.resolve().is_relative_to(R.resolve()) and sha(p)==digest,"receipt hash "+name)
archive=HERE/"live_fez_gate/tg-shor-07-original.zip"
audit=verify(archive)
ck(audit["original_payload_verified"] and audit["native_signatures"]==audit["barrier_aware_signatures"]==16,"payload")
with zipfile.ZipFile(archive) as z:rawreg=z.read("registry.json")
reg=json.loads(rawreg);counts=load(R/"counts.json")
intent=load(R/"submission-intent.json");ex=load(R/"execution-summary.json");bill=load(R/"billing.json");fp=load(R/"provider-input-fingerprints.json")
ck(intent["pub_order"]==reg["order"] and len(fp)==16 and [r["name"] for r in fp]==reg["order"],"PUB roster")
ck(intent["runtime_fingerprints"]==fp and intent["qpy_sha256"]==reg["qpy_sha256"]==ex["qpy_sha256"],"input provenance")
for row,f in zip(reg["registry_rows"],fp,strict=True):
    ck(row["name"]==f["name"] and row["ordered_native_sha256"]==f["native_sha256"] and row["ordered_with_barriers_sha256"]==f["barrier_aware_sha256"],"fingerprint "+row["name"])
    barriers=[i for i,op in enumerate(row["ordered_with_barriers"]) if op["op"]=="barrier"]
    ck(barriers==f["barrier_instruction_indices"] and len(barriers)==3,"barriers")
    measures=[[i,op["q"][0],op["c"][0]] for i,op in enumerate(row["ordered_with_barriers"]) if op["op"]=="measure"]
    ck(measures==f["measurements"],"measurements")
ck(sum(len(f["barrier_instruction_indices"]) for f in fp)==48,"48 directives")
provider=json.loads(gzip.decompress((R/"provider-inputs.json.gz").read_bytes()))
submitted=json.loads(gzip.decompress((R/"submitted-payload.json.gz").read_bytes()))
ck(provider==submitted["params"] and submitted["cost"]==9,"provider request equality")
raw=json.loads(gzip.decompress((R/"provider-result.json.gz").read_bytes()))
schedule=load(R/"scheduler-timing.json");chunks=load(R/"execution-chunks.json")
ck(len(raw["data"])==16 and raw["metadata"]["chunk_timing"]==chunks and {name:item.get("metadata",{}).get("scheduler_timing") for name,item in zip(reg["order"],raw["data"],strict=True)}==schedule,"provider timing extraction")
ck(len(chunks)==ex["chunks"]==1 and sorted(v["idx_item"] for v in chunks[0]["parts"])==list(range(16)),"chunk coverage")
# Reuse the original pure schedule audit without importing its live-provider dependencies.
node=next(x for x in ast.parse((HERE/"check_schedule.py").read_text()).body if isinstance(x,ast.FunctionDef) and x.name=="audit")
env={"csv":csv,"StringIO":StringIO}
exec(compile(ast.fix_missing_locations(ast.Module(body=[node],type_ignores=[])),"check_schedule.py","exec"),env)
# The original auditor returns tuple-valued pulse windows. JSON archives them as
# arrays. Normalize through JSON before comparing, retaining exact integer ticks.
ordering=json.loads(json.dumps(env["audit"](schedule),allow_nan=False))
stored_ordering=load(R/"scheduler-ordering.json")
ck(equal(ordering,stored_ordering) and ordering["ordering_verified_pubs"]==16,"schedule audit")
# Negative control: perturb one archived scheduler tick and require rejection.
tampered=json.loads(json.dumps(stored_ordering))
first=reg["order"][0]
tampered["pubs"][first]["spectator_sx_windows_ticks"][0][0]+=1
ck(not equal(ordering,tampered),"scheduler tick mutation rejected")
ck(intent["shots_per_pub"]==ex["shots_per_pub"]==reg["shots_per_pub"]==512 and intent["requested_max_execution_time_s"]==ex["requested_limit_seconds"]==9 and intent["reserve_seconds"]==ex["authorized_reserve_seconds"]==64,"authorized contract")
ck(intent["additional_jobs"]==0 and intent["scheduler_timing_requested"] is True and load(R/"transport.json")=={"posts":1,"status_code":200},"single submission")
ck(intent["balance_before_seconds"]==ex["remaining_before_seconds"]==73 and intent["balance_at_full_requested_limit"]==64 and bill["actual_billed_qpu_seconds"]==ex["actual_billed_qpu_seconds"]==4 and bill["remaining_account_seconds"]==ex["remaining_after_seconds"]==69,"billing and reserve")
ck(bill["job_id"]==ex["job_id"]=="dcbl754aia7s73et4hf0" and bill["status"]==ex["status"]=="DONE" and bill["params_equal_submitted"] and bill["provider_fingerprints_verified"] and bill["raw_counts_verified"],"completed job")
ck(ex["total_shots"]==8192 and ex["provider_barriers_verified"]==48 and ex["pubs_with_verified_scheduler_ordering"]==16,"execution totals")
with tempfile.TemporaryDirectory() as tmp:
    p=Path(tmp);r=p/"registry.json";r.write_bytes(rawreg);a=p/"analysis.json"
    subprocess.run([sys.executable,str(HERE/"analyze.py"),str(r),"--counts",str(R/"counts.json"),"--out",str(a)],check=True,stdout=subprocess.DEVNULL)
    result=load(a)
    ck(equal(result,load(R/"registered-analysis.json")) and equal(result,rec["registered"]),"original CLI replay")
    ck(result["interpretable_exposure_loss"] and all(v["loss_detected"] for v in result["primary_contrasts"].values()),"registered outcome")
    ck(result["shots"]==8192,"shots")
# Check the key secondary timing and contrast projections against original data.
d=rec["descriptive"];g=d["groups"]
for mode in ("static","dynamic"):
    for timing in ("early","late"):
        names=[n for n in reg["order"] if n.startswith(mode+"_"+timing+"_")]
        spans=[ordering["pubs"][n]["spectator_sx_windows_ticks"][1][0]-ordering["pubs"][n]["spectator_sx_windows_ticks"][0][1] for n in names]
        ck(spans==g[mode+"_"+timing]["free_span_ticks"],"pulse separation")
        ck(equal(sum(spans)/4,g[mode+"_"+timing]["mean_free_span_ticks"]),"mean pulse gap")
s=result["primary_contrasts"]["static"];v=result["primary_contrasts"]["dynamic"]
ck(equal(v["estimate"]-s["estimate"],d["dynamic_minus_static_exposure_difference"]),"derived interaction")
ck(equal([v["interval"][0]-s["interval"][1],v["interval"][1]-s["interval"][0]],d["simultaneous_rectangle_projection"]),"interaction projection")
print(json.dumps({"receipt_hashes":len(hashes),"original_payload_verified":True,"native_and_barrier_fingerprints":32,"barriers":48,"scheduler_ordering":16,"original_analyzer_replay":True,"both_losses_detected":True,"shots":8192,"billed_qpu_seconds":4,"remaining_seconds":69},sort_keys=True))
