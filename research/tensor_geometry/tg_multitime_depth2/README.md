# TGB-MT05: Exact nonbinary crossing compression at temporal depth two

**Status:** exact finite one-shot joint Bell acceptance and exact mean-spacetime frontier for arbitrary integer local dimensions on all schedules with at most two simultaneously live ports. The proof covers FIFO crossings, LIFO nesting, mixed episodes and tied endpoints. Coordinate-support instruments attain the full adaptive quantum optimum in this class. Four crossing qutrits give a strict gap even against the minimum of the multicut and both directional spectral relaxations.

## 1. Contract and scope

Use MT01–04's independent maximally entangled reference ports, complete resource accounting, deferred joint all-pass Bell test, no verifier feedback or postselection, and ideal zero-duration endpoint operations. Each port of dimension d_i has a prescribed positive residence interval; known local target unitaries may be undone by the verifier. A positive-duration segment j has integer memory dimension cap c_j (binary cap b_j means c_j=2^b_j), with the full physical capacity counting quantum communication, reused environments and carried ancillas. Classical history is unrestricted. D=product d_i is the joint input dimension.

Assume no positive-duration segment has more than two live ports. Equal-time departures may be ordered before arrivals for analysis, with no cap at artificial intermediate event cuts. This ordering introduces no extra physical constraint in the upper-bound tensor proof: the prefix-support construction uses only the actual positive-duration cuts. The lower construction uses that event order, allowed by the ideal instantaneous interface. Consecutive cap changes with no external event can be collapsed to their minimum for fixed-profile acceptance; for expected volume they are distinct weighted segments. The verifier handles endpoint-defined segments, with integer endpoint times and explicit dimensions at most 64. The theorem itself has no dimension bound.

## 2. Prefix Gram relaxation

MT04 projects the unnormalized Bell-product target onto the nested chronological prefix supports of a fully refined external branch tensor. The active Gram operator X is positive. An arrival of dimension d replaces X by X tensor I_d; a departure takes the unnormalized partial trace over the departing factor. At a cut with cap c, the compression replaces X by Z with

    0 <= Z <= X, rank Z <= c.

Here the inequalities are in Loewner order. They hold for every actual branch even if the branch uses arbitrary non-diagonal operations, measurements and classical memory. Relax the compression to all Z obeying the displayed inequalities. At the end the scalar trace divided by D upper bounds the branch's squared overlap with the normalized Bell target. This is MT04's prefix-support/Cauchy-Schwarz argument; the new work solves this relaxed optimization exactly at depth two and matches it physically.

With two active ports there is no new arrival before a departure. Thus one can collapse each two-port episode into a single pair compression (with the smallest cap while that pair is active) followed by a partial trace. Between these episodes only one port is active. Once there are no active ports the Gram operator is scalar; the remaining optimization is homogeneous in that scalar. Disjoint episodes therefore multiply. No assumption that the actual device has zero memory at these separations is needed for the relaxation, and the constructive solution uses no carried memory there.

## 3. Backward continuation-weight theorem

For a single active factor of dimension a, let x=(x_1,...,x_a) be the nonincreasing spectrum of its Gram operator X. The exact relaxed value of the remainder, measured in unnormalized retained dimension, has the form

    F(X) = max_{w in W} sum_i x_i w_i,                            (1)

where W is a finite set of nonnegative nonincreasing integer weight vectors. Each vector is associated with a feasible diagonal continuation for every decreasing diagonal input X. Initialize W to the all-ones vector at the last departure of an episode, since that departure takes the trace. The following backward updates are exact.

### 3.1 One active port, cap c

For every continuation w replace w_i by w_i * 1{i<=c}. For any Z<=X of rank<=c, eigenvalue monotonicity gives lambda_i(Z)<=x_i, with lambda_i(Z)=0 for i>c. Thus (1) for the suffix is bounded by the truncated weight expression. The coordinate projection onto the leading min(c,a) labels gives equality and leaves a decreasing diagonal Gram vector.

### 3.2 Crossing pair, the older port departs

The old port has dimension a, the new port dimension b. Cap c is imposed on their joint memory (truncate c to ab if larger). After the compression Z<=X tensor I_b of rank<=c, the old factor departs and the new Gram operator is Y=Tr_old Z. For a continuation vector w of length b, von Neumann's trace inequality represents its spectral objective as

    sum_j lambda_j(Y) w_j = max_{W'=U diag(w) U*} Tr(W' Y).

For a positive A and any 0<=Z<=A of rank<=c, write Z=A^(1/2) H A^(1/2) using the inverse on the support of A, with 0<=H<=I and rank H<=c. For positive B, maximizing Tr(B Z) over such Z equals the sum of the largest c eigenvalues of A^(1/2) B A^(1/2): Ky Fan's principle chooses the leading projection H. Apply this with A=X tensor I_b and B=I_a tensor W'. The eigenvalues are the a*b products x_i w_j regardless of W' orientation. The optimum is their top-c sum.

For fixed w and decreasing x, this is equivalently

    max_{k_1>=...>=k_a>=0, k_i<=b, sum k_i=c}
        sum_i x_i (sum_{j<=k_i} w_j).                           (2)

To prove this, the top-c cell sum can be attained by a set of c cells with each row an initial prefix, because weights within a row decrease. Sorting the row lengths in decreasing order cannot reduce the value by the rearrangement inequality since both x and prefix sums of w are decreasing/increasing in their respective arguments. Conversely any such row lengths select c cells, whose sum cannot exceed the top-c sum. Zero-weight cells can be included to fill unused capacity.

Thus for each suffix w add every vector

    alpha_i = sum_{j<=k_i} w_j

to the backward set, using all decreasing row-length partitions in (2). Store the chosen Ferrers relation R={(i,j): j<=k_i}. For diagonal decreasing X, compression onto this relation followed by departure leaves a diagonal decreasing vector

    y_j = sum_{i:k_i>=j} x_i.

By induction the suffix continuation attains w dot y = alpha dot x. In particular no quantum rotation is required to attain the relaxation.

### 3.3 Nested pair, the newer port departs

Here both before and after the pair episode the older dimension-a port is active; a dimension-b satellite arrives and departs. The objective for w of length a is again the maximum Tr(W' Y) over orientations, now with B=W' tensor I_b. The relevant eigenvalues are those of X^(1/2) W' X^(1/2), each repeated b times.

Let z be the decreasing spectrum of X^(1/2) W' X^(1/2). For every k, Ky Fan's principle and trace rearrangement give

    sum_{i<=k} z_i
      = max_{P projection, rank P=k} Tr(W' X^(1/2) P X^(1/2))
      <= sum_{i<=k} x_i w_i.

Indeed X^(1/2) P X^(1/2) is positive, bounded by X, and has rank at most k; its eigenvalues are bounded by x with all after k zero. Equality for every k holds when W' is diagonal in the eigenbasis of X with decreasing eigenvalues aligned. If c=b q+r with 0<=r<b, the top-c sum of the repeated eigenvalues is b times the top-q sum plus r times the next eigenvalue, a nonnegative linear combination of two prefix sums. It is therefore maximized by that alignment.

Define n_i=min(b,max(0,c-b(i-1))). Replace the suffix weight w_i by alpha_i=n_i w_i. The matching diagonal projection uses the first n_i satellite labels conditional on old label i, and the departing trace leaves y_i=n_i x_i, decreasing. This proves the update and attainability.

### 3.4 Completion and pruning

Start the backward recursion from the final single-port trace. At the initial arrival the Gram operator is I, so the optimal retained dimension for this episode is max_w sum_i w_i. Multiply across episodes to obtain M. Weak-majorization dominance pruning is exact: if every prefix sum of u is >= the corresponding prefix sum of w, then x dot u >= x dot w for every nonnegative decreasing x, by summation by parts. Keep either representative of duplicate vectors and retain only undominated ones, with their continuation witnesses. No convex averaging of incompatible spectra is needed.

The proof is an induction through all single and pair stages. It gives both a rigorous upper bound on the full relaxed Gram process and a diagonal sequence attaining the same value. In general a single backward vector does not suffice. For example, three crossing qutrits on [0,2],[1,4],[3,5] with all five segment caps equal to 4 give incomparable initial continuation vectors (4,4,0) and (4,3,3). The former gives a larger value on x=(1,1,0), the latter on x=(1,1,1).

The enumeration of row partitions and continuation sets is finite but can be large. No polynomial-time bound for arbitrary dimensions or lengths is claimed. All weight arithmetic is integer.

## 4. Matching causal quantum protocol

Associate each stage of the selected backward witness with its local diagonal relation: a leading-label subset at a single cap, or the Ferrers relation at a pair episode. For each capped positive-duration segment, the relation involves exactly its live labels and has cardinality at most the corresponding dimension cap. A relation selected for the smallest cap of an episode fits every larger cap in that episode. The forward diagonal recurrence counts all global assignments satisfying these local relations: repeat counts on arrivals, discard disallowed active tuples, sum over departed coordinates. Its final scalar is M by the backward proof. The corresponding natural join S contains exactly M label assignments and projects into at most c_j live tuples at every segment.

Apply MT04's causal translated-support lemma to S. At each arrival sample a classical translation of the fresh coherent label with squared Kraus amplitudes proportional to the numbers of viable future completions, conditional on the live translated tuple. Future counts depend only on live labels and public relations, because retired variables occur in past constraints only. Each instrument is complete on reachable inputs, with any complete extension on unreachable ones. The completion ratios telescope: every full translation history produces a Kraus operator proportional to a diagonal projector on a translate of S, with factor 1/sqrt(M). All outcomes are included. It fits c_j memory slots through every positive segment and delivers each original label coherently at its deadline.

The fixed-profile all-pass acceptance of this protocol is M/D, matching the upper bound for every physical adaptive branch. Consequently

    f_max(c) = M/D

for every depth-two timeline with arbitrary integer local dimensions and caps. In this class, non-diagonal quantum compression cannot improve the all-pass observable over a translated coordinate-support protocol. This is not a statement that the protocols implement identical channels on every input, or that efficient gate synthesis follows.

## 5. Exact expected coherent spacetime

Let B_j be hard binary width limits, Delta_j>0 segment durations, and D_j the active joint dimension. Enumerate integer profiles 0<=b_j<=min(B_j,ceil(log2 D_j)). For each compute M(b) by the fixed-profile solver with c_j=2^b_j. The exact expected qubit-time frontier is the lower monotone convex envelope at f of

    (M(b)/D, sum_j Delta_j b_j).                               (3)

For necessity, refine a physical protocol into pure histories and use at each segment the ceiling logarithm of its external flattening rank. Each such rank factors through the counted live memory at every cut of that segment, so the priced profile costs no more than the actual branch. If a rank exceeds D_j, cap it at ceil(log2 D_j) binary width: in the Gram relaxation a cap at or above D_j is redundant. The fixed-profile upper therefore applies. Replace each mathematical branch by the corresponding matched diagonal protocol chosen in advance with the old history probability; this weakly increases unconditional acceptance and weakly decreases expected volume, without access to the old hidden history. Sufficiency follows by mixing the matched fixed-profile protocols, with the hard caps obeyed on all runs. The zero-memory point is (1/D,0); above the maximum fixed-cap acceptance the task is infeasible. Profile enumeration is finite and can be exponential.

## 6. Four-qutrit strict combined-relaxation obstruction

Use crossing chain A:[0,2], B:[1,4], C:[3,6], D:[5,7], all dimension 3. The seven unit-length segment caps in dimension units are (4,4,2,2,2,4,4), equivalently binary widths (2,2,1,1,1,2,2).

    Earlier MT03 multicut upper retained dimension: 16
    MT04 forward spectral upper retained dimension: 18
    MT04 reverse spectral upper retained dimension: 18
    MT05 exact retained dimension: 12

The reverse spectral bound is valid because the external pure tensor can be ordered in reverse for the same prefix-rank argument, even without physically time-reversing the device. The best of all three old bounds is 16/81; exact all-pass acceptance is 12/81=4/27. The old combined relaxation overestimates the exact value by a factor 4/3.

One witness uses pair row lengths (2,2,0) for A+B, (1,1,0) for B+C, and (3,1,0) for C+D, with singleton prefixes of lengths 3,2,2,3. The forward recurrence starts with x=(1,1,1), obtains (2,2,0) at B, (4,0,0) at C, and (4,4,4) at D, totaling 12. The full quantum upper also has a short calculation: the A+B and C+D parts each admit the dominating local continuation/spectrum (3,1,0) under cap 4 and the adjacent singleton cap 2. At the middle cap 2, the two largest products are 9 and 3; their sum is 12. More explicitly, after A+B and the B singleton cap, the spectrum is weakly majorized by (3,1,0): top eigenvalue <=3, total <=4; (3,1,0) is attainable. The reverse C+D bound is identical. The middle crossing formula (2) then gives 12. This derivation establishes the particular obstruction independently of the larger finite search.

For these hard caps the exact expected-volume hull from (3), computed over 648 profiles, has vertices (1/81,0) and (4/27,9). One maximizing profile is (1,2,1,1,0,2,2), costing nine qubit-ticks instead of the original full allowed eleven. Between the two vertices, the cost at threshold f is 9*(81f-1)/11. The example pertains to ideal memory accounting and carries no gate-synthesis guarantee.

Across 2,187 fixed-cap profiles of this four-qutrit crossing chain (singleton caps 1,2,4 and joint caps 2,4,8), 27 have a strict combined-relaxation gap; the smallest exact-to-combined-bound ratio is 3/4. This is a finite grid result, not a global worst-case ratio. Repeating the exhibited chain in disjoint episodes multiplies the retained-dimension objectives, the cut bound, and both directional spectral bounds. Hence the exact-to-combined ratio is (3/4)^k for k disjoint copies, showing that combining the three earlier relaxations can have an exponentially growing multiplicative error.

## 7. Reproduction and limits

Run in this directory using Node.js >=18, no packages:

    node verify.js > replay.json
    cmp replay.json receipt.json

The deterministic verifier uses BigInt for all retained counts, weights, tensor norms and probability fractions. It checks 416 small profiles against independent forward enumeration of every local relation of the allowed cardinality, enumerates their witness support assignments and tests capacity feasibility, and compares exact values under reversed schedules. On 108 small profiles it enumerates every global support subset independently. It contracts 160 nonzero integer MPS fixtures with exact norms and Bell overlaps to test the upper bound; 12 zero draws are skipped and reported. It enumerates the 2,187-profile gap grid, reproduces the MT03/04 three-qutrit value, verifies the incomparable continuation vectors and computes the 648-profile expected-volume frontier. These finite checks supplement the mathematical argument; they are not formal proof verification or a gate-level implementation.

The present explicit solver limits port dimensions to 64 and brute-force relation grids to 16 cells. It uses exact partition enumeration and majorization antichains, not an asymptotic complexity guarantee. The general depth-three-and-higher crossing problem, simultaneous partial traces of a correlated multiport Gram operator, possible non-diagonal advantages there, feedback, arithmetic workspace and physical synthesis remain open. The reference-audit contract does not imply an unconditional lower bound on classical computation or simulation of known laws. No QPU/GPU, Lean, repository CI or original ECDLP gate replay was used. This note makes no external priority claim.

Parent: MT04 commit 6392be1648b485c41925dd0f99b6caac551ef5f7. Inherited results: ../tg_multitime_laminar/README.md sections 2–4, ../tg_multitime_nonbinary/README.md and ../tg_multitime_interval/README.md. The supplied source is *From tensor price to coherent qubit-time*, 13 Dec 2026 (reported local 8b3ba26 unavailable). Standard ingredients are Ky Fan's maximum principle, von Neumann's trace inequality and weak majorization. The new theorem is the exact backward continuation-weight recurrence and its causal matching construction within this research model.
