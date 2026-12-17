# Proof dependencies and assumptions

The paper uses numbered statements and descriptive section titles. This graph identifies the direction of dependence. A double implication at the end uses the global statement in each direction separately.

```mermaid
flowchart TD
  EF[Explicit formula and zero count] --> S[Spectral series for B and smoothed B]
  M[Compact support and multiplier zeros] --> S
  S --> U[Trace class and exponent upper bound]
  S --> I[Isolation on every terminal interval]
  Z[Fixed-line zero density] --> I
  P[Hadamard product and Abel summation] --> V[Theorem 1 local variance limit]
  I --> V
  V --> D[Dyadic criterion above square-root length]
  I --> C[Unit-interval compression]
  S --> N[Independent density-free averaging]
  N --> C
  C --> R[Theorem 2 repair limits]
  U --> R
  I --> L[Terminal scalar lower bound]
  A[Centered stencil contraction] --> L
  L --> R
  R --> Q[Theorem 3 rational decision]
  E[Tilted periodization and Euler-Maclaurin] --> Q
  Z --> H[Finite-filter corollaries]
  E --> H
  S --> H
  EF --> B[Compensated periodic arithmetic identity]
  M --> B
  B --> K[Sieve and moment FFT with enclosures]
  K --> F[Parseval tail and exponential images]
  F --> G[Gram factor and folded grid bound]
  F --> W[Terminal two-point controls]
  F --> J[Padded reconstruction]
  A --> J
  X[Backward displacement bound] --> G
  X --> J
  G --> Y[Computational result 4]
  J --> Y
```

The incoming arrows from local isolation and density-free averaging to compression indicate alternative lower-bound proofs. The latter addresses the continuum alone. The numerical branch has no arrow into the asymptotic branch. External RH verification reports have no arrow into either branch.

## Assumptions by claim

1. **Classical inputs.** Functional equation, entire order-one completed zeta function, zero-free strip boundary, zero count, explicit formula for even analytic tests, and Ingham's density theorem at a fixed real part. See the source audit and bibliography. The limit proofs allow the constants to depend on the chosen zero. Neither the ordinate of a first counterexample nor a uniform separation of all zeros is assumed.
2. **Unconditional analytic implications.** The strip multipliers preserve each nonreal frequency. Multiplicity is combined before taking norms. The series is absolutely summable in trace norm on each compact horizon. The signed arithmetic formula is a consequence of the explicit formula. The short-window lower bound projects away finitely many competitors. Only after the lower limit in height is taken does one take the supremum over the chosen zero. These steps give equality of exponents with the unknown parameter δ without setting it to zero.
3. **Original mesh.** ATD-17 uses the left endpoints at step 1/[6144(T+1)³] and integer horizons. The proof in the paper works directly with a terminal section of this grid. The earlier integral reconstruction is checked separately in analytic-audit.md. The upper bound uses the product of opposite-growth norms. For the reverse implication even two coordinates suffice once the terminal sampled maximum has the correct exponent. Weighting by a polynomial reciprocal cannot change a positive log exponent. The logarithm includes one to allow zero repair.
4. **Logical equivalences.** If every zero is on the line, the spectral Gram expansion gives zero repair and accepted decisions at all heights. Conversely, the limit formulas turn subexponential upper bounds on any unbounded subsequence into δ = 0. Symmetry then puts every zero on the line, including any real-frequency locations deleted by the filter. No such subsequence is constructed by the independent argument. For local variance, it suffices to use primes in the terminal window because subtracting a constant removes all earlier jumps.
5. **Computation versus existence.** The bit-cost proof concerns values of the integer horizon and precision. Its complexity is not polynomial in the bit length of the horizon. In the variable-filter variant the rate parameter is an input. An algorithm of the horizon alone requires an efficiently computable schedule. Constant errors are used with slack. Exact sign testing of a transcendental eigenvalue is unnecessary. The implemented certificate code uses enumeration. The tilted transform is a separate constructive algorithm and has no reported timings.
6. **Validated arithmetic.** The prime sieve, interval elementary functions, packed transform and signed background are implemented on a finite supported range. The grid and continuum results require the stated analytic error bounds and correctly executed integer arithmetic. The exact stored trace numerators, rounded display bounds and cache hashes serve different purposes. Hashes pin bytes. They cannot establish analytic error estimates. Benchmark times and memory are observations. Small non-interval reference comparisons are diagnostics.
7. **Separate external inputs.** The Platt–Trudgian computation enters only a comparison in the last main section. The proof reports cited in related work enter only a logically separate implication. No external formal RH project was replayed locally. A zero-free region in the analytic audit supplies a weak independent asymptotic bound. It is unnecessary to the equivalences.
8. **Formal boundary.** See formal/README.md for the named statements and formal/axioms.json for the axiom audit. The Lean library establishes finite repair optimality, bounds under compression and perturbation, exact displacement identities, rounding estimates, and a signed summable Gram inequality. It does not prove the zero-density argument, arithmetic identity, all-order stencil lemma, complete implementation, or numerically instantiate the hypotheses. The handwritten audits and executable checks complement it.

## Review map

- analytic-audit.md covers the inherited lineage, analytical obstructions and alternative limit arguments.
- theorem-review.md checks the analytical deductions and the complexity appendix. filter-review.md checks the two additional finite-filter corollaries.
- numerical-audit.md checks the interval and reconstruction arguments, including high images and unsuccessful attempts to certify matrices without corrections. grid-review.md checks the folded tail, last refinement and two-point control by independent calculations.
- sources.md records citation checks, source status and limits on novelty claims.
- ledger.md records rejected inferences and the remaining estimates.

These are separate model reviews. Some reviewers handled more than one subject. None constitutes external peer review.
