"""Secondary descriptive estimates from the registered IX-42q analysis."""

import argparse
import json
import math
from pathlib import Path

from run import analyze, load


def describe(counts):
    m=load()
    result=analyze(m,counts)
    tests=result["comparisons"]
    offset=result["readout_point_estimates"]["offset"]
    gain=result["readout_point_estimates"]["gain"]
    per_circuit={}
    for s in m["circuits"]:
        name=s["name"]
        value=tests[name]["estimate"]
        per_circuit[name]={"raw":value,"ideal":tests[name]["ideal"],"raw_residual":tests[name]["residual"],
                           "affine_adjusted":(value-offset)/gain if gain>0 else None}
    plane={}
    for arm,phases in (("matched",(0,1,3,4)),("shallow",(1,3))):
        for p in phases:
            key=f"{arm}_p{p}"
            xr,yr=(per_circuit[f"{key}_{axis}"] for axis in ("X","Y"))
            x,y=xr["raw"],yr["raw"]
            u,v=xr["affine_adjusted"],yr["affine_adjusted"]
            theta=p*math.pi/4

            def phase_residual(a,b):
                angle=math.atan2(b,a)-theta
                return math.degrees(math.atan2(math.sin(angle),math.cos(angle)))

            boxes=[tests[f"{key}_{axis}"]["interval"] for axis in ("X","Y")]
            lower=math.hypot(*(0 if lo<=0<=hi else min(abs(lo),abs(hi)) for lo,hi in boxes))
            upper=math.hypot(*(max(abs(lo),abs(hi)) for lo,hi in boxes))
            plane[key]={"raw_x":x,"raw_y":y,"raw_visibility":math.hypot(x,y),
                        "raw_visibility_box":[lower,upper],"raw_phase_residual_degrees":phase_residual(x,y),
                        "adjusted_x":u,"adjusted_y":v,"adjusted_visibility":math.hypot(u,v) if gain>0 else None,
                        "adjusted_phase_residual_degrees":phase_residual(u,v) if gain>0 else None}
    historical={}
    for p,old in m["prior_x"].items():
        name=f"replay_{p}_X"
        current=per_circuit[name]
        historical[p]={"prior_raw":old,"prior_residual":old-current["ideal"],**current,
                       "current_minus_prior":current["raw"]-old,"current_intersects_ideal":tests[name]["intersects"],
                       "replay_minus_matched_X":tests[f"replay_minus_matched_{p}_X"]}
    return {"readout":{"offset":offset,"gain":gain,"z0_error_fraction":(1-tests["readout_z0"]["estimate"])/2,
                       "z1_error_fraction":(1+tests["readout_z1"]["estimate"])/2},
            "circuits":per_circuit,"bloch_plane":plane,"historical_x_replay":historical,
            "scope":"Raw visibility boxes are images of the registered simultaneous X/Y intervals. "
            "Affine adjustment is an unclipped point estimate assuming transferable readout offset and gain. "
            "It supplies no separate uncertainty interval. Historical deltas are descriptive."}


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("counts",type=Path)
    a=p.parse_args()
    print(json.dumps(describe(json.loads(a.counts.read_text())),indent=2,allow_nan=False))
