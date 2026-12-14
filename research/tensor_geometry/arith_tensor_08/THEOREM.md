# AT-08: Effective stopping via support graphs and invariant ellipsoids

Parent: AT-07 at 17011dac74b2a5a860f4fd7fb41e6feedd38c5b3. The [parent cyclic theorem](../arith_tensor_07/CYCLIC.md) establishes uniform but generally noneffective finite-depth convergence and a phase-loop subclass. The present paper extends the effectively approximable cases to blind mixing components, including certain noncontractive individual edges, and supplies a separate rational forward-state ellipsoid checker. None of the results changes the physical calendar contract or its conditional lower endpoints.

## 1. Operational boundary and the undecidability audit

Use a finite graph of publicly known control vertices. Within a **blind free segment**, the controller can select a directed edge, apply its specified trace-preserving channel, and advance to its deterministic public successor. No output depending on the private state is visible to anyone who selects later edges in that segment. Hidden Kraus rows are summed before a continuation is selected. The permitted channels are part of the input; arbitrary access, inspection, reset or local gates on a sealed hidden register would change the menu. Independent external coins can be fixed or averaged, and do not improve the supremum of scalar scores over deterministic words. Abort is allowed, with reward zero. Terminal effects lie in [0,I]. As in AT-07, optimization is over finite terminating policies.

The exact probabilistic-automaton reduction in AT-07 CYCLIC.md is applicable to this sealed model. A row-stochastic matrix P gives the local measure-and-prepare channel with Kraus operators sqrt(P_ij)|j><i|, all in one hidden group. Rational Kraus representations can alternatively use the sum-of-squares expansion described in AT-07. Row sums prove completeness. The diagonal starting density encodes the starting distribution and the diagonal terminal effect encodes acceptance. A word's reward equals its automaton acceptance probability. No party may observe the hidden label or reset the automaton outside its menu.

Source: G. Rote, MFCS 2025, DOI 10.4230/LIPIcs.MFCS.2025.86, [Theorems 1(a), 2(a), and 7](https://drops.dagstuhl.de/storage/00lipics/lipics-vol345-mfcs2025/html/LIPIcs.MFCS.2025.86/LIPIcs.MFCS.2025.86.html). The strict-cutpoint theorem together with the amplifier at output threshold 1/2 yields rational instances promised to have supremum <=1/2 or equal to 1. The amplifier's transition data vary between instances; it does not preserve the fixed-matrix result. Any universal sound terminating two-sided approximation algorithm of interval width below 1/4 would distinguish the alternatives, as would a universally converging effective proof enumeration paired with finite-word search.

The strictly positive matrix case of the original strict-cutpoint problem is compatible with a computable value: deciding whether a computable real is exactly at a threshold is a different problem. A uniform promised separation would decide the amplified problem. Thus the amplified instances cannot all admit the effective uniform-block property below. No new undecidability theorem is assumed for arbitrary hardware or unrestricted LOCC.

Negative control: two equiprobable hidden labels 0 and 1. At the only decision, A accepts label 0 and B accepts label 1; both terminate. Blind value is exactly 1/2; observing the label before the decision gives value 1. Giving separate choices to hidden rows is unsound.

## 2. A decidable uniform-block contraction property

Take a finite directed control graph with m vertices and a common hidden alphabet of d states. Each free edge has a rational row-stochastic matrix P. Start the test from every control vertex of interest; the implementation conservatively starts from every supplied vertex. Reachability pruning is allowed before certification if all segment entry vertices are accounted for. Matrix entries are represented exactly by integer rows with one common positive denominator per matrix.

For stochastic M define the Dobrushin coefficient

    delta(M) = max_{i,j} TV(M_i,M_j)
             = 1 - min_{i,j} sum_k min(M_ik,M_jk).

Writing a normalized signed difference as the difference of two probability distributions and expanding their product mixture shows TV(xM,yM)<=delta(M) TV(x,y). Basis distributions attain the coefficient. In particular delta(M)<1 iff every pair of rows has intersecting support.

Represent a subset of hidden labels by a nonempty bitmask. For a matrix P let F_P(A) be the union of the supports of its rows indexed by A. Positivity gives support(row_i(PQ))=F_Q(support(row_i(P))). If A and B meet, their images continue to meet, because every row has nonempty support.

**Pair support graph.** Start at (v,{i},{j}) for every vertex v and distinct i,j. Follow an edge P:v->w by mapping the two supports to F_P(A), F_P(B). Discard the successor if they intersect. Canonicalize the unordered pair. These are exactly the still-disjoint row pairs of all admissible products. Each reachable graph cycle, together with its prefix from a root, is a finite checkable countercertificate: repeat its edge word to keep one pair disjoint at arbitrary lengths. Conversely if there is no cycle the reachable graph is a finite DAG. If its longest path from any root is ell (counting edges), every product of b=ell+1 edges is scrambling, i.e. has all pairs overlapping. This b is the smallest positive uniform block length. When there are no roots set b=1; if no admissible words of length b exist, the conclusion is vacuous. A pair graph has at most m(3^d-2*2^d+1)/2 states.

If q is the minimum positive entry of the edge matrices (q=1 for no edges), every positive entry of a length-b product is at least q^b by the path expansion. Thus any product of b edges has delta<=1-q^b. The bound is rational and may be loose. For small b exact enumeration of admissible products computes the largest delta. A cycle shows failure of this particular uniform all-distributions condition, not undecidability or failure of every reachable-set certificate. Resource exhaustion returns UNKNOWN, not a negative verdict.

## 3. Reset certificates with an inaccessible reference

A pairwise coefficient on probability distributions is not by itself a proof of trace-norm contraction with arbitrary quantum side information. For a stronger, sufficient reference-safe certificate use the all-row common minorization

    theta(M) = sum_j min_i M_ij.

If theta>0, write M=theta * 1*pi + (1-theta)*Q, where pi_j=min_i M_ij/theta and Q is stochastic when theta<1. For measure-and-prepare channels this is a convex decomposition into a constant preparation channel and another channel. It holds on arbitrary input operators, including off-diagonal terms (both component channels dephase them). A block with theta=1 is exactly a reset.

More generally, suppose a free block channel on memory A has the decomposition Phi=theta R_sigma+(1-theta)Psi with R_sigma(X)=Tr(X)sigma, and acts trivially on the rest E. For two joint states with the same E marginal the reset parts agree. Contractivity of CPTP maps yields

    D((id_E tensor Phi)rho,(id_E tensor Phi)sigma') <= (1-theta) D(rho,sigma'),

where D is half the trace norm. This proves the required bound on the same-marginal fiber. Free channels must preserve the untouched marginal; use the entire untouched reference and remote/side memory, not just the hidden register's reduced state. A general quantum channel decomposition can be checked via its Choi matrix. The code implements the classical measure-and-prepare subclass only.

Decide existence of a uniform common-reset block by using the same support graph construction with all d singleton supports as the root family. Propagate every support by F_P, deduplicate identical supports, and drop a node once the intersection of **all** supports is nonempty. Such an intersection persists. A reachable cycle proves failure of uniform common minorization; otherwise the longest bad path plus one is the smallest uniform block b. There are finitely many support families, though their number can be large. A common positive column in each length-b product gives theta>=q^b. The exact enumerator computes max(1-theta) when tractable. Pair and reset checks need not agree: the three rows proportional to (1,1,0), (0,1,1), (1,0,1) give delta=1/2 and theta=0 in one step, and theta=3/4 after two steps.

## 4. Shortening and finite two-sided value certificates

Suppose every legal b-edge block contracts on the invariant admissible fiber by a common kappa<1. Set L=b*n, n>=0. For a free word of length >L retain its last L edges and replace its prefix by a simple control path from the original entry vertex to the suffix's starting vertex. There exists such a path of length <=m-1; all its edges must be legal free edges. The two states entering the identical suffix lie in the same invariant fiber and are at trace distance <=1. Contract over n blocks to get final distance <=kappa^n. The final control vertex is identical. Shorter words can be kept. For a terminal effect between zero and identity the reward difference is at most this distance. Thus

    0 <= V_inf - V_(m-1+b*n) <= kappa^n.              (A)

The proof is uniform in the entry state in the declared fiber. Free actions must genuinely have zero charge for this objective and must not affect any future permission except through the encoded control vertex. Timing, energy, memory lifetime or private records with consequences outside that vertex invalidate an unqualified shortening. A controller can retain the virtual original word in free classical bookkeeping to select its original continuation. No actual hidden state or observed private output is supplied to it.

**Explicit suffix bracket (classical).** For a fixed entry distribution, enumerate every legal terminal word of length <L. For each reachable vertex and each length-L suffix ending at a terminal, compute an upper reward by maximizing over all distributions at the suffix start (the maximum of the product's row rewards). Compute a feasible lower reward by executing a shortest path to that vertex followed by the suffix. Include zero for abort. Take maxima of all corresponding upper and lower rewards. Every longer original word is covered by its last L edges. Hence lower <= V_inf <= upper even without a contraction proof. Under the contraction premise the interval width is <=kappa^n because each upper/lower suffix pair differs by at most this much; the short-word pairs are equal. The lower word has length <=m-1+L. The implementation returns exact rationals and a witness word. An unfinished enumeration returns UNKNOWN. A reachable-set-specific upper could be tighter than maximizing over the whole simplex.

Example: two control vertices alternate identity and [[3,1],[1,3]]/4. Individual identity has delta=1, but the minimal block is b=2 and its exact contraction is 1/2. Start at vertex zero in hidden state zero and only permit stopping there with reward on state one. At L=20, the lower word uses 20 edges, lower=1023/2048, upper=1025/2048 and width=1/1024. The actual supremum is 1/2, approached from below. A single permutation loop lacks any uniform mixing block but the suffix bracket can still give an exact value one.

## 5. Paid/free composition

Consider the AT-06/07 finite menu, partitioned into free blind segments as in section 1 and paid instruments with finite public outcome sets. Each paid action has conditional expected charge between delta I and cmax I in the operator order, with delta>0. The graph can be augmented with all public schedule-control state; require a uniform bound m on free vertices, a common block b and kappa<1 across segments. Each allowed paid action and terminal effect is fixed by the menu. Paid instruments may change dimensions, reveal observations and select subsequent segments adaptively. No other unpriced visible instrument or private control exists inside a blind segment. Scalar reward is alpha times all-run terminal overlap minus the total charged cost, alpha>=0; free abort is admissible.

Let V be the supremum over finite policies and B_K restrict only the paid count to K, leaving free blind words unbounded. AT-07 CYCLIC.md's multiplicative comparison, scaled to reward alpha, gives V-B_K <= alpha*(1-delta/alpha)^K when 0<delta<alpha. For completeness: for t=(1-delta/alpha)^(K-1), at a paid edge the induction bounds a continuation by (1-t) times the capped continuation plus alpha*t. Subtract the actual charge c>=delta and compare to the identical paid action in the capped policy. The residual is at most t(alpha-c)<=alpha*t*(1-delta/alpha). At free steps the paid index is unchanged. Stops and abort satisfy the comparison; induction over the finite original policy proves it without assuming an optimizer. Nonnegative capped optimum permits increasing the coefficient of B_K as t decreases. If alpha<=delta no paid action is needed for positive improvement. AT-04 THEOREM.md also gives the pre-action residual-tail bound (alpha-delta)*p_(alpha/delta-1)(K) for alpha>delta. Use the smaller of these two valid bounds, denoted E_paid(K).

For a finite policy with <=K paid actions, shorten all maximal free segments by (A). At the i-th stage (i already-paid actions, 0<=i<=K), the conditional remaining score of any fixed continuation is a linear effect, with spectrum in [-(K-i)cmax, alpha], including all flags and failures. This follows from completeness and the bounded charge at each of at most K-i future paid actions. A normalized state perturbation of trace distance epsilon changes that effect's expectation by at most [alpha+(K-i)cmax]*epsilon, using the shifted effect divided by its range. The same bound holds summed over public histories, weighted by their actual reach probabilities (sum <=1). Compare hybrids replacing one stage's free segments at a time while keeping each subsequent outcome-contingent policy fixed. This does not postselect or compare incompatible normalized branches. Replacing a segment retains its ending public vertex and original virtual history for future control. With epsilon=kappa^n, total loss is at most

    E_free(K,n) = [(K+1)*alpha + cmax*K*(K+1)/2] * kappa^n.

In particular for N=K+(K+1)*(m-1+b*n) actions,

    0 <= V - V_N <= E_paid(K) + E_free(K,n).          (B)

Uniformity is required on actual full states in each relevant invariant fiber, including the inaccessible reference. Classical pair certificates suffice only for the classical uncorrelated probability-state model; use the reset certificate or a direct quantum fiber proof for arbitrary references. The policy dimension and action permissions must fit the declared finite menu, and no charged free duration may be silently removed. The result controls scalar scores, not an arbitrary equality-constrained endpoint.

With finite rational channels/effects and bounded finite branching, exact depth-N enumeration gives a computable two-sided approximation. With algebraic data use effective arithmetic. Merely finding a feasible finite-depth policy does not permit adding the horizon error to its score as an upper bound. One needs the exact finite-depth optimum or a verified upper bound on it. The complexity of naive enumeration is potentially enormous; the horizon proves termination, not efficiency.

Example: alpha=1, delta=1/4, cmax=1/2, m=b=2, kappa=1/2. Split tolerance 1/1000 into equal budgets. The exact planner returns K=27, n=19, 39 free actions per segment and N=1119, with total certified scalar error 15081660710843/18014398509481984 < 1/1000. This is an arithmetic horizon fixture, not an enumerated adaptive quantum optimum.

**Strict constraints.** Combine (B) with AT-04 CONTINUATION.md's supporting-multiplier argument. Suppose a strictly feasible finite protocol of cost C_s has fidelity margin s_f>0 and margins s_j>0 for resource ceilings, and L0<=M is a nonnegative valid cost lower bound. The multiplier region for minimum cost at the original thresholds may be restricted to alpha*s_f+sum l_j*s_j<=C_s-L0. If each additional resource charges only at paid actions, at most qmax_j per use, use reward cap A=(C_s-L0)/s_f and uniform cmax'=cmax+sum (C_s-L0)/s_j*qmax_j. Use (B) with those caps and the same positive base tariff. Increase the horizon to contain the strict feasible protocol. Its free words need not be shortened. Both capped and unrestricted duals then have the same compact multiplier region and their support values differ by at most the computed error; subtract the duals to bound M_N-M. This is conditional on the strict feasibility and free coin mixing assumptions of AT-04, including all-run reference preservation. A perfect-fidelity endpoint or active constraint without strict slack is not covered.

## 6. A complementary exact ellipsoid certificate

AT-07's disk proof is a family of dual score effects. Here use a separate forward reachable-state invariant for a real affine blind system, which may be a valid coordinate model of a channel if that translation is supplied. At vertex v choose center c_v and positive definite real symmetric metric P_v with ellipsoid E_v={x:(x-c_v)^T P_v(x-c_v)<=1}. Require the initial state to be inside. An edge x' = A x + b from v to w has d=A c_v+b-c_w. A sufficient containment witness is a nonnegative rational lambda with

    [[lambda P_v - A^T P_w A, -A^T P_w d],
     [-d^T P_w A,              1-lambda-d^T P_w d]] >= 0.      (C)

Indeed its quadratic form at [z,1] is 1-(Az+d)^T P_w(Az+d)-lambda*(1-z^T P_v z). For z in the parent ellipsoid, nonnegativity implies containment. No necessity or certificate completeness is claimed. For terminal affine reward offset+ell^T x and proposed upper U, a sufficient witness is eta>=0 with

    [[eta P_v, -ell/2],
     [-ell^T/2, U-offset-ell^T c_v-eta]] >= 0.                 (D)

The same quadratic-form argument proves the terminal bound. These conditions cover every iterate by induction, even infinitely many possible finite paths. Exact rational PSD tests use symmetric Schur elimination: a positive pivot permits the Schur complement; a zero pivot needs a zero row. Verify P_v strictly positive definite. Exact forward path evaluation gives a lower value.

The new checker certifies 3/4 exactly on an anisotropic rotation preserving x_1^2+4*x_2^2<=1. From (1,0), one edge A=[[0,-2],[1/2,0]] reaches (0,1/2); the reward 1/2+x_2/2 attains 3/4. Use lambda=1, eta=1/8. The rotation is not a strict contraction in its invariant metric. This is an independent affine example, not a claimed quantum implementation or replay of the parent's disks. The checker rejects tampered bounds, transitions, metrics and initial states.

## 7. Formal and empirical scope

These are mathematical proofs; no new Lean declaration has been compiled here. The exact tests in contraction.js and ellipsoid.js cover the stated finite arithmetic, not the full quantum fiber theorem or calendar translation. The AT-07 private-history theorem remains scoped to its flat-reference subclass. Arbitrary privately observed free instruments, general nonflat reference extensions, singular tolls on moving supports and general physical schedule reductions remain open. The undecidability obstruction forbids a universal effective termination guarantee. The compiler should return explicit lower/upper intervals where available and UNKNOWN otherwise.
