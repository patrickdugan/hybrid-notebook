# IX-64 — Structure-aware certified batch selection

Parent: [IX-63](https://github.com/patrickdugan/hybrid-notebook/tree/6978861271058d64b583a972f8c8b3b00e48664f/paper/strategy9/ix63_demand_tensor). CPU-only deterministic logical-work replay; zero QPU seconds. This is a known-circuit, known/bounded uniform-depolarization model with a rational gate family. The six-qubit controller is a simulated hybrid estimator; the 6–15-qubit scale study is a separate classical full-batch engine-selection experiment.

## Changes

- `batch.js`: exact state preparation plus all-roster observable readout; atomic interval publication; metered backward reachability compilation, reusable compact forward descriptors, and a reserved statevector fallback. Complete compiled plans carry an exact remaining-work quote. Incomplete compilation is charged and discarded. No partial batch is published.
- `online.js`: add a whole-state or selector action to the inherited isolated controller. Candidate scores use current interval widths, the advertised noise width, work quotes, and future query incidence. The dynamic variants weight future incidence by 0, 0.25, or 1. Every classical purchase preserves the inherited simulated-shot reserve. One batch purchase attempt per run.
- `scale.js`: fixed exact-state, fixed demand compilation, and four bounded selector controls, with the same 30-term roster and 24,000,000 work-unit cap per root.
- `verify.js`: recompute aggregate summary and compare archived IX-63 controls.

## Selector contract

For a supported exact Gaussian-integer state circuit, let S be the exact charged work of state preparation, all observable reads and publication. Let L be the available work budget after any required quantum reserve. An offer is admitted only if S <= L. With probe fraction alpha, the compilation budget is

    b = min(floor(alpha*S), L-S).

The dimension gate sets b=0 below eight qubits in the gated arms. A probe costs p <= b. If the plan completes, its forward contraction and publication have an exact remaining quote R, computed from descriptor rows, edges, leaf count, layers and roster size. Choose demand contraction when R <= S and it fits the remaining budget. Otherwise discard the descriptors and spend S on the state fallback. Thus the supported full batch completes for work

    W <= p + S <= S + b <= min((1 + alpha)*S, L).

The bound uses both the fractional probe limit and the explicit admission cap S+b <= L. The guarantee is relative to the state fallback, not the hindsight minimum of both engines. It relies on the exact-state range/domain checks succeeding, deterministic cost accounting, and enough memory. It is not a claim about physical runtime, energy, hardware pricing, or arbitrary noisy circuits. Probe cost is a sunk cost; selecting by remaining work is deliberate.

Compilation charges a visit and metadata slots before discovering each row, including paid partial rows when the child-edge allocation fails. Both engines charge publication. Pauli denominators and state amplitude numerators retain the IX-63 integer guards; bounds are outward-rounded to dyadic endpoints. All scalar intervals are intersected with the existing ledger. Typed-byte peaks exclude JavaScript metadata, allocator retention, garbage collection, and other process memory. The memory figures for discarded plans and a subsequent state purchase are logical live-buffer peaks.

## Six-qubit hybrid replay

The historical/dev grid has six roots, three registered noise scenarios and three work prices. Matched roots 60–71 and fresh roots 72–83 use the same generator, noise scenario 1 and three prices. Twelve arms per fixture. Fresh roots are deterministic later seeds, not a hidden independent confirmation split. All arms use the same 18 queries, 30 nonidentity Pauli terms, shot stream and precision target. At work price 1/16 shot per logical work unit:

| Arm | Matched work (shot eq.) | Matched shots | Fresh work (shot eq.) | Fresh shots | Fresh batch buys |
|---|---|---|---|---|---|
| isolated | 49,173.1875 | 41,472 | 53,904.3125 | 46,208 | 0 |
| parent-state-1024 | 25,292.1875 | 10,752 | 25,743.125 | 11,264 | 0 |
| parent-packed-1024 | 91,271.3125 | 67,072 | 92,814.8125 | 68,608 | 0 |
| shots-only | 294,912 | 294,912 | 294,912 | 294,912 | 0 |
| state-upfront | 15,205.5 | 0 | 15,205.5 | 0 | 12 |
| state-dynamic-0 | 11,889.3125 | 3,456 | 15,160.4375 | 5,248 | 5 |
| state-dynamic-25 | 11,346.75 | 640 | 12,418.5 | 640 | 8 |
| state-dynamic-100 | 10,667.3125 | 0 | 12,628 | 0 | 9 |
| demand-upfront | 151,015.4375 | 93,184 | 155,318.1875 | 96,256 | 12 |
| select-gated-25 | 11,346.75 | 640 | 12,418.5 | 640 | 8 |
| select-probe-25 | 14,218.625 | 896 | 14,639.5625 | 1,152 | 7 |
| select-probe-50 | 16,691.875 | 896 | 17,098.375 | 1,152 | 7 |

The 0.25 future-incidence policy with the dimension gate selects the same actions as the dynamic-state 0.25 control at six qubits (no probe). It costs 12,418.5 shot equivalents on the fresh roots, versus 53,904.3125 for isolated and 25,743.125 for IX-63 state-1024. It buys eight state batches and uses 640 simulated shots. The dynamic-state 1.0 variant uses zero simulated shots for 12,628 shot equivalents. On matched roots, the 1.0 variant is the lowest-cost arm (10,667.3125); on fresh roots, the 0.25 variant is lowest (12,418.5).

At work prices 1 and 4, the state and selector offers are not affordable under the inherited reserve, so these arms reproduce the isolated controller. Forced upfront demand compilation performs poorly: the failed or oversized plans consume budget without publishing certificates. Unconditional probing at six qubits also costs more than the gated controller. These are important negative controls.

## Full-batch scaling experiment

Thirty fixtures: n=6,8,10,12,15; roots 0,1,2,72,73,74. Six arms, 30 nonidentity observables each. Unit visit and unit traffic charge; the total cap includes structural probing and publication. No quantum-shot component is used in this experiment.

| Arm | Complete / 30 | Charged work | Probe work | State / demand | Peak typed bytes |
|---|---|---|---|---|---|
| state | 30 | 83,656,794 | 0 | 30 / 0 | 524,288 |
| demand | 29 | 44,214,817 | 33,068,310 | 0 / 29 | 12,687,975 |
| select-25 | 30 | 32,494,167 | 9,491,719 | 17 / 13 | 3,246,977 |
| select-50 | 30 | 37,190,736 | 14,477,686 | 15 / 15 | 6,104,925 |
| select-gated-25 | 30 | 32,463,770 | 9,461,322 | 17 / 13 | 3,246,977 |
| select-gated-50 | 30 | 37,130,173 | 14,417,123 | 15 / 15 | 6,104,925 |

The fixed-demand arm defers one whole batch; its total includes the charged incomplete attempt. The gated 25% selector completes all 30 and spends 32,463,770 units versus 83,656,794 for the fixed-state control. The hindsight best of the *completed* fixed state/demand arms costs 27,343,020; the gated 25% selector incurs 5,120,750 additional units. The selector uses demand on 13 fixtures. It does not guarantee optimal engine selection.

### Fifteen-qubit detail

| Root | State work | Gated 25% work | Selected engine | Gated probe work | Peak typed bytes |
|---|---|---|---|---|---|
| 0 | 9,896,112 | 46,114 | demand | 28,038 | 24,336 |
| 1 | 11,468,984 | 228,139 | demand | 138,601 | 121,680 |
| 2 | 14,811,337 | 18,507,675 | state | 3,696,338 | 2,813,400 |
| 72 | 9,896,112 | 30,631 | demand | 18,637 | 16,020 |
| 73 | 11,468,984 | 316,683 | demand | 192,417 | 168,844 |
| 74 | 14,811,337 | 6,083,095 | demand | 3,697,421 | 3,246,977 |

Root 2 exposes the wide-cone failure mode: fixed demand spends 15,765,293 units and returns zero terms, since its remaining quote exceeds the cap. The selector spends 3,696,338 on the aborted probe and 14,811,337 on the complete state fallback. Root 74, despite sharing the depth family with root 2, has a tractable compact plan. Circuit structure matters beyond depth and qubit count. The 50% probe variants buy two extra demand batches across the 30 fixtures but spend more overall; the 25% fraction and dimension threshold remain empirical choices.

## Verification

- Online replay: 1,512 runs, 27,216/27,216 certified and covered queries; 122,244 trace checks, 26,038 quote checks, 32,291 enclosure checks, 84,737 query/ledger checks; 81 aggregate fields matched to IX-63.
- Targeted audit: 90 matched control fields, 810 exact packed-reference comparisons, 859 additional checks (including outward interval comparisons, reserve boundaries, and fail-closed partial publication).
- Scaling: 5,370 exact selector/reference comparisons; 5,370 floating-statevector diagnostics; 180 cost-ledger, 120 fallback-bound and 180 quote checks. Diagnostics do not enter engine decisions.
- All six receipts are deterministic JSON. Hosted Node replay is configured as an independent job so it does not extend the already-long IX-49–63 job. Actual hosted status must be checked separately.

Run from repository root with Node 22:

```sh
p=paper/strategy9/ix64_structure_selector
node "$p/online.js" audit > /tmp/ix64-audit.json
cmp /tmp/ix64-audit.json "$p/audit.json"
node "$p/online.js" > /tmp/ix64-dev.json
cmp /tmp/ix64-dev.json "$p/dev.json"
node "$p/online.js" matched > /tmp/ix64-matched.json
cmp /tmp/ix64-matched.json "$p/matched.json"
node "$p/online.js" fresh > /tmp/ix64-fresh.json
cmp /tmp/ix64-fresh.json "$p/fresh.json"
node "$p/scale.js" > /tmp/ix64-scale.json
cmp /tmp/ix64-scale.json "$p/scale.json"
node "$p/verify.js" > /tmp/ix64-summary.json
cmp /tmp/ix64-summary.json "$p/summary.json"
```

## Next experiment

IX-65 should reduce abandoned-probe overhead with bounded, predictive layer-width certificates or sequential progress checkpoints. Evaluate decision policies on additional roots at fixed probe caps, retain state fallback admission, and measure the value of reusable discovery when queries arrive in groups rather than with the whole roster known. Benchmark wall time and process memory on actual hardware before converting logical-work savings into runtime claims.
