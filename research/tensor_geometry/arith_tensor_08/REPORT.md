# AT-08 preparation results

The new effective subclass complements the rotation/descending-edge modulus in AT-07. It decides uniform finite-window scrambling for a supplied classical stochastic graph by an exact finite support test. A stronger all-row reset mode supplies a reference-safe certificate for measure-and-prepare memory channels. It also returns finite cycle countercertificates when this sufficient property fails. The graph is potentially exponential in hidden-state dimension.

The deterministic arithmetic replay passed 14 contraction tests and six ellipsoid tests. The seeded family covers 160 two/three-state models, 320 pair/reset checks, 316 independent exact window product cross-checks, four generated cycle certificates, and 160 actual-word shortening checks. Separate fixtures test transient cycles, resource limits, invalid matrices, hidden observation and exact rational brackets. These are bounded tests, not an exhaustive quantum audit.

| Free graph | Pair block | Common-reset block | Exact contraction at reset block |
|---|---:|---:|---:|
| Alternating identity/mixing | 2 | 2 | 1/2 |
| Deterministic eventual reset | 2 | 2 | 0 |
| Three pairwise-overlapping rows | 1 | 2 | 1/4 |
| Permutation loop | None | None | Not applicable |

The alternating fixture's exact suffix bracket is [1023/2048, 1025/2048], width 1/1024. The independent permutation fixture has an exact value despite failing uniform contraction. The joint paid/free arithmetic fixture has cap 27 paid uses, 19 free mixing blocks per segment, total horizon 1119 and exact scalar error 15081660710843/18014398509481984 < 0.001. That entire horizon was not searched. The anisotropic affine rotation receives an exact ellipsoid bound 3/4 with a one-edge feasible witness. It is not a quantum channel example.

The proofs are analytical. Node-compatible JavaScript was executed in V8; receipt replay from remote text is checked separately at handoff. No new Lean proof was compiled because Lean/Lake is unavailable in this preparation environment. No AT-07 archive replay or new physical calendar calculation was performed. The parent branch was initially absent and became available before this work was committed; the actual parent is the published AT-07 commit. The formal and physical boundaries are specified in THEOREM.md. The full six-hour continuation has not been launched.
