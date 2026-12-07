"""Replay the compact IX-44b receipts against their archived raw worker streams."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
from statistics import median
import tarfile
from tempfile import TemporaryDirectory

import benchmark as b
from local_agent import FRESH, ORIGINAL, gate


def read(path):
    return json.loads(path.read_text())


def verify_mode(bundle, mode):
    expected_cal, expected_conf = ORIGINAL if mode == "historical" else FRESH
    name = f"{mode}-raw.tar.gz"
    hashes = {entry.split()[1].removeprefix("./"): entry.split()[0]
              for entry in (bundle/"raw-archives.sha256").read_text().splitlines()}
    assert b.digest(bundle/name) == hashes[name]
    with TemporaryDirectory() as tmp:
        with tarfile.open(bundle/name) as arc:
            arc.extractall(tmp, filter="data")
        root = Path(tmp)/mode
        for path in (bundle/mode).rglob("*"):
            if path.is_file():
                assert path.read_bytes() == (root/path.relative_to(bundle/mode)).read_bytes(), path
        env = read(root/"environment.json")
        assert env["git_commit"] == "0177c8a4b8ecb4732bec5f3c0072473ebd928463"
        assert env["git_status_before"] == "" and env["memory_cap_bytes"] == 6*2**30
        assert (env["calibration_seed"],env["confirmation_seed"]) == (expected_cal,expected_conf)
        checkout=Path(__file__).resolve().parents[3]
        for name,digest in read(root/"source_hashes.json").items():
            content=(checkout/name).read_bytes().replace(b"\r\n",b"\n")
            assert sha256(content).hexdigest()==digest, name
        controls=(root/"controls.txt").read_text()
        assert "admission_controls=4 passed" in controls
        policy=read(root/"policy.json")
        policy_digest=b.digest(root/"policy.json")
        assert (root/"policy.sha256").read_text().split()[0]==policy_digest
        assert (policy["calibration_seed"], policy["confirmation_seed"]) == (expected_cal,expected_conf)
        quotes=defaultdict(list)
        checks=centers=quote_checks=workers=references=0
        for i,(side,shape) in enumerate(b.KEYS):
            for rep in range(b.QUOTE_REPS):
                seed=expected_cal+101*i+10007*rep
                path=root/"cal"/f"quote-{side}-{shape}-{seed}.txt"
                row=read(path.with_suffix(".json"))
                kind,duration,num=path.read_text().split()
                assert row in policy["quote_records"] and kind=="QUOTE" and int(num)==row["checks"]==4
                assert int(duration)==row["build_ns"] and row["sha256"]==b.digest(path)
                quotes[b.key(side,shape)].append(row["build_ns"])
                quote_checks+=int(num)
        assert policy["quotes_ns"] == {key:int(median(values)) for key,values in quotes.items()}
        assert quote_checks==policy["quote_checks"]==72
        summary=read(root/"confirm/summary.json")
        totals,cold,service=Counter(),Counter(),Counter()
        life=defaultdict(Counter)
        for i,case in enumerate(b.CASES):
            case_id,side,shape,*_=case
            strata=read(root/"confirm"/f"{case_id}-paired.json")
            assert len(strata)==b.REPS
            case_life=defaultdict(Counter)
            for rep,paired in enumerate(strata):
                seed=expected_conf+101*i+10007*rep
                plan=b.make_plan(case,seed)
                prefix=root/"confirm"/f"{case_id}-{seed}"
                plan_file=prefix.with_name(prefix.name+"-plan.txt")
                assert plan_file.read_text()=="".join(f"{v} {g}\n" for v,g in plan)
                plan_digest=b.digest(plan_file)
                assert seed==paired["seed"] and plan_digest==paired["plan_sha256"]
                samples={}
                for arm in (*b.ARMS,"reference"):
                    path=prefix.with_name(prefix.name+f"-{arm}.tsv")
                    row=read(path.with_suffix(".json"))
                    assert row["sha256"]==b.digest(path) and row["plan_sha256"]==plan_digest
                    assert 0 < row["service_ns"] <= row["native_ns"] <= row["wall_ns"]
                    samples[arm]=(row,*b.parse(path,case,arm,plan))
                _,r,rt=samples["reference"]
                e=[bool(samples["batch"][2][j]["eligible"]) for j in range(len(plan))]
                b.audit("reference",rt,e,plan,0)
                references+=1
                for arm in b.ARMS:
                    row,queries,trace=samples[arm]
                    n,exact=b.check(r,queries)
                    checks+=n
                    centers+=exact
                    workers+=1
                    quote=policy["quotes_ns"][b.key(side,shape)] if arm in b.RENT else 0
                    events,_=b.audit(arm,trace,e,plan,quote)
                    assert events==row["lifecycle"]==paired["arms"][arm]["lifecycle"]
                    assert row["wall_ns"]==paired["arms"][arm]["wall_ns"]
                    totals[arm]+=row["wall_ns"]
                    service[arm]+=row["service_ns"]
                    life[arm].update(events)
                    case_life[arm].update(events)
                    if case_id in b.COLD:
                        cold[arm]+=row["wall_ns"]
            report=summary["case_reports"][case_id]
            assert dict(case_life)==report["lifecycle"]
            assert report["median_wall_ns"]=={
                arm:median(row["arms"][arm]["wall_ns"] for row in strata) for arm in b.ARMS}
        assert checks==summary["interval_checks"]==108288 and centers==summary["integer_center_checks"]
        assert workers==summary["timed_workers"]==240 and references==summary["reference_workers"]==40
        assert totals==summary["worker_wall_ns"] and cold==summary["cold_wall_ns"] and service==summary["service_ns"]
        assert dict(life)==summary["lifecycle"]
        bill=policy["calibration_wall_ns"]
        assert bill==summary["calibration_wall_ns"]
        assert summary["all_in_wall_ns"]=={arm:totals[arm]+(bill if arm in b.RENT else 0) for arm in b.ARMS}
        verdict=read(root/"local_verdict.json")
        assert verdict["repeat2"]==gate(summary) and verdict["original_rent_gate"]==summary["advancement_gate"]
        rent_gate=(cold["hit"]/cold["rent"]>=1.15 and totals["rent"]<=1.05*totals["eager"]
                   and totals["rent"]+bill<=1.05*totals["eager"])
        assert rent_gate==summary["advancement_gate"]
        assert verdict["policy_sha256"]==policy_digest==summary["policy_sha256"]
    return {"mode":mode,"workers":workers,"reference_workers":references,"interval_checks":checks,
            "exact_center_checks":centers,"quote_checks":quote_checks,"repeat2_gate":verdict["repeat2"]["advancement_gate"]}


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipts",type=Path)
    args=parser.parse_args()
    print(json.dumps([verify_mode(args.receipts, mode) for mode in ("historical","fresh")],indent=2))
