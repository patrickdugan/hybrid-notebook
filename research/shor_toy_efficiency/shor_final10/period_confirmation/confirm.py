"""Frozen confirmation of the FINAL10 residual period signature. Offline only."""
import argparse
import hashlib
import json
import sys
import zipfile
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
P = json.loads((HERE / "protocol.json").read_text())
PARENT = HERE.parent / "period_diagnostic"
sys.path.insert(0, str(PARENT))
import scan  # pinned discovery implementation

PERIODS = scan.PERIODS
TARGET = int(np.where(PERIODS == 5)[0][0])
TOL = 1e-10
T = scan.templates()
NAMES = [x["name"] for x in P["payload"]["pubs"]]
SHOTS = {x["name"]: x["shots"] for x in P["payload"]["pubs"]}
WIRE_PUBS = P["payload"]["wirePubs"]
WIRE_ORDER = [pub["circuit"] for pub in WIRE_PUBS]
WIRE_SHOTS = {pub["id"]: pub["shots"] for pub in WIRE_PUBS}


def ck(ok, msg):
    if not ok:
        raise ValueError(msg)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def blob(path):
    data = path.read_bytes()
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def payload_check():
    ck(WIRE_ORDER == ["selected"] * 4 + NAMES[1:] and len(WIRE_SHOTS) == 6
       and set(WIRE_SHOTS.values()) == {1024}
       and sum(WIRE_SHOTS.values()) == P["payload"]["totalShots"] == sum(SHOTS.values()),
       "six-PUB amending protocol")
    d = P["discovery"]
    ck(blob(PARENT / "scan.py") == d["scanBlob"], "discovery implementation changed")
    ck(blob(HERE.parent / "hardware_execution" / "counts.json") == d["countsBlob"], "pilot counts changed")
    q = HERE.parent / "live_fez_gate" / "physical.qpy"
    z = HERE.parent / "live_fez_gate" / "shor-final10-original.zip"
    ck(sha(q) == P["payload"]["physicalQpySha256"] and sha(z) == P["payload"]["originalZipSha256"], "payload hash")
    with zipfile.ZipFile(z) as f:
        ck(f.testzip() is None, "original ZIP integrity")
        ck(set(f.namelist()) == {"receipt.json", "summary.json", "compact.qpy"}, "original ZIP roster")
        receipt = json.loads(f.read("receipt.json"))
        ck(receipt["mode"] == "single" and [x["name"] for x in receipt["registry"]] == NAMES, "original roster")
        ck(receipt["selected"]["cz"] == 372 and receipt["selected"]["depth"] == 746, "original native resources")
        ck(hashlib.sha256(f.read("compact.qpy")).hexdigest() == receipt["compactQpySha256"], "compact QPY")
    old = json.loads((HERE.parent / "hardware_execution" / "execution-summary.json").read_text())
    ck(old["job_id"] == d["job"] and old["physical_qpy_sha256"] == sha(q)
       and old["physical_path"] == P["payload"]["path"]
       and old["readout_map"]["selected"] == P["payload"]["readoutMap"], "prior execution binding")
    return {"physical_qpy_sha256": sha(q), "original_zip_sha256": sha(z),
            "shots_per_pub": SHOTS, "executed_pubs": WIRE_PUBS,
            "total_shots": sum(SHOTS.values()), "provider_calls": 0}


def conditional_inputs():
    ix = np.arange(1, 32)
    t = T[:, ix].copy()
    t /= t.sum(axis=1, keepdims=True)
    bits = ((ix[:, None] >> np.arange(5)) & 1).astype(float)
    return t, bits


def power():
    c = scan.read_counts()
    t, bits = conditional_inputs()
    b = scan.backgrounds(c[None, 1:], bits)[0]
    a, l = scan.fits(c[None, 1:], t, b[None, :])
    R = P["power"]["drawsPerCondition"]
    rows = []
    for shots in P["power"]["shots"]:
        n = round(shots * (1-c[0]/c.sum()))
        rng = np.random.default_rng(P["power"]["seedBase"] + shots)

        def sim(prob):
            out = []
            for _ in range(0, R, 128):
                cs = rng.multinomial(n, prob, size=128)
                _, ll = scan.fits(cs, t, scan.backgrounds(cs, bits))
                out.append(ll)
            return np.concatenate(out)

        null = sim(b)
        qfix = float(np.quantile(null[:, TARGET], .95, method="higher"))
        qscan = float(np.quantile(null.max(axis=1), .95, method="higher"))
        for alpha in P["power"]["mixtures"]:
            ll = sim((1-alpha)*b + alpha*t[TARGET])
            x = ll[:, TARGET]
            win = x > np.max(np.delete(ll, TARGET, axis=1), axis=1) + TOL
            rows.append(dict(shots=shots, conditional_n=int(n), alpha=alpha,
                             qfix=qfix, qscan=qscan, fix=int(np.sum(x>qfix)),
                             rank=int(win.sum()), both=int(np.sum(win & (x>qfix))),
                             scan=int(np.sum(win & (x>qscan))), draws=R))
    selected = min(x["shots"] for x in rows if x["alpha"] == .04 and x["scan"]/R >= .90)
    ck(selected == SHOTS["selected"], "planning gate does not reproduce")
    return {"schema": "shor-final10-confirmation-power-v1",
            "pilot_alpha": float(a[0,TARGET]), "pilot_lr": float(l[0,TARGET]),
            "rows": rows, "selected_shots": selected,
            "simulated_histograms": R * len(P["power"]["shots"]) * (1+len(P["power"]["mixtures"])),
            "qpu_seconds": 0}


def verify_power(actual, expected):
    for key in ("schema", "selected_shots", "simulated_histograms", "qpu_seconds"):
        ck(actual[key] == expected[key], key)
    for key in ("pilot_alpha", "pilot_lr"):
        ck(abs(actual[key]-expected[key]) <= 1e-8, key)
    ck(len(actual["rows"]) == len(expected["rows"]), "power row count")
    for got, want in zip(actual["rows"], expected["rows"], strict=True):
        for key, value in want.items():
            ck(abs(got[key]-value) <= 1e-8 if type(value) is float else got[key] == value,
               f"power row {key} {got['shots']} {got['alpha']}")


def validate_histograms(data, expected_shots):
    ck(isinstance(data, dict) and set(data) == set(expected_shots), "fresh PUB roster")
    for k, v in data.items():
        ck(isinstance(v, dict) and all(isinstance(b, str) and len(b) == 5 and set(b) <= {"0","1"}
           and type(n) is int and n >= 0 for b,n in v.items()), "count format")
        ck(sum(v.values()) == expected_shots[k], f"shot total {k}")


def combine_wire_counts(data):
    validate_histograms(data, WIRE_SHOTS)
    combined = {name: {} for name in NAMES}
    for pub in WIRE_PUBS:
        counts = combined[pub["circuit"]]
        for bits, n in data[pub["id"]].items():
            counts[bits] = counts.get(bits, 0) + n
    validate_histograms(combined, SHOTS)
    return combined


def validate_counts(data):
    validate_histograms(data, SHOTS)
    return np.array([data["selected"].get(f"{y:05b}", 0) for y in range(32)])


def validate_execution(e, count_path):
    ck(isinstance(e.get("job_id"), str) and len(e["job_id"]) > 0
       and e["job_id"] != P["discovery"]["job"], "fresh provider job required")
    ck(e.get("backend") == "ibm_fez" and e.get("status") == "DONE", "provider status")
    ck(e.get("physical_qpy_sha256") == P["payload"]["physicalQpySha256"]
       and e.get("physical_path") == P["payload"]["path"], "frozen physical payload")
    ck(e.get("pub_order") == WIRE_ORDER and e.get("executed_pubs") == WIRE_PUBS
       and e.get("shots_per_pub") == WIRE_SHOTS and e.get("total_shots") == sum(WIRE_SHOTS.values()),
       "provider shots")
    ck(e.get("provider_fingerprints_verified") is True and
       e.get("provider_parameters_equal_submitted") is True and
       e.get("counts_verified") is True, "provider verification")
    ck(e.get("counts_sha256") == sha(count_path), "counts/receipt binding")
    raw = count_path.with_name("pub-counts.json")
    ck(e.get("pub_counts_sha256") == sha(raw), "raw PUB counts/receipt binding")
    ck(combine_wire_counts(json.loads(raw.read_bytes())) == json.loads(count_path.read_bytes()),
       "pooled counts differ from the six fresh PUBs")


def test_scan(c, mode, draws, seed):
    ix = np.arange(1, 32)
    n = int(c[ix].sum())
    t, bits = conditional_inputs()
    bit = mode == "bit"
    obs = c[None, ix]
    b = scan.backgrounds(obs, bits) if bit else np.ones((1, 31))/31
    a, lr = scan.fits(obs, t, b)
    a, lr = a[0], lr[0]
    target, maximum = float(lr[TARGET]), float(lr.max())
    unique = bool(target > np.max(np.delete(lr, TARGET))+TOL)
    rng = np.random.default_rng(seed)
    fixed_hits = scan_hits = 0
    for _ in range(0, draws, 128):
        cs = rng.multinomial(n, b[0], size=128)
        bs = scan.backgrounds(cs, bits) if bit else np.broadcast_to(b, cs.shape)
        _, sim = scan.fits(cs, t, bs)
        fixed_hits += int(np.sum(sim[:,TARGET] >= target-TOL))
        scan_hits += int(np.sum(sim.max(axis=1) >= maximum-TOL))
    tail = (scan_hits+1)/(draws+1)
    order = sorted(range(len(PERIODS)), key=lambda k: (-round(float(lr[k]),10), int(PERIODS[k])))
    return {"mode":mode,"conditional_shots":n,"unique_target_winner":unique,
            "target_rank":int(1+np.sum(lr>target+TOL)),"target_alpha":float(a[TARGET]),
            "target_lr":target,"max_lr":maximum,"draws":draws,"fixed_hits":fixed_hits,"scan_hits":scan_hits,
            "fixed_tail":(fixed_hits+1)/(draws+1),"scan_tail":tail,
            "rankings":[{"period":int(PERIODS[k]),"alpha":float(a[k]),"lr":float(lr[k])} for k in order],
            "background":b[0].tolist(),"decision":bool(unique and tail<=.05)}


def analyze(data, draws=None):
    c = validate_counts(data)
    n = int(c.sum())
    m = int(c[1:].sum())
    a = int(c[[6,7,13,19,25,26]].sum())
    h = float(np.sqrt(np.log(40)/(2*n)))
    result = {"schema":"shor-final10-period-confirmation-result-v1","raw_shots":n,
              "zero_count":int(c[0]),"conditional_shots":m,"quality_passed":m>=3072,
              "original_registered_feasibility_result_unchanged":True,
              "new_recovery":{"accepted":a,"rate":a/n,"interval":[max(0,a/n-h),min(1,a/n+h)],
                  "tv_to_ideal":float(np.sum(np.abs(c/n-T[TARGET]))/2),"uniform_reference":6/32},
              "readout_controls":{"zero":data[NAMES[1]].get("00000",0)/SHOTS[NAMES[1]],
                                   "one":data[NAMES[2]].get("11111",0)/SHOTS[NAMES[2]]},
              "primary_passed":False}
    if not result["quality_passed"]:
        result["reason"]="insufficient nonzero shots";return result
    draws = draws if draws is not None else P["statistics"]["draws"]
    try:
        result["primary"] = test_scan(c,"bit",draws,P["statistics"]["seed"])
    except (ValueError, FloatingPointError) as e:
        result["quality_passed"]=False;result["reason"]="conditional model fit failed: "+str(e);return result
    result["primary_passed"] = result["primary"]["decision"]
    result["uniform_sensitivity"] = test_scan(c,"uniform",draws,P["statistics"]["seed"]+1)
    return result


def selftest():
    def make(prob):
        v = prob*SHOTS["selected"]
        a = np.floor(v).astype(int)
        a[np.argsort(-(v-a))[:SHOTS["selected"]-a.sum()]] += 1
        return {NAMES[0]:{f"{i:05b}":int(n) for i,n in enumerate(a)},
                NAMES[1]:{"00000":1024},NAMES[2]:{"11111":1024}}
    pos = make(.7/32+.3*T[TARGET])
    ck(analyze(pos,128)["primary_passed"], "strong template control")
    ck(not analyze(make(np.ones(32)/32),128)["primary_passed"], "uniform control")
    ck(not analyze(make(np.eye(1,32,0)[0]),128)["quality_passed"], "zero-only control")
    for bad in ({**pos,NAMES[0]:{"00000":4095}},
                {**pos,NAMES[0]:{"00000":4097,"00001":-1}},
                {**pos,NAMES[0]:{"0000":4096}}):
        try:validate_counts(bad)
        except ValueError:pass
        else:raise ValueError("invalid count fixture accepted")
    try:validate_execution({"job_id":P["discovery"]["job"]},HERE/"protocol.json")
    except ValueError:pass
    else:raise ValueError("pilot job accepted")
    pubs={p["id"]:{"00110":1024} for p in WIRE_PUBS if p["circuit"]=="selected"}
    pubs.update({"selected_readout_zero":{"00000":1024},"selected_readout_one":{"11111":1024}})
    ck(combine_wire_counts(pubs)=={"selected":{"00110":4096},"selected_readout_zero":{"00000":1024},
       "selected_readout_one":{"11111":1024}}, "combine only fresh selected PUBs")
    for bad in ({**pubs,"selected_1":{"00110":1023}}, {**pubs,"pilot":{"00110":1024}}):
        try:combine_wire_counts(bad)
        except ValueError:pass
        else:raise ValueError("invalid fresh wire counts accepted")
    return {"checks":10,"qpu_seconds":0}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("mode",choices=["preflight","power","selftest","analyze"])
    p.add_argument("--out",type=Path)
    p.add_argument("--verify",action="store_true")
    p.add_argument("--counts",type=Path)
    p.add_argument("--execution",type=Path)
    args=p.parse_args()
    if args.mode == "preflight": result=payload_check()
    elif args.mode == "power":
        payload_check();result=power()
        if args.verify:verify_power(result,json.loads((HERE/"power-expected.json").read_text()))
    elif args.mode == "selftest": result=selftest()
    else:
        ck(args.counts and args.execution and args.out,"counts, execution and out required")
        payload_check()
        e=json.loads(args.execution.read_text())
        validate_execution(e,args.counts)
        result=analyze(json.loads(args.counts.read_text()))
        result["job_id"]=e["job_id"]
        result["counts_sha256"]=sha(args.counts)
        result["execution_receipt_sha256"]=sha(args.execution)
    if args.out:
        args.out.write_text(json.dumps(result,indent=2,allow_nan=False)+"\n", encoding="utf-8", newline="\n")
    print(json.dumps(result,allow_nan=False))
