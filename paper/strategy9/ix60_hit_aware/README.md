# IX-60: Bounded prefix acquisition with charged hit-aware quotes

Parent: IX-59 at c75c37a65a019478e4294ed8bad67a3e3128e71d. CPU-only six-qubit simulated-observable pilot; no QPU use. IX-58 remains the default unless the matched expenditure comparison warrants replacing it.

## Invariants

The exact integer prefix recurrence and global depolarization enclosure are inherited. Freeze the gate array and gate records to prevent in-place mutation. Cache keys retain their prefix/Pauli/owner semantics. A quote ticket binds cap, fees, previous cap and cache-write version; reject stale tickets. This is a synchronous, trusted internal interface, not a security boundary.

For each cut use an independent work meter with allowance min(legacy prefix bound, max(32, cap * multiplier)). Charge each execution lookup, miss visit, insertion and eviction before performing it. A miss with insufficient visit budget counts a blocked lookup; requests = visits + hits + blocked. If the exact value is available but the cache write cannot be afforded, return the value without inserting it. On interruption, retain completed subproblems; the unfinished root contributes nothing to the center. Return its full signed coefficient to the persistent cut frontier (or add its absolute value to lost mass if retention is exhausted). Charge all work spent on incomplete roots. The total outer quote adds two frontier operations per selected cut term to cover possible parking and norm scans. The residual L1 certificate and interval intersection therefore remain valid.

A hit-aware quote can inspect known pending cut keys only when there is no incoming carry bound, all cut records fit the cap, at most 64 keys need inspection, the planning budget can pay, and there is room for every possible write under the prefix allowance. This ensures observed root hits cannot be evicted during execution. With h known hits among k keys, quote at most h * cacheFee + (k-h) * legacy per-root bound, clipped by the allowance. Each membership probe costs one work unit even for a rejected candidate or free execution-cache arm. All candidate tickets are computed synchronously before the chosen purchase; after paying probes, recheck affordability. Charge planning separately in the total ledger; the reserve remains untouched. This is a deliberately restricted metadata quote: it sees no internal subtree hits and cannot price unknown incoming keys. Scalar bound and cost model are mathematical/logical, not elapsed-time guarantees. Quote-loop overhead, sorting, terminal arithmetic, memory bytes and BigInt cost remain unpriced as in IX-59.

## Pilot design

Six historical roots, all three noise contracts; 18 IX-59 fresh roots, known depolarization only. Three classical prices, eight arms, fixed IX-59 seed streams, reserved high-budget controller, same 18 queries per root and precision target. The 18 roots are historical to this research sequence, not a new confirmation split. Multipliers 16 and 64, minimum 32, max 64 preflight probes and capacities are experimental choices. Free execution cache is an optimistic ablation. The ordinary bounded arms isolate the effect of a hard allowance from metadata charges. No tight-budget or newly sampled root evaluation, no Lean or physical calibration.

## Fresh-root results

| Work price (shots) | Arm | Combined cost (shots) | Simulated shots | Quote probes | Known hits in probes | Deferred roots | Certified |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1/16 | isolated | 82523.6875 | 69760 | 0 | 0 | 0 | 324/324 |
| 1/16 | shared-4 | 170113.625 | 161280 | 0 | 0 | 0 | 324/324 |
| 1/16 | bounded-16 | 145883.375 | 128512 | 0 | 0 | 4747 | 324/324 |
| 1/16 | hit-16 | 146364.6875 | 128512 | 7701 | 124 | 4747 | 324/324 |
| 1/16 | bounded-64 | 133926.6875 | 117504 | 0 | 0 | 820 | 324/324 |
| 1/16 | hit-64 | 131889.1875 | 115456 | 1147 | 13 | 813 | 324/324 |
| 1/16 | hit-16-512 | 165291.375 | 145536 | 467 | 0 | 5532 | 324/324 |
| 1/16 | hit-16-free | 79465.1875 | 68608 | 1972 | 24 | 1582 | 324/324 |
| 16/16 | isolated | 250649 | 205952 | 0 | 0 | 0 | 324/324 |
| 16/16 | shared-4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 |
| 16/16 | bounded-16 | 382587 | 331776 | 0 | 0 | 973 | 324/324 |
| 16/16 | hit-16 | 384858 | 331776 | 2271 | 0 | 973 | 324/324 |
| 16/16 | bounded-64 | 346408 | 252928 | 0 | 0 | 369 | 324/324 |
| 16/16 | hit-64 | 346998 | 252928 | 590 | 0 | 369 | 324/324 |
| 16/16 | hit-16-512 | 383813 | 331776 | 1162 | 0 | 973 | 324/324 |
| 16/16 | hit-16-free | 292122 | 247296 | 1273 | 0 | 585 | 324/324 |
| 64/16 | isolated | 345052 | 291840 | 0 | 0 | 0 | 324/324 |
| 64/16 | shared-4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 |
| 64/16 | bounded-16 | 447276 | 368128 | 0 | 0 | 395 | 324/324 |
| 64/16 | hit-16 | 451172 | 368128 | 1130 | 0 | 391 | 324/324 |
| 64/16 | bounded-64 | 440836 | 440320 | 0 | 0 | 0 | 324/324 |
| 64/16 | hit-64 | 440836 | 440320 | 0 | 0 | 0 | 324/324 |
| 64/16 | hit-16-512 | 450232 | 368128 | 739 | 0 | 395 | 324/324 |
| 64/16 | hit-16-free | 366932 | 308224 | 638 | 0 | 211 | 324/324 |

All six published IX-59 fresh control expenditure totals reproduced exactly. Audit compares 108 legacy fields and 30 targeted checks, including an interrupted term that resumes from a cross-owner cache hit. Across 864 controller runs, 15552 query certifications, 119964 independent trace checks, 22793 purchase-quote checks, 22793 classical truth containment checks and 50868 online ledger/query checks passed. The replay uses the existing statevector oracle only for simulated shot generation and after-the-fact validation; candidate decisions do not access truth. These counts are checks, not independent statistical trials.

Interpretation: see matched table. Hard allowances improve the shared engine's ability to acquire classical work, while restricted preflight metadata can have sparse hits and real opportunity cost. IX-58 remains the reference. A larger follow-up should test a root-key agenda with progressive subproblem expansion and charge any metadata maintenance or exploration. No claim of speedup, quantum advantage, or asymptotic complexity change.

## Reproduce (Node.js, no dependencies)

    node paper/strategy9/ix60_hit_aware/online.js audit > /tmp/ix60-audit.json
    cmp /tmp/ix60-audit.json paper/strategy9/ix60_hit_aware/audit.json
    node paper/strategy9/ix60_hit_aware/online.js > /tmp/ix60-dev.json
    cmp /tmp/ix60-dev.json paper/strategy9/ix60_hit_aware/dev.json
    node paper/strategy9/ix60_hit_aware/online.js fresh > /tmp/ix60-fresh.json
    cmp /tmp/ix60-fresh.json paper/strategy9/ix60_hit_aware/fresh.json

Executed in the JavaScript isolate using the pinned source files; hosted Node replay is pending. First publication attempt stopped before creating a tree because the connector commit response shape differed from expectation.
