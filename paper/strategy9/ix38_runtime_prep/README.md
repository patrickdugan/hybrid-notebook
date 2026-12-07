# IX-38: CPU runtime benchmark preparation

The preparation is stacked on IX-37 at `22ae50b9fbd24ef79a3309645472cd7bb1c3b241`. The [execution report](EXECUTION.md) and [receipts](receipts/) record the local Windows campaign and its limits. The supplied fixtures use public synthetic integer vectors and signed-shift contractions. The campaign used zero QPU seconds and zero paid inference.

## Frozen plan

plan.json fixes 28 shape strata, each with one calibration seed and two separate confirmation seeds; 84 cases total. Confirmation comprises 56 cases and six modes with five fresh processes each (1680 workers). Calibration comprises 28 cases, three fresh workers each (84 workers). Use smoke for a short validation run. The order is deterministic randomized within repetition; no excluded warmup. Shift workloads have known generator schedules, but the online policy receives only current support, selected-service measurements, and calibrated quote tables. All generation and setup are charged; fixture generation is common and precedes serving queries. No concurrent workers; no paid API. Each worker has a 25s subprocess timeout and a 512 MiB Node heap ceiling. Neither heap setting nor VmHWM is a hard RSS cap; apply a local cgroup/process supervisor if needed. Failures are archived, never silently removed.

## Implementations

kernel.js preserves the exact IX-35 arithmetic helpers extracted from source blob b2c6a1fe99c04e96edcf225a4cf169bcbdd5b849. The added plain convolution follows the same sparse/Karatsuba dispatcher, without audit counters. Forward uses Number integer convolution under the explicit bound in bound(n,M,N), then BigInt directed dot products. The base bound dominates partial sums and products; recursion accounts for doubled input bounds and up to five child-sized terms in merging; negacyclic folding doubles it. Inputs are bounded by 31 and generated from the frozen plan. Both the original instrumented forward and optimized forward are separate comparators. Eager uses a single midpoint adjoint build, lazy prepares only missing coordinates. They use uninstrumented BigInt arithmetic, preserve exact centers and uniform directed radii. The tighter directed forward interval remains the reference. test.js verifies the optimized path against the pinned audited forward, full and lazy centers, interval containment and the normalized 0.005 bound.

Modes: forward_audit, forward, eager, lazy, capped_opportunistic, capped_patient. Primary comparison: capped_opportunistic versus the optimized forward. Do not choose a winner from confirmation before reporting every arm. No amplitude-estimation or cryptographic inputs.

## Timing and calibration

Run fresh Node processes, one solve each. Worker wall timer starts before kernel/context/input construction and ends after all queries and validation of interval radii. Report process CPU user/system, process-wide VmHWM (Linux; fallback explicitly labeled), process wall including startup/imports/serialization, and actual query/build/controller work. Serialization, hashing and cross-arm validation are outside the solve timer. Each selected service/purchase is timed, with quote/credit decisions separately measured and included in total wall time. There is timer and measurement overhead; eager and lazy are fully charged, and forward has the same per-query measurement. Controller's quote uses selected observed costs only. A cached request does not run or time the counterfactual forward path. No future query support goes into the decision. Full and lazy modes are unconditional comparison arms.

Calibration uses separate input seeds, and records forward/cache service, full build, and individually measured coordinate construction times. Fixed empirical bounds are floor(min/2) for forward lower and twice the observed maximum for upper costs. Use per-dimension/family/support-count quotes, pooled only across calibration. Freeze quote JSON, source/plan hashes, and host fingerprint. The quote file is validated on confirmation. Missing quotes abstain; cached upper-bound violations or internal spending-cap violations disable further purchases. All validation failures are retained. These runtime ranges are empirical, not deterministic certificates. The actual selected-cost prefix inequality from IX-37 is conditional on valid bounds; confirmation also checks paired measured forward prefix costs and counts violations. Timing noise can invalidate the comparison. Include calibration process time and CPU time; quote construction is not assumed free. Report both raw solve costs and amortization discussion including calibration.

## Commands

From this directory:

    node test.js
    node test.js --all
    node run.js smoke /tmp/ix38-smoke
    node run.js calibrate /tmp/ix38-calibration
    node run.js confirm /tmp/ix38-confirmation /tmp/ix38-calibration/quotes.json

All output directories must be new. The driver preserves raw JSONL, the quote file, confirmation manifest, per-case medians/ranges/RSS and paired prefix cap violations. It checks midpoint digests and directed interval containment after timing. A failed worker yields a nonzero exit with raw logs; investigate, record the failure, and rerun with a new output directory rather than replacing the original. For cross-platform comparisons generate a separate calibration per host. No shell privilege, credentials, or IBM account needed.

## Verification status

The preparation originally verified 16 calibration cases, 192 queries and 960 identity and containment checks. Its first hosted smoke stopped at a driver syntax error before it started a worker. The execution branch repairs the driver and verifies 84 cases, 960 queries and 4,800 identity and containment checks with `test.js --all`. Hosted CI runs those checks, a short independent Linux smoke, and a replay of the archived Windows analysis. The confirmation timings in the execution report are from the local Windows host.
