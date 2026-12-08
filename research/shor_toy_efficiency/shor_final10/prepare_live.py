"""Read-only Fez admission check and physical embedding; NO submit method."""
import argparse,gzip,hashlib,json,math
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import Mock

HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())

def ck(ok,m):
    if not ok: raise ValueError(m)

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,x):p.write_text(json.dumps(x,indent=2,allow_nan=False)+"\n",encoding="utf-8",newline="\n")


def prepare_wire(physical, backend, cap, rep, *, tags=None, scheduler_timing=False):
    from qiskit_ibm_runtime import Executor
    from qiskit_ibm_runtime.api.rest.runtime import Runtime
    from qiskit_ibm_runtime.executor_sampler.prepare import prepare
    from qiskit_ibm_runtime.options_models import SamplerOptions
    from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS

    options = SamplerOptions(max_execution_time=cap)
    options.execution.init_qubits = True
    options.execution.rep_delay = rep
    options.execution.scheduler_timing = scheduler_timing
    if tags:
        options.environment.job_tags = tags
    options.twirling.enable_gates = False
    options.twirling.enable_measure = False
    options.dynamical_decoupling.enable = False
    program, execution = prepare(physical, options, shots=P["shotsPerPub"], backend=backend)
    program._semantic_role = "sampler_v2"
    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[Executor._SCHEMA_VERSION]
    params = converter.encoder(program, execution).model_dump(mode="json")
    # Use the real REST serializer with an in-memory session. No network call is made.
    session = Mock()
    Runtime(session).program_run(
        "executor", backend.name, params, log_level=execution.environment.log_level,
        max_execution_time=execution.max_execution_time, job_tags=execution.environment.job_tags,
    )
    ck(session.post.call_count == 1 and session.post.call_args.args == ("/jobs",), "Mock REST envelope")
    wire = session.post.call_args.kwargs["data"].encode()
    envelope = json.loads(wire)
    ck(envelope["backend"] == backend.name and envelope["cost"] == cap
       and envelope["params"]["options"]["scheduler_timing"] is scheduler_timing, "Wire execution options")
    verify_runtime_params(envelope["params"], physical, rep)
    return program, execution, wire


def verify_runtime_params(params, physical, rep):
    from qiskit_ibm_runtime.quantum_program.params_converters import QUANTUM_PROGRAM_PARAMS_CONVERTERS
    from build import fingerprint

    converter = QUANTUM_PROGRAM_PARAMS_CONVERTERS[params["schema_version"]]
    ck(params["options"]["rep_delay"] == rep and params["options"]["init_qubits"] is True,
       "Wire initialization and repetition delay")
    ck(all(i["item_type"] == "circuit" for i in params["quantum_program"]["items"]), "Wire circuit items")
    decoded, _ = converter.decoder(converter.model.model_validate(params))
    ck(decoded.shots == P["shotsPerPub"] and len(decoded.items) == len(physical), "Wire PUB contract")
    for item, circuit in zip(decoded.items, physical, strict=True):
        actual = item.circuit
        ck(actual.name == circuit.name and actual.cregs == circuit.cregs and actual.data == circuit.data
           and actual.num_qubits == circuit.num_qubits and actual.global_phase == circuit.global_phase,
           f"Wire circuit identity: {circuit.name}")
    return [fingerprint(item.circuit) for item in decoded.items]

def prepare(bundle,out,sites):
    import qiskit
    import qiskit_ibm_runtime as rt
    from qiskit import QuantumCircuit,qpy
    from build import fingerprint,readmap
    from qiskit_ibm_runtime.utils.validations import validate_isa_circuits
    ck(qiskit.__version__==P["qiskit"] and rt.__version__==P["runtime"],"version mismatch")
    r=json.loads((bundle/"receipt.json").read_text())
    ck(r["cpuResourceGate"] and r["mode"] in ("paired","single") and r["case"]==P["case"],"CPU gate")
    ck(r["protocolSha256"]==sha(HERE/"protocol.json") and r["compactQpySha256"]==sha(bundle/"compact.qpy"),"frozen hash")
    ck(len(sites)==10 and len(set(sites))==10 and all(isinstance(q,int) and q>=0 for q in sites),"ordered ten-site path")
    out.mkdir(parents=True,exist_ok=False)
    service=rt.QiskitRuntimeService()
    backend=service.backend(P["hardware"]["backend"])
    usage=service.usage();remaining=usage.get("usage_remaining_seconds")
    cap=P["hardware"]["maxExecutionSeconds"];reserve=P["hardware"]["reserveSeconds"]
    status=backend.status()
    receipt={"schema":"shor-final10-live-v1","backend":backend.name,"backendOperational":bool(status.operational),
             "checkedAtUtc":datetime.now(timezone.utc).isoformat(),
             "qiskit":qiskit.__version__,"runtime":rt.__version__,
             "remainingSeconds":remaining,"reserveSeconds":reserve,"capSeconds":cap,
             "allocationSufficient":isinstance(remaining,(int,float)) and math.isfinite(remaining) and remaining>=reserve+cap,
             "physicalPath":sites,"hardwareAuthorized":False,"hardwareReady":False,"qpuSeconds":0}
    write(out/"admission.json",receipt)
    # Allocation gates submission. Continue the read-only validation even when it fails.
    if not status.operational:
        print(json.dumps(receipt));return
    ck(max(sites)<backend.num_qubits,"physical site range")
    target=backend.target
    for a,b in P["compactPath"]:
        ck(target.instruction_supported(operation_name="cz",qargs=(sites[a],sites[b])) and
           target.instruction_supported(operation_name="cz",qargs=(sites[b],sites[a])),"CZ edge not supported both directions")
    with (bundle/"compact.qpy").open("rb") as f: compact=qpy.load(f)
    ck(len(compact)==len(r["registry"]),"compact roster")
    physical=[];serial=[];native=[]
    calibration={}
    rep=backend.configuration().default_rep_delay
    ck(isinstance(rep,(float,int)) and math.isfinite(rep) and rep>=0,"missing repetition delay")
    for q in sites:
        prop=target["reset"].get((q,))
        ck(prop is not None and prop.duration is not None and math.isfinite(prop.duration) and prop.duration>=0,"missing reset duration")
        calibration["reset",(q,)]=prop
    init=max(target["reset"][(q,)].duration for q in sites)
    for c,row in zip(compact,r["registry"],strict=True):
        ck(c.name==row["name"] and fingerprint(c)==row["native"],"compact identity")
        d=QuantumCircuit(backend.num_qubits,c.num_clbits,name=c.name)
        d.global_phase=c.global_phase
        total=0.0
        for inst in c.data:
            op=inst.operation.name
            qs=tuple(sites[c.find_bit(q).index] for q in inst.qubits)
            cs=[c.find_bit(b).index for b in inst.clbits]
            ck(op in P["basis"]+["measure"] and target.instruction_supported(operation_name=op,qargs=qs),"unsupported live operand")
            prop=target[op].get(qs)
            duration=prop.duration if prop is not None else None
            if duration is None and op=="rz":duration=0.0
            ck(isinstance(duration,(float,int)) and math.isfinite(duration) and duration>=0,"missing native duration")
            calibration[op,qs]=prop
            total+=duration
            d.append(inst.operation,list(qs),cs)
        backend.check_faulty(d)
        validate_isa_circuits([d],target)
        mapping=[sites[q] for q in row["readoutMap"]]
        ck(readmap(c)==row["readoutMap"] and readmap(d)==mapping and d.depth()==c.depth(),"Physical embedding identity")
        ck(fingerprint(d)==[{**inst,"q":[sites[q] for q in inst["q"]]} for inst in row["native"]],
           "Physical instruction sequence")
        physical.append(d);serial.append({"name":d.name,"serialCircuitSeconds":total})
        native.append({"name":d.name,"readoutMap":mapping,"depth":d.depth(),"native":fingerprint(d)})
    # Conditional estimate for one subjob, not a provider upper bound.
    # The 350 us floor is from the previous public experiment and is explicitly
    # a model, with measured live operation lengths and reset/repetition included.
    model=2+0.5+sum(P["shotsPerPub"]*max(.00035,row["serialCircuitSeconds"]+rep+init) for row in serial)
    _,_,wire=prepare_wire(physical,backend,cap,rep)
    (out/"local-executor-envelope.json.gz").write_bytes(gzip.compress(wire,mtime=0))
    receipt.update({"serialDurations":serial,"defaultRepDelaySeconds":rep,"initSeconds":init,
                    "modeledOneSubjobSeconds":model,"estimateFitsCap":model<=cap,
                    "modeledTwoSubjobsSeconds":model+2,
                    "wireEnvelopeSha256":hashlib.sha256(wire).hexdigest(),
                    "wirePubOrder":[c.name for c in physical],"wireShotsPerPub":P["shotsPerPub"],
                    "wireCircuitIdentitiesVerified":True,
                    "providerConservativeBoundEstablished":False,
                    "calibrationTimestamp":str(getattr(backend.properties(),"last_update_date",None)),
                    "selectedCalibration":[{"instruction":op,"operands":qs,
                        "durationSeconds":prop.duration if prop else None,"error":prop.error if prop else None}
                        for (op,qs),prop in sorted(calibration.items())],
                    "native":native})
    # Freeze the candidate for a separate, explicitly authorized review.
    # Never claim ready based on a heuristic estimate.
    if model<=cap:
        with (out/"physical.qpy").open("wb") as f:qpy.dump(physical,f)
        with (out/"physical.qpy").open("rb") as f:restored=qpy.load(f)
        ck(all(x.name==y.name and fingerprint(x)==fingerprint(y) and x.global_phase==y.global_phase
               for x,y in zip(restored,physical,strict=True)), "Physical QPY round trip")
        receipt["physicalQpySha256"]=sha(out/"physical.qpy")
    write(out/"admission.json",receipt);print(json.dumps({k:v for k,v in receipt.items() if k not in {"native","selectedCalibration"}}))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--bundle",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True);p.add_argument("--path",required=True,help="ten comma-separated physical sites, selected before outcome data")
    a=p.parse_args();prepare(a.bundle,a.out,[int(x) for x in a.path.split(",")])
