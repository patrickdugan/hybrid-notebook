"""Check the original CPU payload without provider access."""
import argparse,hashlib,json,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
def ck(x,msg):
    if not x:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def verify(path):
    pin=json.loads((HERE/"hosted-preflight.json").read_text())
    data=path.read_bytes()
    ck(len(data)==pin["artifact"]["bytes"] and sha(data)==pin["artifact"]["sha256"],"original ZIP")
    with zipfile.ZipFile(path) as z:
        ck(len(z.namelist())==4 and set(z.namelist())==set(pin["files"]) and z.testzip() is None,"ZIP members")
        for name,v in pin["files"].items():
            b=z.read(name);ck(len(b)==v["bytes"] and sha(b)==v["sha256"],name)
        r=json.loads(z.read("registry.json"));s=json.loads(z.read("summary.json"));p=json.loads(z.read("power.json"))
        ck(s==json.loads((HERE/"hosted-summary.json").read_text()) and p==json.loads((HERE/"power-receipt.json").read_text()),"committed receipts")
        ck(r["hardware_ready_cpu_only"] and r["forced_prefix_checks"]==64 and r["qpy_roundtrip_checks"]==16 and p["analyzer_controls"]==4,"CPU gate")
        ck(r["pubs"]==16 and r["shots_per_pub"]==512 and r["max_jobs"]==1 and r["conditional_qpu_cap_s"]==9,"resource contract")
        ck([v["name"] for v in r["registry_rows"]]==r["order"] and len(set(r["order"]))==16,"frozen order")
        ck({k:v for k,v in r.items() if k not in ("registry_rows","control_receipts")}=={k:v for k,v in s.items() if k!="rows"},"summary consistency")
        ck([{k:v for k,v in row.items() if k!="ordered_native"} for row in r["registry_rows"]]==s["rows"],"row summary")
        for row in r["registry_rows"]:
            b=json.dumps(row["ordered_native"],sort_keys=True,separators=(",",":"),allow_nan=False).encode()
            ck(sha(b)==row["ordered_native_sha256"],"recursive native fingerprint")
    return {"id":r["id"],"original_artifact_verified":True,"recursive_native_signatures":16,"qpu_submission":False}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("zip",type=Path);print(json.dumps(verify(p.parse_args().zip),sort_keys=True))
