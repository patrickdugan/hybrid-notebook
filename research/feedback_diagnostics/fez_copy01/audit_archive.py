"""Verify the immutable FEZ-COPY01 hosted artifact with stdlib only."""
import argparse,hashlib,json
from pathlib import Path
from zipfile import ZipFile
HERE=Path(__file__).resolve().parent
V=json.loads((HERE/"ci-verification.json").read_text())
P=json.loads((HERE/"protocol.json").read_text())
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def digest(b):return hashlib.sha256(b).hexdigest()
def main(path):
    b=path.read_bytes()
    ck(len(b)==V["artifact"]["bytes"] and digest(b)==V["artifact"]["sha256"],"archive")
    with ZipFile(path) as z:
        ck(z.testzip() is None,"CRC")
        ck(set(z.namelist())=={x["name"] for x in V["artifact"]["members"]},"members")
        for m in V["artifact"]["members"]:
            raw=z.read(m["name"])
            ck(len(raw)==m["bytes"] and digest(raw)==m["sha256"],m["name"])
            ck(hashlib.sha1(f"blob {len(raw)}\0".encode()+raw).hexdigest()==m["gitBlob"],"blob")
        r=json.loads(z.read("receipt.json"));h=json.loads(z.read("historical.json"))
        ck(r["compactQpySha256"]==digest(z.read("compact.qpy")),"QPY")
        ck(r["protocolSha256"]==V["protocolSha256"]==digest((HERE/"protocol.json").read_bytes()),"protocol")
    ck(len(r["registry"])==24 and r["entanglingGates"]==0 and r["windows"]==[P["window1"],P["window2"]],"frozen roster")
    for row,planned in zip(r["registry"],P["roster"],strict=True):
        ck(all(row[k]==v for k,v in planned.items()),"planned circuit")
        s=row["signature"]
        ck(digest(json.dumps(s,sort_keys=True,separators=(",",":")).encode())==row["fingerprint"],"recursive fingerprint")
        ck(s["width"]==4 and row["counts"]["measure"]==8,"width and readout")
    ck([w["controls"][1]["steps"][6]["transitions"] for w in h["windows"]]==[22,222],"historical")
    ck(not r["hardwareReady"] and r["qpuSeconds"]==0,"CPU-only")
    print("PASS: original ZIP, all members, 24 frozen circuit fingerprints and historical transition counts")
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("archive",type=Path);main(a.parse_args().archive)
