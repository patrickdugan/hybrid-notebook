"""Read-only admission review of the frozen seven-point synthetic fixture.

Default mode uses a synthetic local target. Live mode reads metadata only.
All REST serialization uses a Mock session. There is no submission path.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
import hashlib
from io import BytesIO
import itertools
import json
import math
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock
from zipfile import ZipFile

import qiskit
from qiskit import QuantumCircuit, qpy
from qiskit.circuit import Parameter, Measure, Reset
from qiskit.circuit.controlflow import IfElseOp
from qiskit.circuit.library import XGate, SXGate, RZGate, CZGate
from qiskit.transpiler import Target, InstructionProperties
import qiskit_ibm_runtime as runtime
from qiskit_ibm_runtime.utils.validations import validate_isa_circuits

import audit_archive
from build import signature, fingerprint

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
H=P["hardware"]
V=json.loads((HERE/"ci-verification.json").read_text())
CAP=H["proposedCapSeconds"]
RESERVE=H["proposedReserveSeconds"]
SHOTS=P["shotsPerPub"]
NAMES=[x["name"] for x in P["roster"]]

def ck(ok,msg):
    if not ok: raise ValueError(msg)

def digest(b):return hashlib.sha256(b).hexdigest()
def write(path,value):
    path.write_text(json.dumps(value,indent=2,allow_nan=False)+"\n",encoding="utf-8",newline="\n")
def finite(x):return isinstance(x,(float,int)) and not isinstance(x,bool) and math.isfinite(x) and x>=0
def hash_sig(s):return digest(json.dumps(s,sort_keys=True,separators=(",",":")).encode())

def load_frozen(archive):
    audit_archive.run(archive)
    with ZipFile(archive) as z:
        receipt=json.loads(z.read("receipt.json"))
        circuits=qpy.load(BytesIO(z.read("compact.qpy")))
    ck([c.name for c in circuits]==NAMES,"compact order")
    for c,row in zip(circuits,receipt["registry"],strict=True):
        ck(signature(c)==row["signature"] and fingerprint(c)==row["fingerprint"],"compact circuit identity")
    return receipt,circuits

def walk(seq):
    for row in seq:
        yield row
        for block in row.get("blocks",[]):yield from walk(block["ops"])

def required(receipt):
    all_ops=set(); weights=Counter()
    for row in receipt["registry"]:
        for op in walk(row["signature"]["ops"]):
            name=op["op"]; q=tuple(op["q"])
            if name=="barrier":continue
            ck(name in ("x","sx","rz","cz","measure","reset","if_else"),"unregistered operation")
            all_ops.add((name,q))
            if row["kind"]=="synthetic" and name in ("x","sx","cz","measure"):
                weights[name,q]+=1
    for q in range(4):all_ops.add(("reset",(q,)))
    return all_ops,weights

def prop(target,name,qs):
    if name not in target.operation_names:return None
    rows=target[name]
    return rows.get(qs,rows.get(None))

def support(target,name,qs,faulty_gates):
    if (name,qs) in faulty_gates:return False
    if not target.instruction_supported(operation_name=name,qargs=qs):return False
    if name in ("rz","if_else"):return True
    p=prop(target,name,qs)
    return p is not None and finite(p.duration) and (
        name=="reset" or finite(p.error) and p.error<1)

def rank_stars(target,receipt,faulty_sites=(),faulty_gates=()):
    req,weights=required(receipt)
    fq=set(faulty_sites);fg=set(faulty_gates)
    sites=set(range(target.num_qubits))-fq
    nbr={q:set() for q in sites}
    ck("cz" in target.operation_names,"CZ unsupported")
    for args in target["cz"]:
        if args is None or len(args)!=2:continue
        a,b=args
        if a in sites and b in sites and support(target,"cz",(a,b),fg) and support(target,"cz",(b,a),fg):
            nbr[a].add(b)
    result=[]
    for center in sorted(nbr):
        for leaves in itertools.permutations(sorted(nbr[center]),3):
            mapping=(center,*leaves)
            if not all(support(target,op,tuple(mapping[q] for q in qs),fg) for op,qs in req):continue
            err=0.;worst=0.
            for (op,qs),n in sorted(weights.items()):
                p=prop(target,op,tuple(mapping[q] for q in qs))
                err+=n*p.error
                if op=="cz":worst=max(worst,p.error)
            result.append({"sites":list(mapping),"weightedErrorQuote":err,"worstUsedCZError":worst})
    return sorted(result,key=lambda x:(x["weightedErrorQuote"],x["worstUsedCZError"],x["sites"]))

def map_signature(s,sites,width):
    def mapped(seq):
        return [{**op,"q":[sites[q] for q in op["q"]],
                 **({"blocks":[{**b,"ops":mapped(b["ops"])} for b in op["blocks"]]} if "blocks" in op else {})}
                for op in seq]
    return {**s,"width":width,"ops":mapped(s["ops"])}

def embed(circuits,receipt,backend,sites,*,qpy_output=None):
    out=[]
    for c,row in zip(circuits,receipt["registry"],strict=True):
        # Compose remaps control-flow blocks and their classical conditions.
        d=QuantumCircuit(backend.num_qubits,c.num_clbits,name=c.name)
        d.compose(c,qubits=sites,clbits=list(range(c.num_clbits)),inplace=True)
        ck(signature(d)==map_signature(row["signature"],sites,backend.num_qubits),"physical signature changed "+c.name)
        validate_isa_circuits([d],backend.target)
        backend.check_faulty(d)
        out.append(d)
    stream=BytesIO();qpy.dump(out,stream);raw=stream.getvalue()
    restored=qpy.load(BytesIO(raw))
    ck(len(restored)==14 and all(signature(a)==signature(b) for a,b in zip(out,restored,strict=True)),"physical QPY round trip")
    if qpy_output is not None:
        qpy_output.write_bytes(raw)
    return restored,digest(raw)

def prepare_wire(circuits,backend,rep,*,tags=None,shots=SHOTS,cap=CAP):
    # No Runtime service, authenticated session, or actual POST.
    from qiskit_ibm_runtime import Executor
    from qiskit_ibm_runtime.api.rest.runtime import Runtime
    from qiskit_ibm_runtime.executor_sampler.prepare import prepare
    from qiskit_ibm_runtime.options_models import SamplerOptions
    from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS

    opts=SamplerOptions(max_execution_time=cap)
    opts.execution.init_qubits=True
    opts.execution.rep_delay=rep
    opts.execution.scheduler_timing=True
    opts.twirling.enable_gates=False
    opts.twirling.enable_measure=False
    opts.dynamical_decoupling.enable=False
    if tags:
        opts.environment.job_tags=tags
    program,execution=prepare(circuits,opts,shots=shots,backend=backend)
    program._semantic_role="sampler_v2"
    converter=QUANTUM_PROGRAM_PARAMS_CONVERTERS[Executor._SCHEMA_VERSION]
    params=converter.encoder(program,execution).model_dump(mode="json")
    session=Mock()
    Runtime(session).program_run("executor",backend.name,params,
        max_execution_time=execution.max_execution_time,log_level=execution.environment.log_level,
        job_tags=execution.environment.job_tags)
    ck(session.post.call_count==1 and session.post.call_args.args==("/jobs",),"mock serializer")
    raw=session.post.call_args.kwargs["data"].encode()
    envelope=json.loads(raw)
    ck(envelope["backend"]==backend.name and envelope["cost"]==cap,"mock envelope cap/backend")
    params=envelope["params"]
    verify_runtime_params(params,circuits,rep,shots=shots)
    return program,execution,raw


def verify_runtime_params(params,circuits,rep,*,shots=SHOTS):
    from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS

    ck(params["options"]["scheduler_timing"] is True and params["options"]["init_qubits"] is True and params["options"]["rep_delay"]==rep,"wire options")
    ck(all(x["item_type"]=="circuit" for x in params["quantum_program"]["items"]),"unexpected samplex/extra items")
    converter=QUANTUM_PROGRAM_PARAMS_CONVERTERS[params["schema_version"]]
    decoded,_=converter.decoder(converter.model.model_validate(params))
    ck(decoded.shots==shots and len(decoded.items)==len(circuits),"wire shot contract")
    for item,c in zip(decoded.items,circuits,strict=True):
        ck(signature(item.circuit)==signature(c),"wire signature "+c.name)
    return {c.name:fingerprint(item.circuit) for item,c in zip(decoded.items,circuits,strict=True)}


def local_wire(circuits,backend,rep):
    _,_,raw=prepare_wire(circuits,backend,rep)
    return {"mockWireSha256":digest(raw),"wirePubOrder":NAMES,"wireShotsPerPub":SHOTS,
            "wireSignaturesVerified":14,"mockTransportCalls":1,"actualSubmissionCalls":0,
            "schedulerTimingRequested":True,"twirling":False,"dd":False,"initialization":True}

def timing(circuits,target,sites,rep):
    init=max(prop(target,"reset",(q,)).duration for q in sites)
    rows=[]
    for c in circuits:
        by=Counter();conditions=0
        for op in walk(signature(c)["ops"]):
            name=op["op"]
            if name=="if_else":conditions+=1;continue
            if name=="barrier":continue
            p=prop(target,name,tuple(op["q"]))
            sec=p.duration if p is not None else None
            if sec is None and name=="rz":sec=0.
            ck(finite(sec),"missing duration "+name)
            by[name]+=sec
        rows.append({"name":c.name,"serialAllBranchesSeconds":sum(by.values()),
                     "durationComponentsSeconds":dict(by),"conditionalCount":conditions})
    scenarios=[]
    for chunks in (1,2,3):
        for latency in (0.,1e-6,5e-6,10e-6):
            estimate=2*chunks+.5+sum(SHOTS*max(.00035,row["serialAllBranchesSeconds"]+init+rep+latency*row["conditionalCount"]) for row in rows)
            scenarios.append({"hypotheticalChunks":chunks,"extraLatencyPerConditionSeconds":latency,
                              "modeledSeconds":estimate,"withinProposedCap":estimate<=CAP})
    return {"serialComponents":rows,"repDelaySeconds":rep,"initSeconds":init,"scenarios":scenarios,
            "providerConservativeBoundEstablished":False,
            "scope":"All branch bodies charged serially. Old 350us floor, nominal 2s/chunk and .5s contingency; conditional latency grid illustrative, not provider bound."}

def synthetic_target():
    # Deliberately nonphysical topology and rate table. Only software tests.
    n=8; t=Target(num_qubits=n,dt=4e-9)
    def local(duration,error):
        return {(q,):InstructionProperties(duration=duration,error=error) for q in range(n)}
    for gate,dur,err in ((XGate(),24e-9,.0003),(SXGate(),24e-9,.0003),
                         (RZGate(Parameter("theta")),0.,0.),(Measure(),1.66e-6,.01),(Reset(),1.684e-6,None)):
        t.add_instruction(gate,local(dur,err))
    links=[(1,4),(4,5),(4,7),(2,1),(3,1)]
    t.add_instruction(CZGate(),{(a,b):InstructionProperties(duration=68e-9,error=.002+.0001*min(a,b))
          for x,y in links for a,b in ((x,y),(y,x))})
    t.add_instruction(IfElseOp,name="if_else")
    return SimpleNamespace(name="synthetic_offline",num_qubits=n,target=t,check_faulty=lambda c:None)

def review(archive,out,live):
    ck(qiskit.__version__==P["qiskit"] and runtime.__version__==P["runtimeForReview"],"SDK versions")
    out.mkdir(parents=True,exist_ok=False)
    receipt,circuits=load_frozen(archive)
    admission={"schema":"toy-ec-native04-admission-v1","mode":"live_read_only" if live else "synthetic_offline",
               "checkedAtUtc":datetime.now(timezone.utc).isoformat(),"artifactSha256":digest(archive.read_bytes()),
               "compactQpySha256":receipt["compactQpySha256"],"capSeconds":CAP,"proposedReserveSeconds":RESERVE,
               "remainingSeconds":None,"allocationSufficient":False,"liveTargetVerified":False,
               "physicalMappingSelectedLive":False,"providerConservativeBoundEstablished":False,
               "hardwareReady":False,"executionAuthorized":False,"actualSubmissionCalls":0,"qpuSeconds":0}
    write(out/"admission.json",admission)
    try:
        if live:
            service=runtime.QiskitRuntimeService()
            backend=service.backend(H["backend"])
            usage=service.usage()
            remaining=usage.get("usage_remaining_seconds")
            admission.update({"remainingSeconds":remaining,"allocationSufficient":finite(remaining) and remaining>=RESERVE+CAP,
                              "backend":backend.name,"backendOperational":bool(backend.status().operational)})
            ck(admission["backendOperational"],"backend not operational")
            cfg=backend.configuration()
            ck({"if_else","measure","reset"}<=set(cfg.supported_instructions),"dynamic features")
            ck(bool(service.backends(name=backend.name,instance=service.active_instance(),dynamic_circuits=True)),"dynamic backend availability")
            properties=backend.properties()
            fq=properties.faulty_qubits()
            fg={(g.gate,tuple(g.qubits)) for g in properties.faulty_gates()}
            rep=cfg.default_rep_delay
            admission["calibrationTimestamp"]=str(properties.last_update_date)
            # Archive only public calibration, not account identifiers or credentials.
            (out/"backend-properties.json.gz").write_bytes(gzip.compress(json.dumps(properties.to_dict(),default=str,sort_keys=True).encode(),mtime=0))
        else:
            backend=synthetic_target();fq=[];fg=set();rep=.00025
            admission["backend"]=backend.name
        ck(finite(rep),"default repetition delay")
        ranked=rank_stars(backend.target,receipt,fq,fg)
        ck(ranked,"no common four-site star")
        sites=ranked[0]["sites"]
        physical,physical_hash=embed(circuits,receipt,backend,sites)
        wire=local_wire(physical,backend,rep)
        admission.update({"eligibleOrderedStars":len(ranked),"selectedSites":sites,
                          "topCandidates":ranked[:10],"physicalSignatures":[{"name":c.name,"sha256":fingerprint(c)} for c in physical],
                          "reviewOnlyPhysicalQpySha256":physical_hash,"physicalMappingSelectedLive":live,
                          "liveTargetVerified":live,"embeddingAndQpyRoundTripVerified":14,
                          "timing":timing(physical,backend.target,sites,rep),**wire})
        # Negative controls check the ranking filter and remapping verifier.
        if not live:
            ck(all(sites[0] in x["sites"] or len(x["sites"])==4 for x in ranked),"mapping roster")
            blocked=rank_stars(backend.target,receipt,[sites[0]],fg)
            ck(all(sites[0] not in x["sites"] for x in blocked),"faulty-site exclusion")
            bad=map_signature(receipt["registry"][0]["signature"],list(reversed(sites)),backend.num_qubits)
            ck(bad!=signature(physical[0]),"incorrect embedding control")
            ck(not admission["allocationSufficient"],"offline allocation cannot admit")
            admission["negativeControls"]=3
        admission["softwareChecksPassed"]=True
    except Exception as e:
        # Live preparation failure is a receipt, not a reason to retry/submit.
        admission["softwareChecksPassed"]=False
        admission["blocker"]=type(e).__name__+": "+str(e)
        write(out/"admission.json",admission)
        raise
    write(out/"admission.json",admission)
    print(json.dumps({k:v for k,v in admission.items() if k not in ("topCandidates","physicalSignatures","timing")},allow_nan=False))
    return admission

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archive",required=True,type=Path)
    p.add_argument("--out",required=True,type=Path)
    p.add_argument("--live-read-only",action="store_true")
    a=p.parse_args();review(a.archive,a.out,a.live_read_only)
