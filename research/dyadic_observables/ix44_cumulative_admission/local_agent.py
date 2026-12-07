"""IX-44b: local CPU cross-machine replay and fresh-seed Repeat2 validation."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import resource
import subprocess
import sys
import time
import benchmark

HERE=Path(__file__).resolve().parent
ORIGINAL=(440117,440923)
FRESH=(441117,441923)
BUDGET=6*1024**3

def write(p,x):
    p.write_text(json.dumps(x,sort_keys=True,indent=2)+"\n")

def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def command(args,cwd=None):
    return subprocess.check_output(args,cwd=cwd,text=True).strip()

def gate(r):
    w=r["worker_wall_ns"];c=r["cold_wall_ns"]
    refresh=r["case_reports"]["full-sparse-refresh"]
    ratio=w["repeat2"]/w["eager"]
    cold=c["hit"]/c["repeat2"]
    refresh_ratio=refresh["median_wall_ns"]["repeat2"]/refresh["median_wall_ns"]["batch"]
    parts={"overall_repeat2_to_eager_le_1p05":ratio<=1.05,
           "cold_speedup_vs_hit_ge_1p15":cold>=1.15,
           "sparse_refresh_ratio_to_batch_le_1p05":refresh_ratio<=1.05,
           "sparse_refresh_zero_builds":refresh["lifecycle"]["repeat2"]["builds"]==0}
    return {"primary":"repeat2","worker_to_eager_ratio":ratio,"cold_speedup_vs_hit":cold,
            "sparse_refresh_to_batch_ratio":refresh_ratio,
            "new_calibration_bill_ns":0,"gate_components":parts,"advancement_gate":all(parts.values())}

def self_check():
    doc=json.loads((HERE/"hosted_summary.json").read_text())
    r=next(x["ix44_confirmation"] for x in doc["records"] if "ix44_confirmation" in x)
    assert r["interval_checks"]==108288 and r["integer_center_checks"]==81758
    assert r["advancement_gate"] is False
    old={ORIGINAL[1]+101*i+10007*j for i in range(len(benchmark.CASES)) for j in range(benchmark.REPS)}
    new={FRESH[1]+101*i+10007*j for i in range(len(benchmark.CASES)) for j in range(benchmark.REPS)}
    oldcal={ORIGINAL[0]+101*i+10007*j for i in range(len(benchmark.KEYS)) for j in range(benchmark.QUOTE_REPS)}
    newcal={FRESH[0]+101*i+10007*j for i in range(len(benchmark.KEYS)) for j in range(benchmark.QUOTE_REPS)}
    assert len(new)==40 and len(newcal)==18 and not(old&new or oldcal&newcal or new&newcal or oldcal&new or old&newcal)
    print(json.dumps({"hosted_repeat2_descriptive_only":gate(r),"fresh_seeds_disjoint":True},sort_keys=True))

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--self-check",action="store_true")
    p.add_argument("--mode",choices=["historical","fresh"])
    p.add_argument("--out",type=Path)
    a=p.parse_args()
    if a.self_check:
        self_check();return
    assert a.mode and a.out is not None,"mode and output required"
    assert platform.system()=="Linux","use native Linux or WSL2"
    root=Path(command(["git","rev-parse","--show-toplevel"],HERE))
    out=a.out.resolve()
    assert out!=root and root not in out.parents,"keep raw output outside the checkout"
    out.mkdir(parents=True,exist_ok=False)
    cpu=min(os.sched_getaffinity(0))
    os.sched_setaffinity(0,{cpu})
    soft,hard=resource.getrlimit(resource.RLIMIT_AS)
    cap=BUDGET if hard==resource.RLIM_INFINITY else min(BUDGET,hard)
    if soft!=resource.RLIM_INFINITY:cap=min(cap,soft)
    resource.setrlimit(resource.RLIMIT_AS,(cap,hard))
    benchmark.CAL_SEED,benchmark.CONF_SEED=ORIGINAL if a.mode=="historical" else FRESH
    meta={"mode":a.mode,"git_commit":command(["git","rev-parse","HEAD"],root),
          "git_status_before":command(["git","status","--porcelain"],root),
          "cpu":cpu,"memory_cap_bytes":cap,"python":sys.version,
          "platform":platform.platform(),"compiler":command(["g++","--version"]),
          "calibration_seed":benchmark.CAL_SEED,"confirmation_seed":benchmark.CONF_SEED,
          "timing":"blocking waits; GNU external watchdog; no Python timeout","qpu_seconds":0}
    write(out/"environment.json",meta)
    (out/"lscpu.txt").write_text(command(["lscpu"])+"\n")
    subprocess.run([sys.executable,str(HERE/"prepare.py")],check=True)
    binary=out/"native"
    subprocess.run(["/usr/bin/timeout","--kill-after=2s","180s","g++","-std=c++17","-O3","-DNDEBUG",
                    str(HERE/"worker.cpp"),"-o",str(binary)],check=True)
    write(out/"source_hashes.json",{str(x.relative_to(root)):sha(x) for x in
          [HERE/"worker.cpp",HERE/"prepare.py",HERE/"benchmark.py",HERE/"local_agent.py",
           HERE.parent/"ix42_persistent_fusion"/"worker.cpp",
           HERE.parent/"ix40a_fused_adjoint_pilot"/"stage_c"/"pipeline.cpp",
           HERE.parent/"ix39a_integrated_pipeline"/"pipeline.cpp",
           HERE.parent/"ix38a_dyadic_radon"/"radon.cpp",
           HERE.parent/"ix37a_native_precision"/"native.cpp"]})
    with (out/"controls.txt").open("wb") as f:
        subprocess.run(["/usr/bin/timeout","--kill-after=2s","120s",str(binary),"controls"],stdout=f,check=True)
    assert "admission_controls=4 passed" in (out/"controls.txt").read_text()
    cal=out/"cal";cal.mkdir()
    policy=out/"policy.json"
    benchmark.calibrate(binary,cal,policy)
    frozen=sha(policy);(out/"policy.sha256").write_text(frozen+"  policy.json\n")
    policy.chmod(0o444)
    conf=out/"confirm";conf.mkdir()
    benchmark.confirm(binary,conf,policy)
    assert sha(policy)==frozen
    r=json.loads((conf/"summary.json").read_text())
    assert r["interval_checks"]==108288 and r["quote_checks"]==72
    result={"mode":a.mode,"historical_replay_only":a.mode=="historical",
            "repeat2":gate(r),"original_rent_gate":r["advancement_gate"],
            "interval_checks":r["interval_checks"],"integer_center_checks":r["integer_center_checks"],
            "policy_sha256":frozen,"worker_wall_ns":r["worker_wall_ns"],
            "all_in_wall_ns":r["all_in_wall_ns"],"calibration_wall_ns":r["calibration_wall_ns"],
            "qpu_seconds":0}
    write(out/"local_verdict.json",result)
    print(json.dumps({"ix44b":result},sort_keys=True))
    binary.unlink()

if __name__=="__main__":
    main()
