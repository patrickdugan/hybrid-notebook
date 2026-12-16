# CBS-20: compose checked reductions and lift their policies

## Checked stages

The new session accepts the original proper continuation, an optional CBS-16 stationary proof, and an ordered sequence of mutual-simulation or action-pruning certificates. At each stage, the checker reconstructs the next graph itself.

For a mutual stage, `dag.checkedMerge` checks the entire simulation relation on the current graph. It requires equal continuation values and explicit simulation pairs in both directions between each class member and its representative. The representative's actions determine the quotient actions; projecting their exact integer probabilities determines the transitions. Each member's concrete action comes from the verified matching-action record.

A pruning stage runs `cp.verifyPrune` on its input graph. Every removed action needs a coupling to an action retained at that state. The certificate contains a fresh relation for that graph, with its own action indices and complete marginal checks. Certificates from earlier stages receive all of these checks again when offered on a later graph.

After a checker succeeds, diagnostic counters read the validated relation's action matches and transport edges. The implementation avoids a redundant second relation check for these statistics.

Discovery uses the existing conservative candidate limit of 12 and runs anew after every stage. The two principal orders are stationary quotient followed by mutual quotient and fresh pruning, and stationary quotient followed by pruning and a fresh mutual quotient. Each discovered relation passes the independent checker before its graph can enter the next stage. Global minimality remains outside the heuristic's guarantee.

## State maps and action lifts

Let the checked map before a stage be \(P\), with concrete action lift \(L(u,j)\). A new stage supplies a map \(M\) and a checked lift \(K(v,j)\) into its input graph. The checker constructs

\[
P'(u)=M(P(u)),\qquad L'(u,j)=L(u,K(P(u),j)).
\]

The checker derives the resulting original-state map and original-action lift from the checked stages. Every composed action index is checked against the original state's action row.

The CBS-19 simulation argument establishes equality of the scalar value and both probability extrema on each mutual class, along with the maximum probability and least cost among policies attaining that probability. Each stage preserves a selected extremal action's label. Applying this reasoning through the sequence gives a concrete state/time policy on the original graph. At an actual successor, lifting resumes from that concrete state. Execution uses its checked action; the proof permits the simulated action to have a different successor distribution from the representative's action.

The session uses the existing CBS-18 Bellman checks, query checks, and policy materializer. Its small new hook is the optional sixth `contextFactory` parameter to `prefix_cert.main`. This parameter is trusted program code. Certificate JSON cannot choose a factory. The public `session.main` wrapper supplies `compose.open`, which verifies and snapshots the untrusted graph and certificates before returning the private context. Existing CBS-18 callers retain their original path.

## Original continuation at horizon zero

The original all-state certificate is checked by `risk.verifySSP` before any new stage. Its lower and upper values agree, and its policy has a properness witness. Setup also establishes terminal value zero and a value of at least one at each nonterminal state.

At horizon zero the policy leaf uses that original continuation and its original value. A finite-horizon reduction may omit the particular original policy action. The original proper policy can resume after the deadline because its certificate refers to the original graph.

A fixture selects original action 1 for the continuation while pruning retains equivalent action 0. Its horizon-zero result is probability zero and cost two; at horizon one the lifted action achieves probability one with cost two. Forged continuation values and an invalid properness witness both fail setup.

The inherited stationary setup still applies its original continuation-membership check. The subsequent checked stages use the boundary contract described here. The frozen registered continuation certificates satisfy that initial stationary check.

## Stored replay and independent comparisons

Each `composed-NAME-proof.json` includes a shared original/stationary context, a packed stationary reference stream, both ordered stage proofs, and the packed table stream for each order. Claims are shared because their exact values coincide. The serial artifact also carries a bounded probe that repeats each order once.

Replay constructs the original graph from the externally pinned controller registry and checks the externally pinned horizon/threshold schedule. The replay adapters disable discovery, pruning production, stationary compilation, SSP solving, and table production. Every supplied relation, marginal, Bellman inequality, and selected policy witness receives independent checks.

The stationary reference stream receives Bellman verification. Cross-comparison expands its checked labels to every original state, then compares each scalar or maximum label against the corresponding composed class label. For every selected endpoint action at every represented positive horizon, a separate exact calculation evaluates the derived original action on the checked reference labels. These checks extend beyond the start state.

The existing materializer then builds the requested endpoint policies on the original graph. `risk.evalPolicy` checks their actual probabilities and expected costs. Results match the frozen CBS-17 endpoints and sharp threshold search paths.

The extra reference stream and all-state comparison belong to the audit bundle. An operational verifier needs the original context, chosen stage sequence, table stream, and claims. The composition benchmark extracts that complete payload for each arm before measuring it.

## Controls

Eleven deliberate invalid inputs are rejected. They cover a forged mutual class, an incorrect concrete action match, a missing reverse relation, a bad transport marginal, an unknown stage kind, a stale relation after pruning, a false original boundary value, an improper continuation, extra pruning claims in a mutual proof, and a forged face endpoint for each order.

The face fixture has two states with distinct concrete successor labels and different redundant action sets. At horizon one and threshold \(3/4\), both orders reproduce supporting price 2, mixture coefficient \(1/2\), and cost \(5/2\). The face probabilities remain \(1/2\) and 1. A rejected suffix commits zero rows; submitting the valid suffix afterward recovers both endpoints. A snapshot control mutates the caller's graph and stage certificate after setup, then verifies that the private session still evaluates the original policy correctly.

The mixed-basis obstruction from CBS-17 remains in force. These reductions use complete transition couplings on the supplied controller graph. Bell-coordinate dominance supplies no pruning rule in this implementation. Intersecting the two fixed-basis orders remains insufficient for a general switching invariant.

## Five-controller results

Both orders pass all five frozen schedules. Across the ten primary arms, the audit compares **613,634 original-state label tuples** and independently evaluates **1,064,960 selected concrete actions**. All 60 sharp/infeasible threshold claims agree with the frozen results. A tuple contains the two maximum-objective values or the three scalar-face values for one state, horizon, and table family.

| Controller | Stationary states/actions | Existing coupled states/actions | Mutual then prune states/actions | Prune then mutual states/actions |
|---|---:|---:|---:|---:|
| cap3-serial | 85 / 1263 | 85 / 1026 | 59 / 646 | 61 / 684 |
| cap3-full | 100 / 1456 | 100 / 1190 | 71 / 769 | 73 / 815 |
| phase-two-slot | 106 / 813 | 106 / 598 | 89 / 476 | 97 / 554 |
| cap4-full | 233 / 4710 | 233 / 3929 | 215 / 3802 | 215 / 3804 |
| cap4-strict-full | 213 / 4625 | 213 / 3708 | 179 / 2931 | 195 / 3351 |

For the serial controller, repeating mutual-then-prune makes no further reduction. Repeating prune-then-mutual first removes five more actions, then merges two more states. Its resulting graph is byte-identical, after integer serialization, to the 59-state/646-action graph from the other order. Reusing that graph's table proof with the extended lift passes the original-policy and all-state checks. This is a bounded empirical probe of these certificates; it supplies no general idempotence theorem.

Additional relations cost proof bytes and verification work. Serial mutual-then-prune reduces Bellman action visits from 32,832 to 20,672, while its packed context plus table grows from 116,924 to 137,943 bytes. For cap4-full the visit reduction is 754,368 to 729,984, and the packed context plus table grows from 1,891,361 to 1,990,684 bytes. These byte counts omit claim rows and the enclosing JSON record, and include the full original continuation and graph-reduction context. The benchmark measures complete operational payloads separately.

## Runtime diagnostics

The saved timing runs use Node v24.24.0 on an AMD EPYC 9V74 host with nine logical CPUs available to the process. One other Node process was performing exact qualification during these observations. External shared-host load was uncontrolled. Each arm starts in a fresh process; the measured replay includes JSON parsing, packed decoding, checked context setup, all Bellman suffixes, claims, and concrete policies. Original-graph construction and file reading are recorded separately. The cache settings are 512 values, 2,048 expression nodes, and 8,192 weak-map insertions.

| Case and samples per arm | Arm | Whole replay wall time, ms | Process CPU time, ms | Complete raw payload, bytes | Gzip payload, bytes |
|---|---|---:|---:|---:|---:|
| Serial, median of 3 | Coupled | 1765.081 | 3883.406 | 118460 | 21745 |
| Serial, median of 3 | Mutual then prune | 1222.505 | 2308.892 | 139484 | 23686 |
| Serial, median of 3 | Prune then mutual | 1785.963 | 3619.709 | 151720 | 24494 |
| cap4-full, 1 observation | Coupled | 50750.980 | 53542.122 | 1898461 | 473958 |
| cap4-full, 1 observation | Mutual then prune | 45698.703 | 49860.566 | 1997789 | 483555 |
| cap4-full, 1 observation | Prune then mutual | 45823.242 | 49834.529 | 1990398 | 483027 |

The serial samples have wide variation. Coupled wall times span 1.283–2.276 seconds, mutual-then-prune spans 1.043–2.502 seconds, and prune-then-mutual spans 0.913–1.875 seconds. One matched round reverses both comparisons. These observations support keeping the reductions optional while a deployment measures its own workload. A stable speedup or universal break-even point remains unqualified.

Prefix curves accumulate the measured phases and messages inside each original sample before taking medians. Each curve also records the differences between matching repetition indices. Marginal phase medians are retained as diagnostics; adding them would create a synthetic run. The curves exclude final claims and policy evaluation, whose costs remain in the whole-replay measurements. In the one cap4-full pair, the cumulative mutual-first curve stays below the coupled curve from zero-based message 12 onward; the prune-first curve does so from message 14. No serial prefix stays faster across all three paired samples.

The frozen workload includes the intermediate supporting prices visited during threshold search. Consumers that transmit fewer support tables need measurements of that smaller workload before adopting a break-even estimate from this experiment.

The complete payload grows in both measured cases. Peak process RSS for the serial arms is 145,880 KiB, 150,208 KiB, and 153,736 KiB, respectively; for cap4-full it is 288,588 KiB, 329,380 KiB, and 327,540 KiB. These maxima include dependency loading and original-graph construction. The number of runtime cache entries does not describe that full memory cost.

The scripts also time five repetitions of the unchanged query schedule after its table prefixes have been accepted. Those repetitions perform no new Bellman verification. Repeating an already checked threshold query therefore supplies no evidence that additional quotient proof setup has been amortized through fresh table work.

## Reproduction and scope

The root report records completed cases, timing evidence, compiler results, and final qualification status. From this directory:

```sh
node compose-audit.js controls > /tmp/cbs20-composed-controls.json
diff -u composed-controls.json /tmp/cbs20-composed-controls.json
node compose-audit.js replay cap3-serial > /tmp/cbs20-composed-serial.json
node compose-audit.js build cap3-serial
node compose-bench.js case cap3-serial 3
```

The replay/build commands accept all five registered case names. `build all` regenerates the artifacts and discovery diagnostics. Build also runs the independent reference producer over the large models' sequence of exact supporting prices before their stored proofs can be replayed.

Receipts contain raw and gzip sizes. Gzip bytes can change with the runtime's compression library; mathematical counters, decisions, and witness values must still compare exactly. Timing output stays separate from deterministic receipts.

The existing checker limits the horizon to 64; registered schedules use 8, 12, and 16. Cache limits count stored values, expression nodes, and weak-map insertions. Rational bit lengths, graph storage, total process memory, and temporary decoder allocations remain outside those bounds.

Resource-hardening the JSON parser and limiting arbitrary stage-sequence length remain separate work. The preservation result concerns supported scalar faces, their endpoint witnesses, and the lexicographic maximum used by the sharp reliability-threshold query. General equality of all available policies is outside its scope.
