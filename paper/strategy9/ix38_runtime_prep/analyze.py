"""Verify and summarize the frozen IX-38 execution receipts without running workers."""

import argparse
from collections import Counter, defaultdict
import gzip
from hashlib import sha256
import json
from math import ceil
from pathlib import Path
from statistics import median


HERE = Path(__file__).resolve().parent
PLAN = json.loads((HERE / "plan.json").read_text(encoding="utf-8"))
FORWARD, PRIMARY = PLAN["primaryComparator"], PLAN["primaryMode"]
MODES = PLAN["modes"]
CAPPED = {mode for mode in MODES if mode.startswith("capped")}
LIMIT = 6 * 2**30


def verify_archive(root):
    provenance = root / "provenance.json"
    if provenance.is_file():
        for path, digest in read(provenance)["receipt_sha256"].items():
            require(sha256((root / path).read_bytes()).hexdigest() == digest, path)


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def records(directory):
    text_file = directory / "raw.jsonl"
    file = text_file.open(encoding="utf-8") if text_file.is_file() else gzip.open(
        directory / "raw.jsonl.gz", "rt", encoding="utf-8")
    with file:
        return [json.loads(line) for line in file]


def require(condition, context):
    if not condition:
        raise ValueError(context)


def verify_source(pins):
    require(set(pins) == {"kernel.js", "worker.js", "run.js", "plan.json"}, "source pin fields")
    for name, expected in pins.items():
        exact = (HERE / name).read_bytes()
        lf = exact.replace(b"\r\n", b"\n")
        candidates = (exact, lf, lf.replace(b"\n", b"\r\n"))
        require(any(sha256(candidate).hexdigest() == expected for candidate in candidates), f"source mismatch: {name}")


def verify_split(quotes, manifest, calibration, confirmation, quote_path):
    cal = {case["id"]: case for case in PLAN["cases"] if case["split"] == "calibration"}
    confirm = {case["id"]: case for case in PLAN["cases"] if case["split"] == "confirmation"}
    cal_reps, reps = PLAN["calibrationRepetitions"], PLAN["confirmationRepetitions"]
    require(quotes["calibrationCases"] == list(cal) and quotes["reps"] == cal_reps, "calibration split")
    require(manifest["caseIds"] == list(confirm) and manifest["reps"] == reps, "confirmation split")
    require(not ({c["seed"] for c in cal.values()} & {c["seed"] for c in confirm.values()}), "overlapping seeds")
    require(quotes["pins"] == manifest["pins"], "source changed between phases")
    verify_source(quotes["pins"])
    require(sha256(quote_path.read_bytes()).hexdigest() == manifest["quoteSha256"], "frozen quote file changed")
    lock = quote_path.parent.parent / "quotes.sha256"
    require(lock.read_text(encoding="utf-8-sig").strip() == manifest["quoteSha256"], "quote freeze record")
    require(quotes["host"] == manifest["host"], "host changed")
    require(Counter((x["id"], x["rep"], x["mode"]) for x in calibration) ==
            Counter((c, r, "calibrate") for c in cal for r in range(cal_reps)), "calibration worker schedule")
    require(Counter((x["id"], x["rep"], x["mode"]) for x in confirmation) ==
            Counter((c, r, m) for c in confirm for r in range(reps) for m in MODES), "confirmation worker schedule")
    require(all(x["ok"] and x["host"] == quotes["host"] for x in calibration), "failed calibration worker")
    require(all(x["host"] == manifest["host"] for x in confirmation if x["ok"]), "confirmation worker host")
    epochs, queries = defaultdict(lambda: ([], [])), defaultdict(lambda: ([], []))
    for row in calibration:
        case = cal[row["id"]]
        epoch = f'{case["d"]}:{case["family"]}'
        builds, coordinates = epochs[epoch]
        builds.append(row["buildNs"])
        for q in row["rows"]:
            f, g = queries[q["key"]]
            f.append(q["F"])
            g.append(q["G"])
            coordinates.extend(q["C"])
    lo, hi = PLAN["calibrationQuotes"]["lowerDivisor"], PLAN["calibrationQuotes"]["upperMultiplier"]
    require(quotes["epochs"] == {k: {"Bhi": hi*max(B), "Chi": hi*max(C), "buildSamples": len(B),
                                     "coordinateSamples": len(C)} for k, (B, C) in epochs.items()}, "epoch quote recompute")
    require(quotes["queries"] == {k: {"Flo": min(F)//lo, "Fhi": hi*max(F), "Ghi": hi*max(G),
                                      "samples": len(F)} for k, (F, G) in queries.items()}, "query quote recompute")
    for key, actual in {
        "calibrationProcessWallNs": sum(r["processWallNs"] for r in calibration),
        "calibrationCpuUs": sum(r["cpuUserUs"]+r["cpuSystemUs"] for r in calibration),
    }.items():
        require(quotes[key] == manifest[key] == actual, key)
    return confirm


def timing(row):
    return {
        "solve_wall_ns": row["wallNs"],
        "cpu_us": row["cpuUserUs"]+row["cpuSystemUs"],
        "peak_rss_kib": row["peakRssKiB"],
        "process_wall_ns": row["processWallNs"],
        "node_bootstrap_ns": row["bootstrapNs"],
        "node_startup_to_solve_ns": row["startupToSolveNs"],
        "process_outside_solve_ns": row["processWallNs"]-row["wallNs"],
        "setup_ns": row["setupNs"],
        "controller_ns": row["controllerNs"],
        "build_ns": row["buildNs"],
    }


def medians(rows):
    metrics = [timing(r) for r in rows]
    return {k: median(r[k] for r in metrics) for k in metrics[0]} if metrics else {}


def pair_checks(rows, cases, quotes):
    groups = defaultdict(dict)
    for r in rows:
        if r["ok"]:
            groups[r["id"], r["rep"]][r["mode"]] = r
    sl = PLAN["slack"]
    q, p = sl["q"], sl["p"]
    checks, cap_checks = 0, 0
    empirical, internal, paired, comparator = [], [], [], []
    actions, missing_quotes = defaultdict(Counter), Counter()
    for (case_id, rep), group in groups.items():
        case = cases[case_id]
        f = group.get(FORWARD)
        epoch = quotes["epochs"][f'{case["d"]}:{case["family"]}']
        for mode, row in group.items():
            require(len(row["rows"]) == len(row["values"]) == case["queries"], (case_id, rep, mode, "stream length"))
            spent = row["buildNs"] if mode == "eager" else 0
            lower = 0
            disabled = False
            quote_count, internal_count = 0, 0
            for i, (step, value) in enumerate(zip(row["rows"], row["values"], strict=True)):
                v, rad, den = map(int, value)
                key = {"id": case_id, "rep": rep, "mode": mode, "prefix": i+1}
                require(den > 0 and 0 <= 200*rad <= den, (key, "radius"))
                if f:
                    fv, fr, fd = map(int, f["values"][i])
                    require(v == fv and den == fd and rad >= fr and row["digest"] == f["digest"],
                            (key, "directed interval containment"))
                    if mode == "forward_audit":
                        require(rad == fr, (key, "optimized exact directed radius"))
                    checks += 1
                quote = quotes["queries"].get(step["key"])
                spent += step["serviceNs"]+step["purchaseNs"]
                require(spent == step["spentNs"] and step["wallPrefixNs"] <= row["wallNs"], (key, "receipt timing"))
                if mode in CAPPED:
                    actions[mode][step["arm"]] += 1
                    if step["purchaseNs"]:
                        actions[mode][f'{step["arm"]}_purchase_queries'] += 1
                    if quote is None:
                        missing_quotes[mode] += 1
                    found = []
                    service, purchase = step["serviceNs"], step["purchaseNs"]
                    if step["arm"] == FORWARD:
                        lower += service
                        if quote and service < quote["Flo"]:
                            found.append("forward_below_lower")
                        if quote and service > quote["Fhi"]:
                            found.append("forward_above_upper")
                    else:
                        require(quote and not disabled and quote["Ghi"] <= quote["Flo"], (key, "invalid policy selection"))
                        require(q*(spent-service-purchase+step["plannedPurchaseNs"]+quote["Ghi"])
                                <= (q+p)*(lower+quote["Flo"]), (key, "modeled spending admission"))
                        lower += quote["Flo"]
                        if purchase > step["plannedPurchaseNs"]:
                            found.append("purchase_above_upper")
                        if service > quote["Ghi"]:
                            found.append("cache_service_above_upper")
                        disabled = bool(found)
                    if found:
                        quote_count += 1
                        empirical.append({**key, "reasons": found, "service_ns": service,
                                          "purchase_ns": purchase, "planned_purchase_ns": step["plannedPurchaseNs"],
                                          "quote": quote})
                    cap = q*spent > (q+p)*lower
                    disabled = disabled or cap
                    require(found == step["violations"] and cap == step["capViolation"]
                            and disabled == step["disabled"] and lower == step["forwardLowerNs"],
                            (key, "controller quote or cap tally"))
                    if cap:
                        internal_count += 1
                        internal.append({**key, "spent_ns": spent, "mixed_lower_ns": lower})
                    if f:
                        cap_checks += 1
                        paired_spent = f["rows"][i]["spentNs"]
                        if q*spent > (q+p)*paired_spent:
                            paired.append({**key, "spent_ns": spent, "independent_forward_ns": paired_spent})
                elif quote:
                    # Separate diagnostics on unconditional baselines. Their
                    # observations never went into the online controller.
                    reasons = []
                    if mode == FORWARD:
                        if step["serviceNs"] < quote["Flo"]:
                            reasons.append("forward_below_lower")
                        if step["serviceNs"] > quote["Fhi"]:
                            reasons.append("forward_above_upper")
                    if mode in ("eager", "lazy") and step["serviceNs"] > quote["Ghi"]:
                        reasons.append("cache_service_above_upper")
                    if mode == "eager" and i == 0 and row["buildNs"] > epoch["Bhi"]:
                        reasons.append("eager_build_above_upper")
                    if reasons:
                        comparator.append({**key, "reasons": reasons, "service_ns": step["serviceNs"],
                                           "build_ns": row["buildNs"], "quote": quote, "epoch_quote": epoch})
            require(quote_count == row["quoteViolations"] and internal_count == row["empiricalCapViolations"],
                    (case_id, rep, mode, "worker violation totals"))
    return {"interval_checks": checks, "paired_cap_checks": cap_checks,
            "observed_actions": dict(actions), "missing_quotes": dict(missing_quotes),
            "quote_violations": empirical, "internal_cap_violations": internal,
            "paired_cap_violations": paired, "unconditional_comparator_quote_violations": comparator}


def prefix_details(rows, cases):
    """Compute wall and selected-work prefixes including any eager/cached purchase."""
    result = {}
    for case_id, case in cases.items():
        by_mode = {m: [x for x in rows if x["ok"] and x["id"] == case_id and x["mode"] == m] for m in MODES}
        if any(len(workers) != PLAN["confirmationRepetitions"] for workers in by_mode.values()):
            continue
        bins = {}
        for i in range(case["queries"]):
            bins[i+1] = {mode: {
                "wall_ns": median(x["rows"][i]["wallPrefixNs"] for x in workers),
                "selected_work_ns": median(x["rows"][i]["spentNs"] for x in workers),
            } for mode, workers in by_mode.items()}
        shift = {}
        if case["pattern"] == "shift":
            for i in (4, 8):
                if i < case["queries"]:
                    shift[i+1] = {mode: {"wall_step_ns": median(x["rows"][i]["wallPrefixNs"]-
                                        x["rows"][i-1]["wallPrefixNs"] for x in workers),
                                        "query_key": workers[0]["rows"][i]["key"],
                                        "actions": dict(Counter(x["rows"][i]["arm"] for x in workers))}
                                  for mode, workers in by_mode.items()}
        result[case_id] = {"prefixes": bins, "first_queries_after_support_change": shift}
    return result


def amortize(spend, savings):
    if not savings:
        return {"upfront_cost": spend, "observational_mean_saving_per_epoch": None,
                "projected_epochs_to_recover": None}
    mean = sum(savings)/len(savings)
    return {"upfront_cost": spend, "observational_mean_saving_per_epoch": mean,
            "projected_epochs_to_recover": ceil(spend/mean) if mean > 0 else None,
            "positive_cases": sum(x > 0 for x in savings), "sampled_cases": len(savings)}


def analyze(root):
    verify_archive(root)
    quote_path = root / "calibration" / "quotes.json"
    quotes, manifest = read(quote_path), read(root / "confirmation/manifest.json")
    calibration, confirmation = records(root / "calibration"), records(root / "confirmation")
    cases = verify_split(quotes, manifest, calibration, confirmation, quote_path)
    checks = pair_checks(confirmation, cases, quotes)
    saved = read(root / "confirmation/summary.json")
    require(saved["checks"] == checks["interval_checks"]
            and saved["pairedCapChecks"] == checks["paired_cap_checks"]
            and saved["pairedCapViolations"] == len(checks["paired_cap_violations"]), "driver summary")
    prefixes = prefix_details(confirmation, cases)
    completed = [r for r in confirmation if r["ok"]]
    failures = [r for r in confirmation if not r["ok"]]
    require(saved["completed"] == len(completed) and saved["failures"] == failures, "worker disposition")
    by_case = {c: {mode: medians([r for r in completed if r["id"] == c and r["mode"] == mode])
                   for mode in MODES} for c in cases}
    completion_counts = Counter((r["id"], r["mode"]) for r in completed)
    by_mode, loss = {}, {}
    for mode in MODES:
        workers = [r for r in completed if r["mode"] == mode]
        paired = [(c, r) for c, r in by_case.items() if
                  completion_counts[c, mode] == completion_counts[c, FORWARD] == PLAN["confirmationRepetitions"]]
        ratios = {c: r[mode]["solve_wall_ns"]/r[FORWARD]["solve_wall_ns"] for c, r in paired}
        require(saved["byMode"][mode]["wins"] == sum(x < 1 for x in ratios.values()), (mode, "case wins"))
        loss[mode] = [{"case": c, "solve_wall_ratio": v} for c, v in ratios.items() if v > 1]
        by_mode[mode] = {
            "successes": len(workers), "pooled_medians": medians(workers),
            "peak_rss_kib_max": max((r["peakRssKiB"] for r in workers), default=None),
            "zero_worker_cpu_readings": sum(r["cpuUserUs"]+r["cpuSystemUs"] == 0 for r in workers),
            "median_of_paired_case_solve_wall_ratios": median(ratios.values()) if ratios else None,
            "sum_of_case_medians_solve_wall_ratio": (
                sum(r[mode]["solve_wall_ns"] for _, r in paired) /
                sum(r[FORWARD]["solve_wall_ns"] for _, r in paired)) if paired else None,
            "solve_wall_wins": sum(x < 1 for x in ratios.values()), "solve_wall_losses": len(loss[mode]),
        }
    primary_cases = [r for c, r in by_case.items() if c in prefixes]
    supervisor = {k: read(root / f"{k}-supervisor.json") for k in ("test", "smoke", "calibrate", "confirm")}
    for phase, n in (("test", 1), ("smoke", 8), ("calibrate", len(calibration)+1), ("confirm", len(confirmation)+1)):
        a = supervisor[phase]
        require(a["job_commit_limit_bytes"] == LIMIT and a["kernel_confirmed_limit_flags"] & 0x200
                and a["total_processes"] == n and not a["active_processes_after_root_exit"],
                (phase, "external process-tree supervisor"))
    spending = {
        "worker_solve_wall_ns": amortize(sum(r["wallNs"] for r in calibration),
                                        [r[FORWARD]["solve_wall_ns"]-r[PRIMARY]["solve_wall_ns"] for r in primary_cases]),
        "isolated_process_wall_ns": amortize(quotes["calibrationProcessWallNs"],
                                        [r[FORWARD]["process_wall_ns"]-r[PRIMARY]["process_wall_ns"] for r in primary_cases]),
        "worker_cpu_us": amortize(quotes["calibrationCpuUs"],
                                [r[FORWARD]["cpu_us"]-r[PRIMARY]["cpu_us"] for r in primary_cases]),
        "full_calibration_phase_wall_ns": supervisor["calibrate"]["supervised_phase_wall_ns"],
        "full_calibration_phase_cpu_us": supervisor["calibrate"]["job_user_cpu_us"]+supervisor["calibrate"]["job_system_cpu_us"],
    }
    first = {mode: {k: median(r["prefixes"][1][mode][k] for r in prefixes.values())
                    for k in ("wall_ns", "selected_work_ns")} for mode in MODES} if prefixes else {}
    return {
        "qpu_seconds": 0, "paid_inference": 0, "host": manifest["host"],
        "quote_sha256": manifest["quoteSha256"],
        "calibration_workers": len(calibration), "confirmation_successes": len(completed),
        "timeouts": sum("ETIMEDOUT" in r.get("error", "") for r in failures),
        "failures": failures, "supervisor": supervisor, "calibration_amortization": spending,
        "mode_medians": by_mode, "one_query_case_medians": first, "per_case_medians": by_case,
        "losing_cases": loss, "prefixes_by_case": prefixes, "validation": checks,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt_directory", type=Path)
    args = parser.parse_args()
    print(json.dumps(analyze(args.receipt_directory), indent=2))
