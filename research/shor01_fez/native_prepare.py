"""CPU compile using live backend metadata. Contains no execution/submission calls."""
import argparse,json,math
from pathlib import Path
import numpy as np
import qiskit
from qiskit import qpy
from qiskit.transpiler import generate_preset_pass_manager
from build import HERE,load,sha,measured_probabilities
def fingerprint(c):
    return [{"op":i.operation.name,"q":[c.find_bit(q).index for q in i.qubits],"c":[c.find_bit(b).index for b in i.clbits],"params":[float(x) for x in i.operation.params]} for i in c.data]
def prepare(logical,out,layout):
    from qiskit_ibm_runtime import QiskitRuntimeService
    assert qiskit.__version__=="2.6.2"
    plan=load("plan.json");dist=load("ideal-distributions.json")
    assert len(layout)==len(set(layout))==17
    receipt=json.loads((logical.parent/"logical-receipt.json").read_text())
    assert receipt["plan_sha256"]==sha(HERE/"plan.json") and receipt["logical_qpy_sha256"]==sha(logical)
    with logical.open("rb") as f:cs=qpy.load(f)
    assert [c.name for c in cs]==[a["id"] for a in plan["arms"]]
    backend=QiskitRuntimeService().backend("ibm_fez");target=backend.target
    assert all(0<=q<backend.num_qubits for q in layout)
    rep=float(backend.default_rep_delay);assert math.isfinite(rep) and rep>=0
    compiled={};rows={}
    for arm,c in zip(plan["arms"],cs):
        t=arm["t"];initial=layout[11-t:11]+layout[11:]
        pm=generate_preset_pass_manager(backend=backend,initial_layout=initial,optimization_level=plan["optimization_level"],seed_transpiler=plan["seed_transpiler"])
        nc=pm.run(c);records=fingerprint(nc);used=set();serial=0.;twoq=0
        for i in records:
            op=i["op"];qs=tuple(i["q"])
            if op=="barrier":continue
            used.update(qs)
            assert target.instruction_supported(operation_name=op,qargs=qs),(op,qs)
            props=target[op][qs]
            assert props is not None and props.duration is not None,(op,qs,"missing duration")
            duration=float(props.duration);assert math.isfinite(duration) and duration>=0
            serial+=duration;twoq+=len(qs)==2
        assert used.issubset(set(layout)),("routing spill",arm["id"],sorted(used-set(layout)))
        err=float(np.max(np.abs(measured_probabilities(nc)-np.asarray(dist[c.name]))))
        assert err<1e-8,(c.name,err)
        rows[c.name]={"initial_layout":initial,"active_physical":sorted(used),"native_ops":dict(nc.count_ops()),"two_qubit_count":twoq,"depth":nc.depth(),"serial_instruction_duration_s":serial,"modeled_shot_s":max(plan["shot_floor_s"],serial+rep),"ideal_distribution_max_error":err,"ordered_native":records}
        compiled[c.name]=nc
    estimate=plan["shots_per_pub"]*sum(r["modeled_shot_s"] for r in rows.values())+plan["overhead_s"]+plan["contingency_s"]
    baseline=rows[plan["arms"][0]["id"]]
    ratios={a["id"]:{"two_qubit":rows[a["id"]]["two_qubit_count"]/baseline["two_qubit_count"],"modeled_time":rows[a["id"]]["modeled_shot_s"]/baseline["modeled_shot_s"]} for a in plan["arms"][1:]}
    admissible=any(r["two_qubit"]<=plan["native_two_qubit_ratio_max"] and r["modeled_time"]<=plan["resource_admission_time_ratio_max"] for r in ratios.values())
    out.mkdir(parents=True,exist_ok=False)
    (out/"compile-screen.json").write_text(json.dumps({"estimate_s_assuming_one_chunk":estimate,"ratios":ratios,"resource_admissible":admissible,"rows":rows,"qpu_seconds":0},indent=2)+"\n")
    assert estimate<=plan["max_estimated_s_per_job"],("cost gate",estimate)
    assert admissible,("no resource-admissible candidate",ratios)
    groups=[]
    for g in plan["groups"]:
        path=out/f'job{g["job"]}.qpy';payload=[compiled[a] for a in g["order"]]
        with path.open("xb") as f:qpy.dump(payload,f)
        with path.open("rb") as f:replay=qpy.load(f)
        assert [c.name for c in replay]==g["order"] and all(fingerprint(a)==fingerprint(b) for a,b in zip(payload,replay))
        groups.append({**g,"file":path.name,"qpy_sha256":sha(path),"estimate_s_assuming_one_chunk":estimate})
    report={"backend":"ibm_fez","backend_num_qubits":backend.num_qubits,"qiskit":qiskit.__version__,"plan_sha256":sha(HERE/"plan.json"),"logical_qpy_sha256":sha(logical),"layout":layout,"rep_delay_s":rep,"rows":rows,"groups":groups,"qpu_seconds":0}
    (out/"native-registry.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps({"groups":groups,"rows":{k:{x:v for x,v in r.items() if x!="ordered_native"} for k,r in rows.items()}},indent=2))
if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument("--logical",type=Path,required=True);ap.add_argument("--out",type=Path,required=True);ap.add_argument("--layout",type=int,nargs=17,required=True)
    a=ap.parse_args();prepare(a.logical,a.out,a.layout)
