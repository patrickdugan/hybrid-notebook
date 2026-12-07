"""Independent integer and positive-phase checks on the frozen logical QPY."""

import argparse
import cmath
from fractions import Fraction
from hashlib import sha256
import json
from math import pi
from pathlib import Path

import numpy as np
from qiskit import qpy
from qiskit.quantum_info import Statevector

HERE = Path(__file__).resolve().parent


def require(condition, label):
    if not condition:
        raise ValueError(label)


def verify(directory):
    manifest_path = HERE/"manifest.json"
    m = json.loads(manifest_path.read_bytes())
    digest = sha256(manifest_path.read_bytes()).hexdigest()
    l, h = (list(map(int, m[k])) for k in ("root_lo", "root_hi"))
    scale, Q = (int(m[k]) for k in ("scale", "quantization"))
    S = Fraction(scale)
    q = list(map(int, m["quantized_cos"]))
    independent = [(1,0),(0,1),(0,0),(0,-1),(-1,0),(0,-1),(0,0),(0,1)]
    bound = Fraction(int(m["quantization_max_error_numerator"]), scale)
    max_error = Fraction(0)
    for k, (a,b) in enumerate(independent):
        L,H = l[k]/S,h[k]/S
        if b == 1:
            require(L >= 0 and L*L <= Fraction(1,2) <= H*H, ("positive root",k))
        elif b == -1:
            require(H <= 0 and H*H <= Fraction(1,2) <= L*L, ("negative root",k))
        else:
            require(L == H == a, ("integer root",k))
        max_error = max(max_error,abs(Fraction(q[k],Q)-L),abs(Fraction(q[k],Q)-H))
    require(max_error == bound, "exact quantization envelope")
    with (directory/"logical.qpy").open("rb") as f:
        circuits=qpy.load(f)
    spec=json.loads((directory/"circuits.json").read_bytes())
    require(len(circuits)==len(spec)==15 and [c.name for c in circuits]==[row["name"] for row in spec],"registry")
    lookup=dict(zip((c.name for c in circuits),circuits,strict=True))
    tests=[]
    tau=2*pi
    W=sum(t["w"] for t in m["terms"])
    for state in m["states"]:
        key=state["id"]
        cells=[tuple(pair) for pair in state["cells"]]
        H=len(cells)
        support={x+8*y for x,y in cells}
        basis=lookup[key+"__basis"]
        base=Statevector.from_instruction(basis.remove_final_measurements(inplace=False)).data
        expected=np.zeros(128)
        expected[list(support)]=1/H
        np.testing.assert_allclose(abs(base)**2,expected,rtol=0,atol=1e-12)
        arcs=[]
        z=0
        for i,t in enumerate(m["terms"]):
            w,M,a,b=[t[k] for k in ("w","M","a","b")]
            residues=[((a*x+b*y)*(8//M))%8 for x,y in cells]
            exact_lo,exact_hi=(sum(table[r] for r in residues) for table in (l,h))
            row=state["terms"][i]
            require((exact_lo,exact_hi,scale*H)==tuple(int(row[k]) for k in ("lo","hi","den")),"independent reference")
            arcs.append((w*exact_lo,w*exact_hi))
            z+=w*sum(q[r] for r in residues)
            circuit=lookup[f"{key}__char{i}"]
            prefix=circuit.remove_final_measurements(inplace=False)
            final=prefix.data[-1]
            require(final.operation.name=="h" and prefix.find_bit(final.qubits[0]).index==6,"ancilla X readout")
            del prefix.data[-1]
            before=Statevector.from_instruction(prefix).data
            want=np.zeros(128,dtype=complex)
            for (x,y),r in zip(cells,residues,strict=True):
                j=x+8*y
                want[j]=base[j]/np.sqrt(2)
                want[j+64]=want[j]*cmath.exp(1j*tau*r/8)
            np.testing.assert_allclose(before,want,rtol=0,atol=1e-12)
            overlap=2*np.vdot(before[:64],before[64:])
            tests.append({"name":circuit.name,"positive_phase_amplitude_max_residual":float(max(abs(before-want))),
                          "ancilla_x":float(overlap.real),"ancilla_y_ideal_unmeasured":float(overlap.imag),
                          "fourier_residues_in_eighth_turns":residues})
        lower,upper=(sum(v) for v in zip(*arcs,strict=True))
        center=Fraction(z,Q*H*W)
        exact=(Fraction(lower,scale*H*W),Fraction(upper,scale*H*W))
        expect=state["exact"]
        require(exact==tuple(Fraction(int(expect[k]),int(expect["den"])) for k in ("lo","hi")),"weighted exact")
        fused=state["fused"]
        require(Fraction(int(fused["center_integer"]),int(fused["quantization_den"]))==center
                and tuple(Fraction(int(fused[k]),int(fused["den"])) for k in ("lo","hi"))==(center-bound,center+bound)
                and center-bound<=exact[0]<=exact[1]<=center+bound,"independent fused interval")
    zip_path=directory.parent/"stage-c.zip"
    import zipfile
    stage_hash=sha256(zip_path.read_bytes()).hexdigest()
    require(stage_hash=="b14a82b470ad0c6d08db9a5cee7a06baeab74296d5ed38c37feecaa6e521fccb","Stage C artifact digest")
    with zipfile.ZipFile(zip_path) as archive:
        stage=json.loads(archive.read("confirm-report.json"))
        require(sha256(archive.read("confirm.tsv")).hexdigest()==stage["checks"]["receipt_sha256"],"confirmation raw digest")
        require(sha256(archive.read("policy.json")).hexdigest()==stage["policy_sha256"],"policy digest")
    dense=stage["groups"]["dense"]["selector_speedup"]
    all_ratio=stage["groups"]["all"]["selector_median_ratio"]
    gate=dense>=1.20 and all_ratio<=1.10
    require(gate==stage["advancement_gate"],"Stage C advancement gate")
    return {"manifest_sha256":digest,"logical_qpy_sha256":sha256((directory/"logical.qpy").read_bytes()).hexdigest(),
            "basis_statevectors":3,"character_statevectors":tests,"integer_weighted_certificates":3,
            "quantization_radius_exact":str(bound),"stage_c":{"parent":"26124ef2fb7c9f1476b3cc4344e0d0e99c8df3b1",
            "hosted_run_id":47752401376,"artifact_id":16029619458,"artifact_sha256":stage_hash,
            "advancement_gate":gate,"dense_speedup":dense,"overall_median_ratio":all_ratio}}


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("logical",type=Path)
    opts=parser.parse_args()
    print(json.dumps(verify(opts.logical),indent=2))
