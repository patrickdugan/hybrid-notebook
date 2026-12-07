# IX-58: Resumable Heisenberg residual frontier

Continuation of IX-57 at d2c760311000baa956d8b1e0959b15c324f959fd. CPU-only six-qubit known-circuit observable simulation. No live hardware, cryptographic workload or runtime/complexity-class claim.

## Exact residual representation

Let D be the product of all rational rotation denominators. All weights are signed BigInt numerators over D. Initially the root is (last gate index, observable, D). A term at gate index i has passed the suffix of later gates; the remaining conjugation maps it through gates i..0. Commuting rotations leave it unchanged. Anticommuting rotations apply cos(theta) Q + i sin(theta) P Q, using exact rational coefficients and Pauli phase. Each numerator is divisible by the product of remaining denominators, including the current one. Equal Pauli keys at a depth are merged exactly.

A sweep processes depths backwards, merging incoming terms with parked residuals, deleting zeros, propagating up to cap largest absolute coefficients (tie by Pauli index), and parking the remainder at that exact depth. All terminal terms contribute their exact zero-state expectation to the accumulated center. No finished contribution is recomputed; distinct residual branches may revisit a previously visited depth/Pauli key, and every propagation counts. Finite capacity permanently drops excess parked terms into a separate absolute lost-mass ledger. A new epoch creates a new engine; no transfer across circuit or noise identities.

The ideal expectation equals accumulated terminal center plus the expectation of all pending conjugated terms plus permanently omitted residual. Each conjugated Pauli has operator norm one. Thus the error is at most (sum absolute pending weights + permanent lost mass)/D. The raw bound can increase as deferred terms branch; intersect earlier valid intervals to preserve monotone issued bounds. Clip to [-1,1], apply the known/bounded global depolarizing factor, and convert outward to a 2^-40 grid. With no permanent loss, a full 4^n sweep leaves no pending terms and yields the exact ideal answer, matching the full IX-56 certificate. Exhausted with permanent loss does not imply exact. Allocation stops at either exact or exhaustion. No claim that the width at each cap matches the parent's recomputation width.

## Accounting and quotes

Visit = one input Pauli term at a gate. Resume charges extra frontier traffic: read and clear each old record, write each new parked record, read each surviving parked record for the final norm scan. Every remaining record was written during this sweep. Thus total charged classical work = visits + fee*traffic; fee 0/1/4 are synthetic sensitivity weights, not measured costs. Baseline counts visits as in IX-57. Sorting, transient map updates, leaf contraction, BigInt complexity, memory allocation, quote metadata scans and state preparation/measurement costs are unpriced in both models. The quote path for a new term also constructs a temporary empty engine; that cost is not charged. Peak records counts persistent entries, not bytes; peakActive counts transient map entries. This is not a measured memory footprint or runtime.

A quote sums depth-local selected-count upper bounds, using the known retained count plus the incoming-count bound (previous selected count times 1 or 2, capped at 4^n). At each depth charge at most twice the old count plus twice the remainder bound for traffic. Cancellation and retention capacity can only reduce actual counts. No coefficient evaluation in quote. Assert actual work <= quoted work before using the result. The IX-57 allocator is copied with a dynamic quote hook and exhausted flag, otherwise preserving selection, stages, visit/shot budget and fallback reserve. The allocator's visits field is charged work for resume; rawVisits separately reports actual gate visits. Quote/callback overhead is excluded. All actual simulated shots are counted. Global fallback remains 24576 shots at the high budget, conditional on valid intervals and available registered looks.

## Audit and forced ladder

30173 counted audit assertions, 672 parent-controller matches, 96 trace runs. Includes one-qubit exact resume, duplicate-stage rejection, full-cap exact equality, bound/traffic/capacity checks and action-prefix budget/reserve checks. Separate forced ladder over 1080 primitive expectations on 36 roots, 71280 assertions. Run every cap 4,16,64,256,4096 even after exact/exhausted, while online allocator stops. Forced recompute overstates a sensible early-stopping classical baseline; compare online results as well. Known 8% global depolarization. Capacities 0/16/64 stress permanent loss; 1,000,000 effectively unlimited for this fixture.

| Cap | Recompute cumulative visits | Resume visits | Frontier operations | Resume work (fee 1) | Recompute exact terms | Resume exact terms |
|---:|---:|---:|---:|---:|---:|---:|
 | 4 | 81639 | 81639 | 18560 | 100199 | 393 | 393 | 
 | 16 | 271679 | 219263 | 78112 | 297375 | 693 | 715 | 
 | 64 | 684639 | 490654 | 183260 | 673914 | 833 | 853 | 
 | 256 | 1467898 | 908759 | 294860 | 1203619 | 974 | 993 | 
 | 4096 | 2547325 | 1174955 | 342304 | 1517259 | 1080 | 1080 | 

## Online replay

36 roots (18 historical, 18 fresh relative to IX-56), same three noise cases, budgets 16384/32768 and weights 1/16,1,4 shot-equivalents per classical work unit. 39 arms per root/noise case: adaptive at both budgets, reserved at high budget, resume traffic fee 0/1 plus fee 4 at high reserved, capacity 16/64 stress and fixed-full recompute control. Tight reserved is redundant shot-only and omitted from replay (tested in audit). 468 historical and 468 fresh recompute aggregate fields match IX-57. 216900 historical and 215566 fresh scoring/quote/containment checks; 16794 parent enclosure/quote checks. Per-arm independent resume state; parent fixture memoization only speeds offline simulation, with logical full recomputation charged. Compact run receipts retain costs, certification masks, counts and maxima. Full per-query intervals regenerate from CLI.

### Historical roots, known depolarization, reserved high budget

| Weight | Engine | Traffic fee | Certified | Combined cost | Shots | Gate visits | Record operations | Peak records |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
 | 0.0625 | recompute | 0 | 324/324 | 146326.125 | 138112 | 131426 | 0 | 0 | 
 | 0.0625 | resume | 0 | 324/324 | 79558.875 | 65152 | 230510 | 82806 | 3799 | 
 | 0.0625 | resume | 1 | 324/324 | 90118.1875 | 76672 | 161323 | 53816 | 2438 | 
 | 0.0625 | resume | 4 | 324/324 | 123557.4375 | 112512 | 84919 | 22952 | 1014 | 
 | 1 | recompute | 0 | 324/324 | 284144 | 247424 | 36720 | 0 | 0 | 
 | 1 | resume | 0 | 324/324 | 226633 | 187648 | 38985 | 8788 | 680 | 
 | 1 | resume | 1 | 324/324 | 243002 | 197120 | 37416 | 8466 | 680 | 
 | 1 | resume | 4 | 324/324 | 287740 | 223232 | 34140 | 7592 | 600 | 
 | 4 | recompute | 0 | 324/324 | 393668 | 288256 | 26353 | 0 | 0 | 
 | 4 | resume | 0 | 324/324 | 365356 | 258048 | 26827 | 5402 | 406 | 
 | 4 | resume | 1 | 324/324 | 332808 | 280064 | 11966 | 1220 | 108 | 
 | 4 | resume | 4 | 324/324 | 391704 | 371712 | 3782 | 304 | 47 | 

### Fresh roots, known depolarization, reserved high budget

| Weight | Engine | Traffic fee | Certified | Combined cost | Shots | Gate visits | Record operations | Peak records |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
 | 0.0625 | recompute | 0 | 324/324 | 137465.625 | 129792 | 122778 | 0 | 0 | 
 | 0.0625 | resume | 0 | 324/324 | 60128.75 | 47616 | 200204 | 63212 | 2323 | 
 | 0.0625 | resume | 1 | 324/324 | 82523.6875 | 69760 | 155525 | 48694 | 1701 | 
 | 0.0625 | resume | 4 | 324/324 | 116465.6875 | 106368 | 79107 | 20614 | 944 | 
 | 1 | recompute | 0 | 324/324 | 296409 | 260736 | 35673 | 0 | 0 | 
 | 1 | resume | 0 | 324/324 | 236024 | 199168 | 36856 | 8286 | 564 | 
 | 1 | resume | 1 | 324/324 | 250649 | 205952 | 36459 | 8238 | 571 | 
 | 1 | resume | 4 | 324/324 | 288647 | 224768 | 33607 | 7568 | 571 | 
 | 4 | recompute | 0 | 324/324 | 403496 | 300288 | 25802 | 0 | 0 | 
 | 4 | resume | 0 | 324/324 | 374508 | 269568 | 26235 | 5340 | 357 | 
 | 4 | resume | 1 | 324/324 | 345052 | 291840 | 11915 | 1388 | 120 | 
 | 4 | resume | 4 | 324/324 | 388080 | 368640 | 3708 | 288 | 40 | 

Compare aggregate costs only at matched precision coverage. No calibrated CPU/quantum weight, actual wall-clock speedup, or quantum advantage claim. Exact classical statevector simulation remains cheap at six qubits. No formal Lean proof or hardware authorization.

## Reproduce

    node paper/strategy9/ix58_resumable_heisenberg/frontier.js > /tmp/ix58-audit.json
    cmp /tmp/ix58-audit.json paper/strategy9/ix58_resumable_heisenberg/audit.json
    node paper/strategy9/ix58_resumable_heisenberg/frontier.js ladder > /tmp/ix58-ladder.json
    cmp /tmp/ix58-ladder.json paper/strategy9/ix58_resumable_heisenberg/ladder.json
    node paper/strategy9/ix58_resumable_heisenberg/frontier.js historical > /tmp/ix58-historical.json
    cmp /tmp/ix58-historical.json paper/strategy9/ix58_resumable_heisenberg/historical.json
    node paper/strategy9/ix58_resumable_heisenberg/frontier.js fresh > /tmp/ix58-fresh.json
    cmp /tmp/ix58-fresh.json paper/strategy9/ix58_resumable_heisenberg/fresh.json

Append full to ladder/historical/fresh for all detailed per-term or per-query rows. Executed in JS runtime; hosted replay requested.
