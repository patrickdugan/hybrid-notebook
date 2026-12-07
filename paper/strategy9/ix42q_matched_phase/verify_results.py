"""Offline replay of frozen instructions, all 25 comparisons and finalized billing."""

import argparse
import hashlib
import io
import json
import math
from pathlib import Path
from tempfile import TemporaryDirectory

from qiskit import qpy

from diagnostics import describe
from run import HERE, analyze, build, ck, digest, load, preflight


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def compare(a,b):
    ck(type(a) is type(b),"comparison type")
    if isinstance(a,dict):
        ck(a.keys()==b.keys(),"comparison fields")
        for k in a:
            compare(a[k],b[k])
    elif isinstance(a,list):
        for x,y in zip(a,b,strict=True):
            compare(x,y)
    elif isinstance(a,float):
        ck(math.isclose(a,b,rel_tol=0,abs_tol=2e-13),"numeric comparison")
    else:
        ck(a==b,"comparison value")


def fingerprint(c):
    samples=[]
    for g in c.data:
        samples.append((g.operation.name,tuple(c.find_bit(q).index for q in g.qubits),
                        tuple(c.find_bit(b).index for b in g.clbits),tuple(float(p).hex() for p in g.operation.params)))
    blob=json.dumps((c.num_qubits,c.num_clbits,float(c.global_phase).hex(),samples),separators=(",",":"))
    return hashlib.sha256(blob.encode()).hexdigest()


def replay(root):
    for name,expected in read(root/"receipt-sha256.json").items():
        ck(digest(root/name)==expected,name)
    m=load()
    preflight(m)
    prep,reg=read(root/"preparation.json"),read(root/"frozen/registry.json")
    for name,locked in prep["source_sha256"].items():
        text=(HERE/name).read_bytes().replace(b"\r\n",b"\n")
        ck(locked in {hashlib.sha256(x).hexdigest() for x in (text,text.replace(b"\n",b"\r\n"))},name)
    ck(reg["manifest_sha256"]==prep["source_sha256"]["manifest.json"],"archived CPU manifest")
    ck(digest(root/"frozen/registry.json")==prep["registry_sha256"]
       and digest(root/"calibration.json")==prep["calibration_sha256"]
       and digest(root/"frozen/selected.qpy")==prep["qpy_sha256"]==reg["qpy_sha256"],"frozen bundle")
    with TemporaryDirectory() as tmp:
        destination=Path(tmp)/"fresh"
        fresh=build(m,destination)
        ck(fresh["order"]==reg["order"] and fresh["statevector_checks"]==16,"fresh CPU order")
        with (destination/"selected.qpy").open("rb") as f:
            logical=qpy.load(f)
    with (root/"frozen/selected.qpy").open("rb") as f:
        archived=qpy.load(f)
    for c,b,row in zip(archived,logical,prep["circuits"],strict=True):
        ck(c.name==b.name==row["name"] and fingerprint(c)==fingerprint(b)==row["native_signature_sha256"],
           "frozen native signature")
        buf=io.BytesIO()
        qpy.dump([c],buf)
        ck(hashlib.sha256(buf.getvalue()).hexdigest()==row["qpy_sha256"],"per-circuit qpy digest")
    counts=read(root/"counts.json")
    ck(list(counts)==reg["order"],"registered count order")
    report=analyze(m,counts)
    ck(report["shots"]==8192 and report["registered_tests"]==25,"shot or test total")
    compare(report,read(root/"analysis.json"))
    compare(describe(counts),read(root/"diagnostics.json"))
    job,usage=read(root/"job.json"),read(root/"usage.json")
    ck(job["job_id"]==usage["job_id"] and usage["status"]=="DONE"
       and job["preparation_sha256"]==digest(root/"preparation.json"),"job identity")
    provider=usage["job_metrics"]["usage"]
    ck(provider["status"]=="complete" and provider["qpu_charge_time_seconds"]==usage["actual_billed_qpu_seconds"],
       "completed billing")
    print(json.dumps({"replay":"passed","statevectors":16,"shots":report["shots"],"tests":25,
                      "actual_billed_qpu_seconds":usage["actual_billed_qpu_seconds"]}))


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("results",type=Path)
    replay(p.parse_args().results)
