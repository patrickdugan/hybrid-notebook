# IX-40a Stage C: integrated selective fusion

Stage B hosted replay passed (47750957489). This stage is a new generic supplied-grid experiment, stacked on the unchanged IX-39a source at 021708ad0c558b75bf052d55e8f759d61610ea70. No recovery-labelled fixtures or cryptographic-scale workloads are used.

The candidate builds the IX-37a native quantized observable cache from weights and query metadata, expands the adjoint of the real histogram fold (including the modulus-2 special case and the zero quarter turn), normalizes odd chart units, and uses the Stage A parity pullback. It plans shared slope indices once per chart, reuses the child buffer for four parities, and scatters straight into the final field at leaves. Fields are evaluated periodically on each binary mask, then the existing DC term and directed interval function are applied. The shell guard is checked for int64 cache construction. The additional bound is B=sum_d max_j |cache[d][j]|, with B*H+|dc|*Q <= INT64_MAX per query. Every intermediate field and query sum is bounded by this absolute coefficient bound; all certificate endpoints use the parent's arbitrary-precision arithmetic.

For every fused invocation, check the exact integer center against the parent unscreened BigInt center. Check interval containment and radius <=.005, compare direct reference endpoints against the existing independent Python unit-sum implementation through L=64, and preserve all raw logs. The arm accepts generic normalized signed scalars only. An unsupported bound would dispatch to the parent; the experiment treats any such fallback as a failed cohort check to avoid silently measuring the parent as fusion.

Three arms on confirmation: actual IX-39a frozen selector (rule 0,4000,0,50,0,0); unconditional fusion; selective fusion with the calibration-only rule. Calibration compares the first two arms. Both arms use the same outer timer, charge all preparation and teardown, retain the result until checks, and exclude input generation, reference construction, checking and printing. Three cyclic repetitions, one pinned CPU, same-process warm caches. The parent's source is copied into a generated adapter with only the main function renamed; all original kernels and policy are unchanged.

Calibration seed 403117, fresh confirmation seed 403923. Sizes up to 512, dense/rectangle/sparse geometries, full/cluster/few/multiscale directions, four weight families, horizons 1/2/4/8, and repeated normalized directions. Fit a predeclared finite threshold family of density, scan ratio, direction fraction, and horizon. Minimize sum of per-batch medians with median calibration case ratio <=1.05; ties favor fewer fused selections and lexicographic rules. The policy is written and hashed before confirmation generation and execution; no confirmation-driven adaptation. Calibration receipt and policy bytes are archived, rather than implying a pre-existing committed numeric rule. Record calibration wall time separately; no amortized advantage follows unless it is explicitly charged. Confirmation gate: >=1.20x aggregate speedup on dense cases and <=1.10 median ratio overall; report negative strata and unconditional arm. This is a single-run pilot gate, not a statistical confidence or cryptographic-scale claim.

## Run from repository root
```bash
p=paper/strategy9/ix40a_fused_adjoint_pilot/stage_c
python "$p/prepare.py"
g++ -O3 -DNDEBUG -std=c++17 "$p/pipeline.cpp" -o /tmp/ix40a-c
python "$p/gen.py" cal > /tmp/cal.txt
/tmp/ix40a-c 3 < /tmp/cal.txt > /tmp/cal.tsv
python "$p/report.py" cal /tmp/cal.tsv /tmp/policy.json /tmp/cal-report.json
sha256sum /tmp/policy.json
python "$p/gen.py" confirm > /tmp/confirm.txt
rule=$(python -c 'import json;print(*json.load(open("/tmp/policy.json"))["rule"])')
/tmp/ix40a-c 3 $rule < /tmp/confirm.txt > /tmp/confirm.tsv
python "$p/report.py" confirm /tmp/confirm.tsv /tmp/policy.json /tmp/confirm-report.json
```

Status: source implementation and hosted test specification. Native compilation, interval replay and timing are outstanding until the hosted check succeeds. No Lean theorem and no QPU expenditure.
