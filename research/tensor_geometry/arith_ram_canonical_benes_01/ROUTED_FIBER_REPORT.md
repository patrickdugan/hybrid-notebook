# Permutation-conditioned cut mass for isolated certificate planes

Parent: 72693e5206a9d693a4a42b052b1a0d59234a30a0 (protected-stage report). This strengthens the fixed-boundary raw-mass estimate of ISOLATED_PLANE_REPORT.md for the literal nonswitchable Tag graph, including the direct canonical checkers. All cuts are internal physical binary wires. Exterior pins are fixed unless stated otherwise. The protected-only switchable wrapper has not been qualified for this ledger.

## 1. Candidate ideal permutations

Fix the boundary and one downstream bit per cut, counting the latter by 2^C at the end. Define ideal switches by the original master source bits. Mark every receiver of a dirty master tree, the receiver of a cut control interface, and the owner of any other cut dirty, except at the Tag terminal. Its pins and equalities have distinct incidences and no shared generator, so each terminal cut exempts at most one record from its tag check. Count distinct dirty modules once.

Let P count dirty payload swaps and T count terminal cuts. Put b=min(n,2P+T). Every clean swap moves both records along their ideal paths. Each dirty swap can corrupt at most two records relative to those paths, and subsequent clean swaps only propagate those locations. Consequently any accepted master setting defines an ideal permutation agreeing with the given tags at all but at most b output positions. Data equality checks only reduce the candidate count.

For valid tag permutations the number of candidates is bounded by

    K_valid(n,b)=min(n!, sum_{j=0}^b binom(n,j) j!).

For arbitrary tags use

    K_any(n,b)=min(n!, sum_{j=0}^b binom(n,j) j! 2^j).

Proof: choose j exempt outputs. For each required tag q with multiplicity m_q>=1 choose one of its records. Since sum(m_q-1)<=j, the product of those multiplicities is at most 2^j, using m<=2^(m-1). At most j! assignments remain. Valid tags have multiplicity one. If more than b tags are missing, the mass is zero. In particular b=0 gives at most one ideal permutation. Coarser bounds are (n+1)^b and (2n+1)^b.

## 2. Joint orientation and label count

At a node of size 2h, fix the ideal input-to-output permutation. Join two input-pair vertices when their records go to the same output pair. This degree-two multigraph (loops and parallel edges allowed) has cycle components independent of switch choices. Each cycle has two alternating top/bottom record colorings. A coloring determines the outer switches and both demanded child permutations. The relative child permutation has those same components. The canonical coloring has s_m=0 at the minimum vertex m of its component.

Let L,Q,V count distinct dirty label sources, end checks and lane swaps at this plane. Define

    d=min(h,2L+Q+2V), a=min(h,L+Q), v=min(h,2V).

The parent fault relaxation deletes both incident ideal edges at a dirty source, one edge at a dirty check, and at most two edges reached by the outgoing corrupted label words of each dirty lane. Source-predicate damage is covered by isolating the vertex. Prefix phase damage does not affect the label comparisons. At most d edges are deleted; E deleted edges give exactly E paths, including isolated vertices.

The dirty sources and checks identify a fixed set A of at most a cycles from their input/output pair indices. Dirty lanes can affect a set J of up to v cycles depending on descendant routes. On a P plane every open path has at most h^2 choices for its first root/rank pair and a forced continuation. Untouched cycles force both their canonical colorings and their unique certificates. The orientations potentially accepted for some descendants differ from canonical only within A union J. Encode flips on A, and the subset of flipped components outside A. The resulting joint bound is

    P_h(d,a,v)=h^(2d) 2^a sum_{j=0}^v binom(h,j).

On an S plane an open path has at most h labels. The two colorings of an untouched cycle of minimum m have m and m+1 labels, summing to 2m+1. For a fixed possible J the per-coloring upper bounds sum to at most

    h^d 2^|A union J| product_{m outside A union J}(2m+1),

over actual cycle minima. Bound the contribution from A by 2^a, sum over all possible J of size at most v, and pad missing minima from 0 to h-1 (all polynomial coefficients are nonnegative). This yields

    S_h(d,a,v)=h^d 2^a sum_{j=0}^v [X^j] product_{m=0}^{h-1}(2m+1+2X).

For v=0 the polynomial prefix is (2h-1)!!. For v>0 it is bounded by its full value (2h+1)!! at X=1. This accounts for descendant-dependent affected cycles without charging an independent orientation penalty for each dirty lane.

Both local bounds can be capped by 2^h h^(q h), q=2 for P and q=1 for S, using all free labels and all outer colorings. Let F_u be the smaller applicable bound.

## 3. Global routed-fiber theorem

For every fixed Tag boundary and C cuts,

    A_cut <= 2^C K(n,b) 2^(D R(c)) product_u F_u,
    R(c)=(c/2)(log2(c)-1),

where c is the direct cutoff, D counts dirty direct checker modules, and K is the appropriate candidate permutation bound (zero when too many tags are missing).

Proof: fix a downstream assignment and an ideal permutation. Recurse over outer colorings and the forced child permutations. Clean direct checkers have exactly one canonical route. A dirty direct checker has at most the unrestricted routing multiplicity 2^R(c), from the recursion with at most 2^h outer colorings and two child factors; the size-two base has a unique route. For each outer coloring, inductively bound the number of child assignments by a uniform product independent of their demanded permutations. The P-plane admissible-coloring set and label bound are uniform over descendants. For an S plane bound the number of parent labels pointwise in each coloring by the sum over possible J before summing colorings. This justifies multiplying the local joint bound by the uniform child bounds even when J depends on descendant routes. The parent deterministic-generator/COPY3 argument gives at most one physical extension per source assignment, with weight magnitude at most one. Sum over ideal permutations and downstream bits.

The unconditional S_sw charge disappears. Take the minimum with the older isolated-plane and free-source estimates. A master-tree cut can dirty many receivers, so the older estimate can be more useful for such faults. Freeing all boundary pins adds at most n(2w+g) logarithmic bits.

## 4. Capacity and saturation

For all-P Tag with faults confined to certificate modules and their own receiving-control ports, the payload, master trees, direct checkers and terminal stay intact. K=1 (or zero for invalid tags), D=0, and each cut marks at most one plane module dirty. With H=n/2,

    A_cut <= 2^C [H^4 (H+1)^2]^C.

Use sum d<=2C and sum_{j<=v} binom(h,j)<=(h+1)^v, allocating at most one a per dirty source/check and two v per dirty lane. If cuts hit only label-source and end-check modules (and their receiving controls), v=0 and

    A_cut <= 2^C (2 H^4)^C.

At n=16384, g=14, w=16 and all-P cutoff 64, the illustrative fixed-boundary cap C+R with R=nw=262144 previously allowed 787 arbitrary cuts using S_sw=221184 and 52 bits per cut. Exact integer comparisons give 3360 private-certificate-only cuts or 4946 source/check-only cuts with the new bounds. These are different fault classes and sufficient capacities, not observed failure thresholds.

For private-only all-P faults let J be the set of dirty recursion heights l. Clean planes contribute one. The cap summed over all planes at height l has logarithm at most

    (n/2^l) 2^(l-1)(1+2(l-1)) = n(l-1/2).

Thus log2 A_cut <= C+n sum_{l in J}(l-1/2). For w>=g, C=O(nw), and sum of dirty heights O(w), even free-boundary mass is 2^O(nw). Faults can be dense at a bounded number of heights, including the largest heights.

For assemblies a sufficient all-P private-only criterion is the sum over dirty planes of

    min(h_u(1+2 log2 h_u),
        2d_u log2 h_u+a_u+log2(sum_{j<=v_u} binom(h_u,j)))

being O(U), with cut bits and exterior widths counted separately. This is a conditional placement criterion. The manuscript's actual six-point and degree-restoration regrouping has not been proved to satisfy it. The historical-origin obstruction and the safe stage-scoped lowering policy in PROTECTED_STAGE_REPORT.md remain in force. No early expansion of large active macros is justified.

## 5. Executed checks

The CPU V8 audit checks all 64 four-wire master vectors, and the complete 2^20 eight-wire master domain for three selected permutations. All 4^4 tag vectors are checked against all 24 permutations and every Hamming budget. The two literal four-record Tag graphs are tested at every internal single cut for one valid nontrivial permutation, plus malformed tags, representative two-cut sets and dirty direct checkers. At n=8 SS and SP, exact conditional plane enumerations sum all routing master vectors and cut bits for selected private faults. The n=8 P-root contraction was not exhaustively tested. The larger budgets are exact BigInt comparisons, not physical large-instance contractions. The ledger's exact binomial and polynomial computations are intended for audit sizes.

Reconstruct the prior archives and this delta in a common directory, then run Node 18+:

    node routed_fiber_bound.js > replay-routed.json
    diff -u ROUTED_FIBER_RECEIPT.json replay-routed.json

No Lean formalization or manuscript geometric placement proof is claimed. Local Git retrieval fails with "Could not resolve host: github.com"; Lean and Lake were absent from PATH. Tests used pinned repository blobs in V8. No accelerator was used. AGENTS.md was absent at the root and checked ancestor directories.
