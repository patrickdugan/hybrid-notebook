"""D5. Freeze a full D4 replication for a later Fez calibration."""
from datetime import datetime
import json
from pathlib import Path
import random
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from d4 import design as source
from compiler import target
from run import dump, require

N, BLOCKS, CAP, SEED = 3072, 4, 110, 73113
PATHS, REF, LIMIT, CELLS = source.PATHS, source.REF, source.LIMIT, source.CELLS
group = source.group


def D4(name):
    return json.loads((source.HERE/(name+".json")).read_bytes())


def updated(stamp):
    return datetime.fromisoformat(stamp) > datetime.fromisoformat(D4("preflight")["calibration_at"])


def snapshot(props):
    return dict(calibration_at=props.last_update_date.isoformat(),
                readout=[{k:v[0] for k,v in props.qubit_property(i).items()
                          if k in ("prob_meas0_prep1","prob_meas1_prep0","readout_error")}
                         for i in range(12)])


def calibration_changes(record):
    old = D4("calibration")
    return {p:[q for q in sites if old[q]!=record["readout"][q]] for p,sites in PATHS.items()}


def schedule():
    rng = random.Random(SEED)
    original = list(source.schedule())
    for b in range(BLOCKS):
        lookup = {r["key"][2:]:r for r in original if r["block"]==b}
        if b%2==0:
            order = sorted(lookup)
            rng.shuffle(order)
        else:
            order.reverse()
        for k in order:
            yield lookup[k]


def build(backend,live=False):
    frozen = D4("plan")["schedule"]
    circuits,rows,checks = source.build(backend,live=live)
    require(rows==frozen and len(rows)==112,"D4 circuits changed")
    by_key = {r["key"]:(qc,r,chk) for qc,r,chk in zip(circuits,rows,checks,strict=True)}
    reordered = [by_key[r["key"]] for r in schedule()]
    return tuple(list(col) for col in zip(*reordered,strict=True))


def plan(rows):
    prior = D4("plan")
    predictions = []
    for r,p in zip(D4("analysis")["results"],prior["predictions"],strict=True):
        require((r["cell"],r["layout"])==(p["cell"],p["layout"]),"forecast")
        predictions.append(dict(layout=r["layout"],cell=r["cell"],d4=r["value"],
                                ideal=p["ideal"],surrogate=p["surrogate"]))
    return dict(backend="ibm_fez",plan="open",max_jobs=1,cap_s=CAP,seed=SEED,
                after_calibration=D4("preflight")["calibration_at"],
                d4_usage_s=D4("receipt")["usage"]["qpu_charge_time_seconds"],
                live_model_limit_s=95,angles=prior["angles"],reference=REF,tolerance=LIMIT,
                predictions=predictions,shots=N*len(rows),
                quick_estimate_s=2+.00035*N*len(rows),schedule=rows)


if __name__=="__main__":
    _,rows,_ = build(target())
    p = plan(rows)
    f = HERE/"plan.json"
    if sys.argv[1:]==["--freeze"]:
        require(not f.exists(),"already frozen")
        dump(f,p)
    require(p==json.loads(f.read_bytes()),"schedule drift")
    print(len(rows),"circuits,",p["shots"],"shots, require update after",p["after_calibration"])
