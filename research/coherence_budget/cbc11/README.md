# CBC11: joint routing and lifetime pattern databases

## Frozen experiment

All 41 known exact CBC07/08 controls and all 14 bounded CBC10 cases. Use identical logical representations, physical subsets, output constraints, initial feasible traces, quantized serial cost, and exact A* expansion caps. No fresh weighted search. The archived seven-site Fez calibration and hypothetical ideal coherent output receiver are retained. No hardware calls.

## Joint abstract state and exact tables

A pattern contains up to four labels. Its state is (F,P,c), with F the un-emitted label subset, P the remaining internal edge mask, and c an injective placement of introduced live labels among the available physical sites. Unlike CBC09, a completed label remains tracked until its own release. Omitted wires and operations are relaxed away. Allocate future labels on empty abstract slots for zero charge; clear an adjacent pending CZ; SWAP on a physical link; release a live label whose internal edges are complete. Fixed output requires the projected order; free output allows any eligible label. Releasing a label with external obligations earlier than in the actual circuit is permitted by the relaxation.

Build three exact integer tables: full-price routing plus CZ residual, split-price routing plus CZ residual, and split-price routing plus CZ residual plus half release cost. CZ residual is the calibrated gate charge using the sum of tracked live inverse-T2 rates, minus the globally mandatory minimum CZ charge. Full-price SWAP charges the smaller orientation cost using tracked rates. For the split tables, assign half the unrounded native error charge per tracked moved endpoint, and the duration times the sum of tracked live rates. Floor the combined split charge and take the cheaper orientation. This is a cost partition: for disjoint label patterns, the number of charged endpoints is at most two, the sum of charged inverse-T2 rates is at most the concrete live rate, and floor rounding cannot increase the sum above the concrete rounded charge. A logical CZ belongs to at most one disjoint-label pattern. Its residual is bounded by its concrete residual. The half-release table charges floor(tracked rounded release cost/2) on release of a tracked vertex, at most floor(concrete release cost/2). Across disjoint patterns exactly one pattern contains that vertex. No charge on omitted operations.

Enumerate all valid F/P layers in ascending order, live subsets in descending order, and placements within each. Allocation, CZ and release transitions then lead to previously solved layers. Close each layer under routing by reverse multi-source Dijkstra. Since SWAP costs can depend on occupied-site rates, reverse relaxation uses predecessor occupancy. Check every transition inequality, each local minimum recurrence, inverse SWAP, nonnegative integer charges, and pointwise ordering of split versus full and split versus half tables. Terminal F=P=c=0 has cost zero. Single-release and routed-triangle cases supply independent structural controls. Infinite entries indicate infeasible relaxed states. Positive SWAP charges and an acyclic lifecycle order support exact shortest path witnesses.

For every graph, greedily select up to four disjoint-label partitions with deterministic root-cost and edge-density rankers; fill uncovered labels with singleton patterns. Retain three high-root full-price individual patterns. At a concrete state project emitted labels, live positions and pending internal edges. Let J be the maximum of individual full-price and summed disjoint split-price bounds on remaining routing plus CZ residual. Let Jhalf be the maximum disjoint half-release sum. CBC10 supplies routing R, pattern CZ residual C, and candidate-next-release bounds (r_v,h_v,c_v) on remaining release cost, first-release H/RX residual and mandatory CZ residual. The strengthened bound is the mandatory gate baseline plus

    min_v [h_v + max(r_v + max(R + max(C,c_v), J),
                     floor(r_v/2) + Jhalf)].

The complementary half of the concrete release charges is at least floor(r_v/2), so this combination is valid for each concrete first output. All alternatives use max rather than adding overlapping cost partitions. The expression dominates CBC10 pointwise. Check total suffix cost, original routing and nonrouting partitions, joint routing/CZ residual partition, and joint half-release partition against every retained trace boundary. The lifetime cache keeps per-output candidate costs; joint tables retain physical placement and are queried separately.

## Results

Mean remaining normalized gap: 24.291336% to 22.922862%. Raw lower bounds improve 14/14; 0/14 close, 0/14 improve the incumbent. Maximum closure 2.764767 percentage points. 402000 expansions, 7010723 generated transitions. Joint strictly improves 4627000 of 4892712 lifetime queries; the half-release alternative improves the zero-release joint combination in 120 queries. Additive split bounds exceed the best individual full-price bound in 4201005 queries. 39 tables, 1445916 abstract states, 10778508 Bellman checks, 6017024 pointwise checks. 41/41 exact controls reproduced, 1283 signed stabilizer checks, 4313 trace-boundaries checked (five partition inequalities at each pre-action boundary). Aggregate known-optimum search expansions 28303 versus 33818 in CBC10.

| Case | Order | Sites | CBC10 gap % | CBC11 gap % |
|---|---|---|---:|---:|
| grid4x4 | free | 123,136,142,143,144 | 23.3894 | 23.0687 |
| grid4x4 | free | 136,142,143,144,145 | 14.4801 | 14.0044 |
| grid4x4 | fixed | 123,136,142,143,144 | 12.9146 | 11.9300 |
| random12_0 | free | 123,136,142,143,144,145 | 31.6508 | 29.9536 |
| random12_0 | fixed | 123,136,142,143,144,145 | 26.3916 | 24.3849 |
| random12_1 | free | 123,136,142,143,144 | 22.6052 | 21.5967 |
| random12_1 | fixed | 123,136,142,143,144,145 | 25.1575 | 22.3927 |
| random12_2 | free | 123,136,142,143,144 | 21.2814 | 20.3746 |
| random12_2 | fixed | 136,142,143,144,145 | 16.2608 | 14.6203 |
| random16_0 | fixed | 123,136,142,143,144,145,146 | 29.2633 | 28.6974 |
| random16_1 | free | 123,136,142,143,144,145 | 33.7583 | 32.7874 |
| random16_1 | fixed | 123,136,142,143,144,145 | 29.3665 | 27.2530 |
| random16_2 | free | 123,136,142,143,144,145 | 28.5699 | 27.0306 |
| random16_2 | fixed | 123,136,142,143,144,145 | 24.9894 | 22.8257 |

All 14 large cases remain bounded. Four-label patterns, partition rankers, and half-release weight are design decisions. The half-release ablation is a query-level dominance count, not a separate matched search. The model has an ideal coherent receiver and archived calibration, and its quantized serial cost is a ranking proxy. No measured fidelity, actual output transfer, wall-clock or peak classical memory claims. Equal expansion caps are not equal runtime. No QPU expenditure.

## Reproduce

Run `node verify.mjs` here to check source, shard and aggregate identities. Run `node --max-old-space-size=6144 study.mjs case 0 3 > /tmp/part.json` to recompute the first case shard, then compare with `parts/case-0-3.json`. Hosted CI independently recomputes all seven shards. No-argument study runs all cases and aggregates them. Source data are hash-verified pinned Git objects.
