"""Offline verification of the original TG-SHOR-07 hosted payload."""
import argparse,hashlib,json,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def jhash(x):return sha(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode())
def verify(path):
    p=json.loads((HERE/"hosted-preflight.json").read_text())
    b=path.read_bytes()
    ck(len(b)==p["artifact"]["bytes"] and sha(b)==p["artifact"]["sha256"],"original archive")
    with zipfile.ZipFile(path) as z:
        ck(len(z.namelist())==4 and set(z.namelist())==set(p["files"]) and z.testzip() is None,"ZIP members/CRC")
        for n,v in p["files"].items():
            data=z.read(n);ck(len(data)==v["bytes"] and sha(data)==v["sha256"],n)
        r=json.loads(z.read("registry.json"));s=json.loads(z.read("summary.json"));g=json.loads(z.read("power.json"))
        ck(s==json.loads((HERE/"hosted-summary.json").read_text()) and g==json.loads((HERE/"power-receipt.json").read_text()),"archived summaries")
        ck(r["cpu_ready"] and not r["new_execution_authorized"] and r["shots_per_pub"]==512 and r["pubs"]==16 and r["total_shots"]==8192,"CPU-only contract")
        ck(r["forced_prefix_checks"]==64 and r["qpy_roundtrip_checks"]==16 and g["analyzer_controls"]==3 and g["gym"]["total_trials"]==20000,"CPU checks")
        ck(r["qpy_sha256"]==sha(z.read("job1.qpy")),"QPY")
        ck([v["name"] for v in r["registry_rows"]]==r["order"] and len(set(r["order"]))==16,"PUB order")
        ck({k:v for k,v in r.items() if k not in ("registry_rows","forced_prefix_receipts")}=={k:v for k,v in s.items() if k!="rows"},"summary consistency")
        ck([{k:v for k,v in row.items() if k not in ("ordered_with_barriers","ordered_native")} for row in r["registry_rows"]]==s["rows"],"row summaries")
        for row in r["registry_rows"]:
            for k in ("ordered_native","ordered_with_barriers"):
                ck(jhash(row[k])==row[k+"_sha256"],"recursive fingerprint "+k)
            ck(sum(v["op"]=="barrier" for v in row["ordered_with_barriers"])==3,"ordering directives")
    return {"original_payload_verified":True,"native_signatures":16,"barrier_aware_signatures":16,"hardware_authorized":False}
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("zip",type=Path);print(json.dumps(verify(a.parse_args().zip),sort_keys=True))
