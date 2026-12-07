"""Public checkout smoke: exercise finite dispatch routes with corrected clock."""
import importlib.util
import json
import sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/"ix42_persistent_fusion"))
from benchmark import check
spec=importlib.util.spec_from_file_location("corrected_replay",HERE/"ix43b_blocking_clock"/"replay.py")
replay=importlib.util.module_from_spec(spec)
spec.loader.exec_module(replay)
binary=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=False)
cases=[("smoke-alternating",16,"mixed","vary",8,16,2),("smoke-refresh",16,"full","dense",1,4,2),("smoke-sparse",16,"few","sparse",4,4,2)]
checks=centers=0
for i,case in enumerate(cases):
    seed=90701+i
    _,ref=replay.run_blocking(binary,out,case,seed,"reference","reference")
    for arm in ("parent","batch","eager","wait1","hit"):
        rec,q=replay.run_blocking(binary,out,case,seed,arm,arm)
        a,b=check(ref,q);checks+=a;centers+=b
assert checks==240
print(json.dumps({"interval_checks":checks,"integer_center_checks":centers,"cases":len(cases),"qpu_seconds":0}))
