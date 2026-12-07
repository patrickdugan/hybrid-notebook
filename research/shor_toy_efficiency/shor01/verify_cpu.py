"""Replay frozen CPU gate and analyzer controls without a QPU."""
import json, tempfile, subprocess
from pathlib import Path
HERE=Path(__file__).resolve().parent
r=json.loads((HERE/"hosted-registry-summary.json").read_text())
assert r["hardware_ready"] and r["selected_arms"]==["generic_exact","structured_exact"]
assert r["primary_pair"]==["generic_exact","structured_exact"]
assert r["cpu_gates"]=={"arithmetic":True,"structured_qft_cut1":False,"structured_qft_cut2":False}
case=r["cases"]["N7_a2_m4"]
g,s=(case["arms"][k] for k in r["selected_arms"])
assert g["selected"]["cz"]==340 and s["selected"]["cz"]==143
assert abs(g["ideal_order_success"]-s["ideal_order_success"])<1e-12
assert r["success_bins"]==[5,6,10,11]
assert len(r["groups"])==2 and all(x["pubs"]==4 and x["shots_per_pub"]==1024 for x in r["groups"])
assert all(abs(sum(x["ideal_distribution"])-1)<1e-10 for c in r["cases"].values() for x in c["arms"].values())
assert all(x["max_distribution_error"]<1e-9 for c in r["cases"].values() for a in c["arms"].values() for x in a["compiled_trials"])
with tempfile.TemporaryDirectory() as t:
    p=Path(t)
    counts={}
    for j in (1,2):
        counts[f"j{j}_generic_exact"]={"0101":400,"0000":624}
        counts[f"j{j}_structured_exact"]={"0101":600,"0000":424}
        counts[f"j{j}_readout_0"]={"0000":1024}
        counts[f"j{j}_readout_1"]={"1111":1024}
    c=p/"counts.json";c.write_text(json.dumps(counts))
    args=["python",str(HERE/"analyze.py"),str(HERE/"hosted-registry-summary.json"),str(c),"--out",str(p/"analysis.json")]
    subprocess.run(args,check=True,capture_output=True)
    a=json.loads((p/"analysis.json").read_text())
    assert a["total_shots"]==8192 and a["differences"]["structured_exact_minus_generic_exact"]["improved"]
    counts["j1_generic_exact"]={"0101":400};c.write_text(json.dumps(counts))
    args[-1]=str(p/"invalid.json")
    assert subprocess.run(args,capture_output=True).returncode!=0 and not (p/"invalid.json").exists()
print(json.dumps({"cpu_gate_replay":True,"synthetic_analyzer_positive_control":True,"malformed_counts_rejected":True,"hardware":False}))
