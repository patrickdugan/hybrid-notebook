# ARITH-AMPLIFICATION-01: reciprocal costs and sharing obstructions

Date: 2026-12-14. Scope: standalone mathematical research note, CPU-only. Base: b9b49778be334b817085ff445ef5102b12f4e96e. No prior campaign files changed. This is a restricted model theorem and an audit of a proposed universal principle, not a proof of a new number-theoretic result.

## 1. Source and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, released December 12, 2026: https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/paper.pdf .
Tokuhiro Eto, *Reading OpenAI's Proof of the Extended Riemann Hypothesis*, v1 December 13, 2026: https://hexagonmath.org/2612.01637v1 . See sections 6.11, 8.1, 9 and 11. The exposition gives an inverse-frequency radial cost and identifies the possible connection to the quadratic cost of the shortened Alpöge-Claude theta-lift proof as open. See also Michael Rubinstein's exposition and verification links: https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/ .

The present note derives a lower bound for a specified charging model motivated by that exposition. It does not establish that the full placed-tensor tag calculus embeds into the model. The original OpenAI manuscript was located; its full text was not available through the web reader in this run. No claim of novelty over all related convex optimization literature is made.

## 2. Reciprocal-budget theorem

Let m>=1, S>0, and f_i>0 be frequency floors for m separately charged, momentum-consuming tags. Assume sum_i f_i<=S and cost C>=sum_i 1/f_i. Then C>=m^2/S. The bound is sharp, attained when all f_i=S/m and the cost is exactly the stated sum.

Proof: Cauchy-Schwarz gives (sum f_i)(sum 1/f_i)>=m^2. Equality forces equal frequencies and full use of S. For positive weights c_i and a_i, the same argument gives
    min_{f>0, sum a_i f_i<=S} sum c_i/f_i = (sum sqrt(a_i c_i))^2/S,
with f_i = S sqrt(c_i/a_i)/(sum sqrt(a_k c_k)).

The reciprocal cost has a geometric origin in a radial measure: on a ray with positive horizontal component s(u), integrating dr/r^2 over r>=f/s(u) gives s(u)/f. In dimension d the measure ||x||^{-(d+1)} dx has the same radial density r^-2 dr times angular measure. Thus increased spatial dimension alone cannot change the exponent within a model retaining this homogeneity and separate charging. This does not establish a higher-dimensional ATG theorem.

For a power cost C>=sum f_i^{-nu}, nu>0, Jensen gives C>=m^{1+nu}/S^nu. The exponent comes from radial homogeneity and conservation of total momentum. It is not a consequence of the number of spatial dimensions by itself.

## 3. Shared sources: exact convex dual

Let A be a nonnegative J-by-I incidence matrix with every column used, c_i>0, S_j>0. A source i has frequency f_i>0 and one global cost c_i/f_i. Every output row j has momentum budget (Af)_j<=S_j. Define
    P = min_{f>0, Af<=S} sum_i c_i/f_i.
Then
    P = max_{lambda>=0, lambda.S>0} (sum_i sqrt(c_i (A^T lambda)_i))^2/(lambda.S).
For any lambda, Cauchy-Schwarz gives the lower bound because sum_i (A^T lambda)_i f_i <= lambda.S. Existence of a primal minimizer follows from column coverage (finite upper bounds), a feasible positive point, and divergence at zero. A sufficiently small positive vector is strictly feasible. Convex KKT conditions supply lambda>=0 with c_i/f_i^2=(A^T lambda)_i and lambda_j((Af)_j-S_j)=0. These imply equality in both inequalities and attain the maximum. The formula is exact even when some row prices vanish. It is a standard convex allocation identity, applied here as a diagnostic for tag sharing.

For n outputs with m distinct unit-cost sources in each row and unit momentum budgets, let D be the maximum number of rows using a source. Summing the one-row inequalities gives C>=nm^2/D. Disjoint rows attain nm^2; identical rows attain m^2. Thus a per-output square law cannot be inferred from a per-source price unless reuse is controlled or weights account for all incidences.

If source i provides r_i tags in one output, and each consumes f_i of the budget, the exact one-row formula is (sum sqrt(r_i c_i))^2/S. For unit prices and 1<=r_i<=R, it implies C>=m^2/(RS), m=sum r_i. When one source provides all m tags, f=S/m gives C=m/S: an explicit linear-cost countermodel to unrestricted sharing. If one source pays momentum only once, even this bounded-capacity conclusion need not hold.

The countermodels concern the specified allocation axioms. They do not demonstrate that tag reuse is legal in the ERH construction.

## 4. Arithmetic countermodel to overly broad axioms

Take a finite prime set P excluding auxiliary q, and B=product of primes in P. The integral map B^m I_n has full rank modulo q, its entries have prescribed scalar valuations m at P, and its determinant has valuation nm at each prime. Its determinant log height is nm log B, linear in m. This example satisfies ordinary product-formula accounting and residue nondegeneracy. It pays for all divisibility in the main term, so it lacks the fixed-cost surplus amplification needed for the prime-distribution argument. It rules out a quadratic lower bound based only on divisibility, residue rank and global scalar height.

## 5. Conditional direct discrepancy theorem

Suppose a signed normalized prime discrepancy Delta(X) obeys, for an admissible integer m,
    m Delta(X) <= A + B m^2/X
with A,B positive constants independent of X and m. Suppose an admissible m can be chosen within fixed multiplicative factors of sqrt(X) for all large X. Then Delta(X)=O(X^-1/2). With unrestricted continuous m the right side after division by m is minimized at m=sqrt(AX/B), yielding 2 sqrt(AB/X). A matching lower inequality is needed for an absolute-value estimate. If instead the upper bound has A m^eta, 0<=eta<1, one gets O(X^{-(1-eta)/2}) from m of square-root size (other choices may improve it). These are conditional ledger statements, not estimates derived directly from the actual ERH activation theorem. Its analytic prime-excess condition and geometric nondegeneracy need separate verification. In particular, the existence of zeros on the critical line cannot alone establish a universal quadratic cost.

## 6. Concrete next theorem obligations

ATG-A: extract the actual momentum-splitting and angular-budget definitions, and establish whether there is a per-output injection into positively charged incidences. If sources are shared, quantify the effective row prices or prove a weighted analogue of bounded reuse. If high signals supply multiple tags, model their cost separately. Only then can the reciprocal theorem yield a lower bound for that construction.

AC-A: from the shortened theta-lift proof, identify the exact dependence on tower length of the level/degree contribution after main-term cancellation. Prove an independent lower bound or produce a compressed-tower counterexample. A growing upper bound is insufficient for a converse.

BRIDGE-A: find a common conserved positive resource and price law, or establish that the two constructions belong to different resource models. A bridge requires actual maps preserving the relevant arithmetic valuations and cost, not merely matching exponents.

DIRECT-A: isolate a finite-scale activation inequality for arbitrary prime windows, including sign, error terms and admissibility; combine with geometric nondegeneracy and test whether a direct discrepancy estimate follows.

## 7. Reproduction and status

Run node check.mjs from this directory. receipt.json records exact rational tests (finite examples, not a substitute for the proofs). Tested using a V8 isolate with the same JS source, no packages, no paid compute. The GitHub blob manifest lists immutable content IDs. Lean formalization and full-source semantic audit remain outstanding. No GPU/QPU/Colab used.
