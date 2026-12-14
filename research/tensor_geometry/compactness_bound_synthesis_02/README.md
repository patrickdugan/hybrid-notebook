# CBS-02: signed ordered tensor certificates

Parent CBS-01: 0014ba624a33e8e19909b18fffaba18ae6296ae5 (draft PR #147; dedicated and repository PR CI succeeded). This is a stacked continuation. The exercise below concerns finite additive weighted graphs over an ordered real vector space, then a specific family of exact pure tensors. It does not derive an unrestricted quantum resource theorem or an arithmetic-geometry result. CPU only.

## 1. General ordered-cone dichotomy

Let W be a finite-dimensional real vector space with closed convex cone K and an order unit u: for every x in W, some real r has x <=_K r u and -x <=_K r u. Here x <=_K y means y-x lies in K. A finite directed graph has start s, accepting vertices A, and additive edge weights in W. Restrict to its corridor C, the vertices reachable from s with a continuation to A. Write w(P) for the sum of edge weights of a walk. Assume the accepting language is nonempty. Exactly one of the following holds:

* There is a finite scalar cap b with w(P) <=_K b u for every accepting walk.
* There is a reachable simple directed cycle D in C, a prefix and accepting suffix at its base, and a real linear functional ell nonnegative on K with ell(w(D))>0.

Proof: if w(D) is not in -K, separation of the point w(D) from the closed convex cone -K gives a functional nonnegative on K and strictly positive on w(D). Repeating D between its prefix and suffix gives unbounded ell-height. Since ell(u)>=0, any cap b u would bound that height by b ell(u), a contradiction. Every closed walk decomposes into simple cycles by cutting at repeated vertices. If all simple cycles have weight in -K, erase closed subwalks from an accepting walk until it is simple. Every erasure increases its weight in the cone order; the resulting simple path has the same endpoints. There are finitely many simple paths, and the order unit bounds all their weights by a common scalar multiple. In particular, the same certificate works across all dual prices. A finite list of probes of the dual cone may miss an escaping direction.

If K is pointed, the induced order is a partial order. Pointedness is not needed for the dichotomy. For a graph with empty accepting language choose the conventional cap zero; the least real cap then need not exist.

**Certificate with finite envelopes.** For each corridor vertex v, a finite nonempty family F_v of W elements suffices, subject to:
1. Some member of F_s dominates zero.
2. For every corridor edge e:u->v and every m in F_u, some p in F_v dominates m+w(e).
3. Every member at every accepting vertex is at most b u.

Induction on walk length proves domination of each prefix weight by a member of the current family. Thus the last condition proves the cap. Conversely, in the bounded branch take F_v to be all weights of simple paths s->v. Appending an edge either stays simple or creates a cycle whose erasure increases the weight. Thus the transition condition holds. If a family member is dominated by another, delete it; finite maximal subfamilies preserve the transition condition by monotonicity and transitivity. For nonempty accepting language the true least cap is the maximum of the least scalar caps of the finitely many accepting simple-path weights, when these individual least caps exist (as in the PSD cone below). The general theorem uses a finite but potentially exponential search; no polynomial runtime claim is made.

Proof enumeration can now search bounds and finite envelopes, ordered by an effective encoding when the coefficients, cone-membership test and order unit are computable (for example the integer 2x2 case). A valid finite cap supplies a finite checkable certificate in that fragment. The max of finitely many scalar cap proposals merges the failures. The elementary cycle proof supplies termination there without any new appeal to nonstandard arithmetic. CBS-01 records the more general first-order compactness argument.

## 2. Loewner cone and integer implementation

Encode a real symmetric 2x2 matrix M by [a,b,c] representing [[a,b],[b,c]]. K is the positive semidefinite cone, u=I. Use exact integers for all graph weights. Membership in K is a>=0, c>=0, ac>=b^2; determinant and quadratic products use BigInt. The smallest integer cap of M is the least integer B with B I-M PSD, found by binary search between negative and positive maximum absolute row sum. If no positive cycle exists, the solver returns a checked family cover and an accepting path whose weight is not <= (B-1)I. This proves optimality in integer caps, including negative caps. Unlike CBS-01, individual envelope entries may be negative and only accepting envelopes are capped. Empty language uses B=0 and all families empty.

For an escaping integer cycle matrix D=[a,b,c], if a>0 or c>0 the corresponding basis vector witnesses positivity. Otherwise D not <=0 means b^2>ac. If a<0, take d=(b,-a), giving d^T D d = (-a)(b^2-ac)>0. If a=0, b is nonzero; d=(sign(b)(|c|+1),1) gives 2|b|(|c|+1)+c>0. Hence a small integer direction suffices and the certificate uses exact arithmetic. It includes prefix, cycle and accepting suffix as edge-ID lists.

Solver: enumerate all simple corridor paths from s via DFS; whenever an appended edge repeats a vertex, test the closed suffix. Every simple corridor cycle can be discovered this way: use a simple prefix first meeting the cycle at its last vertex, then walk around the cycle. Build envelope families as the nondominated simple-path weights. Independent algorithmic oracle: for each corridor vertex, bounded-length walk DP collects weight sets up to length n and detects any closed walk with weight not <=0; then use a second bounded-walk DP up to n-1 from s to determine the finite cap. The verifier uses a separate transitive closure and checks family closure and the lasso or sharpness witness directly. The solver and oracle share exact matrix primitives; this is algorithmic independence, not a separate implementation of all arithmetic.

Input limits: 1<=n<=8, at most 64 edges, signed integer components of magnitude <=100. Worst-case parallel-edge simple-path enumeration is exponential. The verifier limits walk length and integer magnitudes and expects well-formed JSON. No network or external solver is needed. For invalid graph input it raises an error. No bounded-time completeness is claimed beyond these contracts.

## 3. Why a single tensor potential can fail

A scalar potential per vertex suffices for the signed scalar case, but Loewner order has no lattice join. Explicit acyclic graph s->v->t has two edges into v with weights A=diag(4,0), D=diag(0,4), and two edges to t with weights -U,-V, where U=4I and V=[[6,3],[3,6]]. Both A and D are <=U and <=V, so all four accepting path weights are <=0. One path, A-U, has top eigenvalue zero; the sharp integer cap is zero.

Suppose a single matrix potential at each vertex attains this cap, with starting potential >=0. Its middle potential P must dominate both A and D and lie below both U and V. Domination of A,D forces both diagonal entries of P to be at least 4; P<=U forces them to equal 4. The PSD matrix U-P has zero diagonal, so its off-diagonal is zero as well. Thus P=U. But V-U=[[2,3],[3,2]] has negative determinant, so U is not <=V. Contradiction. The two-element family {A,D} at v solves the instance. This obstruction holds over real matrices, not only integers.

**Finite scalar-price control:** cycle M=[-1,2,-1] is strictly negative in both coordinate probes, positive along (1,1). Even adding the two diagonal directions (1,1),(1,-1) is insufficient: M=[-15,8,-3] is negative in all four probes and positive along (1,2). For any finite nonzero probe family d_i, choose a vector v not parallel to any d_i. By strict Cauchy–Schwarz choose t strictly between max_i (v dot d_i)^2 / ||d_i||^2 and ||v||^2. Then M=vv^T-tI passes all those negative tests while v^T M v>0. With rational probes one can choose rational v,t and scale to integer weights. This defeats fixed finite direction lists, not adaptive complete separation or other richer spectral tests.

## 4. Exact moving cuts of Bell-pair matching tensors

The concrete finite family consists of six labeled binary factors. A state is a partial matching P of the labels. Its unnormalized pure tensor is the product of (|00>+|11>) on matched pairs and |0> on unmatched factors. A bipartition S|S^c has h_S(P) crossing pairs. Its flattening is, up to row/column permutations and nonzero scalar conventions, a Kronecker product of a rank-two identity for each crossing pair and rank-one vectors/matrices for pairs or unmatched factors inside one side. Therefore

    rank(flatten_S(T_P)) = 2^h_S(P),
    h_S(P) <= min(|S|,|S^c|).

The tensor check independently constructs all nonzero amplitudes and computes binary matrix rank for every nontrivial cut up to complement. Over this family the nonzero distinct row supports are disjoint, so rank over F2 equals real rank; no characteristic-transfer assumption is used for arbitrary tensors.

Allowed algebraic operations:
* Allocate an entangled pair on two unused |0> factors using the map |00> -> |00>+|11>.
* Delete a pair by applying the |00> component projection and resetting the corresponding factors to |0>. This is conditional linear algebra; it is not a deterministic physical measurement or free entanglement removal claim.
* Exchange any two labeled factors by a tensor-index permutation (global SWAP if interpreted as qubits; no physical locality or gate cost claimed).
* Change the active cut without changing the tensor.

There are 76 matchings, all reachable from the empty matching by allocation; all 31 nontrivial complementary cut pairs are covered. The exact state is the matching together with active cut j. The vector H(P)=(h_S(P)) over all 31 fixed cuts and the separate active height h_j(P) are genuine instantaneous invariants. Weight an operation by their signed change. For a cut switch the fixed-cut vector change is zero, and the active height change is h_new-h_old. Every path from the empty matching telescopes to H(final) and h_final(final). The exact componentwise cap is min(|S|,|S^c|) for the fixed coordinates and 3 for active height. Each fixed-cut cap is reached by matching every label on the smaller side to a different label on the other side. This is a diagonal ordered-cone instance; the 2x2 noncommuting certificate theorem is a separate generalization, not an assertion that moving cuts have noncommuting PSD weights.

Every allocation/deletion/SWAP is audited against the actual amplitude support transformation, and every fixed/active cut transition is checked. An illustrative exact lasso holds a single pair (0,1) fixed and alternates active cuts {0,1} and {0}. Signed changes are +1,-1 with net zero. Counting only positive increments gives cumulative height +1 each cycle, genuinely unbounded even though instantaneous rank is bounded. A resource argument based on cumulative positive variation needs an explicit charge or duration budget. No bound for arbitrary circuits, approximate tensors, classical transcripts, noisy channels, or postselection success rates follows.

## 5. Reproduction and proof scope

    node gym.js audit > /tmp/cbs02-receipt.json
    diff -u receipt.json /tmp/cbs02-receipt.json
    echo '{"n":1,"s":0,"a":[0],"e":[[0,0,[-1,2,-1]]]}' | node gym.js solve

Verify using JSON {"graph":...,"certificate":...} on stdin with node gym.js verify. The program returns an optimal integer bound with a family cover and sharpness path, or a directional lasso. Tests are deterministic, CPU only. The receipt includes exhaustive small graphs, seeded larger graphs, explicit counterexamples and the full six-factor matching audit.

PathCover.lean formalizes the generic finite-walk family-cover induction, its accepting cap corollary, and positive integer repetition. The order, transitivity, translation monotonicity and local envelope closure are explicit hypotheses. It does not formalize cone separation, cycle decomposition completeness, matrix determinant tests, the matching tensor rank equality, or the source manuscript's proof-search lemma. The CI includes a separate pinned core Lean job and prints axiom dependencies; check its actual result before treating these declarations as compiled.

## 6. Follow-on gate

CBS-03 should implement a sound abstraction/refinement loop for general small tensor networks, with signed changing-cut transitions and physical edge charges as separate quantities. In the current proof system, a concrete execution is certified if each step maps to a corridor edge and its actual defect is bounded by the abstract edge weight in the chosen cone. An abstract escape needs a concrete lifting theorem (otherwise report SPURIOUS_ESCAPE). Start with a larger stabilizer family and exact tableau rank profiles; use entangling gates and measurements with outcome branches explicit, and include failed/lost-correlation states. Keep the full matching model as the sanity control. Test learned search for envelope families only after the verifier, physical semantics and fresh evaluation instances are frozen.
