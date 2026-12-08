# IX-59: Shared exact prefix contraction across observables

Continuation of IX-58 at a389d65448529eb50ca1f4afe9dbc788b26f6acc. Generic known-circuit six-qubit simulation. No device calls, cryptographic workload, or quantum advantage claim.

## Shared scalar certificate

Let D_i=product of denominators d_j for j=0..i, D_-1=1, and h_i(P)=D_i times the expectation of P after the prefix U_i...U_0 applied to |0>. The integer recurrence is

    h_-1(P) = 1 for I/Z-only P, otherwise 0
    h_i(Q) = d_i h_(i-1)(Q)                       [commuting]
    h_i(Q) = c_i h_(i-1)(Q) +/- s_i h_(i-1)(R)   [anticommuting]

where R and the sign follow i*P_i*Q and the rational rotation coefficients c_i/d_i,s_i/d_i. Skip zero coefficients. All nodes use exact signed BigInt arithmetic. The value h_i(P) is immutable for the circuit prefix, independent of root observable, its coefficient, truncation path or noise parameter. Cache by (i,Pauli), scoped to a fixed circuit object and qubit count; depth and state identity are necessary. For this implementation initial state is fixed |0>. Create a new cache on changed circuit/preparation; never mutate a circuit in place. The ideal scalar cache itself is independent of the registered global depolarization range, which is applied only to final enclosures; replays create independent cache per root/scenario/arm. No reuse across unknown state changes.

Plain evaluates the recursion without caching; private caches per observable (owner); shared caches across all observables and cap sweeps. Each bounded table uses deterministic FIFO. Cache hit returns exact value including zero. Store only completed values. Recursion descends in i, so no cyclic dependency; eviction only causes recomputation, never invalidation of an issued scalar. Cross-owner hit means the insertion owner differs from current observable, not a unique saved subtree count. With sufficient storage, each reached (i,P) is evaluated at most once for the epoch (at most (depth)*(4^n) nonterminal keys); lookup/leaf/BigInt costs remain. This is a finite bound, exponential in qubit count.

## Hybrid residual cut

Keep IX-58's exact rational pending frontier above a cut. Choose the largest prefix with at most b rotations having both nonzero coefficients (b=2 or 4 in fixtures). At the cut, after depth-local merging and cap selection, a selected term with numerator a over full denominator D contributes (a/D_i)*h_i(P)/D. Divisibility follows from exact conjugation at higher gates; assert it. Unselected terms remain parked at the cut. No re-expansion of an already completed contribution. The same pending-plus-lost L1 mass certifies residual norm as IX-58. Valid interval intersections preserve monotonicity. Full-cap sweep without permanent loss gives exact answer. Prefix memoization changes the computation of the exact same scalar; it does not change cap selection, center, residual, or interval in matched cut/cap schedules. Different cuts can change how much residual is eliminated at a given cap.

Work ledger: outer input term visits + prefix nonterminal cache misses/evaluations + frontier fee * (read+clear+write+norm-scan records) + cache fee * (logical lookup on every request, insertion on each miss, eviction when full). Cache-free plain has zero cache traffic, including no metadata access to an interval. The extra defensive has() assertion after a miss is a debug check, excluded from logical fees. Each cache lookup is one logical operation; actual hash, allocation, BigInt multiplication, metadata, sorting, leaf work, byte footprint and runtime unpriced. Fees are sensitivity coefficients. Exact cache construction is demand-driven and all gate evaluations and insertions are charged. Private capacity is per owner; shared capacity is global; report actual aggregate peak entries. No direct physical-time comparison.

Quote: at each outer depth use IX-58's selected bound from incoming-count bound plus parked size. At the cut, exact recursive visits bounded by V_-1=0, V_i=1+m_i V_(i-1) with m=2 if both rotation coefficients nonzero, else 1. Cache traffic at most 3V_i (lookup, insertion, eviction); cache hits may reduce evaluations but still cost lookup. For k selected roots use k*(1+3*cacheFee)*V_i in cached mode; plain k*V_i. Add outer visit and frontier traffic upper bounds, charge actual work. This conservative bound ignores hits and cancellations. All bounds conditional on valid immutable circuit and unit-operation cost contract. Do not equate a node visit with a constant physical time.

## Executed engine audit and forced ladder

Six-root audit: 48,600 ladder assertions, 9,900 parent-field comparisons, 5,400 equal-cut arithmetic comparisons, 1,818 exact checks, 4 targeted cross-owner/depth/epoch/omission tests. Full 36-root ladder: 1080 expectations, 291,600 assertions, 59,400 IX-58 comparisons, 32,400 equal-cut comparisons, 9,720 exact final matches. Forced term-major cap sequence 4,16,64,256,4096, even if already exact (online stops early). All arms fully retain residual frontier. Cache capacity 1,000,000 effectively unlimited in these fixtures; 64/512 FIFO stress. Unit fees below, all cumulative through full cap. Every arm reaches the same final exact interval; plain/private/shared at a fixed cut have identical per-step arithmetic.

| Arm | Gate visits | Frontier ops | Cache ops | Charged work | Cross-owner hits | Peak cache entries |
|---|---:|---:|---:|---:|---:|---:|
 | isolated | 1174955 | 342304 | 0 | 1517259 | 0 | 0 | 
 | plain-2 | 1427686 | 195404 | 0 | 1623090 | 0 | 0 | 
 | private-2 | 1105363 | 195404 | 1644111 | 2944878 | 0 | 179083 | 
 | shared-2 | 635232 | 195404 | 725700 | 1556336 | 38282 | 35063 | 
 | plain-4 | 1755586 | 106304 | 0 | 1861890 | 0 | 0 | 
 | private-4 | 1103509 | 106304 | 1889531 | 3099344 | 0 | 203148 | 
 | shared-4 | 579923 | 106304 | 848436 | 1534663 | 27781 | 42539 | 
 | shared-4-512 | 1519627 | 106304 | 4021915 | 5647846 | 291 | 512 | 
 | shared-4-64 | 1680134 | 106304 | 4508666 | 6295104 | 16 | 64 | 

## Direct all-observable exact control

Separate run: demand exact scalar for all 30 primitive terms per circuit directly at the last gate with one shared prefix table (capacity 1,000,000, no truncation). Compare with parent one-pass full merged expansion per observable. 1080 exact matches, 1188 assertions. Parent visits 1,079,427; shared recursion 561,053 misses/evaluations, 616,229 lookups, 561,053 writes, 0 evictions, 23,018 cross-owner hits. Unit cache fee total work 1,738,335; peak 56,871 entries. This exact classical comparator is important for small known circuits. It is not an online budget-feasible action: full recursive conservative quotes may be prohibitively large, and no physical runtime is measured.

## Reproduce

    node paper/strategy9/ix59_shared_prefix/engine.js > /tmp/ix59-audit.json
    cmp /tmp/ix59-audit.json paper/strategy9/ix59_shared_prefix/audit.json
    node paper/strategy9/ix59_shared_prefix/engine.js ladder > /tmp/ix59-ladder.json
    cmp /tmp/ix59-ladder.json paper/strategy9/ix59_shared_prefix/ladder.json
    node paper/strategy9/ix59_shared_prefix/engine.js exact > /tmp/ix59-exact.json
    cmp /tmp/ix59-exact.json paper/strategy9/ix59_shared_prefix/exact.json

CPU-only deterministic BigInt arithmetic. No Lean formalization. Online allocation replay is included below.

## Charged hybrid allocation

The IX-58 allocator is retained with per-action quotes for the new engine. The isolated arm exactly reproduces IX-58 resume with unit frontier fee; plain-4 contracts the first four branching rotations without cache; private-4 caches within observable; shared-4 caches across observables with unit lookup/write/eviction fee; free and expensive variants change cache fee to 0 and 4 respectively. shared-2 shortens the exact prefix; shared-4-512 limits the shared table to 512 FIFO entries. All arms retain the full outer residual frontier. High-budget reserved runs at weights 1/16, 1 and 4 shot-equivalents per work unit; tight-budget unrestricted runs at weight 1, with four selected arms. Same circuits, observable order, three noise contracts, precision threshold, fixed measurement look grid and confidence rule as IX-58. Each arm starts with an empty cache, all actual charged computation is included. Conservative preflight quote ignores cache hits; this may defer profitable actions. Shared and private schedules may diverge as cost affects future allocation. The forced ladder above isolates the arithmetic comparison at matched sweep schedules.

Online trace audit: 3630 scoring/quote/enclosure checks, 4570 independent trace checks, 42 traced runs. Replay: 28 arms per root/noise, 18 historical and 18 fresh roots; 177984 query/ledger checks, 42931 upper-quote checks, 42931 classical truth containment checks; 384 matched IX-58 aggregate fields. All high-budget reserved runs completed at the registered precision; individual tight-budget runs may not. These are synthetic operation-count weights, not measured timing.

### Historical roots, known depolarization, reserved high budget

| Arm | Work price (shots) | Combined cost | Shots | Gate visits | Frontier ops | Cache ops | Certified | Peak cache entries |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
 | isolated | 0.0625 | 90118.1875 | 76672 | 161323 | 53816 | 0 | 324/324 | 0 | 
 | plain-4 | 0.0625 | 132528.0625 | 126976 | 83281 | 5552 | 0 | 324/324 | 0 | 
 | private-4 | 0.0625 | 172302.375 | 162304 | 61308 | 4614 | 94052 | 324/324 | 4523 | 
 | shared-4 | 0.0625 | 171547.3125 | 162304 | 57195 | 4614 | 86084 | 324/324 | 4347 | 
 | shared-4-free | 0.0625 | 131671.1875 | 126976 | 69571 | 5552 | 107699 | 324/324 | 6677 | 
 | shared-4-expensive | 0.0625 | 255574.375 | 236544 | 43664 | 3942 | 64220 | 324/324 | 4129 | 
 | shared-2 | 0.0625 | 157534.625 | 150016 | 51433 | 7468 | 61397 | 324/324 | 3272 | 
 | shared-4-512 | 0.0625 | 174405.6875 | 162304 | 60295 | 4614 | 128718 | 324/324 | 512 | 
 | isolated | 1 | 243002 | 197120 | 37416 | 8466 | 0 | 324/324 | 0 | 
 | plain-4 | 1 | 294185 | 241152 | 49151 | 3882 | 0 | 324/324 | 0 | 
 | private-4 | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4 | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-free | 1 | 288247 | 241152 | 43213 | 3882 | 63481 | 324/324 | 4129 | 
 | shared-4-expensive | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-2 | 1 | 372248 | 297984 | 32988 | 4980 | 36296 | 324/324 | 1586 | 
 | shared-4-512 | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | isolated | 4 | 332808 | 280064 | 11966 | 1220 | 0 | 324/324 | 0 | 
 | plain-4 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | private-4 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-free | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-expensive | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-2 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-512 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 

### Fresh roots, known depolarization, reserved high budget

| Arm | Work price (shots) | Combined cost | Shots | Gate visits | Frontier ops | Cache ops | Certified | Peak cache entries |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
 | isolated | 0.0625 | 82523.6875 | 69760 | 155525 | 48694 | 0 | 324/324 | 0 | 
 | plain-4 | 0.0625 | 128501.8125 | 123136 | 80607 | 5246 | 0 | 324/324 | 0 | 
 | private-4 | 0.0625 | 170600.8125 | 161280 | 57421 | 4444 | 87268 | 324/324 | 4380 | 
 | shared-4 | 0.0625 | 170113.625 | 161280 | 54758 | 4444 | 82136 | 324/324 | 3863 | 
 | shared-4-free | 0.0625 | 127526 | 123136 | 64994 | 5246 | 99874 | 324/324 | 7495 | 
 | shared-4-expensive | 0.0625 | 253785.0625 | 234496 | 44443 | 4086 | 65024 | 324/324 | 3863 | 
 | shared-2 | 0.0625 | 159815.375 | 153088 | 46325 | 6122 | 55191 | 324/324 | 2267 | 
 | shared-4-512 | 0.0625 | 172468.4375 | 161280 | 56343 | 4444 | 118228 | 324/324 | 512 | 
 | isolated | 1 | 250649 | 205952 | 36459 | 8238 | 0 | 324/324 | 0 | 
 | plain-4 | 1 | 299951 | 244224 | 51743 | 3984 | 0 | 324/324 | 0 | 
 | private-4 | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4 | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-free | 1 | 292091 | 244224 | 43883 | 3984 | 64415 | 324/324 | 3863 | 
 | shared-4-expensive | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-2 | 1 | 372139 | 297984 | 33178 | 5130 | 35847 | 324/324 | 1648 | 
 | shared-4-512 | 1 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | isolated | 4 | 345052 | 291840 | 11915 | 1388 | 0 | 324/324 | 0 | 
 | plain-4 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | private-4 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-free | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-expensive | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-2 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 
 | shared-4-512 | 4 | 442368 | 442368 | 0 | 0 | 0 | 324/324 | 0 | 

### Reproduction of online receipts

    node paper/strategy9/ix59_shared_prefix/online.js > /tmp/ix59-online-audit.json
    cmp /tmp/ix59-online-audit.json paper/strategy9/ix59_shared_prefix/online-audit.json
    node paper/strategy9/ix59_shared_prefix/online.js historical > /tmp/ix59-historical.json
    cmp /tmp/ix59-historical.json paper/strategy9/ix59_shared_prefix/historical.json
    node paper/strategy9/ix59_shared_prefix/online.js fresh > /tmp/ix59-fresh.json
    cmp /tmp/ix59-fresh.json paper/strategy9/ix59_shared_prefix/fresh.json

Append full to historical/fresh for all query intervals. Compact receipts retain each root/arm's ledger, counts, certification masks and maxima. No extrapolation to larger circuits or measured quantum-device advantage. The cache is useful only when saved propagation/measurement is worth its construction, lookup and memory costs. A one-pass full classical expansion remains an essential comparator.
