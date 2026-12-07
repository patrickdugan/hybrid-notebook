"""Read-only descriptive diagnostics for the one registered Fez job."""

import argparse
import json
from math import cos, pi
from pathlib import Path
from statistics import mean

from run import analyze, load


def diagnostics(counts, transpilation):
    m=load()
    report=analyze(m,counts)
    details={c["name"]:c for c in transpilation["circuit_details"]}
    quantum=[]
    basis=[]
    difference=[]
    weighted=[]
    for s in m["states"]:
        name=s["id"]
        row=report["states"][name]
        measured=counts[name+"__basis"]
        n=sum(measured.values())
        support={x+8*y for x,y in s["cells"]}
        observed={int(k,2):v for k,v in measured.items()}
        ideal_weight=1/len(support)
        outside=sum(v for k,v in observed.items() if k not in support)
        tv=sum(abs(observed.get(i,0)/n-(ideal_weight if i in support else 0)) for i in range(64))/2
        basis.append({"state":name,"out_of_ideal_support_shots":outside,"basis_shots":n,
                      "basis_support_tv_from_ideal":tv,**row["basis"]})
        weighted.append({"state":name,**row["weighted_hadamard"]})
        difference.append({"state":name,**row["basis_minus_hadamard"]})
        for i,(reference,t) in enumerate(zip(row["characters"],m["terms"],strict=True)):
            circuit=f"{name}__char{i}"
            observed_basis_mean=sum(v*cos(2*pi*((t["a"]*(k%8)+t["b"]*(k//8))%t["M"])/t["M"])
                                    for k,v in observed.items())/n
            quantum.append({"name":circuit,"state":name,"term":i,"modulus":t["M"],
                            "native_cz_count":details[circuit]["native_gate_counts"].get("cz",0),
                            "cz_links":details[circuit]["cz_links"],
                            "real_character_mean_on_observed_basis":observed_basis_mean,
                            "hadamard_minus_character_mean_on_observed_basis":reference["value"]-observed_basis_mean,
                            **reference})
    summary={}
    for name, group in (("basis",basis),("character",quantum),("weighted_hadamard",weighted)):
        summary[name]={"comparisons":len(group),"ideal_intersections":sum(r["ideal_intersects"] for r in group),
                       "mean_absolute_hardware_residual":mean(abs(r["residual_to_midpoint"]) for r in group),
                       "largest_absolute_hardware_residual":max(abs(r["residual_to_midpoint"]) for r in group)}
    summary["basis_minus_hadamard"]={"comparisons":len(difference),
        "zero_in_interval":sum(r["zero_in_interval"] for r in difference),
        "mean_absolute_difference":mean(abs(r["value"]) for r in difference)}
    return {"registered_test_summary":summary,"basis":basis,"characters":quantum,
            "weighted_hadamard":weighted,"basis_minus_hadamard":difference,
            "basis_proxy_scope":"Descriptive only. Uses exact cosine values on the observed basis samples. "
            "Preparation, basis readout, ancilla readout and controlled-gate error are confounded."}


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt_directory",type=Path)
    args=parser.parse_args()
    directory=args.receipt_directory
    counts=json.loads((directory/"counts.json").read_bytes())
    transpilation=json.loads((directory/"frozen/transpilation.json").read_bytes())
    print(json.dumps(diagnostics(counts,transpilation),indent=2,allow_nan=False))
