# CBC10: lifetime-aware residual gate patterns

## Frozen experiment

All 41 previously certified CBC07/08 controls and 14 CBC09 bounded cases. Same incumbent traces, physical subsets, logical representations, output constraints, calibrated integer serial proxy, 1.684 us hypothetical transfer delay, and expansion caps. No new incumbent search or QPU access.

## Cost partition and admissibility

For each physical occupancy k, enumerate occupied site masks and legal gate placements to obtain minimum quantized H/RX and CZ costs. Subtract the original mandatory participant-only H(1) and CZ(2) charges, leaving nonnegative, monotone spectator residuals.

A four-label pending-edge/live-label abstract DP charges only residual CZ costs, with free introduction, arbitrary abstract adjacency, and deletion of labels with no pending edges. It omits routing and emission restrictions. Increasing pending masks and descending live submasks yield an acyclic exact table. Check each Bellman inequality and recurrence witness. The triangle residual and zero-residual path are controls. Three deterministic edge-disjoint pattern partition rankers combine residuals without charging any concrete CZ more than once. Overlapping vertices are allowed because charged edges are disjoint.

For emitted set E, currently live L, and candidate next output v, the immediate release must include L union {v} union the boundary of E+v. Track the extra live labels into subsequent releases until emitted or absorbed by the boundary. Minimize over output choices respecting width and fixed order. Free output uses four releases including the first, followed by the original release relaxation; fixed order propagates to completion. Memoize by emitted and extra-live sets. Before v's release its outstanding incident CZs and necessary preparation H gates must execute with the currently live wires and their missing operands present. Charge the corresponding residuals; v's remaining RX corrections occur after its incident edges, at the required coexistence count. Take max of first-release CZ residuals and disjoint-pattern CZ residuals, then add H/RX residuals and the release relaxation. Minimize the joint charge over v. Add the base mandatory gate charges and the separate CBC09 routing bound.

The lifetime query cache is keyed by emitted/live labels, logical completed edges and per-live-label correction status, independent of physical assignment. All returned bounds are checked against actual feasible trace suffixes, including separate routing and nonrouting partitions. Integer costs remain ranking proxies, not physical fidelity estimates.

## Results

Mean normalized remaining gap (upper minus lower divided by upper): 25.093056% to 24.291336%. Raw lower bounds improve 14/14; upper bounds improve 0/14; newly closed 0/14. Maximum gap closure 1.679543 percentage points. 402000 expanded labels, 7085575 generated transitions. 4868789 lifetime queries, 68365 distinct evaluations, 4800396 cache hits; strict lifetime improvements 4868543. 5401 residual table states, 13938 Bellman checks; 41/41 exact controls, 1283 signed stabilizer checks, 4313 trace-bound checks.

| Case | Order | Sites | CBC09 gap % | CBC10 gap % |
|---|---|---:|---:|---:|
| grid4x4 | free | 123,136,142,143,144 | 24.7335 | 23.3894 |
| grid4x4 | free | 136,142,143,144,145 | 15.9421 | 14.4801 |
| grid4x4 | fixed | 123,136,142,143,144 | 14.0141 | 12.9146 |
| random12_0 | free | 123,136,142,143,144,145 | 32.1521 | 31.6508 |
| random12_0 | fixed | 123,136,142,143,144,145 | 26.9187 | 26.3916 |
| random12_1 | free | 123,136,142,143,144 | 23.5691 | 22.6052 |
| random12_1 | fixed | 123,136,142,143,144,145 | 26.1393 | 25.1575 |
| random12_2 | free | 123,136,142,143,144 | 22.1223 | 21.2814 |
| random12_2 | fixed | 136,142,143,144,145 | 17.9403 | 16.2608 |
| random16_0 | fixed | 123,136,142,143,144,145,146 | 29.4308 | 29.2633 |
| random16_1 | free | 123,136,142,143,144,145 | 34.1387 | 33.7583 |
| random16_1 | fixed | 123,136,142,143,144,145 | 29.7868 | 29.3665 |
| random16_2 | free | 123,136,142,143,144,145 | 29.0274 | 28.5699 |
| random16_2 | fixed | 123,136,142,143,144,145 | 25.3875 | 24.9894 |

All 14 large cases remain bounded. Costs of incumbent circuits are unchanged. Equal expansions do not imply equal wall-clock work; CPU time and peak memory were not measured. Small patterns, three rankers and lookahead depth are design choices. Ideal coherent transfer and archived calibration remain assumptions. The initial monolithic execution exceeded the interactive execution limit; all results were subsequently generated in the seven indexed batches recorded in manifest.json.

## Reproduce

Run `node verify.mjs` in this directory to verify hashes and aggregate the saved parts. Recompute a shard with `node --max-old-space-size=6144 study.mjs case 0 3 > /tmp/part.json` and compare with `parts/case-0-3.json`. The hosted workflow independently recomputes all seven shards. The no-argument study also runs all cases in sequence. Source JSON objects are Git-hash pinned. QPU expenditure: zero.
