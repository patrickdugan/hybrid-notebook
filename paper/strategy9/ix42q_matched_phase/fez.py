"""Validate frozen IX-42q ISA instructions and make at most one Fez submission."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import io
import json
import math
from pathlib import Path
import platform
import subprocess
from unittest.mock import patch

import qiskit
from qiskit import qpy
import qiskit_ibm_runtime
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2
from qiskit_ibm_runtime.api.session import RetrySession
from qiskit_ibm_runtime.executor_sampler.prepare import prepare as prepare_executor
from qiskit_ibm_runtime.options_models import SamplerOptions
from urllib3.util import Retry

from run import HERE, PARENT, PARENT_QPY_SHA, analyze, ck, digest, load, preflight


BACKEND, SHOTS, CIRCUITS, LIMIT = "ibm_fez", 512, 16, 6
OVERHEAD, CONTINGENCY, SHOT_FLOOR = 2, 0.5, 350e-6
USAGE_DOC = "https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time"


def utc():
    return datetime.now(timezone.utc).isoformat()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def dump(path,data,mode="x"):
    with path.open(mode,encoding="utf-8",newline="\n") as f:
        json.dump(data,f,indent=2,allow_nan=False,default=str)
        f.write("\n")


def software():
    return {"python":platform.python_version(),"qiskit":qiskit.__version__,
            "qiskit_ibm_runtime":qiskit_ibm_runtime.__version__}


def native_signature(circuit):
    return [(g.operation.name,tuple(circuit.find_bit(q).index for q in g.qubits),
             tuple(circuit.find_bit(b).index for b in g.clbits),tuple(float(p).hex() for p in g.operation.params))
            for g in circuit.data]


def fingerprint(circuit):
    data=(circuit.num_qubits,circuit.num_clbits,float(circuit.global_phase).hex(),native_signature(circuit))
    return hashlib.sha256(json.dumps(data,separators=(",",":")).encode()).hexdigest()


def estimates(rows,delay):
    scheduled=[r["scheduled_seconds"]+r["max_active_reset_seconds"]+delay for r in rows]
    serial=[r["serial_gate_seconds"]+r["max_active_reset_seconds"]+delay for r in rows]
    return {"scheduled_seconds":OVERHEAD+SHOTS*sum(scheduled),
            "serial_gate_seconds":OVERHEAD+SHOTS*sum(serial),
            "conservative_seconds":OVERHEAD+CONTINGENCY+SHOTS*len(rows)*max(SHOT_FLOOR,max(serial)),
            "modeled_subjobs":1,"source":USAGE_DOC,"approx_overhead_seconds":OVERHEAD,
            "contingency_seconds":CONTINGENCY,"shot_floor_seconds":SHOT_FLOOR}


def get_circuits(output):
    ck(digest(PARENT/"selected.qpy")==PARENT_QPY_SHA,"parent physical QPY changed")
    registry=read(output/"frozen/registry.json")
    file=output/"frozen/selected.qpy"
    ck(registry["qpy_sha256"]==digest(file) and registry["manifest_sha256"]==digest(HERE/"manifest.json")
       and registry["statevector_checks"]==CIRCUITS and registry["shots"]==SHOTS,
       "frozen QPY registry or CPU preflight changed")
    with file.open("rb") as f:
        circuits=qpy.load(f)
    ck(len(circuits)==CIRCUITS and [c.name for c in circuits]==registry["order"],"frozen ordered names")
    return circuits,registry


def describe(circuits,backend,registry,layout):
    target=backend.target
    rows,calibration=[],{}
    source={r["name"]:r for r in registry["rows"]}
    for c in circuits:
        ck(c.num_qubits==backend.num_qubits and c.num_clbits==1,"backend wire width changed")
        sig=native_signature(c)
        expected=source[c.name]
        ck(dict(c.count_ops())==expected["native_counts"] and c.depth()==expected["depth"],
           "compiled operations differ from the CPU registry")
        ck([list(qs) for g,qs,_,_ in sig if g=="cz"]==expected["cz_order"],"ordered native CZ changed")
        ck([(qs,cs) for g,qs,cs,_ in sig if g=="measure"]==[((layout[6],),(0,))],"ancilla readout changed")
        clocks=dict.fromkeys(layout,0.0)
        count=Counter()
        active=set()
        serial=0.0
        for gate,wires,_,par in sig:
            ck(set(wires)<=set(layout),"operation uses a wire outside the registered layout")
            if gate=="barrier":
                stop=max(clocks[q] for q in wires)
                clocks.update(dict.fromkeys(wires,stop))
                continue
            ck(gate in {"rz","sx","x","cz","measure"} and
               target.instruction_supported(operation_name=gate,qargs=wires),"unsupported native "+str((gate,wires)))
            value=target[gate][wires]
            ck(value is not None and value.duration is not None and math.isfinite(value.duration)
               and value.duration>=0,"missing live duration")
            key=f"{gate}:{','.join(map(str,wires))}"
            calibration[key]={"error":value.error,"duration_seconds":value.duration}
            end=max(clocks[q] for q in wires)+value.duration
            clocks.update(dict.fromkeys(wires,end))
            active.update(wires)
            serial+=value.duration
            if gate=="rz" and float.fromhex(par[0])==0:
                count["zero_angle_rz"]+=1
        reset=[]
        for q in sorted(active):
            value=target["reset"].get((q,))
            ck(value is not None and value.duration is not None and math.isfinite(value.duration)
               and value.duration>=0,"missing init/reset duration")
            calibration[f"reset:{q}"]={"error":value.error,"duration_seconds":value.duration}
            reset.append(value.duration)
        buf=io.BytesIO()
        qpy.dump([c],buf)
        rows.append({**expected,"active_wires":sorted(active),"zero_angle_rz":count["zero_angle_rz"],
                     "scheduled_seconds":max(clocks.values()),"serial_gate_seconds":serial,
                     "max_active_reset_seconds":max(reset),"native_signature_sha256":fingerprint(c),
                     "qpy_sha256":hashlib.sha256(buf.getvalue()).hexdigest()})
    return rows,calibration


def prepare(service,output):
    ck(not (output/"submission-intent.json").exists(),"One attempt already recorded")
    m=load()
    preflight(m)
    circuits,registry=get_circuits(output)
    backend=service.backend(BACKEND)
    ck(backend.status().operational,"Fez is unavailable")
    remaining=service.usage()["usage_remaining_seconds"]
    last=backend.properties().last_update_date.isoformat()
    rows,calibration=describe(circuits,backend,registry,m["layout"])
    ck(backend.properties().last_update_date.isoformat()==last,"Calibration changed while preparing")
    now=utc()
    dump(output/"calibration.json",{"backend":BACKEND,"calibration_last_update":last,
                                  "observed_utc":now,"instruction_properties":calibration})
    receipt={"backend":BACKEND,"backend_version":backend.backend_version,"backend_calibration_id":getattr(backend,"calibration_id",None),
             "calibration_last_update":last,"prepared_utc":now,"layout":m["layout"],
             "calibration_sha256":digest(output/"calibration.json"),
             "registry_sha256":digest(output/"frozen/registry.json"),"qpy_sha256":registry["qpy_sha256"],
             "ordered_names":registry["order"],"shots_per_circuit":SHOTS,"circuit_count":CIRCUITS,
             "rep_delay_seconds":backend.default_rep_delay,"remaining_seconds":remaining,
             "max_execution_time_seconds":LIMIT,"max_jobs":1,"init_qubits":True,
             "gate_twirling":False,"measurement_twirling":False,"dynamical_decoupling":False,
             "estimate":estimates(rows,backend.default_rep_delay),"software":software(),"circuits":rows,
             "source_commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=HERE,text=True).strip(),
             "source_sha256":{f:digest(HERE/f) for f in ("manifest.json","run.py","fez.py")},
             "tag":"ix42q-"+registry["qpy_sha256"][:16]}
    dump(output/"preparation.json",receipt)
    print(json.dumps({k:receipt[k] for k in ("qpy_sha256","remaining_seconds","calibration_last_update","estimate","layout")}))


def submit(service,output):
    token=output/"submission-intent.json"
    ck(not token.exists() and not (output/"job.json").exists(),"One attempt already recorded")
    receipt=read(output/"preparation.json")
    circuits,registry=get_circuits(output)
    ck(receipt["backend"]==BACKEND and receipt["max_jobs"]==1 and receipt["max_execution_time_seconds"]==LIMIT
       and receipt["shots_per_circuit"]==SHOTS and receipt["circuit_count"]==CIRCUITS,"frozen submission contract")
    ck(receipt["software"]==software() and qiskit_ibm_runtime.__version__=="0.52.0","submission SDK changed")
    ck(receipt["registry_sha256"]==digest(output/"frozen/registry.json")
       and receipt["qpy_sha256"]==registry["qpy_sha256"]
       and receipt["calibration_sha256"]==digest(output/"calibration.json"),"frozen artifacts changed")
    for path,sha in receipt["source_sha256"].items():
        ck(digest(HERE/path)==sha,"frozen source changed")
    backend=service.backend(BACKEND)
    remaining=service.usage()["usage_remaining_seconds"]
    ck(isinstance(remaining,(int,float)) and math.isfinite(remaining) and remaining>=LIMIT,"insufficient balance")
    ck(backend.status().operational and backend.backend_version==receipt["backend_version"]
       and backend.properties().last_update_date.isoformat()==receipt["calibration_last_update"]
       and backend.default_rep_delay==receipt["rep_delay_seconds"]
       and getattr(backend,"calibration_id",None)==receipt["backend_calibration_id"],"live backend changed")
    ck(backend.max_circuits is None or backend.max_circuits>=CIRCUITS,"backend circuit limit")
    rows,calibration=describe(circuits,backend,registry,receipt["layout"])
    ck(rows==receipt["circuits"] and calibration==read(output/"calibration.json")["instruction_properties"],
       "native or calibration receipt changed")
    estimate=estimates(rows,backend.default_rep_delay)
    ck(estimate==receipt["estimate"] and estimate["conservative_seconds"]<=LIMIT,"live estimate exceeds limit")
    options=SamplerOptions(max_execution_time=LIMIT)
    options.execution.init_qubits=True
    options.execution.rep_delay=backend.default_rep_delay
    options.dynamical_decoupling.enable=False
    options.twirling.enable_gates=False
    options.twirling.enable_measure=False
    options.environment.job_tags=["ix42q",receipt["tag"]]
    program,executor_options=prepare_executor(circuits,options,shots=SHOTS,backend=backend)
    ck(program.shots==SHOTS and executor_options.max_execution_time==LIMIT and
       all(fingerprint(c)==fingerprint(p.circuit) for c,p in zip(circuits,program.items,strict=True)),
       "Executor changed native instructions, including angle zeros, or execution parameters")
    session=service._api_clients[backend._instance]._session
    ck(isinstance(session,RetrySession),"Cannot identify Runtime submit transport")
    adapters=list({id(a):a for a in session.adapters.values()}.values())
    ck(adapters,"No Runtime HTTP adapters")
    saved=[(a,a.max_retries) for a in adapters]
    initial_post=session.post
    posts=0

    def one_post(*args,**kwargs):
        nonlocal posts
        ck(posts==0,"Second Runtime POST was blocked")
        posts+=1
        kwargs["allow_redirects"]=False
        reply=initial_post(*args,**kwargs)
        ck(not 300<=reply.status_code<400,"Runtime POST was redirected")
        return reply

    for adapter in adapters:
        adapter.max_retries=Retry(total=0,connect=0,read=0,status=0,redirect=0,other=0)
    intent={"requested_utc":utc(),"backend":BACKEND,"frozen_qpy_sha256":receipt["qpy_sha256"],
            "preparation_sha256":digest(output/"preparation.json"),"tag":receipt["tag"],
            "ordered_names":receipt["ordered_names"],"shots_per_circuit":SHOTS,"limit_seconds":LIMIT,
            "remaining_before_seconds":remaining,"live_estimate":estimate,
            "submission_transport":"one Runtime POST, no retries or redirects"}
    try:
        dump(token,intent)
        with patch.object(session,"post",one_post):
            job=SamplerV2(mode=backend,options=options).run(circuits,shots=SHOTS)
        ck(posts==1,"Expected one Runtime submission POST")
    finally:
        for adapter,retry in saved:
            adapter.max_retries=retry
    dump(output/"job.json",{**intent,"job_id":job.job_id()})
    print(job.job_id())


def collect(service,output):
    intent=read(output/"submission-intent.json")
    path=output/"job.json"
    if path.is_file():
        job=service.job(read(path)["job_id"])
    else:
        jobs=service.jobs(job_tags=[intent["tag"]],limit=2)
        ck(len(jobs)==1,"Could not find exactly one job for the existing submission intent")
        job=jobs[0]
        dump(path,{**intent,"job_id":job.job_id()})
    try:
        if not (output/"counts.json").exists():
            result=job.result()
            counts={name:pub.data.c.get_counts() for name,pub in zip(intent["ordered_names"],result,strict=True)}
            analyze(load(),counts)
            dump(output/"counts.json",counts)
    finally:
        metrics=job.metrics()
        usage=metrics.get("usage",{})
        billed=usage.get("qpu_charge_time_seconds") if usage.get("status")=="complete" else None
        dump(output/"usage.json",{"job_id":job.job_id(),"status":str(job.status()),"collected_utc":utc(),
                                   "actual_billed_qpu_seconds":billed,"job_metrics":metrics,
                                   "remaining_account_seconds":service.usage()["usage_remaining_seconds"]},"w")
    print(json.dumps(read(output/"usage.json")))


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",choices=("prepare","submit","collect"))
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    {"prepare":prepare,"submit":submit,"collect":collect}[args.action](QiskitRuntimeService(),args.output)
