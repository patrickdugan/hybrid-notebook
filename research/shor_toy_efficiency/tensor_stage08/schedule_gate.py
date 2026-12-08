"""Check returned scheduler timing against the prospectively fixed TG08 gap gate."""
import argparse,csv,json
from io import StringIO
from pathlib import Path
def audit(reg,schedules):
    if set(schedules)!=set(reg["order"]) or len(reg["order"])!=16:raise ValueError("schedule roster")
    result={}
    for row in reg["registry_rows"]:
        name=row["name"];tr=schedules[name]
        if tr is None:
            result[name]={"schedule_available":False,"ordering_verified":False,"duration_gate":False};continue
        ps=[(b,o,c,int(s),int(d),k) for b,o,c,s,d,k in csv.reader(StringIO(tr["timing"]))]
        w=sorted((s,s+d) for _,o,c,s,d,k in ps if o=="sx_143" and c=="Qubit 143" and k=="play")
        first=min(s for _,o,c,s,d,k in ps if o in ("measure_123","measure_136") and c.startswith("Qubit ") and k=="play")
        reset=max(s+d for _,o,c,s,d,k in ps if o in ("reset_123","reset_136"))
        target=max(s+d for _,o,c,s,d,k in ps if o in ("sx_136","rz_136"))
        readout=min(s for _,o,c,s,d,k in ps if o=="measure_143" and c=="Qubit 143" and k=="play")
        branches=[s for b,o,c,s,d,k in ps if b=="then" and o=="rz_136" and c=="Qubit 136"]
        early=row["timing"]=="early"
        ok=len(w)==2 and (w[0][1]<=first if early else w[0][0]>=max(reset,target)) and w[-1][1]<=readout and len(branches)==(2 if row["mode"]=="dynamic" else 0)
        gap=w[1][0]-w[0][1] if len(w)==2 else None
        # Fixed per-PUB tolerance from the planning protocol.
        duration=gap is not None and abs(gap-row["target_gap_ticks"])<=reg["gap_tolerance_ticks"]
        result[name]={"schedule_available":True,"ordering_verified":ok,"gap_ticks":gap,"target_ticks":row["target_gap_ticks"],"duration_gate":duration}
    early=[v["gap_ticks"] for k,v in result.items() if "_early_" in k and v.get("gap_ticks") is not None]
    matched=len(early)==8 and max(early)-min(early)<=reg["gap_tolerance_ticks"]
    return {"scope":"provider tick schedule audit, no physical noise inference","rows":result,"all_ordering_verified":all(v["ordering_verified"] for v in result.values()),
            "all_duration_gates":all(v["duration_gate"] for v in result.values()),"early_pairwise_gap_gate":matched,
            "matched_schedule_pass":matched and all(v["ordering_verified"] and v["duration_gate"] for v in result.values())}
def selftest(reg):
    # Minimal explicitly synthetic timing rows exercise the ordering and
    # duration predicates. They are not provider forecasts or execution traces.
    schedules={}
    for row in reg["registry_rows"]:
        early=row["timing"]=="early";first=10 if early else 900;second=first+6+row["target_gap_ticks"]
        ps=[f"main,sx_143,Qubit 143,{first},6,play","main,measure_123,Qubit 123,30,180,play","main,measure_136,Qubit 136,30,180,play","main,reset_123,Qubit 123,500,180,play","main,reset_136,Qubit 136,500,180,play","main,sx_136,Qubit 136,800,6,play"]
        if row["mode"]=="dynamic":ps+=["then,rz_136,Qubit 136,820,0,shift_phase","then,rz_136,Qubit 136,830,0,shift_phase"]
        ps += [f"main,sx_143,Qubit 143,{second},6,play",f"main,measure_143,Qubit 143,{second+10},180,play"]
        schedules[row["name"]]={"timing":"\n".join(ps)}
    assert audit(reg,schedules)["matched_schedule_pass"]
    name=next(r["name"] for r in reg["registry_rows"] if r["timing"]=="early")
    bad=json.loads(json.dumps(schedules))
    bad[name]["timing"]=bad[name]["timing"].replace("Qubit 143,1040,6,play","Qubit 143,1047,6,play").replace("Qubit 143,1050,180,play","Qubit 143,1057,180,play")
    assert not audit(reg,bad)["matched_schedule_pass"]
    # Real historic TG07 schedules are deliberately unmatched. Expand
    # only as a negative control, not as new X/Y measurement evidence.
    old=json.loads((Path(__file__).resolve().parent.parent/"tensor_stage07/hardware_execution/scheduler-timing.json").read_text())
    historical={r["name"]:old[r["parent_name"]] for r in reg["registry_rows"]}
    assert not audit(reg,historical)["matched_schedule_pass"]
    return {"synthetic_match_pass":True,"seven_tick_perturbation_rejected":True,"historical_unmatched_rejected":True}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("registry",type=Path);p.add_argument("--schedule",type=Path);p.add_argument("--selftest",action="store_true");a=p.parse_args();r=json.loads(a.registry.read_text())
    print(json.dumps(selftest(r) if a.selftest else audit(r,json.loads(a.schedule.read_text())),sort_keys=True))
