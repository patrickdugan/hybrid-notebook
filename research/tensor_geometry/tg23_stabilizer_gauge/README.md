# TGB-23: Stabilizer gauge geometry

Parent TGB-22: a6862308b9fa68d347ffc701772fcd91516ae53a. This standalone JavaScript study measures the
primal generator-intersection graph used by TGB-22. It does not change the
existing Python compiler or time its execution.

## Intrinsic lower bound

Let C be the binary label subspace of an independent signed commuting Pauli
group on n wires; let k=dim C. For a wire set A define C_A to be the subspace
supported entirely in A, and B the complement. Put

    lambda(A) = k - dim C_A - dim C_B
              = rank(proj_A C) + rank(proj_B C) - k.

Let bw_lambda(C) be the minimum over subcubic trees with leaves the n wires
of the maximum lambda over edge cuts. Let w_gauge be the minimum treewidth
of the generator support-intersection graph over all signed generator bases
of the same stabilizer group. Use width zero for the empty graph.

**Theorem:** w_gauge >= bw_lambda(C)-1 (n>=3).

Proof. Fix a basis with intersection graph of treewidth w and a tree
decomposition with bags of size at most w+1. The generators touching any
one wire form a clique, so they occur together in some bag (connected
subtrees of a tree have the Helly property). Attach each wire as a leaf to
such a bag; for an untouched wire attach it arbitrarily. Replace vertices
of degree greater than three by trees of duplicate bags, prune extraneous
leaves, and suppress degree-two vertices. A generator touching wires on
both sides of an induced cut must occur in a separating bag: it occurs in
the bags chosen for both wires, and its occurrences are connected. At most
w+1 generators can therefore straddle any edge cut, including edges
incident to a wire leaf. Generators wholly on A or B are independent
vectors in C_A or C_B respectively. Hence lambda(A) is at most the number
of straddling generators, at most w+1. Take minima. The TGB-22 phase
interaction edges are a subset of support-intersection edges, so the
wire-clique graph is exactly its primal factor graph, up to harmless
unary/constant factors. Signs change neither this graph nor lambda.
A local Clifford changes the two-bit label at each wire by an invertible
linear map and preserves support and lambda. No claim of tightness in
general or of a lower bound on all algorithms follows.

An additional basis-independent bound is w_gauge >= ceil(k*d/n)-1, where
d is the minimum nonzero stabilizer support size (NOT logical code
distance). Every basis has total support >= k*d. Some wire has load at
least ceil(k*d/n), and its generators form a clique.

## Graph codes and random obstruction

For the full graph-state label space C_G={(x,Gamma*x)}, the restriction to
A has rank |A|+rank(Gamma_AB). Consequently lambda(A)=2 rank(Gamma_AB),
so w_gauge >= 2 rankwidth(G)-1. For any codimension c subspace C of C_G,
both projected ranks drop by at most c and dim C drops by c, so
lambda_C(A)>=lambda_CG(A)-c. Thus

    w_gauge(C) >= 2 rankwidth(G)-c-1.

In particular, for one omitted graph generator (one logical qubit), the
bound is 2 rankwidth(G)-2. The rank-width theorem of Lee, Lee and Oum
(https://doi.org/10.1002/jgt.20620) yields asymptotically
w_gauge >= 2n/3-O(1) with high probability for a constant-density random
graph. This is a lower bound for the TGB-22 representation, not a runtime
hardness theorem. Van den Nest et al. (https://arxiv.org/abs/quant-ph/0608060)
relate graph-state rank-width to Schmidt-rank width.

An elementary finite bound is also useful. Every subcubic wire tree
has a balanced cut with both sides at least ceil(n/3) (use a leaf-weighted
centroid). For G(n,1/2), at a fixed cut of sizes a,b, the crossing matrix
is uniform binary. For r<=min(a,b), probability of rank <=r is at most
4*2^(-(a-r)*(b-r)): count r-dimensional subspaces containing its column
space using the Gaussian binomial coefficient, bounded by
4*2^(r*(a-r)). The denominator product prod_{j>=1}(1-2^-j)>1/4
follows from the first three factors and the union bound on the tail.
Union over at most 2^n cuts. The smallest product over balanced sizes
occurs at a=ceil(n/3), b=n-a. Thus for the one-logical family,
with failure probability at most 2^(2+n-(a-r)*(b-r)),
every signed basis has treewidth at least 2r. The receipt uses r=floor(n/4).
This is an ensemble theorem, not an instance certificate for the sampled
large pseudo-random graphs.

## Algorithm and evidence

Use signed Pauli multiplication in canonical i^r X^x Z^z form.
Try four deterministic GF(2) RREF coordinate orders, retain the basis with
the smallest min-degree induced width, then maximum load and total
support as tie breaks. For at most 20 generators, also try two passes of
single row additions. Each output row carries its input coefficient mask;
verify exact signed multiplication and full rank of the masks.
The input basis is a candidate, so the measured width never increases.
This heuristic has no approximation guarantee for optimal gauge width.

The receipt records 8 scrambled path recoveries (up to 256 wires),
20160 exact unordered-basis searches across 24 tiny cases,
110892 exhaustive balanced wire cuts, and 1512 graph-state cut
formula comparisons under basis changes and local H conjugation.
In the large random controls we report heuristic upper bounds only.
No wall-clock speedup, quantum computation, Lean verification, or
full decoder integration is claimed. These are graph-code fixtures,
not uniformly sampled stabilizer codes. Applicable AGENTS.md paths
returned 404 at the pinned parent.

## Replay

Node.js 18+ standard library. Run `node study.cjs --verify`.
The exact same function ran in the V8 tool environment with all assertions
enabled; Node CLI execution was not separately performed. The receipt
is deterministic and contains no timing or protected data. The source,
report and receipt are bundled in an uncompressed deterministic tar.
