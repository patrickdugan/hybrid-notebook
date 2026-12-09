"""Audit the frozen compact CPU artifact, without provider access."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

HERE=Path(__file__).resolve().parent
V=json.loads((HERE/"ci-verification.json").read_text())
def ck(x,m):
    if not x:raise ValueError(m)
def digest(b):return hashlib.sha256(b).hexdigest()
def run(path):
    b=path.read_bytes()
    ck(len(b)==V["artifact"]["bytes"] and digest(b)==V["artifact"]["sha256"],"archive identity")
    with zipfile.ZipFile(path) as z:
        ck(z.testzip() is None,"archive CRC")
        ck(set(z.namelist())=={x["name"] for x in V["artifact"]["members"]},"member roster")
        for x in V["artifact"]["members"]:
            raw=z.read(x["name"])
            ck(len(raw)==x["bytes"] and digest(raw)==x["sha256"],"member digest")
            ck(hashlib.sha1(f"blob {len(raw)}\0".encode()+raw).hexdigest()==x["gitBlob"],"member blob")
        r=json.loads(z.read("receipt.json"));s=json.loads(z.read("summary.json"))
        p=json.loads(z.read("power.json"))
        ck(z.read("power.json")== (HERE/"power.json").read_bytes(),"archived power")
        ck(r["protocolSha256"]==V["protocolSha256"]==digest((HERE/"protocol.json").read_bytes()),"protocol identity")
        ck(r["compactQpySha256"]==digest(z.read("compact.qpy")),"QPY binding")
    ck(s=={**r,"registry":[{k:v for k,v in x.items() if k!="signature"} for x in r["registry"]]},"summary identity")
    ck(len(r["registry"])==14 and r["totalShots"]==10752 and r["shotsPerPub"]==768,"frozen roster")
    for x,w in zip(r["registry"],V["registry"],strict=True):
        sig=x["signature"];h=digest(json.dumps(sig,sort_keys=True,separators=(",",":")).encode())
        ck(x["name"]==w["name"] and h==x["fingerprint"]==w["fingerprint"],"recursive fingerprint")
        ck(sig["width"]==4 and sig["classicalBits"]==10 and x["maxIdealTV"]<1e-9,"CPU parity")
        ck(x["metrics"]["cz"]==w["cz"] and x["metrics"]["depth"]==w["depth"],"compiled resource")
        ck(abs(x.get("idealRecovery",x.get("idealExact"))-w["idealProbability"])<1e-12,"probability")
    ck(p["selected"]==V["power"] and not r["hardwareReady"] and not r["executionAuthorized"] and r["qpuSeconds"]==0,"offline boundary")
    print("PASS: original archive, four members, frozen protocol and all fourteen circuit signatures")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("archive",type=Path)
    run(p.parse_args().archive)
