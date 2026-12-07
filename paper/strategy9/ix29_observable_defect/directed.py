"""IX-29: directed signed-correction transport on IX-28's archived fixtures."""
import hashlib
import json
import sys
from fractions import Fraction
from pathlib import Path
from decimal import Decimal

HERE = Path(__file__).resolve().parent
PARENT = HERE.parent / "ix28_certified_hadamard"
sys.path.insert(0, str(PARENT))
from certify import Weyl, add, difference, read_trace, upper_sum
from rounding import D0, D1, I, ONE, TWO, ZERO, fraction

TARGET = Decimal("0.005")
PIN = "14e902728a77fe5fdb6a8292664e415a1d042151"
PARENT_PIN = "2939ef3c3392ba5db078f71aa1833b4d3dad0b28"

def box(words):
    return I(Decimal(words[0]), Decimal(words[1]))

def point(value):
    return I.point(value)

def intersect(*boxes):
    z = I(max(a.lo for a in boxes), min(a.hi for a in boxes))
    if z.lo > z.hi:
        raise AssertionError("empty intersection of certified bounds")
    return z.unit()

def radius(z):
    return ((point(z.hi)-point(z.lo))/TWO).hi

def symmetric(e):
    return I(e.hi.copy_negate(), e.hi)

def nonnegative(z):
    if z.hi < D0:
        raise AssertionError("empty nonnegative interval")
    return I(max(D0, z.lo), z.hi)

def norm_box(a, b, ep, eq):
    x = I(max(D0,(a-ep).lo), min(D1,(a+ep).hi)).square()
    y = I(max(D0,(b-eq).lo), min(D1,(b+eq).hi)).square()
    return intersect(x, ONE-y)

def drift_budget(p,n,layers,cells):
    f = sum((Fraction(1,p**h) for h,_ in cells), Fraction())
    if not 0 <= f <= 1:
        raise ValueError("invalid disjoint event fraction")
    factor = (fraction(f)*fraction(1-f)).sqrt()
    terms = []
    for layer in layers:
        for h,_,theta in layer["pos"]:
            terms.append(point(theta).abs() * (factor if h == n else fraction(Fraction(1,2))))
    return point(min(D1, upper_sum(v.hi for v in terms))), f

def file_digest(path,expected):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected and hashlib.sha256(data.replace(b"\r\n",b"\n")).hexdigest() != expected:
        raise ValueError(f"archived source hash mismatch: {path}")

def verify_geometry():
    # Rational sharpness witnesses for the unclipped angular branch:
    # A=3/5, B=4/5, c=99/101, s=20/101.
    A,B,c,s = map(Fraction,("3/5","4/5","99/101","20/101"))
    assert A*A+B*B == c*c+s*s == 1
    witnesses = []
    for sign in (-1,1):
        x,y = A*c+sign*B*s, B*c-sign*A*s
        assert min(x,y) >= 0 and x*x+y*y == 1
        assert A*x+B*y == c
        assert (x-A)**2+(y-B)**2 == 2-2*c
        witnesses.append(str(x*x))
    # A normalized exact state and unnormalized proxy with a sign-sensitive
    # correction. A rational rotation preserves the global defect norm.
    x=(Fraction(3,5),Fraction(4,5)); y=(Fraction(59,100),Fraction(4,5))
    rot=((c,-s),(s,c))
    def mv(v):
        return tuple(sum(a*b for a,b in zip(row,v)) for row in rot)
    xx,yy=mv(x),mv(y)
    D0=x[0]**2-y[0]**2
    DT=xx[0]**2-yy[0]**2
    # ||x-y||=1/100, ||x+y||<=2, ||U* P U-P||=s.
    assert abs(DT-D0) <= Fraction(1,100)*2*s
    assert abs(DT-D0)>0
    # Coherent cancellation: two opposite defects share the same support.
    assert (Fraction(1,100)-Fraction(1,100))**2 == 0
    return {"angular_sharpness_probabilities": witnesses, "rotation_signed_drift":str(DT-D0),
            "rotation_drift_bound":str(Fraction(1,100)*2*s)}

def campaign():
    receipts=PARENT/"receipts"
    provenance=json.loads((receipts/"provenance.json").read_text(encoding="utf-8-sig"))
    for name in ("certificate.json","trace.json.gz"):
        file_digest(receipts/name, provenance["receipt_sha256"][name])
    parent=json.loads((receipts/"certificate.json").read_text(encoding="utf-8-sig"))
    trace=read_trace(receipts/"trace.json.gz")
    assert trace["pin"] == PIN
    cases={case["config"]["id"]:case for case in trace["cases"]}
    rows=[]
    inherited=[]
    for run in parent["runs"]:
        case=cases[run["case"]]
        mode=case["modes"][run["mode"]]
        enabled=run["validation"]=="polar_candidate"
        if enabled:
            assert mode["receipt"]["admitted"]
            c=case["config"]; C=Weyl(c["p"],c["n"])
            x=C.read(case["input"]); y={}
            for atom, coefficient in C.read(mode["split"],False):
                add(y,atom,coefficient)
            d=difference(x,y)
            rx2=C.gram(x); ry=C.gram(y).sqrt(); rd2=C.gram(d)
            # Parent archived global split bound and normalization error.
            S=point(run["split_upper"])
            normal=point(run["input_normalization_upper"])
            eps=point(upper_sum([Decimal(run["endpoint_bridge_upper"]),
                                *(Decimal(l["mask_error"]) for l in run["layer_ledger"])]))
            assert rd2.sqrt().lo <= S.hi
            shared=dict(C.cost)
        for event in run["events"]:
            if event["structural_probability"] is not None:
                continue
            old=box(event["bounds"]["angular"]["box"])
            key={"case":run["case"],"mode":run["mode"],"domain":event["domain"],"event":event["id"],
                 "intermediate":event["intermediate"]}
            if not enabled or event["domain"]!="freq":
                inherited.append({**key,"radius_upper":str(radius(old)),"passes":radius(old)<=TARGET,
                                  "reason":"fallback or unsupported observable drift"})
                continue
            before=C.cost.copy()
            cells=[(h,int(u)) for h,u in event["cells"]]
            K,f=drift_budget(c["p"],c["n"],case["layers"],cells)
            mx=C.event_square(x,cells)
            my=C.event_square(y,cells)
            md=C.event_square(d,cells)
            mq=nonnegative(rd2-md)
            m=box(event["mass"]); r2=box(run["r2"]); r=r2.sqrt()
            # x/||x|| is the exact target input, y the unnormalized split.
            corr=mx/rx2-my
            # Evolution of the signed correction, plus the certified bridge
            # from the ideally evolved split to the stored endpoint.
            error=K*(S+normal)*(ONE+ry)+(ry+r)*eps
            signed=intersect(old,m+corr+symmetric(error))
            ep=point(min(S.hi,(md.sqrt()+K*S).hi))+normal+eps
            eq=point(min(S.hi,(mq.sqrt()+K*S).hi))+normal+eps
            projected=intersect(old,norm_box(m.sqrt(),nonnegative(r2-m).sqrt(),ep,eq))
            combined=intersect(signed,projected)
            boxes={"angular":old,"signed":signed,"projected":projected,"combined":combined}
            rows.append({**key,"f":str(f),"commutator_upper":str(K.hi),
                         "split_norm":rd2.sqrt().endpoints(),"initial_correction":corr.endpoints(),
                         "bridge_upper":str(eps.hi),"signed_error_upper":str(error.hi),
                         "projected_defect_budget_upper":str(ep.hi),"complement_defect_budget_upper":str(eq.hi),
                         "bounds":{name:{"box":z.endpoints(),"radius_upper":str(radius(z)),"passes":radius(z)<=TARGET}
                                   for name,z in boxes.items()},
                         "shared_work":shared if event["id"]=="digit-zero" else {},
                         "additional_work":dict(C.cost-before)})
    assert len(rows)==32 and len(inherited)==160
    names=("angular","signed","projected","combined")
    counts={name:sum(r["bounds"][name]["passes"] for r in rows) for name in names}
    moderate={name:sum(r["bounds"][name]["passes"] for r in rows if r["intermediate"]) for name in names}
    old_inherited=sum(r["passes"] for r in inherited)
    old_mid=sum(r["passes"] for r in inherited if r["intermediate"])
    assert counts["angular"]+old_inherited==parent["passes"]["angular"]
    assert moderate["angular"]+old_mid==parent["intermediate_passes"]["angular"]
    assert counts["combined"]>=counts["angular"]
    return {"scope":"DIRECTED_ARCHIVED_HYBRID_FREQUENCY_EVENTS","parent":PARENT_PIN,"upstream":PIN,
            "qpu_seconds":0,"new_events":len(rows),"inherited_events":len(inherited),
            "passes":counts,"intermediate_passes":moderate,
            "all_frozen_passes":{name:old_inherited+v for name,v in counts.items()},
            "all_frozen_intermediate_passes":{name:old_mid+v for name,v in moderate.items()},
            "controls":verify_geometry(),"rows":rows,"inherited":inherited}

if __name__=="__main__":
    print(json.dumps(campaign(),indent=2))
