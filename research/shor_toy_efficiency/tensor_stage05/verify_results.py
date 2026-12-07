"""CPU-only audit of original payload, authorized shot amendment and hardware analysis."""
import ast,gzip,hashlib,json,subprocess,sys,tempfile,zipfile
from pathlib import Path
from verify_payload import verify
from analyze_actual import analyze,descriptive
HERE=Path(__file__).resolve().parent
R=HERE/"hardware_execution"
def load(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def blob(p):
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
for name,s in rec["source_blobs"].items():ck(blob(HERE/name)==s,"source Git blob "+name)
ck(blob(HERE/"analyze.py")=="8f154544df17e1ee2d23bd37752dfb107a0b2554","original frozen analyzer")
def functions(path):
    return {n.name:n for n in ast.parse(path.read_text()).body if isinstance(n,ast.FunctionDef)}
old=functions(HERE/"analyze.py");new=functions(HERE/"analyze_actual.py")
class Amend(ast.NodeTransformer):
    def visit_Constant(self,n):
        if type(n.value) is int and n.value in (512,8192):
            return ast.copy_location(ast.Constant({512:2048,8192:32768}[n.value]),n)
        return n
for name in ("ck","phase","predicted","analyze"):
    node=Amend().visit(old[name]) if name=="analyze" else old[name]
    ck(ast.dump(node)==ast.dump(new[name]),"only permitted analyzer amendment "+name)
hashes=load(R/"artifact-sha256.json")
ck(len(hashes)==13,"receipt manifest count")
for name,digest in hashes.items():
    p=R/name
    ck(p.resolve().is_relative_to(R.resolve()) and sha(p)==digest,"receipt hash "+name)
archive=HERE/"live_fez_gate/tg-shor-05-original.zip"
audit=verify(archive)
ck(audit["original_artifact_verified"] and audit["recursive_native_signatures"]==16,"original artifact")
with zipfile.ZipFile(archive) as z:reg=json.loads(z.read("registry.json"))
intent=load(R/"submission-intent.json");ex=load(R/"execution-summary.json");bill=load(R/"billing.json")
fp=load(R/"provider-input-fingerprints.json");counts=load(R/"counts.json");chunks=load(R/"execution-chunks.json")
ck(reg["shots_per_pub"]==512 and reg["total_shots"]==8192 and reg["conditional_qpu_cap_s"]==9,"original contract")
ck(intent["timing_override"] is True and intent["authorized_shots_per_pub"]==ex["shots_per_pub"]==2048 and intent["frozen_registry_shots_per_pub"]==512,"authorized amendment")
ck(intent["requested_max_execution_time_s"]==ex["requested_max_execution_time_s"]==11 and intent["additional_jobs"]==0,"revised limit")
ck(intent["pub_order"]==reg["order"] and intent["qpy_sha256"]==reg["qpy_sha256"],"frozen input")
ck(fp==intent["recursive_native_fingerprints"]=={r["name"]:r["ordered_native_sha256"] for r in reg["registry_rows"]},"fingerprints")
provider=json.loads(gzip.decompress((R/"provider-inputs.json.gz").read_bytes()))
submitted=json.loads(gzip.decompress((R/"submitted-payload.json.gz").read_bytes()))
ck(provider==submitted["params"] and submitted["cost"]==11,"archived provider request equality")
raw=json.loads(gzip.decompress((R/"provider-result.json.gz").read_bytes()))
ck(raw["metadata"]["chunk_timing"]==chunks,"archived provider timing")
ck(len(chunks)==ex["execution_chunks"]==1 and sorted(x["idx_item"] for x in chunks[0]["parts"])==list(range(16)),"chunk coverage")
ck(load(R/"transport.json")=={"posts":1,"status_code":200},"one POST")
ck(bill["job_id"]==ex["job_id"]=="dcbcdisaia7s73esnr40" and bill["status"]==ex["status"]=="DONE","job")
ck(bill["provider_inputs_verified"] and bill["provider_params_equal_submitted"] and bill["raw_counts_verified"],"agent verification")
ck(bill["actual_billed_qpu_seconds"]==ex["billed_qpu_seconds"]==11 and intent["balance_before_seconds"]==ex["balance_before_seconds"]==84 and bill["remaining_account_seconds"]==ex["balance_after_seconds"]==73,"billing")
ck(intent["projected_balance_at_requested_limit"]==73 and ex["total_shots"]==32768 and ex["padding_bit_one_shots"]==bill["unused_padding_one_counts"]==0,"shot and reserve accounting")
amended=dict(reg,shots_per_pub=intent["authorized_shots_per_pub"],total_shots=ex["total_shots"])
# Original registry and original source are never modified.
actual=analyze(amended,counts)
ck(actual["total_shots"]==32768 and all(actual["quality"].values()) and not actual["interpretable_discrepancy"],"outcome")
ck(equal(actual,load(R/"shot-amended-analysis.json")) and equal(actual,rec["analysis"]),"registered formulas replay")
ck(equal(descriptive(amended,counts,actual),rec["descriptive"]),"descriptive replay")
with tempfile.TemporaryDirectory() as t:
    p=Path(t);a=p/"amended-registry.json";out=p/"out.json"
    a.write_text(json.dumps(amended))
    subprocess.run([sys.executable,str(HERE/"analyze_actual.py"),str(a),"--counts",str(R/"counts.json"),"--out",str(out)],check=True,stdout=subprocess.DEVNULL)
    ck(equal(load(out),actual),"CLI replay")
print(json.dumps({"receipt_hashes":len(hashes),"original_artifact_verified":True,"provider_fingerprint_records":16,"provider_params_equal_submitted":True,"shots":32768,"original_analyzer_preserved":True,"shot_amended_cli_replay":True,"interpretable_discrepancy":False,"qpu_seconds_billed":11,"remaining_seconds":73,"prior_reserve_shortfall_seconds":1},sort_keys=True))
