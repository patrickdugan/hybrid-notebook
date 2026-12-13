# TGB-MT04: Exact finite nonbinary compression on laminar timelines

**Result:** arbitrary-dimensional independent reference ports on a laminar timeline have an exact finite fixed-profile acceptance formula and exact expected-spacetime convex frontier. A spectral majorization recursion is a general upper bound; for laminar schedules a causal diagonal instrument attains it. This extends the MT03 three-port triangle to arbitrarily deep nesting and arbitrarily many disjoint siblings, including shared endpoints and coextensive ports. General crossing nonbinary schedules remain open. No priority claim or physical gate-complexity claim is made.

## 1. Model and notation

Retain the MT02/03 contract: the trusted source sends one half of an independent normalized maximally entangled pair of integer dimension d_i at arrival s_i, and the device returns its other endpoint at deadline t_i>s_i. The verifier may undo an independently specified known unitary on each port before testing its Bell projector. Measurements are deferred; there is no verifier feedback, early termination, postselection, or access to prior outputs or private references. All quantum systems crossing a temporal cut are counted, including quantum communication, carried ancillas and reused environments; classical histories are free. The encoder and decoder at each event boundary are instantaneous in this ideal model. Caps apply to the intervening positive-duration segments. Additional cap changes within a segment can be included as events with no port arrival or departure; the current finite verifier accepts caps on endpoint-defined segments only. The objective is the unconditional all-pass probability and, subsequently, expected integral of counted binary width.

Write D=product_i d_i. The schedule is laminar when each pair of open residence intervals is disjoint or one contains the other. Intervals sharing a boundary are allowed. Order equal-time departures before arrivals; within departures close inner intervals before outer ones, and within arrivals open outer intervals first. Choose a consistent order for identical intervals and close in reverse order. This produces a stack on laminar schedules. Intermediate artificial event cuts at equal times have no capacity constraint. For a positive segment j, c_j>=1 denotes its memory dimension cap (normally c_j=2^b_j with integer width b_j).

## 2. A general upper bound by compressed prefix Gram spectra

For a pure refined branch psi of the external reference-output tensor, write S_j for the support of its chronological prefix reduced state at each positive-duration cut. Its dimension r_j is the temporal flattening rank. The branch factors through the actual counted memory, so r_j<=c_j. Prefix supports are nested: S_next is contained in S_prev tensor the newly included external legs. This follows by projecting onto the orthogonal complement of S_prev: that projection annihilates psi, so also annihilates the support of any larger prefix. No cap is needed at artificial intermediate equal-time cuts.

Use the unnormalized target Phi= tensor_i sum_x |x,x>, of squared norm D. Project its prefixes successively onto S_j, using an isometric code for the retained prefix. Future, not-yet-arrived pairs stay factored out. At a given cut the remaining coefficients of the projected target are a linear map M from the active future output factors to the current prefix code. Let X=M^*M, a positive operator on the active factors. Start with X=[1]. Operations before applying the next prefix support projector are:

- Arrival of a dimension-d port: include its reference leg in the prefix. The new Gram operator is X tensor I_d.
- Departure of a dimension-d port: move its future output leg into the prefix code by reshaping the coefficient tensor. The new Gram operator is the unnormalized partial trace Tr_d X over that departing factor.
- Imposing a prefix support of dimension at most c: replace the current Gram operator by M^* P M for an orthogonal projection P of rank <=c. This is positive, dominated in Loewner order by M^*M, and has rank <=c.

These updates follow directly by writing the coefficients and summing over prefix indices. Changing prefix bases is an isometry and leaves the Gram spectrum unchanged. They remain valid if the device implements an arbitrary adaptive instrument, since the argument concerns each fully refined branch and its external tensor. At the end the scalar Gram value is the squared norm of the target projected onto the nested support restrictions; since psi belongs to those restrictions, Cauchy-Schwarz bounds its squared overlap with the normalized target by that scalar divided by D.

Let v be the decreasing eigenvalue vector of X, padded by zero entries to the active joint dimension. For nonnegative decreasing vectors of equal length use weak majorization x <=_w y to mean every prefix sum of x is <= the corresponding prefix sum of y. Consider three scalar operations:

    E_d(v): repeat each entry d times,
    T_c(v): retain the first c entries and replace the rest by zero,
    G_d(v): sum each consecutive block of d entries into one entry.

All preserve decreasing order and weak majorization. For E_d the prefix sum at kd+r (0<=r<d) is (d-r)S_k+r S_(k+1) in terms of the original prefix sums S_k. For T_c the relevant prefix length is min(k,c). For G_d the kth prefix sum is the original kdth prefix sum. Tensoring X with I_d has spectrum exactly E_d(v). A rank-c projection compression is weakly majorized by T_c(v), by the min-max eigenvalue inequalities for positive operators. For departure, Ky Fan's maximum principle gives

    sum of largest k eigenvalues of Tr_d X
      = max_{rank(P)=k} Tr[(P tensor I_d) X]
      <= sum of largest kd eigenvalues of X.

Thus the departing Gram spectrum is weakly majorized by G_d(v), irrespective of which active factor departs. These comparisons compose by weak majorization monotonicity.

**General spectral upper bound.** Start with vector [1] and apply E_d on arrivals, G_d on departures, and T_c at each constrained cut. Denote its final single entry by M_g. Every normalized pure branch satisfying the caps has Bell acceptance <= M_g/D. Averaging proves the same bound for an arbitrary admissible physical instrument. M_g is an integer. No enumeration of branch histories or phases is needed. This upper bound is valid for crossing as well as laminar schedules. It can be combined with the MT03 multicut bound by taking their minimum.

## 3. Exactness on laminar schedules

At each event order the active labels lexicographically by the stack of arrivals, the newest coordinate varying fastest. The vector recurrence has a direct combinatorial meaning: an entry counts the assignments of already departed variables compatible with the active label tuple and all earlier cap constraints. At an arrival, repeat each count for each value of the new coordinate. At a cap c, require that the current lexicographic index is less than c (zero-based indexing), discarding counts for later tuples. At a LIFO departure, sum counts over the last coordinate, precisely the consecutive block sum G_d. The initial count is one. Therefore the final M_g counts all global assignments satisfying these active-tuple prefix constraints. Denote their set by S; it is nonempty because the all-zero tuple is allowed for positive caps. Every active projection of S contains at most c_j tuples.

The following general construction realizes this count physically. It is stated separately since it also gives lower bounds on crossing schedules.

### Causal translated-support lemma

For any interval schedule, take relations L_j on the active label tuples, each of size <=c_j, and let S be the nonempty set of all full label assignments satisfying every local relation. Put M=|S|. For each variable i identify labels with Z_(d_i). When input x_i arrives, choose a classical translation z_i using a diagonal instrument, and regard l_i=x_i-z_i mod d_i as its translated coherent label. At each arrival let F_prev be the number of valid future label completions from the current live translated tuple, conditional on satisfying past constraints. For a candidate new l_i define F_next as the number of such completions with l_i fixed, including any intervening constraints and departures until the next arrival. There is no dependence on already departed labels: every constraint containing a departed variable is entirely in the past, and future constraints refer only to current live labels and not-yet-arrived labels. Hence this count can be computed from the live tuple and the public schedule. Classical translations are known to the controller; the coherent label values are never measured as a prerequisite.

F_prev=sum_l F_next(l). On a live tuple with positive F_prev use the Kraus coefficient sqrt(F_next(x_i-z_i)/F_prev) for outcome z_i, diagonal in all currently live basis labels. Summing squares over z_i gives one at each input basis tuple, since translation permutes the d_i labels. On unreachable tuples with F_prev=0 use an arbitrary complete instrument; their probabilities vanish for the intended process. Between arrivals, a viable tuple necessarily satisfies every constraint that has become fully determined. When a variable departs, no future completion count depends on that variable. Consequently F_next for a viable tuple equals the completion count at the next arrival after removing retired labels. Encode the support of current viable tuples in a memory of dimension at most c_j during segment j; use isometric basis decoding and restore the original labels at their deadlines. Instantaneous event operations are permitted by the model. Past delivered quantum outputs are not consulted.

For a complete translation history z, the product of the squared Kraus coefficients telescopes from F_start=M to F_end=1 for exactly those full labels with translated tuple in S; for other labels it is zero. Thus the full Kraus operator, with outputs placed in port order, is M^(-1/2) times the diagonal projector on the translate S+z (up to the known local target unitary if requested). Its rank is M and its conditional Bell acceptance is M/D. The instrument is trace preserving by stepwise completeness; equivalently each input belongs to exactly M translates of S, with multiplicities indexed by the full translation tuple. All histories are retained. This is a construction of a causal physical protocol within the ideal endpoint model, not merely a tensor approximant.

In particular one can start from any set T of assignments whose active projections fit the caps, choose those projections as L_j, and form their natural join S. It contains T, still satisfies the caps, and is realizable by the lemma. This establishes the global-support maximum as a constructive lower bound for every schedule. Whether the lower bound is always exact on crossing nonbinary schedules is unresolved here.

For laminar schedules, the lexicographic S attains M_g, while Section 2 bounds every branch by M_g/D. Hence the exact fixed-profile quantum optimum is

    f_max(c) = M_g / D.

This holds for all positive integer capacities, arbitrary integer local dimensions, arbitrary nesting depth, disjoint episodes, shared endpoints, and cap variation (apply additional T_c operations at the appropriate cuts). It is a statement about the joint Bell observable, not about preservation of the entire unknown channel at imperfect acceptance. The profile solver needs no claim about a general tensor rank characterization.

## 4. Exact expected spacetime frontier

Fix integer hard width caps B_j and positive durations Delta_j. Let D_j be the product of active dimensions. Enumerate integer profiles

    0 <= b_j <= min(B_j,ceil(log2 D_j)),

or omit B_j in the unbounded-width case. Compute M_g(b) using c_j=2^b_j. Define points (M_g(b)/D, sum_j Delta_j b_j). Then for laminar intervals the minimum expected qubit-time at threshold f is the lower monotone convex envelope of these points evaluated at f: zero through 1/D, and infeasible above the maximum fixed-cap acceptance.

For necessity, refine any physical instrument to pure branches and use b_j=ceil(log2 r_j) capped at ceil(log2 D_j). The actual volume on the branch is at least sum_j Delta_j b_j, since r_j factors through every cut of that segment. Truncation beyond D_j has no effect on the spectral recurrence, so capping the profile cannot weaken the bound needed for this branch even if its original rank exceeded D_j. Section 2 bounds its conditional Bell acceptance by the profile's M_g(b)/D. Replace the branch with the matched protocol of Section 3, chosen in advance with the old branch probability. This weakly improves success and cost without needing the old hidden outcome. For sufficiency choose a fixed profile or a mixture of two profiles on the lower envelope; the matched instruments use at most that profile width. All runs meet the hard caps. Positive duration and the zero-width point ensure the threshold frontier is monotone. The finite profile enumerator can be exponential in the number of segments; no polynomial algorithm for the full expected-volume hull is claimed.

For the MT03 qutrit triangle with two binary wires allowed on each of its five unit-length segments, the exact hull is

    (1/27,0), (1/3,4), (10/27,7).

There are 243 possible width profiles. At threshold 1/3, the central qutrit can be measured and restored while the satellites use two qubits each, giving four qubit-ticks. Reaching the higher fixed-cap maximum 10/27 requires seven qubit-ticks. These are new finite expected-volume statements for this nonbinary example. For two nested qutrit ports [0,3],[1,2] at perfect acceptance, the ideal binary width profile (2,4,2) has exact volume eight.

## 5. Closed form for a persistent port and arbitrarily many satellites

Let a central dimension-b port contain m nonoverlapping satellite ports of dimensions a_i. Put H=min(b, all central-only capacity limits), with H=b if there are no central-only segments. Let U_i be the minimum dimension capacity while the central port and satellite i are live together. The exact result specializes to

    M_g = sum_{l=0}^{H-1} product_i min(a_i,max(0,U_i-a_i*l)),
    f_max = M_g/(b product_i a_i).

This follows by applying T_(U_i) to each E_(a_i) step, then grouping its consecutive a_i entries. The central Gram count vector is multiplied coordinatewise by the displayed greedy fill vector. Central-only truncations commute with these diagonal multiplications. With k=min(H,min_i floor(U_i/a_i)), an equivalent constant-number-of-terms formula is

    M_g = k product_i a_i
          + 1{k<H} product_i min(a_i,max(0,U_i-a_i*k)).

Only one possibly partial level survives, since a limiting satellite has zero count beyond it. This evaluates the star formula in O(m) arithmetic operations (integer bit costs depend on the dimensions). For m=2 it recovers MT03's triangle formula.

For b=a_i=3, U_i=4 and H=3, the exact acceptance is (3^m+1)/3^(m+1). The multicut upper is 4/9 for every m>=1: a single satellite bottleneck gives that value; selecting k>=1 bottlenecks yields a ratio 4^k/3^(k+1) before the trivial cap at one, and selecting central-only cuts cannot improve it. The ratio of the exact value to the multicut upper tends to 3/4 as the number of satellites grows.

A synthetic order-17 example uses central dimension 289, two dimension-17 satellites and dimension cap 32 at both joint bottlenecks, with the central-only cap 289 (or nine physical wires). The exact retained dimension is 17^2+15^2=514, and acceptance is 514/83521 versus the multicut upper 544/83521. This is a hypothetical independent reference-port schedule, not the ECDLP phase arithmetic from the supplied PDF. It certifies neither the arithmetic gate count nor its workspace.

Disjoint episodes have multiplicative optimal fixed-cap all-pass probability under the same deferred-audit contract. One way to see necessity is to mathematically condition on prior episode pass outcomes, even though the device receives no such feedback. The next reference-input pairs are independent of the device state and the conditioning; the conditioned initial device state is an arbitrary ancilla, whose subsequent memory is counted. The single-episode upper bound therefore still applies. Multiply conditional success bounds and attain with independent episode protocols. Equivalently for disjoint laminar components the scalar recurrence factors. Thus k disjoint copies of the qutrit triangle yield the exact-to-multicut ratio (5/6)^k. The finite multicut relaxation can overestimate acceptance by an exponentially growing factor when the number of ports grows; this is compatible with MT03 regularization, which holds the schedule fixed and groups copies at the same times.

## 6. Where the proof stops

For crossing ports A:[0,2], B:[1,3] of dimensions 3,3, let segment capacities be (1,4,1). The spectral recurrence gives retained dimension 3, since after appending B it sums the first three weights into a single output weight at A's departure. MT03's exact two-port theorem gives retained dimension 1, also certified by the two exclusive multicut bottlenecks. The issue is that the departing factor is not the fastest varying coordinate; the majorization step permits a fresh alignment that may be incompatible with previous cuts. The bound remains valid; its exactness fails on this example. Taking the minimum with the multicut upper closes this example, with no proof of general sufficiency.

The remaining finite nonbinary problem is therefore genuine interleaved crossing order, including whether all optimal processes can be matched by global-support joins, or whether non-diagonal quantum encodings outperform them. Other open directions remain overlapping verifier feedback, entangling targets, intermediate arithmetic dependencies, physical gate synthesis, and fault tolerance. The code and theorem do not establish bounds on real hardware or unconditional computational complexity.

## 7. Reproduction and scale

Run from this directory with Node.js >=18 and no dependencies:

    node verify.js > replay.json
    cmp replay.json receipt.json

The scalar solver uses exact run-length vectors of (value,multiplicity) pairs and BigInt arithmetic. An arrival scales multiplicities, a cap splits a run and zeros the suffix, and a departure aggregates complete groups of d plus boundary remainders without materializing d entries. Runtime depends on the number of represented runs and integer bit sizes; no general polynomial run-count bound is asserted. A four-port nested synthetic test with dimensions 289^128,17^128,3^128,2^128 has a joint dimension of 1901 bits (ceiling binary width) and needs only three runs in this receipt. This verifies compressed arithmetic on that fixture, not an experiment on 1901 qubits.

The verifier compares the RLE recurrence with dense arithmetic and explicit global lexicographic assignments on 720 seeded small laminar profiles, checks causal completion-count normalization, telescoping and live-label sufficiency, compares the star formula on 300 instances, enumerates all subsets on 120 small profiles, and contracts 160 nonzero integer matrix-product-state fixtures with exact squared norms and Bell overlaps to check the upper bound. Nine zero tensor draws are recorded and skipped. It also verifies the nonlaminar obstruction, the synthetic dimension examples, and the finite spacetime hulls. These are finite checks of the proof and constructions, not a mechanized proof of majorization or physical circuit synthesis.

Parent MT03: a954e712f39f20f620586ad735e8566ad5638aa6. See ../tg_multitime_nonbinary/README.md and ../tg_multitime_interval/README.md for earlier multicut results and the reference-audit contract. Original source: *From tensor price to coherent qubit-time*, 13 Dec 2026; reported local commit 8b3ba26 unavailable. Standard ingredients are Ky Fan's maximum principle, eigenvalue min-max and weak majorization. Novelty relative to external literature has not been established. CPU V8 execution only; no Lean, GPU/QPU, gate replay, local Node CLI or repository CI was run.
