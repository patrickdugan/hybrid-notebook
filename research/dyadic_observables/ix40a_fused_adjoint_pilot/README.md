# IX-40a: Generic exact-integer fused Radon adjoint pilot

Stacked on IX-39a at 021708ad0c558b75bf052d55e8f759d61610ea70 (PR #130). Stage A only. The standalone JavaScript prototype was executed in the connector's V8 runtime before source and deterministic receipt were committed. No QPU or paid compute.

## Identity

For a primitive dyadic direction d=(a,b) modulo M, a supplied integer coefficient array c_d[r], a binary query grid P and sign s, consider the generic linear functional

    z(P) = s * sum_{(x,y) in P} sum_d c_d[(a*x+b*y) mod M_d].

The independent histogram reference accumulates raw counts by direction then uses BigInt dot products. A second reference sums coefficients at every point directly. Odd-unit normalization chooses a chart and converts each direction into (u, u*t) or (u*t,u), combining repeated slopes by adding c_d[u*r mod M].

For a chart at size N=2H, write x=2X+e, y=2Y+f, where e,f are parity bits. With v=t mod H, the chart's child coefficients are

    C_child[v,r] = sum_{t mod H = v} C_parent[t,(2*r+e+t*f) mod N].

This follows by substitution into x+t*y modulo N. Induction on log2(N) shows that the recursively constructed spatial field equals the original chart functional at each cell. At N<=4 the field is evaluated by direct summation. Separate modulus fields are evaluated periodically at query cells. The chart coordinate swap is reversed at lookup. This is an exact algebraic identity, with no Lean formalization claimed.

The integer guard B=sum_d max_r |c_d[r]| and H=max(1, max query mass) requires B*H<=2^53-1 using BigInt. Every normalization, recursion, cell and query accumulation has magnitude at most B or B*H, so the prototype's Float64Array and Number additions are exact integers. Invalid signs, nonprimitive directions, duplicate cells and unsafe arithmetic are rejected.

## Finite pilot

51 generic batches, 186 queries, 3,904 single-cell reference comparisons, three malformed/overflow rejection tests. Each query matches both independent references. Seeds, cohorts and operation receipts are in pilot.mjs and receipt.json. No archived cryptographic recovery fixtures, root approximations or directed intervals are evaluated in this stage.

The counted work is normalization additions + parity pullback additions + leaf additions + spatial scatter assignments + query field additions. The comparator is the number of direct point-direction additions. This deliberately simple proxy excludes address arithmetic, allocation initialization, parsing, cache behavior, guards and reference construction; it is not measured wall time and is not the optimized IX-39a pipeline comparison. The cases and cohorts are a development pilot, not a registered held-out benchmark.

| Cohort | Direct point additions | Fused work proxy | Cases where fused proxy wins |
|---|---:|---:|---:|
| Full | 4858418 | 1027084 | 6/13 |
| Few | 348777 | 610182 | 2/13 |
| Cluster | 119586 | 120906 | 5/12 |
| Mixed | 1804336 | 653450 | 7/12 |
| Edge | 8 | 166 | 0/1 |

Largest full chart, L=128, two dense queries: 3135671 vs 565102. Largest few-direction case: 146979 vs 314390. Both results include duplicated canceling directions. Sparse queries and small charts are explicit unfavorable controls. No native speed or memory claim follows.

## Native continuation and advancement gate

1. Use the IX-37a quantized observable cache only as a source of signed coefficients. Expand the real-fold adjoint into raw residues; preserve M=2, zero quarter-turn and sign cases. Construct the Context using query metadata and conservative histogram coordinate caps, and independently check actual cache and field accumulation bounds with cpp_int before casting. Preserve the existing directed error term, denominator, DC offset and probability clipping where applicable. Compare integer centers as well as intervals.
2. Implement per-modulus native transpose, with a direct pointwise fused baseline, parent IX-39a frozen selector and a materialized forward projection+cache baseline. A streaming pullback can be compared separately to the cached full-field arm. Charge normalization, guard, coefficient construction, planning, field allocation/zeroing, per-query application, cert and teardown. Keep oracle/input generation outside the supplied-grid timing boundary, as in IX-39a.
3. Freeze geometry-only choice and any recursion-depth rule using separate calibration data before new confirmation. Replay the parent's independent generic finite reference where available. Report complete paired times and operation counts, medians, peak RSS with clear scope, excluded setup, and calibration amortization; use rotated repeated arms on one pinned CPU. Require all checks and radius <= .005. Provisional advancement target: at least 1.20x aggregate wall acceleration vs the executable frozen parent selector on a fresh dense synthetic stratum and no more than 10% median overall regression, with every negative cohort reported. These thresholds are proposed by this pilot, not inherited or yet registered.
4. Keep native evidence, proof status and security interpretation separate. No cryptographic-scale conclusion from these finite synthetic tests.

## Reproduce

    node paper/strategy9/ix40a_fused_adjoint_pilot/pilot.mjs > /tmp/ix40a.json
    diff -u paper/strategy9/ix40a_fused_adjoint_pilot/receipt.json /tmp/ix40a.json

The prototype is standalone and dependency-free. Native implementation, directed interval replay and formal verification remain outstanding.
