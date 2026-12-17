# CBS-01: compactness-guided certified bound synthesis

Status: reference fragment passes; general tensor obstruction and Lean verification remain open.
Base: Hybrid Notebook main at b9b49778be334b817085ff445ef5102b12f4e96e.
CPU only; no QPU, GPU, training, external solver or paid compute.

## 1. Source and exact metatheorem

OpenAI, *Vojta's conjecture and strong Bombieri–Lang*, December 11, 2026 edition, section “Heights and proof search”, Lemma “Proof search”, is the motivation. Source:
https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex
Git blob inspected: 4db3eaad8ae5815550a79cc4557238422d28d919.
The authors search candidate pairs consisting of a proper exceptional locus and a numerical height constant. The finite join is union of exceptional loci and maximum of constants. Their lemma invokes completeness, compactness, and a countably saturated elementary extension; their geometric obstruction rules out the resulting common failure witness. The search theory restricts Replacement while retaining Separation. CBS-01 isolates the logic and implements a much smaller decidable fragment. It does not certify the manuscript's arithmetic claims.

**Abstract lemma.** Fix an effectively enumerable first-order theory T, an input u, a uniformly c.e. candidate set E_u, and a first-order failure formula R(u,e,x). Assume numerals and the success formula Phi(u,e) := not exists x R(u,e,x) are effectively encoded. Suppose each finite list F of candidates admits a candidate j in E_u such that in every T-model, failure of j with witness x implies R(u,e,x) for every e in F. Suppose no T-model admits a witness defeating all standard candidates (or an elementary extension with the required saturation and such a witness). Enumerate candidate/proof pairs fairly until a T-proof of Phi(u,e) is found. This algorithm terminates. If T is sound for the success formula in the intended interpretation, the returned candidate works there.

**Proof.** If enumeration does not terminate, for each standard e there is no T-proof of Phi(u,e). Completeness supplies a model of T + exists x R(u,e,x). For any finite list, use the join candidate and its common witness. After expanding the language by one fresh constant c, the type {R(u,e,c) : e in E_u} is finitely satisfiable with T. Compactness produces a T-model realizing that type. If the obstruction assumes countable saturation, take a sufficiently saturated elementary extension, preserving the constant and all its formulas. The assumed obstruction is contradicted. Effective proof enumeration follows from c.e. axioms; the argument supplies no general time bound.

The numerical special case has E = N and R(B,x) = Bad(x) and H(x)>B. The join is max. The theorem requires the all-model obstruction, not just a bound observed in the standard integers.

**Negative controls.**
* Without common-witness merging, two candidates may have disjoint sets of failures; each fails somewhere without any common failure point.
* Standard truth alone does not force a proof in a chosen effective theory. If PA is consistent, define H(n)=n when there is a PA proof of contradiction with code <= n, and H(n)=0 otherwise. In standard N it is zero. For each fixed B, a PA proof that H(n)<=B for all n would imply Con(PA) inside PA (any contradiction proof code could be exceeded by n>B); this conflicts with the second incompleteness theorem. Under consistency, PA + not Con(PA) is consistent and has nonstandard models. By compactness one may add an n with H(n)> every standard B. The obstruction must therefore work in the chosen theory's models.
* A bounded search returning UNKNOWN is not a lasso or a mathematical negative result.

## 2. Executable fragment

A graph has n vertices, start s, accepting set a, and directed edges e=[u,v,w] with integer w>=0. Edge IDs are array indices (parallel edges allowed). The height of an accepting walk is the sum of its edge weights. Let C be the corridor: vertices reachable from s that can reach an accepting vertex.

A bound certificate contains an integer B>=0 and a potential p on C, null elsewhere, with p(s)=0, 0<=p(v)<=B, and p(v)-p(u)>=w for every edge within C. A nonempty accepting language also carries an accepting walk of height exactly B. For an empty language the convention is B=0, all potentials null, and witness null.

**Soundness:** every vertex of an accepting walk is in C. Summing the potential inequalities telescopes, so height <= p(end)-p(s) <= B. The walk of weight B verifies sharpness.

An escape certificate is a prefix from s, a closed positive-weight cycle, and a suffix from that cycle's base vertex to an accepting vertex. Pumping the cycle yields accepting walks of arbitrarily large height. The checker verifies the three walks and the positive cycle weight directly.

**Completeness and sharpness:** if any positive-weight edge in C lies on a directed cycle, its cycle gives a lasso. If none does, every cycle in C has zero weight. Erase cycles from accepting walks, preserving weight. The maximum is attained by a simple walk of at most n-1 edges. Define p(v) as the maximum weight of a walk from s to v in C; it exists by the same cycle erasure. Appending an edge gives p(v)>=p(u)+w. Since v can reach an accepting vertex with nonnegative suffix weight, p(v)<=B for the optimal accepting weight B. Also p(s)=0. This constructs a potential and a maximizing walk. A nonempty finite optimum is at most (n-1) max_e w_e.

The reference solver finds positive cycles with BFS, else performs longest-walk dynamic programming for n-1 rounds. The checker computes the corridor separately using transitive closure. An independent algorithmic oracle uses bounded-length dynamic programming: with W=max edge weight, a simple path weighs at most L=(n-1)W. If an accepting positive lasso exists, at most 2(n-1)+n(L+1) steps suffice to exceed L, using simple prefix/suffix and a positive simple cycle. This oracle checks the reference fragment with small weights. It shares the graph semantics and runtime with the solver.

A second engine enumerates B in increasing order and potentials with entries in [0,B]. It calls only the upper-bound checker; it returns a valid bound when found, otherwise UNKNOWN after the explicit trial/height cap. With unlimited natural-number enumeration, a finite optimum has a certificate, so the search terminates. The lasso engine is specific to the finite-state graph fragment; the general compactness lemma provides no such constructive negative witness.

## 3. First tensor interface and its limit

For h independent binary links across one fixed cut, the exact identity tensor reshaped into a matrix has rank 2^h. Factoring it through a coherent space of dimension at most 2^k implies rank <=2^k, hence h<=k. This follows from rank(AB)<=inner dimension. For this static, exact linear interface, construct states 0,...,k, with a unit-weight increment for each additional independent factor and zero-weight self-loops; all states accept. The sharp potential p(v)=v certifies B=k.

The forget control adds a reset from k to 0 while preserving accumulated height (for k=0 a false unit loop). The graph then admits an escape lasso. This exposes a missing accounting invariant: forgetting the state counter cannot preserve independent demand and release its coherent capacity for free. It does not show that real temporal quantum protocols admit the lasso. The fixed-cut argument does not cover changing cuts, arbitrary classical side information, approximation, measurements, postselection, or simultaneous space-time budgets.

The next meaningful extension is a finite product of local interface states with a sound map from each real operation to a transition and a proved additive height defect. A certificate in the abstract graph transfers only after every concrete counterexample maps to an accepting path preserving or increasing its height. An abstract lasso needs a concrete lifting theorem before it can count as a physical counterexample.

## 4. Replay

From this directory, using Node 22 or another compatible Node release:

    node gym.js audit > /tmp/cbs01-receipt.json
    diff -u receipt.json /tmp/cbs01-receipt.json
    node gym.js dataset > /tmp/cbs01-dataset.json
    echo '{"n":2,"s":0,"a":[1],"e":[[0,1,1]]}' | node gym.js solve
    echo '{"graph":{"n":2,"s":0,"a":[1],"e":[[0,1,1]]},"maxB":3,"maxTrials":100}' | node gym.js enumerate

For verify, supply {"graph":...,"certificate":...} on stdin. It prints {"pass":true} and exits 0 for a verified optimal bound or positive escape. Invalid certificates exit 1; malformed graphs raise an error. checkBound is the separate in-process predicate for upper bounds without a sharpness witness. The graph input limits are n<=64, <=4096 edges, weights<=10^6. The exhaustive oracle is only for small horizons; the exact solver is not limited by that oracle horizon.

Reference replay executed the exact source's JS functions inside a V8 isolate and repeated them after reading the remote file. The Node CLI and hosted workflow are separate acceptance checks. The receipt has no timings or stochastic claims. Reproducing its assertions uses no private data.

## 5. Adapter gym

The generator emits 256 deterministic unique graphs: 128 train (2–4 nodes), 64 dev (5), 64 test (6). Each split has half escape tasks, one quarter finite reachable, one quarter empty. Training targets contain valid certificates; dev/test provide graph inputs only. They are public, deterministic structural transfer tests, not secret holdouts. Node permutations, unseen weight ranges, and independently generated larger graphs are required for real held-out evaluation.

Task prompt: Given a nonnegative weighted directed graph with start and accept set, return one JSON certificate with kind=bound (optimal B, potential array p, maximizing witness edge IDs or null for empty) or kind=escape (prefix, cycle, suffix edge IDs). Every output must pass verify. No prose is required. Use UNKNOWN when the external token/step budget expires; count it as failure to solve, never as evidence for either class.

Baseline: exact solver; blind bounded potential enumeration; then a small LM or adapter with graph-to-certificate supervision. Score strict verified-certificate rate, finite/escape balanced accuracy, reachable/empty subgroup rates, attempts, tokens and time to first valid certificate. Include invalid and partially correct certificates as negative data. Split by graph structure, not just example ID; guard against train/test leakage through isomorphism in a future genuinely blind benchmark. Keep policy and checker separate.

## 6. Continuation gates

G0: frozen source, receipt, CPU reproduction and graph verifier.
G1: Lean formalization of walk weight, potential telescoping, positive lasso pumping, corridor reduction and zero-cycle erasure, with no unproved assumptions beyond the theorem contracts. Report exact axiom sets.
G2: a join calculus for candidate exceptional sets and upper bounds; audit common-witness merging and theory soundness separately. Include PA consistency and nonmergeable controls.
G3: compile fixed-cut tensor rank, then a finite family of moving-cut operations into the graph. Prove the semantic map in both the finite and escape directions where claimed. Preserve failed abstraction/lifting cases.
G4: introduce signed weights or vector defects only after adapting the corridor/optimality proof (the current nonnegative proof cannot simply be reused).
G5: evaluate a compact adapter on a fresh graph distribution with verifier-only rewards, compare against exhaustive and exact baselines under matched search budgets. Establish whether learning helps certificate discovery before considering genuine arithmetic geometry.

The finite weighted-graph lemma is an elementary longest-path/potential and pumping result. No novelty or new Vojta, general quantum lower bound, decidability, or speedup claim is made. The source proof-search lemma is credited to the manuscript; independent verification scope is discussed at https://math.mit.edu/~drew/vojta/.
