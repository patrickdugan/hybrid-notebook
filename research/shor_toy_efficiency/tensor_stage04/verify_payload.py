"""Verify the exact downloaded TG-SHOR-04 artifact without quantum service access."""
import argparse,hashlib,json,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def verify(path):
    pin=json.loads((HERE/"hosted-preflight.json").read_text())
    data=path.read_bytes()
    ck(len(data)==pin["archive"]["bytes"] and sha(data)==pin["archive"]["sha256"],"artifact SHA-256")
    with zipfile.ZipFile(path) as z:
        ck(set(z.namelist())=={"registry.json","summary.json","job1.qpy","job2.qpy"} and z.testzip() is None,"ZIP members/CRC")
        raw=z.read("registry.json");s=z.read("summary.json")
        ck(sha(raw)==pin["registry_sha256"] and sha(s)==pin["summary_sha256"],"JSON hashes")
        r=json.loads(raw);summary=json.loads(s)
        ck(r["hardware_ready"] and r["id"]=="TG-SHOR-04","CPU gate")
        ck({k:v for k,v in r.items() if k!="registry_rows"}==summary,"summary equality")
        ck(summary==json.loads((HERE/"hosted-summary.json").read_text()),"hosted summary")
        for g,p in zip(r["groups"],pin["qpy_groups"]):
            ck(g["job"]==p["job"] and g["order"]==p["order"] and g["shots_per_pub"]==1024 and g["pubs"]==6,"frozen roster")
            q=z.read(g["file"])
            ck(g["sha256"]==p["sha256"]==sha(q) and len(q)==p["bytes"],"QPY digest")
        for row in r["registry_rows"]:
            b=json.dumps(row["ordered_native"],sort_keys=True,separators=(",",":"),allow_nan=False).encode()
            ck(sha(b)==row["ordered_native_sha256"]==row["metrics"]["native_signature_sha256"],"recursive fingerprint")
        ck(len(r["registry_rows"])==12,"registry rows")
    return {"id":r["id"],"artifact_verified":True,"qpy_groups":2,"recursive_native_signatures":12,"hardware_submission":False}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("zip",type=Path);print(json.dumps(verify(p.parse_args().zip),sort_keys=True))
