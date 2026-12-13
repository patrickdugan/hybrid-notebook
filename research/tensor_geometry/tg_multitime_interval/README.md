# TGB-MT02: Exact deferred-audit spacetime on a timeline

**Result:** for independent Bell-reference ports of power-of-two dimension, with fixed residence intervals, complete quantum memory accounting and no verifier feedback, the general ideal spacetime frontier reduces exactly to classical interval packing. The reduction includes arbitrary crossing and nested intervals and time-dependent integer peak caps. It strengthens TGB-MT01's two-port result. No general claim about arithmetic gate complexity, P versus BQP, physical hardware or computational novelty is made.

## 1. Contract

Use the reference-audit interface in ../tg_multitime_reference/README.md, Section 4. The verifier independently sends half of a maximally entangled pair at each arrival s_i and receives an output at deadline t_i > s_i. Targets are identity channels or independently specified unitaries on individual ports; the verifier can undo each target at its output locally. Measurements are deferred until every output has returned, and private references and returned outputs never become accessible to the device. All runs include every scheduled arrival and delivery; there is no verifier pass-bit feedback, early termination or postselection. Classical history is unrestricted. All quantum systems crossing a temporal cut must be counted, including communication, reusable environments, ancillas and pre-shared entanglement across time. Endpoints have ideal zero-duration operations; no claim about the gates needed to realize them. The acceptance is the probability that all reference-output Bell projectors pass.

For d_i=2^n_i, identify its Bell state with n_i independent qubit Bell pairs at the same times. Index these qubit requests by i=1,...,m (m=sum n_i for original ports). Segment j is a positive-length gap between successive distinct event times; its length is Delta_j. Refine segments further at cap changes if necessary. A_ji=1 when request i is live on segment j. Each column of A has consecutive ones. A hard cap B_j is an integer upper bound on counted qubits throughout segment j and across all runs. Define V as the integral of counted binary width. The goal is min E[V] subject to all-pass probability at least f.

## 2. Multi-cut tensor lemma

Let a normalized pure branch tensor psi have its external reference legs at arrival times and its output legs at delivery times, grouping simultaneous events. Its flattening rank at chronological cut j is r_j. Let phi be the product of normalized Bell vectors, with possibly arbitrary integer local dimensions d_i. For any set J of distinct temporal cuts define H(J) as the requests hit by at least one of those cuts. Then

    |<phi,psi>|^2 <= (product_{j in J} r_j)/(product_{i in H(J)} d_i).   (1)

The empty set gives the trivial upper bound 1. Several cuts hitting the same request charge its dimension once.

Proof, part A: split the external tensor into contiguous blocks at J. Successively Schmidt-decompose the first remaining block from the remaining suffix. At every subsequent split the conditional suffix tensor is obtained by contractions of the earlier blocks against fixed vectors. Such contractions are local on the earlier side of the original subsequent bipartition, so they cannot increase that bipartition's rank. The conditional decomposition at cut j therefore has at most r_j terms, with normalized product factors and squared Schmidt coefficients summing to one. Recursing along all branches gives a sum of at most M=product r_j unit block-product tensors, with coefficients whose squared magnitudes sum to one (iterate conditional normalization). Cauchy-Schwarz bounds the sum of coefficient magnitudes by sqrt(M). The product terms need not be mutually orthogonal for this argument.

Proof, part B: for any normalized product of block vectors, first contract Bell pairs wholly contained in one block against their normalized Bell vectors. Each resulting tensor has Frobenius norm at most one, by contraction against a unit vector on a tensor factor. The remaining pairs connect distinct blocks. Strip their factors d_i^(-1/2); the resulting scalar is a closed tensor network with one index per interblock edge. Its absolute value is at most the product of the local Frobenius norms. To see this, contract all shared edges between any two connected tensor vertices at once. The contraction is a matrix product after grouping indices, whose Frobenius norm is at most the product of the two Frobenius norms. Merge the vertices; the remaining graph has no self-loops because every edge between the merged pair has already been contracted. Repeat independently for every connected component. This establishes a product-state amplitude bound (product_{i in H(J)} d_i)^(-1/2). Triangle inequality with part A proves (1). The argument covers parallel edges, cycles and blocks containing several legs. It uses the actual coefficient norm bound rather than arbitrary tensor rank, for which a product-state overlap argument alone would be invalid.

## 3. Exact fixed-profile acceptance

Fix a branch and define b_j=ceil(log2 r_j). Local refinement of all discarded quantum systems gives pure external branch states, exactly as in MT01. At any time within segment j, the branch factors through the counted memory and has rank at most 2^Q_h(t). Consequently b_j <= Q_h(t) and, under a hard cap, b_j <= B_j. Refinement can include mathematical outcomes unknown to the controller; the probabilities are the physical branch probabilities. Intervals with no external event can be split at cap changes, repeating the same rank if necessary. Applying (1) to qubit Bell pairs yields

    q_h <= 2^(-D(b)),
    D(b)=max_{J} ( |H(J)| - sum_{j in J} b_j ).

Define the packing number

    K(b)=max { sum_i x_i : A x <= b, 0 <= x <= 1, x integral }.

The interval matrix A is totally unimodular by its consecutive-ones property. For completeness: every square submatrix retains consecutive ones; subtract its preceding row from each row in reverse order. The determinant is unchanged and each column becomes an incidence column with at most one +1 and one -1. Such a matrix has determinant 0 or +/-1, by expansion on sparse columns or linear row dependence if every column has both signs. Thus A is TU. Adding identity constraints, transposing, and negating preserve TU. The primal LP has an integral optimum for integer b; its dual has an integral optimum because the dual constraint matrix is also TU with integral right-hand side. By LP duality,

    K(b)=min { sum_j b_j y_j + sum_i z_i :
                       A^T y + z >= 1, y,z >= 0 }.

Nonnegative integer dual variables can be truncated to 1 without violating any covering constraint. At fixed y, choose z_i=1 exactly for intervals untouched by y. Therefore

    K(b)=min_J (sum_{j in J} b_j + m - |H(J)|)
        =m-D(b).                                                    (2)

The combination of (1) and (2) proves the sharp fixed-profile acceptance bound

    q_h <= 2^(K(b)-m).

For a fixed physical cap B, use K(B). A maximum-cardinality feasible subset of requests attains 2^(K(B)-m): store each selected qubit perfectly for its interval; measure each other qubit in its computational basis on arrival, store the label classically, and restore it on delivery. A dephased reference pair passes its Bell test with probability 1/2. All tests are independent conditional on the selected subset. The physical storage never exceeds B. This construction also reaches the optimum if B varies with time or all intervals cross. It is a statement about this all-pass observable under the contract, not a general equivalence of quantum channels.

## 4. Exact expected spacetime frontier

For each feasible cardinality k under cap B define

    C_k = min { sum_i (t_i-s_i) x_i :
                A x <= B, x in {0,1}^m, sum_i x_i=k }.

C_0=0. Feasible k form the range 0,...,K(B), by deleting selected intervals. They have nondecreasing minimum costs because every interval has positive length. The minimum expected spacetime at all-pass threshold f is zero for f<=2^(-m); it is infeasible for f>2^(K(B)-m); in between it is the lower convex envelope at f of

    ( 2^(k-m), C_k ), k=0,...,K(B).                                 (3)

Proof: for every fully refined physical branch h, use the integral packing with its rank profile b(h). Select K(b(h)) intervals meeting b(h). Their volume is at most sum_j Delta_j b_j(h) <= V_h. They meet B, and their Bell acceptance is at least q_h. Replacing each branch by this subset route and pre-sampling it according to the old branch probability therefore dominates the original expected cost and all-pass success. The new protocol does not need to observe the old mathematical refinement. Its mixture is chosen before the input arrives, from the fixed known task distribution. Conversely every route and mixture is a physical ideal protocol as in Section 3. Minimize over routes with equal cardinality to obtain (3). Because the frontier is convex and monotone, its threshold optimum is attained by one route or a mixture of two.

Without a peak cap, sort all m elementary durations ell_1 <= ... <= ell_m; then C_k=sum_{i<=k} ell_i. No exponential state search is required in this unbounded-width case. With a cap, K(B) is a polynomial-size integral LP. This note's exact cardinality cost solver is exhaustive, bounded to 24 requests; we do not claim that appending a cardinality row preserves TU. The receipt checks min-max duality separately by cut-subset enumeration and by a third sweep algorithm.

An equivalent physical result is stronger than a scalar cost bound: every branch has a route with no greater width on any segment and at least its joint acceptance. Any nonnegative fixed segment pricing can thus use the same route-mixture reduction. This does not price arithmetic workspace, gate count or geographically distributed links.

## 5. Examples

- Two crossing unit-offset ports [0,2] and [1,3]: (p,C) vertices (1/4,0),(1,4). At f=3/4, exact cost 8/3, reproducing MT01. With cap [1,1,1], K=1 and maximum acceptance is 1/2; 3/4 is infeasible. At 1/2 the exact cost is 2.
- Two disjoint ports with lengths 1 and 10: vertices (1/4,0),(1/2,1),(1,11). At f=1/2 exact cost is 1, obtained by preserving the short port. The all-or-nothing mixture would cost 11/3.
- For m equal-length unit ports (any overlap, absent a cap), cost points are (2^(k-m),k). Since successive slopes decrease, the lower hull is the endpoint chord: V_min=m max(0,(f-2^-m)/(1-2^-m)). For eight disjoint unit ports at f=1/2, this is 1016/255, about 3.9843. The independent single-cut relaxation is zero at f=1/2 regardless of m, so its additive gap grows linearly in m. This is the deferred-measurement, no-feedback contract. MT01's sequential early termination permits a different frontier.

## 6. Boundary of generality

Equation (1) also applies to nonbinary dimensions. The binary packing dual needs requests decomposable into equal qubit units. A naive extension using independent per-port integer ranks fails. Two qutrits with the same interval and three storage qubits can be encoded jointly as one rank-eight subspace of their nine-dimensional joint input. Uniform coordinate-subset projection instruments (MT01 Section 2) attain joint acceptance 8/9. Independent local rank codes whose product is at most eight can reach only rank six and acceptance 2/3 (even a mixture cannot exceed that fixed dimension bound). Thus joint nonbinary coding must be handled explicitly. This is not a counterexample to (1).

The theorem also leaves open overlapping ports with revealed verifier feedback, entangling target gates across different ports, full outcome-law certification beyond all-pass probability, arithmetic intermediate tests, nonzero endpoint gate costs and physical error correction. It does not establish an unconditional storage or time lower bound for classical simulation of an unrestricted known terminal law. No statement about computational complexity classes follows.

## 7. Reproducibility and provenance

Run from this directory, Node.js 18 or newer, no external packages:

    node verify.js > replay.json
    cmp replay.json receipt.json

The deterministic verifier checks all multisets of up to three positive intervals on four event coordinates with all capacities 0 through 3, plus 300 seeded heterogeneous interval instances. It compares exhaustive primal route enumeration, independent cut-set dual enumeration and a sweep. It checks cardinality feasibility and exact frontier examples. It also contracts 160 nonzero small integer matrix-product-state tensors (two to four qubit Bell pairs) exactly and tests the multi-cut inequality on every subset of chronological cuts and the packing bound. Degenerate zero tensors, if drawn, are counted and skipped. The tests are finite checks of the scalar and tensor inequalities, not a formal proof checker. No GPU/QPU, gate replay, Lean, external compute or local Node CI is used; the same source is executed in a V8 isolate and the fetched remote file is replayed against the exact receipt.

Parent: fe933b1f7f68c315ad2f87bb31126b404423cb46 (TGB-MT01). Original source note: *From tensor price to coherent qubit-time*, 13 Dec 2026; reported local commit 8b3ba26 unavailable. Standard mathematical context: I. Oseledets, *Tensor-Train Decomposition*, SIAM J. Sci. Comput. 33 (2011), DOI 10.1137/090752286; Schrijver, *Theory of Linear and Integer Programming* (1986), total unimodularity and LP duality; T. Rothvoss, *Discrete Optimization* (2025), Section 6.3 (interval scheduling and consecutive ones), https://sites.math.washington.edu/~rothvoss/409-winter-2025/DisOpt409-Winter2025.pdf. These established ingredients are used in the proof; novelty priority for their combination with this particular audit contract is not asserted.

The proof and receipt are separate from MT01; its published special-case results remain unchanged.
