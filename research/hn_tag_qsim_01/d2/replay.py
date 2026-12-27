"""Offline D2 circuit, shot, decision and table audit. No backend account required."""
import base64
import cmath
import csv
import io
import math
import sys
import zlib
from collections import Counter

import design as d
from analyze import analyze, check


def read(name):
    return d.json.loads((d.HERE/(name+".json")).read_bytes())


def table(name, rows):
    stream=io.StringIO()
    w=csv.DictWriter(stream,fieldnames=list(rows[0]),lineterminator="\n")
    w.writeheader()
    w.writerows(rows)
    path=d.HERE/(name+".csv")
    if sys.argv[1:]==["--export"]:
        path.write_bytes(stream.getvalue().encode())
    check(path.read_bytes()==stream.getvalue().encode(),"mismatch "+name)


def derived(a):
    """Presentation units and the individual residuals behind the locked scores."""
    vectors={(r["target"],r["mode"],r["depth"],r["arm"]):r for r in a["measurements"]}
    fits={(r["target"],r["edge"]):r for r in a["models"]}
    out=[]
    for row in a["contrasts"]:
        q,m,t,edge=(row[k] for k in ("target","mode","depth","edge"))
        def get(arm, prefix=""):
            v=vectors[q,m,t,arm]
            return complex(v[prefix+"X"],v[prefix+"Y"])
        s,w=get(edge),get("W")
        angles=[]
        for prefix in ("","block0_","block1_"):
            prod=get(edge,prefix)*get("W",prefix).conjugate()
            angles.append(round(math.degrees(cmath.phase(prod)),5) if prod else None)
        entry=dict(target=q, edge=edge, mode=m, depth=t, phase_deg=angles[0],
                   block0_deg=angles[1],block1_deg=angles[2],
                   sample="",decay_abs_error="",rotation_abs_error="")
        if m=="plain":
            f=fits[q,edge]
            decay=w*math.exp(-t*f["decay_rate"])
            rot=w*cmath.exp(t*complex(-f["rot_rate"],f["theta"]))
            entry.update(sample="train" if t in (2,4,8,16) else "test",
                         decay_abs_error=round(abs(s-decay),9),
                         rotation_abs_error=round(abs(s-rot),9))
        out.append(entry)
    for (q,edge),f in fits.items():
        tests=[x for x in out if x["target"]==q and x["edge"]==edge and x["sample"]=="test"]
        check(len(tests)==4,"test coverage")
        for method,field in [("rotation","rot_test_rmse"),("decay","decay_test_rmse")]:
            score=math.sqrt(sum(v[method+"_abs_error"]**2 for v in tests)/4)
            check(abs(score-f[field])<1e-8, "held-out score")
    return out


def main():
    _,rows,_=d.build(d.target())
    p, pre, r=read("plan"),read("preflight"),read("receipt")
    check(d.plan(rows)==p,"circuit drift")
    check(r["backend"]==p["backend"]==pre["backend"]=="ibm_fez" and
          r["status"]=="DONE" and r["plan"]=="open" and r["jobs"]==1,"job mode")
    check(r["usage"]["status"]=="complete" and r["usage"]["unit"]=="resource_units" and
          0<r["usage"]["qpu_charge_time_seconds"]<=r["max_execution_time_s"]==
          p["cap_s"]==pre["job_limit_s"]==135,"usage")
    counts, durations={},{}
    for row, buf, chk in zip(rows,read("measurements"),pre["checks"],strict=True):
        k=row["key"]
        check(chk["key"]==k and chk["target_us"]>0,"preflight order")
        group=row["target"],row["mode"],row["depth"]
        check(durations.setdefault(group,chk["target_us"])==chk["target_us"],"window mismatch")
        check(r["shots"]==row["shots"]==pre["shots"]==384 and
              buf["dtype"]=="bool" and buf["shape"]==[384,1],"shot shape")
        bits=zlib.decompress(base64.b64decode(buf["data"],validate=True))
        check(len(bits)==48,"shot buffer size")
        counts[k]=dict(Counter(str((byte>>i)&1) for byte in bits for i in range(8)))
    check(len(counts)==784 and sum(sum(c.values()) for c in counts.values())==301056,"coverage")
    check(read("counts")==counts,"SDK count mismatch")
    estimate=2+sum((r["target_us"]+pre["rep_delay_us"])*384e-6 for r in pre["checks"])
    check(abs(estimate-pre["model_s"])<1e-9 and max(estimate,p["quick_estimate_s"])<135,"screen")
    a=analyze(counts)
    # Fitted RMSEs can differ in the least significant digits across math libraries.
    saved=read("analysis")
    for new,old in zip(a["models"],saved["models"],strict=True):
        for k in ("rot_test_rmse","decay_test_rmse","theta","rot_rate","decay_rate"):
            check(abs(new[k]-old[k])<1e-12,"fit mismatch")
            new[k]=old[k]
    for new,old in zip(a["contrasts"],saved["contrasts"],strict=True):
        for k,v in new.items():
            if type(v) is float:
                check(abs(v-old[k])<1e-12,"contrast mismatch")
                new[k]=old[k]
    check(a==saved,"analysis mismatch")
    for k in ("measurements","contrasts","models"):
        table(k,saved[k])
    table("depths",derived(saved))
    print("Validated 784 PUBs, 301056 shots,",len(durations),"duration groups and",
          len(a["contrasts"]),"edge/wait contrasts.")


if __name__=="__main__":
    main()
