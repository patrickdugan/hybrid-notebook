"""Matched and readout-restored Fez preparation, single submission, and collection."""

import argparse
from collections import Counter, deque
from datetime import datetime, timezone
import hashlib
import io
from itertools import permutations
import json
import math
from pathlib import Path
import platform
import subprocess
from unittest.mock import patch

import numpy as np
import qiskit
from qiskit import QuantumCircuit, qpy
from qiskit.quantum_info import Statevector
from qiskit.transpiler import Target
from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager
import qiskit_ibm_runtime
from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2
from qiskit_ibm_runtime.executor_sampler.prepare import prepare as prepare_executor
from qiskit_ibm_runtime.options_models import SamplerOptions
from qiskit_ibm_runtime.api.session import RetrySession
from urllib3.util import Retry

from run import analyze, load, preflight
from verify_cpu import verify


HERE = Path(__file__).resolve().parent
BACKEND, SHOTS, COUNT, CAP = "ibm_fez", 512, 15, 6
SEED, OPT_LEVEL = 4107, 3
SUBGRAPHS = 5
SHOT_FLOOR, SUBJOB_OVERHEAD, CONTINGENCY = 350e-6, 2, 0.5
NATIVE = ("rz", "sx", "x", "cz", "reset", "delay", "measure")
ESTIMATE_DOC = "https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/estimate-job-run-time"


def utc():
    return datetime.now(timezone.utc).isoformat()


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path, data, mode="x"):
    with path.open(mode, encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=2, allow_nan=False, default=str)
        f.write("\n")


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def graph(target):
    ro = {q: float(p.error) for (q,), p in target["measure"].items()
          if p is not None and p.error is not None and p.duration is not None}
    edges = {}
    for pair, p in target["cz"].items():
        if p is not None and p.error is not None and p.duration is not None and set(pair) <= ro.keys():
            key = tuple(sorted(pair))
            edges[key] = max(float(p.error), edges.get(key, 0))
    adj = {q: set() for q in ro}
    for a,b in edges:
        adj[a].add(b)
        adj[b].add(a)
    return ro,edges,adj


def distances(nodes, adj):
    result = {}
    for source in nodes:
        seen, todo = {source:0}, deque([source])
        while todo:
            q=todo.popleft()
            for p in sorted(adj[q] & nodes - seen.keys()):
                seen[p]=seen[q]+1
                todo.append(p)
        check(len(seen)==len(nodes),"disconnected subgraph")
        result[source]=seen
    return result


def layouts(target, logical):
    ro, edges, adj = graph(target)
    subsets = {frozenset((q,)) for q in adj}
    for _ in range(6):
        subsets = {s|{q} for s in subsets for p in s for q in adj[p]-s}
    def score(s):
        es=[edges[pair] for pair in edges if set(pair)<=s]
        return sum(es)+sum(ro[q] for q in s)/2,max(es),tuple(sorted(s))
    interactions=Counter(tuple(sorted(c.find_bit(q).index for q in g.qubits))
                         for c in logical for g in c.data if g.operation.name in {"cp","cx"})
    chosen=[]
    for s in sorted(subsets,key=score)[:SUBGRAPHS]:
        d=distances(s,adj)
        def rank(p):
            return sum(n*d[p[a]][p[b]] for (a,b),n in interactions.items()), 12*ro[p[6]]+3*sum(ro[q] for q in p[:6]), p
        ordered=sorted(permutations(sorted(s)),key=rank)
        first=ordered[0]
        chosen.extend((first,next(p for p in ordered if p[6]!=first[6])))
    check(len(chosen)==SUBGRAPHS*2,"insufficient calibrated layouts")
    return len(subsets),chosen


def subtarget(target, layout):
    timing={name:getattr(target,name) for name in ("dt","granularity","min_length","pulse_alignment","acquire_alignment")}
    small=Target(num_qubits=7,**timing)
    index={q:i for i,q in enumerate(layout)}
    for gate in NATIVE:
        props={tuple(index[q] for q in pair):value for pair,value in target[gate].items()
               if pair is not None and set(pair)<=index.keys()}
        if props:
            small.add_instruction(target.operation_from_name(gate),props)
    return small


def measured(c):
    mapping={c.find_bit(inst.clbits[0]).index:c.find_bit(inst.qubits[0]).index
             for inst in c.data if inst.operation.name=="measure"}
    check(len(mapping)==c.num_clbits,c.name)
    return tuple(mapping[i] for i in range(c.num_clbits))


def probabilities(c):
    state=Statevector.from_instruction(c.remove_final_measurements(inplace=False))
    return state.probabilities(qargs=list(measured(c)))


def restoration(current, desired, links):
    if current==desired:
        return ()
    todo=deque([(current,())])
    seen={current}
    while todo:
        readout, hops = todo.popleft()
        for a,b in links:
            q=tuple(b if x==a else a if x==b else x for x in readout)
            if q==desired:
                return (*hops,(a,b))
            if q not in seen:
                seen.add(q)
                todo.append((q,(*hops,(a,b))))
    raise ValueError("Readout cannot be restored on the compact target")


def native_candidate(logical,target,layout,expected):
    small=subtarget(target,layout)
    pm=generate_preset_pass_manager(target=small,initial_layout=list(range(7)),optimization_level=OPT_LEVEL,
                                    seed_transpiler=SEED)
    translate=generate_preset_pass_manager(target=small,initial_layout=list(range(7)),optimization_level=0,
                                           routing_method="none",seed_transpiler=SEED)
    scheduler=generate_preset_pass_manager(target=small,optimization_level=0,scheduling_method="alap")
    links=tuple(sorted({tuple(sorted(pair)) for pair in small["cz"]}))
    circuits,rows=[],[]
    used={}
    for l,p in zip(logical,expected,strict=True):
        c=pm.run(l)
        routed_readout=measured(c)
        goal=tuple(range(6)) if c.num_clbits==6 else (6,)
        hops=restoration(routed_readout,goal,links)
        if hops:
            restored=QuantumCircuit(7,c.num_clbits,name=c.name)
            restored.compose(c.remove_final_measurements(inplace=False),inplace=True)
            for a,b in hops:
                restored.swap(a,b)
            restored.measure(goal,range(c.num_clbits))
            c=translate.run(restored)
        check(measured(c)==goal,"unmatched physical readout")
        ideal=probabilities(c)
        np.testing.assert_allclose(ideal,p,rtol=0,atol=1e-10,err_msg=c.name)
        scheduled=scheduler.run(c).estimate_duration(small,unit="s")
        touched, link_counts=set(),Counter()
        total_error, worst_link=0.0,0.0
        for g in c.data:
            if g.operation.name=="barrier":
                continue
            name=g.operation.name
            qs=tuple(layout[c.find_bit(q).index] for q in g.qubits)
            touched.update(qs)
            check(target.instruction_supported(operation_name=name,qargs=qs),(name,qs))
            prop=target[name][qs]
            if prop is not None:
                used[f"{name}:{','.join(map(str,qs))}"]={"error":prop.error,"duration_seconds":prop.duration}
                if name in ("measure","cz"):
                    total_error+=float(prop.error)
                if name=="cz":
                    link_counts[",".join(map(str,sorted(qs)))]+=1
                    worst_link=max(worst_link,float(prop.error))
        reset=max(target["reset"][(q,)].duration for q in touched)
        isa=QuantumCircuit(target.num_qubits,c.num_clbits,name=c.name)
        isa.compose(c,qubits=layout,inplace=True)
        serialized=io.BytesIO()
        qpy.dump([isa],serialized)
        circuits.append(isa)
        rows.append({"name":c.name,"native_gate_counts":dict(c.count_ops()),"cz_links":dict(link_counts),
                     "depth":c.depth(),"readout_before_restoration":[layout[i] for i in routed_readout],
                     "readout_physical_by_cbit":[layout[i] for i in goal],
                     "restoration_swaps":[[layout[i] for i in pair] for pair in hops],
                     "active_physical_qubits":sorted(touched),
                     "scheduled_alap_seconds":scheduled,"max_active_reset_seconds":reset,
                     "ideal_probabilities":ideal.tolist(),"ideal_max_abs_error":float(max(abs(ideal-p))),
                     "total_cz_and_readout_error_proxy":total_error,"worst_cz_error":worst_link,
                     "qpy_sha256":hashlib.sha256(serialized.getvalue()).hexdigest()})
    score=(sum(r["total_cz_and_readout_error_proxy"] for r in rows),
           max(r["worst_cz_error"] for r in rows),sum(r["native_gate_counts"].get("cz",0) for r in rows),
           sum(r["depth"] for r in rows),tuple(layout))
    return score,circuits,rows,used


def software():
    return {"python":platform.python_version(),"qiskit":qiskit.__version__,
            "qiskit_ibm_runtime":qiskit_ibm_runtime.__version__,"numpy":np.__version__}


def estimates(rows,delay):
    step=[r["scheduled_alap_seconds"]+r["max_active_reset_seconds"]+delay for r in rows]
    return {"scheduled_seconds":SUBJOB_OVERHEAD+SHOTS*sum(step),
            "conservative_seconds":SUBJOB_OVERHEAD+CONTINGENCY+SHOTS*len(rows)*max(SHOT_FLOOR,max(step)),
            "modeled_subjobs":1,"approx_overhead_seconds":SUBJOB_OVERHEAD,
            "estimate_contingency_seconds":CONTINGENCY,"conservative_shot_floor_seconds":SHOT_FLOOR,
            "source":ESTIMATE_DOC}


def prepare(service,output):
    check(not (output/"submission-intent.json").exists(),"Submission attempt already recorded")
    m=load()
    preflight(m)
    certified=verify(output/"logical")
    check(certified["stage_c"]["advancement_gate"],"Parent confirmation gate")
    specs=read(output/"logical/circuits.json")
    with (output/"logical/logical.qpy").open("rb") as f:
        logical=qpy.load(f)
    backend=service.backend(BACKEND)
    current=service.usage()["usage_remaining_seconds"]
    check(backend.status().operational,"Fez unavailable")
    published=backend.properties().last_update_date.isoformat()
    observed=utc()
    target=backend.target
    candidates=[]
    total, mappings=layouts(target,logical)
    expected=[probabilities(c) for c in logical]
    best=None
    for layout in mappings:
        row=native_candidate(logical,target,layout,expected)
        score,_,rows,_=row
        candidates.append({"layout":list(layout),"score":score[:-1],
                           "num_readout_restoration_swaps":sum(len(r["restoration_swaps"]) for r in rows)})
        if best is None or score<best[0]:
            best=row
    score,circuits,rows,used=best
    delay=backend.default_rep_delay
    freeze=output/"frozen"
    freeze.mkdir()
    with (freeze/"selected.qpy").open("xb") as f:
        qpy.dump(circuits,f)
    tag="ix41q-"+digest(freeze/"selected.qpy")[:16]
    receipt={"backend":BACKEND,"backend_version":backend.backend_version,
             "calibration_last_update":published,"calibration_read_utc":observed,
             "device_operational_at_compile":True,"shots_per_circuit":SHOTS,"circuits":COUNT,"job_limit":1,
             "max_execution_time_seconds":CAP,"init_qubits":True,"rep_delay_seconds":delay,
             "dynamical_decoupling":False,"gate_twirling":False,"measurement_twirling":False,"tag":tag,
             "remaining_seconds_at_compile":current,"backend_max_circuits":backend.max_circuits,
             "usage_estimate":estimates(rows,delay),
             "local_estimate_scope":"One small 15-PUB job on the Open plan. No extra calibration, dry-run, or mitigation executions.",
             "matched_initial_layout":list(score[-1]),"candidate_connected_subgraphs":total,"candidates":candidates,
             "selection":"Shortlist five calibrated subgraphs by CZ sum plus half readout sum and worst link. Shortlist two logical mappings per graph by weighted interaction distance. Minimize actual total CZ plus readout error proxy, worst CZ error, CZ count, depth, then layout, with readout restoration included.",
             "seed_transpiler":SEED,"routing_optimization_level":OPT_LEVEL,"restoration_translation_level":0,
             "software":software(),"source_commit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=HERE,text=True).strip(),
             "source_sha256":{name:digest(HERE/name) for name in ("manifest.json","verify_cpu.py","run.py","fez.py")},
             "logical_qpy_sha256":digest(output/"logical/logical.qpy"),
             "registry_sha256":digest(output/"logical/circuits.json"),
             "stage_c_zip_sha256":digest(output/"stage-c.zip"),"selected_sha256":digest(freeze/"selected.qpy"),
             "ordered_names":[r["name"] for r in specs],"circuit_details":rows}
    write(freeze/"calibration.json",{"backend":BACKEND,"read_utc":observed,"last_update":published,
                                    "instruction_properties":used})
    receipt["calibration_receipt_sha256"]=digest(freeze/"calibration.json")
    write(freeze/"transpilation.json",receipt)
    print(json.dumps({"layout":list(score[-1]),"estimate":receipt["usage_estimate"],"remaining":current,
                      "calibration_last_update":published,"selected_sha256":receipt["selected_sha256"]}))


def submit(service,output):
    token=output/"submission-intent.json"
    check(not token.exists() and not (output/"job.json").exists(),"Single submission attempt already recorded")
    freeze=output/"frozen"
    receipt=read(freeze/"transpilation.json")
    check(receipt["backend"]==BACKEND and receipt["shots_per_circuit"]==SHOTS and receipt["circuits"]==COUNT
          and receipt["max_execution_time_seconds"]==CAP and receipt["job_limit"]==1,"Amount and workload mismatch")
    check(receipt["software"]==software(),"software version mismatch")
    for name,sha in receipt["source_sha256"].items():
        check(digest(HERE/name)==sha,"frozen source changed")
    for path,sha in [(freeze/"selected.qpy",receipt["selected_sha256"]),
                     (freeze/"calibration.json",receipt["calibration_receipt_sha256"]),
                     (output/"logical/logical.qpy",receipt["logical_qpy_sha256"]),
                     (output/"logical/circuits.json",receipt["registry_sha256"]),
                     (output/"stage-c.zip",receipt["stage_c_zip_sha256"])]:
        check(digest(path)==sha,"frozen artifact changed")
    backend=service.backend(BACKEND)
    current=service.usage()["usage_remaining_seconds"]
    check(isinstance(current,(float,int)) and math.isfinite(current) and current>=CAP,"insufficient QPU allocation")
    check(backend.status().operational and backend.backend_version==receipt["backend_version"]
          and backend.default_rep_delay==receipt["rep_delay_seconds"]
          and backend.properties().last_update_date.isoformat()==receipt["calibration_last_update"],
          "Fez is unavailable or calibration changed")
    check(backend.max_circuits is None or backend.max_circuits>=COUNT,"Fez circuit limit")
    estimate=estimates(receipt["circuit_details"],backend.default_rep_delay)
    check(estimate==receipt["usage_estimate"] and estimate["conservative_seconds"]<=CAP,
          "conservative estimate exceeds authorized cap")
    with (freeze/"selected.qpy").open("rb") as f:
        circuits=qpy.load(f)
    check(len(circuits)==COUNT and [c.name for c in circuits]==receipt["ordered_names"],"frozen ordered circuit names")
    options=SamplerOptions(max_execution_time=CAP)
    options.execution.init_qubits=True
    options.execution.rep_delay=backend.default_rep_delay
    options.dynamical_decoupling.enable=False
    options.twirling.enable_gates=False
    options.twirling.enable_measure=False
    options.environment.job_tags=["ix41q",receipt["tag"]]
    program,executor_options=prepare_executor(circuits,options,shots=SHOTS,backend=backend)
    check(program.shots==SHOTS and executor_options.max_execution_time==CAP
          and all(c==p.circuit for c,p in zip(circuits,program.items,strict=True)),
          "Executor changed frozen circuits, shots, or execution limit")
    # Runtime 0.52.0 retries some POST responses by default. Disable the
    # transport retries and redirects for this one client and arm a one-shot
    # POST guard before making the only submission call.
    session=service._api_clients[backend._instance]._session
    check(isinstance(session,RetrySession),"Could not identify Runtime submission transport")
    adapters=list({id(a):a for a in session.adapters.values()}.values())
    check(adapters,"Missing Runtime HTTP adapters")
    previous=[(a,a.max_retries) for a in adapters]
    for adapter in adapters:
        adapter.max_retries=Retry(total=0,connect=0,read=0,status=0,redirect=0,other=0)
    initial_post=session.post
    posts=0

    def submit_once(*args,**kwargs):
        nonlocal posts
        check(posts==0,"Second Runtime POST blocked")
        posts+=1
        kwargs["allow_redirects"]=False
        result=initial_post(*args,**kwargs)
        check(not 300<=result.status_code<400,"Runtime POST redirected")
        return result

    intent={"submitted_after_utc":utc(),"remaining_before_submission_seconds":current,"estimate":estimate,
            "backend":BACKEND,"tag":receipt["tag"],"batch_sha256":receipt["selected_sha256"],
            "transpilation_receipt_sha256":digest(freeze/"transpilation.json"),
            "submission_transport":"One POST, no retries or redirects",
            "max_execution_time_seconds":CAP,"shots_per_circuit":SHOTS,"circuit_names":receipt["ordered_names"]}
    write(token,intent)
    try:
        with patch.object(session,"post",submit_once):
            job=SamplerV2(mode=backend,options=options).run(circuits,shots=SHOTS)
        check(posts==1,"Expected one Runtime submission POST")
    finally:
        for adapter,retry in previous:
            adapter.max_retries=retry
    write(output/"job.json",{**intent,"job_id":job.job_id()})
    print(job.job_id())


def collect(service,output):
    intent=read(output/"submission-intent.json")
    path=output/"job.json"
    if path.exists():
        job=service.job(read(path)["job_id"])
    else:
        jobs=service.jobs(job_tags=[intent["tag"]],limit=2)
        check(len(jobs)==1,"Could not recover exactly one job for the existing frozen intent")
        job=jobs[0]
        write(path,{**intent,"job_id":job.job_id()})
    try:
        if not (output/"counts.json").exists():
            result=job.result()
            counts={name:pub.data.c.get_counts() for name,pub in zip(intent["circuit_names"], result, strict=True)}
            analyze(load(),counts)
            write(output/"counts.json",counts)
    finally:
        metrics=job.metrics()
        usage=metrics.get("usage",{})
        billed=usage.get("qpu_charge_time_seconds") if usage.get("status")!="pending" else None
        write(output/"usage.json",{"job_id":job.job_id(),"status":str(job.status()),"collected_utc":utc(),
                                   "actual_billed_qpu_seconds":billed,"job_metrics":metrics,
                                   "remaining_account_seconds":service.usage()["usage_remaining_seconds"]},"w")
    print(json.dumps(read(output/"usage.json")))


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("action",choices=("prepare","submit","collect"))
    p.add_argument("output",type=Path)
    args=p.parse_args()
    {"prepare":prepare,"submit":submit,"collect":collect}[args.action](QiskitRuntimeService(),args.output)
