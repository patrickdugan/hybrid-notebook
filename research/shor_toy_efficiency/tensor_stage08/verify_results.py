"""Offline TG-SHOR-08 result and provider request verification. No service calls."""
import gzip,hashlib,json,math,subprocess,sys,tempfile,zipfile
from io import BytesIO
from pathlib import Path
from verify_candidate import verify
from schedule_gate import audit
from analyze_candidate import analyze
from qiskit import qpy
from check_fez import verify_runtime_params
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
    if isinstance(a,(int,float)) and isinstance(b,(int,float)):return math.isclose(a,b,rel_tol=1e-11,abs_tol=1e-12)
    if isinstance(a,dict) and isinstance(b,dict):return a.keys()==b.keys() and all(equal(a[k],b[k]) for k in a)
    if isinstance(a,list) and isinstance(b,list):return len(a)==len(b) and all(equal(x,y) for x,y in zip(a,b))
    return a==b
rec=load(R/"analysis-receipt.json")
for name,h in rec["input_blobs"].items():ck(gitblob(HERE/name)==h,"input Git blob "+name)
ck(gitblob(HERE/"analyze_candidate.py")=="0f959b395470c6b400cf7e97e6b2e9b20e305f3e","unchanged analyzer")
ck(gitblob(HERE/"schedule_gate.py")=="cd33c6a4a404e677ebba0d064981be232468a34f","unchanged schedule gate")
hashes=load(R/"artifact-sha256.json")
ck(len(hashes)==16,"archive manifest")
for name,h in hashes.items():
    p=R/name
    ck(p.resolve().is_relative_to(R.resolve()) and sha(p)==h,"receipt hash "+name)
archive=HERE/"live_fez_gate/tg-shor-08-original.zip"
v=verify(archive)
ck(v["original_archive_verified"] and v["recursive_signatures"]==32 and v["barriers"]==48 and v["delays"]==6,"frozen candidate archive")
with zipfile.ZipFile(archive) as z:
    rawreg=z.read("registry.json");circuits=qpy.load(BytesIO(z.read("job1.qpy")))
reg=json.loads(rawreg);counts=load(R/"counts.json")
intent=load(R/"submission-intent.json");ex=load(R/"execution-summary.json");bill=load(R/"billing.json");fp=load(R/"provider-input-fingerprints.json")
ck(intent["pub_order"]==reg["order"]==[c.name for c in circuits] and len(fp)==16 and [r["name"] for r in fp]==reg["order"],"PUB roster")
ck(intent["runtime_fingerprints"]==fp and intent["qpy_sha256"]==reg["qpy_sha256"]==ex["qpy_sha256"],"input provenance")
provider=json.loads(gzip.decompress((R/"provider-inputs.json.gz").read_bytes()))
submitted=json.loads(gzip.decompress((R/"submitted-payload.json.gz").read_bytes()))
ck(provider==submitted["params"] and submitted["cost"]==5 and provider["options"]["scheduler_timing"] is True,"provider wire")
decoded_option,actual_fp=verify_runtime_params(provider,circuits,reg,intent["rep_delay_s"])
ck(actual_fp==fp,"independent SDK provider-input decode")
ck(sum(len(f["barrier_indices"]) for f in actual_fp)==48 and sum(len(f["delay_instructions"]) for f in actual_fp)==6,"directive counts")
ck(all(f["measurement_map"]==[[123,0],[136,1],[136,2],[143,3]] for f in actual_fp),"measurement mapping")
raw=json.loads(gzip.decompress((R/"provider-result.json.gz").read_bytes()))
schedule=load(R/"scheduler-timing.json");chunks=load(R/"execution-chunks.json")
ck(len(raw["data"])==16 and raw["metadata"]["chunk_timing"]==chunks and {name:item.get("metadata",{}).get("scheduler_timing") for name,item in zip(reg["order"],raw["data"],strict=True)}==schedule,"provider timing extraction")
ck(len(chunks)==ex["chunks"]==1 and sorted(v["idx_item"] for v in chunks[0]["parts"])==list(range(16)),"chunk coverage")
g=audit(reg,schedule)
ck(g==load(R/"matched-schedule-gate.json") and g["matched_schedule_pass"],"frozen schedule replay")
for row in reg["registry_rows"]:
    ck(g["rows"][row["name"]]["gap_ticks"]==row["target_gap_ticks"],"exact gap")
live=load(R/"live-delay-checks.json")
ck(live["dt_s"]==reg["historical_dt_s"]==4e-9,"live dt receipt")
ck({r["ticks"] for r in live["delays"]}=={6,170,176} and all(r["target_operation_supported"] and r["meets_min_length"] and all(r[k]==0 for k in ("acquire_alignment_remainder_ticks","granularity_remainder_ticks","pulse_alignment_remainder_ticks")) for r in live["delays"]),"live delay receipt")
ck(intent["shots_per_pub"]==ex["shots_per_pub"]==reg["shots_per_pub"]==256 and intent["requested_max_execution_time_s"]==ex["requested_limit_seconds"]==5 and intent["reserve_seconds"]==ex["authorized_reserve_seconds"]==64,"authorized contract")
ck(intent["additional_jobs"]==0 and intent["scheduler_timing_requested"] is True and load(R/"transport.json")=={"posts":1,"status_code":200},"single submission")
ck(intent["balance_before_seconds"]==ex["remaining_before_seconds"]==69 and intent["balance_at_full_requested_limit"]==64 and bill["actual_billed_qpu_seconds"]==ex["actual_billed_qpu_seconds"]==3 and bill["remaining_account_seconds"]==ex["remaining_after_seconds"]==66,"billing")
ck(bill["job_id"]==ex["job_id"]=="dcbndm247qes73bn0fpg" and bill["status"]==ex["status"]=="DONE" and bill["params_equal_submitted"] and bill["provider_fingerprints_verified"] and bill["raw_counts_verified"],"completed job")
ck(ex["total_shots"]==4096 and ex["provider_barriers_verified"]==48 and ex["provider_delays_verified"]==6 and bill["pubs_with_scheduler_timing"]==16,"execution totals")
result=analyze(reg,counts,schedule)
ck(equal(result,load(R/"registered-analysis.json")) and equal(result,rec["registered"]),"independent registered arithmetic")
ck(result["matched_schedule_interpretation"] and all(v["transverse_response"] and not v["aggregate_norm_loss"] for v in result["flags"].values()),"registered outcome")
with tempfile.TemporaryDirectory() as tmp:
    p=Path(tmp);r=p/"registry.json";r.write_bytes(rawreg);a=p/"analysis.json"
    subprocess.run([sys.executable,str(HERE/"analyze_candidate.py"),str(r),"--counts",str(R/"counts.json"),"--schedule",str(R/"scheduler-timing.json"),"--out",str(a)],check=True,stdout=subprocess.DEVNULL)
    ck(equal(load(a),result),"frozen CLI replay")
# Validate retrospective vector geometry, without adding inference.
d=rec["descriptive"];detail=d["by_mode"]
for mode in ("static","dynamic"):
    u=result["means"][mode+"_late"];v=result["means"][mode+"_early"]
    rl,re=math.hypot(u["X"],u["Y"]),math.hypot(v["X"],v["Y"])
    cross=u["X"]*v["Y"]-u["Y"]*v["X"];dot=u["X"]*v["X"]+u["Y"]*v["Y"]
    ang=math.atan2(cross,dot)
    expected={"late_norm":rl,"early_norm":re,"norm_loss":rl-re,"retained_norm_ratio":re/rl,
              "relative_phase_deg":math.degrees(ang),"relative_phase_cycles_per_s":ang/(2*math.pi*4.096e-6),
              "transverse":cross,"x_loss":u["X"]-v["X"],
              "x_loss_radial_term":(rl-re)*(u["X"]/rl+v["X"]/re)/2,
              "x_loss_orientation_term":(u["X"]/rl-v["X"]/re)*(rl+re)/2}
    ck(all(equal(detail[mode][k],val) for k,val in expected.items()),"vector geometry")
    for r in detail[mode]["by_command"]:
        c=r["command"]
        a=[result["per_pub"][f"{mode}_late_p{c}_{ax}"]["witness_sign_mean"] for ax in ("X","Y")]
        b=[result["per_pub"][f"{mode}_early_p{c}_{ax}"]["witness_sign_mean"] for ax in ("X","Y")]
        ck(equal(a,r["late"]) and equal(b,r["early"]) and equal(math.hypot(*a),r["late_norm"]) and equal(math.hypot(*b),r["early_norm"]),"command geometry")
        ck(equal(math.degrees(math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1])),r["relative_phase_deg"]),"command phase")
ck(equal(detail["dynamic"]["norm_loss"]-detail["static"]["norm_loss"],d["extra_dynamic_point_loss"]),"norm interaction")
ck(equal(detail["dynamic"]["relative_phase_deg"]-detail["static"]["relative_phase_deg"],d["phase_difference_deg"]),"angle difference")
ck(equal(min(r["prefix_match"] for r in result["per_pub"].values()),d["min_prefix_match"]),"prefix min")
ck(equal(max(r["prefix_match"] for r in result["per_pub"].values()),d["max_prefix_match"]),"prefix max")
for k,v in d["target_X_means"].items():
    a=[r["target_X"] for name,r in result["per_pub"].items() if name.startswith(k+"_")]
    ck(len(a)==4 and equal(sum(a)/4,v),"target means")
print(json.dumps({"receipt_hashes":len(hashes),"original_archive_verified":True,"provider_wire_decoded":True,"native_and_barrier_fingerprints":32,"barriers":48,"delays":6,"exact_matched_gaps":16,"frozen_analyzer_cli_replay":True,"transverse_flags":2,"norm_loss_flags":0,"shots":4096,"billed_qpu_seconds":3,"remaining_seconds":66},sort_keys=True))
