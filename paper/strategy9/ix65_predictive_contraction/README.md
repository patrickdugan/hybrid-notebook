# IX-65: Predictive contraction certificates and incremental observable arrival

Parent: [IX-64](https://github.com/patrickdugan/hybrid-notebook/tree/2ffd522664a3fbe0b2f5019944d4012ffa4eaba1/paper/strategy9/ix64_structure_selector).

## Scope

CPU-only exact rational-Pauli experiment. No quantum-device calls, physical timing, GPU/TPU timing, or newly simulated shot acquisition. IX-64's conditional statevector fallback contract is retained. Work means the inherited logical row/traffic meter, with checkpoint and journal traffic charged at unit fee. The work model is not a wall-clock measurement.

## Certified checkpoints

For a backward gate with a Pauli generator G, the commutation classes split into commuting singleton labels and disjoint anticommuting pairs {P, PG modulo phase}. A commuting label has itself as its dependency. If just one rotation coefficient is nonzero, an anticommuting pair acts as a bijection on its labels; if both are nonzero, either requested label requires both members. Thus the union of exact backward dependencies never has smaller cardinality than the current set. This proof uses the unsigned label set and the nonzero coefficient support; it does not assume numerical expectation values are nonzero.

At a layer boundary, let k be the width and R be the number of remaining gates. At least R*k further output rows, R*k further edges, and k final leaf labels are required by this particular explicit compiler. Upper widths propagate by at most a factor two per nontrivial branching gate, clipped at 4^n. These are representation-specific bounds, not circuit-complexity lower bounds.

For traffic fee f and the IX-64 charge schedule, the remaining discovery lower bound is

    C_min = R*k*(1 + 10*f) + 2*f*R.

If r and e are the already completed row and edge counts, d the total number of gates, and K the requested batch size, the execution lower bound is

    E_min = (r + R*k)*(1 + 5*f)
          + f*(e + R*k + d + 3*k + 1 + 2*K).

Stop if C_min exceeds the remaining probe cap or E_min exceeds the reserved state quote. The full lower arm scans suffix gate metadata for an additional upper bound and diagnostic forecast; lower-lite uses four logical checkpoint slots and omits that scan. Upper discovery diagnostics exclude future checkpoint overhead. The forecast arm extrapolates the mean branching ratio from completed branching layers and can reject a feasible plan. Only the lower tests certify infeasibility under the remaining metered allowance; even those tests introduce checkpoint costs that can change the parent's decision.

Admission and fallback use the unchanged IX-64 inequalities: probe cap b=min(floor(alpha*S),L-S); total work W<=S+b<=min((1+alpha)*S,L), conditional on supported arithmetic, sufficient memory, and initial state admission. Here alpha=0.25, dimension gate n>=8, and total cap 24,000,000 units.

## Predictive results

Five dimensions (6,8,10,12,15). Matched roots 0,1,2,72,73,74; fresh roots 84,85,86. Thirty nonidentity labels per fixture, same parent generator and roster. Four arms per fixture. Fresh roots are subsequent deterministic seeds, not a blinded confirmation set.

| Split | Predictor | Charged work | Probe work | State/demand batches | Parent demand missed |
|---|---|---:|---:|---:|---:|
| Matched | none | 32,463,770 | 9,461,322 | 17/13 | 0 |
| Matched | lower | 28,367,039 | 5,364,591 | 17/13 | 0 |
| Matched | lower-lite | 28,356,624 | 5,354,176 | 17/13 | 0 |
| Matched | forecast | 36,276,582 | 792,051 | 19/11 | 2 |
| Fresh | none | 22,080,112 | 4,566,286 | 8/7 | 0 |
| Fresh | lower | 18,770,509 | 1,200,729 | 9/6 | 1 |
| Fresh | lower-lite | 18,719,450 | 1,205,624 | 8/7 | 0 |
| Fresh | forecast | 18,171,557 | 315,252 | 10/5 | 2 |

Lower-lite retains every IX-64 engine decision on all 45 tested fixtures, saves 13.69% total work and 53.24% probe work across both splits. The full suffix-scanning lower arm misses one fresh parent demand decision because checkpoint overhead changes feasibility. The heuristic forecast misses two demand decisions on each split. It lowers fresh cost but raises matched cost; no robust promotion over lower-lite. Checkpoint implementation uses a running sum of branching ratios; diagnostic arrays are not charged as separate physical-memory operations.

## Incremental reveal

Separate exact classical session experiment, dimensions 6,10,12,15. The same 30 labels arrive sequentially in groups of five or ten. Only the current group is presented to the session; the final count K is known at admission. A persistent exact statevector can prepare once and read new labels later. The fresh arm discards its dependency journal after each arrival; reuse retains completed descriptors and exact intermediate values across arrivals, including descriptors purchased by incomplete probes. Per-depth maps identify a Pauli label and the frozen circuit prefix. Cached values terminate discovery. Every discovered row, journal lookup, retained descriptor, planned edge, evaluation and publication is charged according to the documented meter. Journal capacity is one million entries; there is no eviction policy.

Let S=P+K*R_read denote full-state work, P the preparation charge. The session admits a global limit L=min(24,000,000,S+floor(0.25*S)) and requires S<=L. Before each arrival, reserve Q=(state absent?P:0)+(K-done)*R_read. Probe spending comes only from slack L-paid-Q and is at most 25% of that group's state quote. For a group of k labels, demand execution must fit slack after the probe plus k*R_read; otherwise use the reserved state purchase. Demand releases only the read reserve for the published group. A final unused preparation reserve may remain if no state was built. All arrivals satisfy paid+Q<=L; the cumulative conditional fallback guarantee remains intact. Unlike the full-roster study, discovery and exact-value reuse in this journal need not preserve the width-monotonicity bound (cached subproblems can terminate).

| Split | Group | Policy | Charged work | Probe work | State/demand arrivals | Peak journal entries | Value hits |
|---|---:|---|---:|---:|---:|---:|---:|
| Matched | 5 | state | 83,154,978 | 0 | 144/0 | 0 | 0 |
| Matched | 5 | fresh | 30,642,385 | 10,613,341 | 53/91 | 207,157 | 0 |
| Matched | 5 | reuse | 30,628,745 | 10,605,171 | 53/91 | 367,407 | 28 |
| Matched | 10 | state | 83,154,978 | 0 | 72/0 | 0 | 0 |
| Matched | 10 | fresh | 30,892,847 | 10,622,312 | 29/43 | 220,882 | 0 |
| Matched | 10 | reuse | 30,892,847 | 10,622,312 | 29/43 | 365,157 | 4 |
| Fresh | 5 | state | 41,577,489 | 0 | 72/0 | 0 | 0 |
| Fresh | 5 | fresh | 21,255,588 | 6,044,061 | 26/46 | 200,654 | 0 |
| Fresh | 5 | reuse | 21,251,944 | 6,041,877 | 26/46 | 400,283 | 6 |
| Fresh | 10 | state | 41,577,489 | 0 | 36/0 | 0 | 0 |
| Fresh | 10 | fresh | 21,366,887 | 6,046,568 | 14/22 | 216,889 | 0 |
| Fresh | 10 | reuse | 21,363,967 | 6,044,818 | 14/22 | 400,590 | 4 |

The representation selector remains valuable in incremental arrival, but retaining the journal provides little incremental savings over fresh discovery on these rosters. For groups of five, the matched reduction is 13,640 work units (0.0445%) and the fresh reduction is 3,644 (0.0171%). The matched ten-label policy shows no saving. No descriptor hits occurred in the chronological arrival runs; the forced retry audit shows descriptor reuse works. Retention increases peak entries, so the fresh policy is the sensible default for this workload unless query overlap increases. Journal entries and temporary plan entries are logical counts, not measured bytes; state typed-buffer bytes and full-batch typed-byte peaks exclude process overhead and GC.

## Verification

- Predictive: 180 policy runs, 5,400 exact reference comparisons, 225 matched IX-64 control fields, 3,568 charged fallback/width checks.
- Incremental: 216 sessions, 6,480 exact observable comparisons, 972 reserve checks, 648 ledger/completion checks, 72 persistent-state controls.
- Targeted audit: 882 exact comparisons, 306 lower and 306 upper row-width checks, 84 other checks. Aborted journal retry and cached-root publication are tested independently.
- The initial audit attempted n=2 with the inherited shallow-circuit generator, which assumes at least three qubits. That invalid fixture was replaced with n=3,4,5,6; the generator itself was not changed.

Reproduce on Node 22:

```sh
p=paper/strategy9/ix65_predictive_contraction
for arm in audit matched fresh arrivals-matched arrivals-fresh; do
  node "$p/study.js" "$arm" > "/tmp/ix65-$arm.json"
  cmp "/tmp/ix65-$arm.json" "$p/$arm.json"
done
```

## Next: IX-66

Test overlap-controlled observable arrivals and a bounded journal admission/retention policy. Use duplicate subgraphs and adversarial low-overlap sequences, keeping the exact-state reserve and charging lookup, insertion, eviction and memory traffic. Before further logical tuning, collect physical CPU/accelerator timings on the best existing contraction engines and calibrate the meter. The current work provides an exact cost contract under its declared logical model, not a hardware advantage claim.
