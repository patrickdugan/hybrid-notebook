"""Verify the exact TG-SHOR-08 CPU-only candidate ZIP, offline."""
import argparse,hashlib,json,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
def ck(x,msg):
    if not x:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def jhash(x):return sha(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode())
def verify(path):
    p=json.loads((HERE/"candidate-preflight.json").read_text())
    raw=path.read_bytes()
    ck(len(raw)==p["artifact"]["bytes"] and sha(raw)==p["artifact"]["sha256"],"original archive")
    with zipfile.ZipFile(path) as z:
        ck(len(z.namelist())==5 and set(z.namelist())==set(p["files"]) and z.testzip() is None,"archive members")
        for n,v in p["files"].items():
            b=z.read(n);ck(len(b)==v["bytes"] and sha(b)==v["sha256"],n)
        r=json.loads(z.read("registry.json"));s=json.loads(z.read("summary.json"));t=json.loads(z.read("timing-audit.json"));a=json.loads(z.read("analyzer-controls.json"))
        ck(s==json.loads((HERE/"candidate-summary.json").read_text()),"committed summary")
        ck(r["cpu_candidate_ready"] and not r["hardware_ready"] and not r["new_execution_authorized"] and r["shots_per_pub"]==256 and r["pubs"]==16 and r["total_shots"]==4096,"CPU-only contract")
        ck(r["proposed_cap_seconds"]==5 and r["reserve_seconds"]==64 and r["max_jobs"]==1,"proposed resource limit")
        ck(r["qpy_sha256"]==sha(z.read("job1.qpy")) and r["qpy_roundtrip_checks"]==16 and r["ideal_checks"]==256 and len(r["ideal_check_receipts"])==256,"CPU checks")
        ck([v["name"] for v in r["registry_rows"]]==r["order"] and len(set(r["order"]))==16,"PUB order")
        ck({k:v for k,v in r.items() if k not in ("registry_rows","ideal_check_receipts")}=={k:v for k,v in s.items() if k!="rows"},"summary consistency")
        ck([{k:v for k,v in row.items() if k not in ("ordered_with_barriers","ordered_native")} for row in r["registry_rows"]]==s["rows"],"row summaries")
        for row in r["registry_rows"]:
            for k in ("ordered_native","ordered_with_barriers"):
                ck(jhash(row[k])==row[k+"_sha256"],"signature "+k)
            sig=row["ordered_with_barriers"]
            ck(sum(v["op"]=="barrier" for v in sig)==3,"barrier count")
            ds=[v for v in sig if v["op"]=="delay"]
            pad=row["padding_ticks"]
            ck(ds==([{"op":"delay","q":[143],"c":[],"params":[pad],"unit":"dt"}] if pad else []),"delay units and duration")
        ck(sum(row["padding_ticks"]>0 for row in r["registry_rows"])==6,"delay count")
        ck(t["evidence_count"]==144 and t["historical_dt_s"]==4e-9 and not t["live_dt_verified"] and not t["live_delay_alignment_verified"],"historical timing only")
        ck(a["analyzer_controls"]==5 and a["status"]=="passed","analyzer controls")
        ck(r["runtime_roundtrip"]["scheduler_timing_requested_on_wire"] is True and r["runtime_roundtrip"]["decoded_scheduler_timing_repr"]=="False","Runtime wire/decoder record")
    return {"original_archive_verified":True,"recursive_signatures":32,"barriers":48,"delays":6,"cpu_candidate_ready":True,"hardware_ready":False,"new_execution_authorized":False}
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("zip",type=Path);print(json.dumps(verify(a.parse_args().zip),sort_keys=True))
