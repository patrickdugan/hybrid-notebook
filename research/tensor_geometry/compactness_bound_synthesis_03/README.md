# CBS-03: exact stabilizer CEGAR and tight-path certificates

Parent CBS-02: d197fabc40e4a1c44b33758bac10d7b8363f0b58 (draft PR #149). This includes the repair of two Lean syntax errors; the corrected CBS-02 PR workflow and repository regression passed. CBS-03 is stacked on that repaired branch. CPU only; no training, GPU, QPU, noise model or paid experiment.

## 1. Exact concrete semantics

The state is a pure stabilizer ray on n labeled qubits, optionally accompanied by an active bipartition. The simulator stores the complete signed stabilizer group G of size 2^n, in the symplectic Pauli convention i^p X^x Z^z. Products have phase p+q+2 pop(z & x') mod 4. A canonical key sorts group elements. Gates H, S, X, and ordered CNOT conjugate the group. All-to-all gates are allowed. For a Z measurement at q, a signed Z_q already in G determines the unique possible outcome. Otherwise the commuting subgroup has half the size of G, and adjoining the measured signed Z_q constructs each outcome group with probability 1/2. Impossible outcomes are excluded, and outcomes remain separate labeled edges.

An independent amplitude implementation acts on Gaussian-integer amplitudes, dropping global scalar and phase by dividing by the first nonzero entry. A reference amplitude ray is reconstructed from a nonzero column of the stabilizer projector sum_g g. H uses sum/difference, S multiplies by i, X/CNOT permute amplitudes and Z measurement projects onto the indicated bit. Every generated gate and measurement branch is checked against that independently transformed ray. Each branch probability is checked by the ratio of the sizes of its normalized amplitude support. Group closure, Hermiticity, uniqueness and absence of -I are also checked.

For each nontrivial bipartition S up to complement, put

    h_S(G) = |S| - log2 |{g in G : supp(g) subset S}|.

The reduced density operator is proportional to the projector of the subgroup supported on S, because tracing out the complement removes its nonidentity Pauli terms. Its rank is 2^h_S. This equals the Schmidt rank of the pure ray. The executable audit separately constructs the amplitude flattening and performs complex integer elimination (nonzero pivots and fraction-free row elimination). No numerical singular-value threshold is used. At the small sizes exercised, intermediate integers remain exact in JS Number arithmetic. This implementation is a full signed symplectic group simulator; it does not claim the asymptotic efficiency of generator-only tableau implementations.

Starting at |0...0>, BFS closes the exact transition graph at n=3. H/S/CNOT generate Clifford states; the group count agrees with the known count 2^3(2+1)(4+1)(8+1)=1080. The program verifies all 1080 distinct rays and every generated outgoing transition, including possible measurement outcomes. For n=4 there is only a targeted two-Bell-pair test followed by a seeded trajectory, not a full state enumeration.

## 2. Weighted abstraction and exactness criterion

All reachable concrete vertices accept (so every finite execution is a candidate). Every edge has an operation/outcome label and an integer weight. For a partition f, abstract edge (a,label,b) receives the maximum concrete edge weight among its realizations. The abstract graph is an upper simulation: every concrete path maps to an abstract path of at least its weight. A finite abstract potential p, rooted at zero, is verified on all concrete edges:

    w(e) <= p(f(v)) - p(f(u)),      p(f(s))=0,      p(a)<=B.

Thus all concrete path weights are <=B. A concrete path of weight B establishes sharpness. For an abstract positive cycle, retain only its maximum-weight realizing transitions and form a graph whose vertices are (phase in the abstract cycle, concrete vertex). Delete all vertices with out-degree zero repeatedly. A remaining directed cycle gives a periodic concrete lift, possibly spanning multiple periods. The program checks its reachable prefix and positive closed concrete walk. No remaining vertex means there is no periodic lift at those exact edge weights. This test alone does not exclude a positive cycle using lower weights or different labels; for the signed objectives here, the concrete telescoping invariant separately excludes every positive cycle.

For a finite abstract cap, a chosen maximizing abstract path can have no exact lift although the cap is sharp. This is the central refinement improvement. For every concrete edge define slack

    sigma(e) = p(f(v)) - p(f(u)) - w(e) >= 0.

Along a concrete path from s,

    weight(P) = p(f(end)) - sum sigma(e).

Therefore an exact weight-B witness exists iff the concrete subgraph of tight edges (sigma=0) reaches a vertex of potential B from s. A BFS in this subgraph checks all maximizing possibilities before further partition refinement. If neither the chosen abstract trace nor another tight path lifts, refine the class at the first failing transition by a feature separating reached states from maximizing-edge sources. The executable policy splits mixed active-rank classes on spurious positive cycles and uses maximum rank, active rank, cut identity or exact identity for finite-path conflicts. It is an oracle-assisted finite CEGAR baseline, with a 16-iteration cap, not a learned policy or a general completeness theorem for all objectives.

**Preserved negative result:** the initial finite-path policy refined on failure of a single selected maximizing path, using 1081 classes for the uncharged signed objective and 222 for the local moving-cut charge. Its replay is pinned at 43a11592aec36938293651efcb942e19311a0064 (the previous receipt in this directory). Tight-edge reachability reduces both to 2 without changing the sharp bounds. A preceding unpublished reference attempt also found that mixed-height refinement alone is inappropriate for positive-part weights: a positive abstract cycle can be genuine even if all its classes have constant height, and a selected abstract cycle can fail to lift. The current algorithm explicitly limits that refinement rule to signed weights and checks a separate true positive-part lasso.

Finally merge any classes with equal certified potential values. The resulting quotient retains the same inequalities: every concrete transition is bounded by the difference of the two potential values, so taking maxima for the merged edge preserves the inequality. A concrete sharpness path survives. The program verifies the merged quotient and checks minimality in the number of classes for these four bounded cases: each moving-cut case needs at least two classes because the one-class abstraction has a positive self-loop; the fixed-cut case needs only one. This minimality concerns the weighted upper-simulation quotient for the specified objective and all-accepting semantics, not a universal sufficient statistic for arbitrary quantum observables.

## 3. Charging a moving cut

Write h(x)=h_active(x), H(x)=max_S h_S(x) over all cuts, and consider a path from the all-product state. Operations have separate signed rank delta and nonnegative tolls. Unit gates on one qubit and conditional local projections do not increase Schmidt rank across a fixed cut. A crossing CNOT has operator Schmidt rank at most 2 (its decomposition uses two control projectors), so its Schmidt-rank multiplication factor is at most 2. A CNOT within one side is local. These facts give, on any fixed cut, Delta h_S <= 1 for a crossing CNOT and <=0 for all other permitted physical operations. The executable checks these inequalities over all concrete states and branches.

For a fixed cut with local crossing-CNOT toll c(e), summing yields Delta h <= sum c, with sharp net cap zero from the product root.

For a changing active cut, charging only the CNOTs crossing the current cut is insufficient to keep the same net cap. Prepare a Bell pair by H and CNOT entirely on one side of the current cut, then change the cut to split that pair, all at zero toll. The new active rank height is one. In the complete 3-qubit moving-cut graph the sharp net cap is 1, since h<=1 and every toll is nonnegative. This is a genuine counterexample to porting the fixed-cut toll inequality across free cut changes.

For a global toll of one on every CNOT, irrespective of active cut, each physical gate has Delta H<=c_global, and a cut switch leaves H unchanged. Consequently the potential

    p(x)=h(x)-H(x)

satisfies Delta h - c_global <= Delta p and p<=0. Starting from the product root gives the sharp net cap zero. This proof applies to arbitrary n for the specified pure-state gate/measurement/cut operations, not just stabilizer states, if heights are real log2 Schmidt ranks. The finite integer CEGAR model applies only to stabilizers. For n qubits and all cuts, p lies in [-floor(n/2),0]. For nonnegative global CNOT toll the net inequality is a gate-count lower bound on the final active log rank; it is not a coherent-memory-time, locality, measurement probability or communication-cost theorem.

In the complete n=3 graph the initial active-rank partition yields a spurious global toll cap of 1. It merges the product root with Bell states entangled entirely on the inactive side. The max-rank feature separates those states, restoring cap 0 with three classes; merging equal potential values gives two classes. The tight-edge test distinguishes the genuinely spurious cap from cases where just the first selected witness is spurious.

Finally, charging only positive rank increments is a distinct objective. A fixed Bell state and alternating two cuts gives signed changes +1,-1. Positive-part accumulation grows by one per cycle, with both cut transitions deterministic and no gates in the cycle. The explicit prefix and cycle are verified in the concrete graph, and the cycle also lifts through the phase-indexed abstract relation. This is unbounded positive variation under free cut changes, not unbounded instantaneous Schmidt rank or a physical cost-free quantum circuit claim.

## 4. Reproduce

From this directory:

    node gym.js audit > /tmp/cbs03-receipt.json
    diff -u receipt.json /tmp/cbs03-receipt.json

The receipt records all 3-qubit state/branch/rank checks, moving and fixed graph sizes, refinement traces, exact caps, concrete witness paths, and the true cut-switch lasso. Four-qubit trajectory has a deliberate rank-two height witness and measurement rank loss. No trained model, hidden dataset, runtime comparison, or external solver is involved.

TightLift.lean formalizes the finite-walk telescoping bound, tight-walk equality, converse tightness of an optimal walk and abstract potential lifting. Check hosted CI and its axiom reports for actual compilation. It does not formalize the stabilizer projector, gate rank inequalities, CEGAR algorithm, or completeness proof of the phase graph. Those are manuscript/implementation-level here. CBS-02's earlier Lean syntax failure is fixed at the pinned parent.

## 5. CBS-04 direction

Replace the all-to-all, free-switch model with explicit admissible schedules, persistent interface state and separate charges for local versus nonlocal operations, cut changes, measurement/feedforward and storage duration. Use the complete 3-qubit graph as an oracle and four-qubit targeted controls, then test exact 4-qubit closure or generator-only symbolic abstraction. For variable rank caps and nontrivial accepting constraints, include the full signed path-cover certificates from CBS-02. Study how a learned policy can propose useful separating features without knowing the exact height; reserve fresh gate/topology families for evaluation. No claim of general tensor contraction speedup or new Diophantine result.
