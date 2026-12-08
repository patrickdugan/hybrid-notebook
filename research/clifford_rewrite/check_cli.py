"""Replay committed proof fixture bytes and exercise the actual CLI."""
import hashlib,json,subprocess,sys,tempfile
from pathlib import Path
from checker import HERE,ck
def main():
    out=Path(sys.argv[1])
    archived=json.loads((HERE/"receipt.json").read_text())
    current=json.loads((out/"receipt.json").read_text())
    ck(current==archived,"archived receipt replay")
    raw=(out/"Fixtures.lean").read_bytes()
    ck(raw==(HERE/"Fixtures.lean").read_bytes(),"archived exact generated Lean file")
    ck(hashlib.sha256(raw).hexdigest()==archived["fixture_sha256"],"archived certificate hash")
    fixtures=json.loads((HERE/"fixtures.json").read_text())
    selected=[("cancel_h",0,"EQUIVALENT"),("dropped_z",1,"DISTINGUISHABLE"),
              ("nonclifford_t",2,"UNSUPPORTED"),("bad_wire",3,"INVALID"),
              ("bounded_kernel",4,"RESOURCE_LIMIT")]
    with tempfile.TemporaryDirectory() as t:
        p=Path(t)
        for name,code,status in selected:
            c=next(x for x in fixtures if x["id"]==name)
            inp=p/(name+".json");inp.write_text(json.dumps(c["input"]))
            cert=p/(name+".lean")
            r=subprocess.run([sys.executable,str(HERE/"checker.py"),str(inp),"--certificate",str(cert)],
                             text=True,capture_output=True,timeout=300)
            ck(r.returncode==code,"CLI exit "+name+" "+r.stderr+" "+r.stdout)
            j=json.loads(r.stdout);ck(j["status"]==status and j["lean_verified"]==(code in (0,1)),"CLI verdict")
            ck(cert.exists()==(code in (0,1)),"CLI certificate existence")
            if name=="dropped_z":
                w=j["witness"];ck((w["input_axes"],w["observable"],w["original_expectation"],w["rewritten_expectation"])==("X","X",-1,1),"CLI witness")
        inp=p/"cancel_h.json"
        r=subprocess.run([sys.executable,str(HERE/"checker.py"),str(inp),"--emit-only"],capture_output=True,text=True,timeout=30)
        j=json.loads(r.stdout);ck(r.returncode==6 and j["status"]=="CANDIDATE_EQUIVALENT" and not j["lean_verified"],"unverified CLI status")
    print(json.dumps({"archive_receipt_replayed":True,"fixture_sha256":archived["fixture_sha256"],"actual_cli_checks":6,"qpu_seconds":0},sort_keys=True))
if __name__=="__main__":main()
