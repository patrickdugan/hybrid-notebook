# IX-61: Persistent exact prefix dependency DAG

Parent IX-60 at bd2168be7c86fbb4564b06635b2060835d45f1da. No device calls. CPU/JavaScript logical-operation experiment on the existing six-qubit observable workload.

## State and invariant

Each prefix node stores its immutable signed recurrence edges, partial integer sum, completed-edge bit mask, and completion flag. Keys are (prefix depth, Pauli), scoped to frozen circuit and initial state. The exact numerator is released only after all nonzero children have been consumed once. The shared DAG has one node per reached key, while private tables isolate observable owners. Each requested root also has a persisted DFS agenda (stack of outstanding keys); a later purchase resumes directly from that stack. A different owner can resume the same root agenda. Different roots may have overlapping agendas, but all refer to the same node values and progress; a completed shared child is consumed using its exact cached value. Every edge descends in depth, so there is no cycle. Parent edge updates are atomic logical transitions. Completed roots bypass traversal, paying for any retained agenda cleanup. If another root completes an abandoned agenda target that is never requested again, the agenda stays resident and is counted in memory. The implementation has no eviction: capacity exhaustion defers unresolved work and leaves the quantum fallback available.

The IX-60 bounded prefix meter is retained. On interruption the complete root coefficient returns to the outer residual frontier, while exact completed edges and unfinished DAG state persist. The inherited residual L1 bound and interval intersection are unchanged. Freeze circuit records; reject stale quote tickets using a graph mutation version. A known-root hit-aware quote is not used by DAG arms: cleanup and lookup costs differ from the IX-60 scalar cache.

Charge a gate visit once per node expansion; charge map lookup, node insertion, each agenda lookup/create/delete/push/pop, stack peek, child choice/read, edge accumulation, completion transition, and fanout metadata operation. Fanout registers two prepaid metadata slots per expansion and selects the outstanding child with greater known incoming-edge demand, ties in recurrence order. This is a local dependency-fanout heuristic, not a global query utility optimizer; demand counts retain completed edges. Track aggregate peaks of nodes, retained edges, live agenda frames/jobs and demand keys (edge and demand counts at most twice node count; frames at most depth times jobs). Logical charges do not price bytes, sorting, BigInt arithmetic, JS allocation, group-table creation, or physical time. Leaf arithmetic follows the parent convention, with its edge scheduling charged. A bounded purchase is capped by its own meter regardless of how much work remains; the conservative per-root envelope is used only to clip the hard allowance, and may underbudget a purchase that is subsequently interrupted safely. Graph operation fee equals cache operation fee. Free-graph arms are optimistic ablations.

## Test design

13 arms at classical work prices 1/16, 1 and 4 shot equivalents. Six historical roots (three noise scenarios), 18 IX-60 matched roots (known 8% depolarization), and 12 newly generated roots 36–47 (same known noise). New roots are deterministic continuations of the existing generator and not hidden confirmation data. Same IX-60 query order, precision target, reserved controller and shot streams. Full graph capacity 1,000,000 nodes per table; 512-node stress arm; multipliers 16/64/256; fanout and private ablations. All choices experimental. No physical calibration or Lean proof.

## Matched results

| Work price | Arm | Total cost (shots) | Shots | Gate visits | Graph ops | Agenda resumes | Cross-owner agenda resumes | Peak nodes | Peak frames | Certified |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1/16 | isolated | 82523.6875 | 69760 | 155525 | 0 | 0 | 0 | 0 | 0 | 324/324 |
| 1/16 | bounded-16 | 145883.375 | 128512 | 110237 | 0 | 0 | 0 | 9150 | 0 | 324/324 |
| 1/16 | bounded-64 | 133926.6875 | 117504 | 102576 | 0 | 0 | 0 | 9955 | 0 | 324/324 |
| 1/16 | hit-64 | 131889.1875 | 115456 | 102212 | 0 | 0 | 0 | 9955 | 0 | 324/324 |
| 1/16 | hit-16-free | 79465.1875 | 68608 | 144147 | 0 | 0 | 0 | 15218 | 0 | 324/324 |
| 1/16 | dag-16 | 300546.6875 | 273408 | 58312 | 239310 | 712 | 9 | 1641 | 295 | 324/324 |
| 1/16 | dag-64 | 291187.125 | 261120 | 54252 | 286341 | 390 | 5 | 1846 | 258 | 324/324 |
| 1/16 | dag-256 | 292959.75 | 267136 | 36793 | 262056 | 14 | 3 | 1695 | 224 | 324/324 |
| 1/16 | dag-private-64 | 296315.75 | 266240 | 54017 | 286809 | 388 | 0 | 1736 | 262 | 324/324 |
| 1/16 | dag-fanout-64 | 305712.9375 | 275456 | 51358 | 305691 | 373 | 4 | 1657 | 273 | 324/324 |
| 1/16 | dag-64-512 | 379464.125 | 365568 | 38323 | 115539 | 820 | 66 | 512 | 337 | 324/324 |
| 1/16 | dag-16-free | 79151.1875 | 68608 | 141251 | 1212950 | 1005 | 146 | 15323 | 269 | 324/324 |
| 1/16 | dag-fanout-16-free | 79151.1875 | 68608 | 141251 | 1445668 | 1005 | 146 | 15323 | 269 | 324/324 |
| 16/16 | isolated | 250649 | 205952 | 36459 | 0 | 0 | 0 | 0 | 0 | 324/324 |
| 16/16 | bounded-16 | 382587 | 331776 | 25100 | 0 | 0 | 0 | 585 | 0 | 324/324 |
| 16/16 | bounded-64 | 346408 | 252928 | 38467 | 0 | 0 | 0 | 1730 | 0 | 324/324 |
| 16/16 | hit-64 | 346998 | 252928 | 38467 | 0 | 0 | 0 | 1730 | 0 | 324/324 |
| 16/16 | hit-16-free | 292122 | 247296 | 37977 | 0 | 0 | 0 | 1663 | 0 | 324/324 |
| 16/16 | dag-16 | 472089 | 421888 | 17828 | 17397 | 10 | 2 | 267 | 231 | 324/324 |
| 16/16 | dag-64 | 548729 | 423936 | 20436 | 68995 | 0 | 0 | 509 | 292 | 324/324 |
| 16/16 | dag-256 | 441098 | 440320 | 43 | 521 | 0 | 0 | 42 | 15 | 324/324 |
| 16/16 | dag-private-64 | 548729 | 423936 | 20450 | 68974 | 0 | 0 | 509 | 292 | 324/324 |
| 16/16 | dag-fanout-64 | 548715 | 423936 | 19212 | 74560 | 0 | 0 | 416 | 250 | 324/324 |
| 16/16 | dag-64-512 | 548729 | 423936 | 20436 | 68995 | 0 | 0 | 509 | 292 | 324/324 |
| 16/16 | dag-16-free | 290683 | 247296 | 37813 | 277580 | 24 | 7 | 1780 | 257 | 324/324 |
| 16/16 | dag-fanout-16-free | 290683 | 247296 | 37813 | 332340 | 24 | 7 | 1780 | 257 | 324/324 |
| 64/16 | isolated | 345052 | 291840 | 11915 | 0 | 0 | 0 | 0 | 0 | 324/324 |
| 64/16 | bounded-16 | 447276 | 368128 | 8157 | 0 | 0 | 0 | 445 | 0 | 324/324 |
| 64/16 | bounded-64 | 440836 | 440320 | 43 | 0 | 0 | 0 | 42 | 0 | 324/324 |
| 64/16 | hit-64 | 440836 | 440320 | 43 | 0 | 0 | 0 | 42 | 0 | 324/324 |
| 64/16 | hit-16-free | 366932 | 308224 | 13521 | 0 | 0 | 0 | 1052 | 0 | 324/324 |
| 64/16 | dag-16 | 510096 | 423936 | 4650 | 10582 | 0 | 0 | 225 | 225 | 324/324 |
| 64/16 | dag-64 | 444440 | 442368 | 39 | 333 | 0 | 0 | 37 | 28 | 324/324 |
| 64/16 | dag-256 | 442368 | 442368 | 0 | 0 | 0 | 0 | 0 | 0 | 324/324 |
| 64/16 | dag-private-64 | 444440 | 442368 | 39 | 333 | 0 | 0 | 37 | 28 | 324/324 |
| 64/16 | dag-fanout-64 | 444440 | 442368 | 35 | 358 | 0 | 0 | 33 | 27 | 324/324 |
| 64/16 | dag-64-512 | 444440 | 442368 | 39 | 333 | 0 | 0 | 37 | 28 | 324/324 |
| 64/16 | dag-16-free | 364324 | 308224 | 13509 | 135463 | 1 | 1 | 1187 | 215 | 324/324 |
| 64/16 | dag-fanout-16-free | 364324 | 308224 | 13509 | 162283 | 1 | 1 | 1187 | 215 | 324/324 |

## Newly generated roots

| Work price | Arm | Total cost (shots) | Shots | Gate visits | Graph ops | Agenda resumes | Cross-owner agenda resumes | Peak nodes | Peak frames | Certified |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1/16 | isolated | 71191.4375 | 60928 | 123083 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 1/16 | bounded-16 | 106265.5 | 95232 | 70666 | 0 | 0 | 0 | 6361 | 0 | 216/216 |
| 1/16 | bounded-64 | 97204.5 | 86656 | 65882 | 0 | 0 | 0 | 7131 | 0 | 216/216 |
| 1/16 | hit-64 | 97256.375 | 86656 | 65882 | 0 | 0 | 0 | 7131 | 0 | 216/216 |
| 1/16 | hit-16-free | 61407.625 | 52736 | 113536 | 0 | 0 | 0 | 20323 | 0 | 216/216 |
| 1/16 | dag-16 | 202557.6875 | 184448 | 40803 | 156374 | 476 | 6 | 1649 | 253 | 216/216 |
| 1/16 | dag-64 | 194163.375 | 174080 | 36065 | 191003 | 272 | 6 | 2021 | 243 | 216/216 |
| 1/16 | dag-256 | 184719.9375 | 166784 | 25649 | 181834 | 14 | 3 | 1712 | 242 | 216/216 |
| 1/16 | dag-private-64 | 200517.9375 | 180224 | 36295 | 193131 | 270 | 0 | 2064 | 242 | 216/216 |
| 1/16 | dag-fanout-64 | 194992.8125 | 174080 | 34912 | 211302 | 262 | 5 | 1866 | 255 | 216/216 |
| 1/16 | dag-64-512 | 244776.3125 | 235520 | 25709 | 76266 | 559 | 65 | 512 | 309 | 216/216 |
| 1/16 | dag-16-free | 63376.6875 | 54784 | 113597 | 984579 | 745 | 169 | 20445 | 332 | 216/216 |
| 1/16 | dag-fanout-16-free | 63376.6875 | 54784 | 113597 | 1171887 | 745 | 169 | 20445 | 332 | 216/216 |
| 16/16 | isolated | 172088 | 140544 | 25712 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 16/16 | bounded-16 | 260881 | 226048 | 17247 | 0 | 0 | 0 | 598 | 0 | 216/216 |
| 16/16 | bounded-64 | 235751 | 173056 | 26113 | 0 | 0 | 0 | 1704 | 0 | 216/216 |
| 16/16 | hit-64 | 236106 | 173056 | 26113 | 0 | 0 | 0 | 1704 | 0 | 216/216 |
| 16/16 | hit-16-free | 183698 | 152192 | 26681 | 0 | 0 | 0 | 1629 | 0 | 216/216 |
| 16/16 | dag-16 | 322095 | 288768 | 12311 | 11002 | 2 | 0 | 229 | 216 | 216/216 |
| 16/16 | dag-64 | 372100 | 288768 | 14055 | 45582 | 0 | 0 | 510 | 299 | 216/216 |
| 16/16 | dag-256 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 16/16 | dag-private-64 | 372100 | 288768 | 14055 | 45582 | 0 | 0 | 510 | 299 | 216/216 |
| 16/16 | dag-fanout-64 | 372073 | 288768 | 13225 | 49256 | 0 | 0 | 412 | 239 | 216/216 |
| 16/16 | dag-64-512 | 372100 | 288768 | 14055 | 45582 | 0 | 0 | 510 | 299 | 216/216 |
| 16/16 | dag-16-free | 182742 | 152192 | 26528 | 192721 | 25 | 6 | 1792 | 261 | 216/216 |
| 16/16 | dag-fanout-16-free | 182742 | 152192 | 26528 | 230305 | 25 | 6 | 1792 | 261 | 216/216 |
| 64/16 | isolated | 232404 | 193536 | 8717 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | bounded-16 | 297448 | 243712 | 5559 | 0 | 0 | 0 | 402 | 0 | 216/216 |
| 64/16 | bounded-64 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | hit-64 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | hit-16-free | 234480 | 196608 | 8806 | 0 | 0 | 0 | 1101 | 0 | 216/216 |
| 64/16 | dag-16 | 346280 | 288768 | 3156 | 6956 | 0 | 0 | 216 | 216 | 216/216 |
| 64/16 | dag-64 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | dag-256 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | dag-private-64 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | dag-fanout-64 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | dag-64-512 | 294912 | 294912 | 0 | 0 | 0 | 0 | 0 | 0 | 216/216 |
| 64/16 | dag-16-free | 233264 | 196608 | 8800 | 86892 | 0 | 0 | 1241 | 206 | 216/216 |
| 64/16 | dag-fanout-16-free | 233264 | 196608 | 8800 | 103876 | 0 | 0 | 1241 | 206 | 216/216 |

## Verification

1872 controller runs; 33696 issued queries certified and covered; 218070 independent trace checks; 48513 purchase quote checks; 48513 classical truth containment checks; 111456 online ledger/query checks. Parent audit matched 300 IX-60 control fields; 135 aggregate fields also reproduced from IX-60 archived fresh receipts. Micro-budget audit checked 180 exact prefix results, 3421 continuation budgets and 14 targeted ledger, capacity and owner-isolation conditions. Direct 32-unit purchases deliberately switch owners after the first slice. Each shared node expands at most once; all graph fees are included in charged work. Inspect audit.json for forced continuation witnesses. These assertions are not independent statistical trials.

The first audit found a completed-root agenda cleanup defect when finalization consumed the final work units. It was fixed by charging cleanup on the next completed-root acquisition; all replay results use the corrected engine.

## Reproduce

    p=paper/strategy9/ix61_persistent_dag
    node "$p/online.js" audit > /tmp/ix61-audit.json
    cmp /tmp/ix61-audit.json "$p/audit.json"
    node "$p/online.js" > /tmp/ix61-dev.json
    cmp /tmp/ix61-dev.json "$p/dev.json"
    node "$p/online.js" matched > /tmp/ix61-matched.json
    cmp /tmp/ix61-matched.json "$p/matched.json"
    node "$p/online.js" fresh > /tmp/ix61-fresh.json
    cmp /tmp/ix61-fresh.json "$p/fresh.json"

Executed in the JS isolate with pinned source; hosted Node replay pending. No AGENTS.md exists in the parent tree.

## Interpretation: graph overhead and a structurally inert priority heuristic

At 1/16 work price on the 18 matched roots, dag-64 reduces raw gate visits by 47.11% relative to bounded-64, yet costs 117.42% more. The extra graph operations dominate. The free DAG saves only 0.40% relative to the IX-60 free scalar cache on matched roots, and costs 3.21% more on the 12 new roots. IX-58 remains the recommended charged engine. No positive physical timing result.

The local fanout heuristic never selects a nondefault child in any replay or forced continuation audit. This is structural, not merely low fanout in the sample. Encode unsigned Pauli labels by two bits per site; multiplication modulo phase is XOR. Fix a branching rotation generator G with both coefficients nonzero. If P anticommutes with G, set R=P XOR G. R also anticommutes with G. Both P and R at depth i have exactly the same two children {P,R} at depth i-1. The only possible parents of either child are those same two labels: the identity map and XOR by G are bijections, and a commuting parent cannot yield an anticommuting child. Hence for any subset of already expanded nodes at depth i, both child labels have identical immediate incoming-edge demand. As the DAG counts all inserted edges and never removes them, the heuristic necessarily ties for every branching node at every point. Nonbranching rotations offer no ordering decision. The gate phase and signed coefficients do not change the graph adjacency.

A separate exhaustive unsigned-Pauli check covers all nonidentity generators for 1–4 qubits, 17391 anticommuting pairs and 69564 possible partial predecessor-set checks. Replay fanout arms made zero nondefault choices while accounting for 6243290 graph operations (these include ordinary graph operations, not exclusively fanout metadata). Different costs can still change the outer acquisition schedule. Remove this immediate-indegree heuristic. A meaningful next priority must incorporate root/query influence, residual coefficients or demand propagated through several depths, with its own charged index and a held-out test. Compact layer-indexed batched propagation is a more promising next experiment than per-edge JavaScript agenda bookkeeping.

Reproduce the combinatorial audit:

    node paper/strategy9/ix61_persistent_dag/fanout_symmetry.js > /tmp/ix61-fanout.json
    cmp /tmp/ix61-fanout.json paper/strategy9/ix61_persistent_dag/fanout-symmetry.json
