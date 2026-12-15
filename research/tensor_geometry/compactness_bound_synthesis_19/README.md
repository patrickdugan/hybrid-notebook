# CBS-19: exact arithmetic sharing and verified mutual simulation merging

Parent: CBS-18 at 09fb0354dd601c03051d627f24820881ac893fad. Status: **serial pilot passes; wider qualification open**. CBS-18 hosted run 49399335451 was checked: all nine jobs completed successfully (seven CPU audit shards, timing and Lean).

## 1. Lossless proof dictionaries

The existing Bellman prefix checker is still the mathematical authority. The v1 table encoding interns rational strings, then full tuples of rational IDs and witness action indices. Each layer contains integer tuple references. Decoding checks shape, duplicate entries, first-use order, bounds and full pool use; the existing verifier checks normalized rationals, exact layer order, Bellman inequalities, both scalar tie extrema, lexicographic maximum endpoints, and all concrete policy witnesses. No certificate discovery is necessary.

The transport dictionary interns whole exact transport witnesses. Pair and deletion records use integer block references. Each decoded edge is still checked against the original relation and both exact marginals. No acceptance is cached by an untrusted reference ID. The decoder is not a hardened resource-consumption parser.

Six-qubit serial, original uncompressed JSON versus new v1 JSON, UTF-8 ASCII payload bytes, without file delimiters or transport compression:

| Component | Original bytes | Packed bytes | Reduction |
|---|---:|---:|---:|
| Coupled table stream | 165715 | 44408 | 73.20% |
| Coupled graph/continuation context | 418083 | 72516 | 82.66% |
| Coupled context + stream | 583798 | 116924 | 79.97% |
| Direct table stream | 359687 | 58482 | 83.74% |
| Direct context + stream | 372505 | 71300 | 80.86% |

The coupled context has 5365 transport witness occurrences and 160 distinct blocks. The direct and coupled arms share their continuation in the supplied packed artifact. The table streams retain all 2890 coupled and 6426 direct entries, including action witnesses. Graph-context counts include continuation, stationary map and coupling proof; they exclude descriptive summary metadata, claim rows and the original model graph. The packed coupled proof remains larger than the packed direct proof when all context is charged once; proof reuse matters.

## 2. Exact expectation DAG

The optional CBS-18 verifier hook compiles normalized integer probability blocks from the already checked graph. Aggregate duplicate successor states, sort by state index and divide weights and denominator by their common gcd. For a given checked previous-layer label vector, intern canonical exact rational values, aggregate weights assigned to equal values, normalize again and sort by value ID. The memo key is the complete normalized weighted multiset, including denominator. It describes an exact arithmetic expression; it is not a hash or a supplied claimed result. Identical expressions have identical exact sums. A singleton multiset returns its unique value because the probability mass is one. Other expressions evaluate once using the original BigInt rational operations, subject to a bounded memo size (default 200000). Failed suffixes can leave exact expression results in this private arithmetic cache, but cannot change accepted prefix tables; diagnostic cache work includes failed attempts. The value interning dictionary itself is not independently capped.

| Serial replay arm | Expectation calls | Uncached naive outcome terms | Evaluated weighted terms | Nontrivial memo nodes |
|---|---:|---:|---:|---:|
| Coupled | 41099 | 119790 | 1599 | 491 |
| Direct | 160354 | 410490 | 1686 | 527 |

The coupled arm has 25984 memo hits and 14624 singleton returns. The direct arm has 93292 hits and 66535 singleton returns. These are 98.67% and 99.59% reductions in weighted arithmetic terms, respectively, measured against the same expectation call schedule. All original Bellman action visits remain: 32832 and 133408. Counters exclude normalization, lookup, string construction, comparisons, graph checks, decoding and final policy evaluation. They are not runtime speedups.

## 3. Two-way stochastic simulation quotient

Let the independently checked CBS-17 relation R orient better to worse. Assume its original continuation values V are exact, nonterminal V >= 1, terminal V = 0, fees are positive, terminal dominates every state, and every nonterminal related pair has a no-more-expensive matching action for each worse action with a coupling supported by R. Consider a star partition: the terminal is alone, every class representative r has both (u,r) and (r,u) in R for every other member u, and each member has the same V. No transitive closure or equivalence of arbitrary pairs is assumed.

For every horizon and nonnegative price, inductively D_good <= D_bad. At terminal this follows from the strict positive cost gap D_nonterminal >= 1-lambda > -lambda. At horizon zero it is the continuation order. For nonterminal matching actions the inequality follows by taking expectations of the previous-layer inequalities and comparing fees. When the two optimal scalar labels tie, a matching action for any scalar-optimal worse action must also be scalar-optimal on the better side. Its fee is equal and every positive coupling edge must have equal child scalar values: all differences are nonnegative and their weighted sum is zero. Induction on these equal-value edges gives p_min_good <= p_min_bad and p_max_good >= p_max_bad. Taking the matching actions for the worse endpoint policies gives the two extrema inequalities. Terminal equal-score edges are necessarily terminal-terminal.

For the maximum-probability lexicographic objective, the same induction yields p_good >= p_bad. When probabilities tie, matching a maximum-probability worse action forces equality of child probabilities on every positive coupling edge. The expected fee and child secondary costs on the better side cannot increase, so c_good <= c_bad. Terminal secondary cost is zero. At h=0 the continuation certificate establishes the required boundary cases.

Both directions of the relation now give equality of D, p_min, p_max, maximum p and minimum tied cost inside each class. For a quotient action, use the representative's fee and push its probability mass to classes. Bellman induction proves exact equality between each quotient label and the corresponding original class label, including both tie extrema and the lexicographic maximum. This quotient uses the representative actions, even when members have different action sets.

For policy lifting, at concrete state u use the checked (u,r) matching action for the selected representative action, then recurse at the actual successor. For a scalar endpoint, the matching action must attain the same scalar value because class values are equal; its expected child endpoint is no worse in the relevant direction, and cannot be strictly better than the global extremum. It therefore attains exactly the requested endpoint. For a maximum endpoint the same argument first forces probability equality, then secondary-cost equality. At h=0 use the existing concrete proper optimal continuation witness. Randomization between the two lifted endpoint policies preserves the sharp threshold mixture. This proves preservation of supported faces and threshold optima under the stated conditions, not equality of arbitrary policy spaces. The proof is manuscript-level; no new Lean declaration is claimed.

The implementation verifies the entire supplied relation, requires explicit two-way representative pairs, reconstructs the quotient itself, and derives the action lift directly from the checked match records. The serial pilot runs on the CBS-16 stationary graph BEFORE CBS-17 action pruning. It checks the maximum endpoint and six supporting prices (0,1,2,5,10,100) at every horizon 0..16 and every original stationary state, with independent exact evaluation of each lifted selected action.

| Metric | Stationary graph | Mutual quotient |
|---|---:|---:|
| States | 85 | 59 |
| Actions | 1263 | 760 |
| Producer visits over registered pilot grid | 141456 | 85120 |

10115 exact all-state label comparisons and 17472 local concrete policy-lift checks passed. State count falls 30.59%; action count and producer visits fall 39.83%. An extra four-state example merges states with genuinely different action sets, yielding three states. The quotient is not yet wired into the CBS-18 proof session or chained with CBS-17 pruning. A simulation relation verified before pruning cannot simply be assumed valid on the retained graph: missing action matches need a separate checked construction.

## 4. Reproduction

From this directory with Node 22:
```sh
node audit.js > /tmp/cbs19-serial.json
diff -u serial-receipt.json /tmp/cbs19-serial.json
node stored.js build > /tmp/cbs19-packed.json
diff -u packed-serial.json /tmp/cbs19-packed.json
node stored.js replay > /tmp/cbs19-replay.json
diff -u packed-replay.json /tmp/cbs19-replay.json
node stored.js bench
```

The replay uses the frozen packed artifact and the externally pinned original model and query schedule. It does not call either dictionary producer, the table producer, continuation solver, relation discovery or stationary compiler. The original verifier reconstructs and checks the graph context. Both arms match the CBS-18 frozen replay including concrete witnesses. Nine rejection controls pass, including forged table values, bad references, duplicate and unused entries, corrupted transport mass, missing mutual relation direction and invalid class membership. Additional arithmetic checks cover split/scaled/reordered weights and zero memo capacity.

Execution in this session used the GitHub connector's isolated V8 runtime to load and run the exact JavaScript modules. The earlier CBS-18 frozen serial replay also matched without the optional hook. Local Node checkout was blocked by DNS (github.com could not resolve), and Lean was unavailable. Hosted Node qualification and timing must be checked separately. This is a CPU-only synthetic controller study.

## 5. Continuation gate

Qualify the encoding and memoization on all five CBS-18 controllers, including the two largest direct arms. Freeze packed streams, measure raw and gzip sizes, fresh-session and amortized replay wall/CPU time, peak memory and key construction overhead. Bound the value pool or demonstrate a safe fallback. Use paired same-engine benchmarks; stop if the cache costs more than it saves. Verify relation proof reuse and additional adversarial controls.

Implement the mutual quotient as a new independently checked CBS-18 session stage, with original proper continuation at the boundary and concrete state/time policy lifting. Formalize the local simulation/tie induction, quotient Bellman induction and lift theorem in Lean. Explore a fresh verified relation on the quotient/retained graph before any chained pruning. Preserve the CBS-17 fixed-basis intersection counterexample. Report a negative result if the quotient is not worth its proof cost. No GPU, hardware or cryptographic claims.
