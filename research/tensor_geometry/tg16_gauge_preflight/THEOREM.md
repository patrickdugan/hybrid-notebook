# TGB-16: finite gauge-covariant channel-network cost

Independent CPU follow-up to TGB-14, pinned at
8c47bf3ed24dc6fcf8b3bc13d2b8249b6384a958. QPU use zero.
TGB-11 through TGB-13 were reported local-only; no integration of their
unavailable sources is asserted. No TGB-15 implementation is assumed.

## Contract

A finite connected simple graph carries reversible one-qubit channels.
An oriented edge u->v has group label U_e, reverse label U_e^-1, and
positive integral weight w_e. Routing is classical. Every vertex has a
single common port frame G_v; exterior ports may be pinned. Directly
compile the edge transfer V_e=G_v U_e G_u^-1. Price it by w_e ell(V_e),
where ell is shortest word length in a symmetric generating set.
The experiment uses the 24 projective one-qubit Clifford channels,
represented exactly by their signed permutations of the Pauli axes.
H, S, and S^-1 each cost one. A shared frame is a port convention;
actual frame adapters are charged whenever the ports require them.
There is no hardware timing, noise, layout optimization, or coherent
superposition of routes in the cost model.

## Covariance and exact formulas

On any route from a to b the transformed ordered product is
G_b U_path G_a^-1 by cancellation of adjacent frame factors.
With fixed exterior frames this preserves every exterior channel,
including its action on entangled references. A closed path at r
has holonomy transformed by common conjugation G_r H_C G_r^-1.
The optimization is covariant under reference-coordinate changes K_v:
replace U_e by K_v U_e K_u^-1 and G_v by G_v K_v^-1; the physical
transfers stay identical. Transform frame domains, pins, and physical
fee references consistently.

With one pinned root and otherwise unrestricted frames, the optimum
is zero iff every loop holonomy is identity. Propagate frames on a
spanning tree to set its edges to identity. Off-tree labels then
represent fundamental-loop holonomies. This is standard flatness/
group synchronization, not a novelty claim.

For a simple cycle with fixed root frame g, put a=min_e w_e. Then
the exact optimum is a ell(g H_C g^-1). Lower bound: the triangle
inequality on the ordered product and w_e>=a. Attainment: assign
identity to every transformed edge except a minimum-weight edge;
put the required oriented holonomy there. Propagate the frames
around the loop; the product constraint guarantees return to g.
With a free root, minimize over g. For an open path with pinned
endpoints replace the conjugated holonomy by G_end U_path G_start^-1.
On a tree with just two pins set the off-path edges to identity.

For a bouquet of cycles sharing only vertex r, the exact optimum is

    min_g sum_i min_e(w_e on C_i) ell(g H_i g^-1).

Condition on the shared root frame, apply the cycle result
independently to the disjoint interiors, then optimize the root.
A root conversion fee can be added inside this minimum. This gives
a joint holonomy invariant; individual conjugacy classes can lose
information about simultaneous attainability.

## Exact counterexamples

Take two unit-weight triangles sharing a root. Two edges per triangle
are identity, the last has label H or K=S^-1 H S. In signed-axis
columns H=(3,-2,1), K=(-1,-3,-2). They are distinct and noncommute.
The six conjugates of H have word-length multiset {1,3,3,5,5,5}.
This is certified by exhaustive BFS on the 24-element Cayley graph.
Only H has length one. Common conjugation is injective, so H and K
cannot both have length one. Their summed minimum is at least 4;
identity root attains 4. The pair (H,H) attains 2. Both networks
have identical individual conjugacy classes. In the noncommuting
case independent cycle minimization gives 2, while the optimum is 4.

More generally, pack closed walks C with beta_C>=0 and
sum_C beta_C m_C(e)<=w_e on each edge, where m counts traversals.
Summed triangle inequalities give

    cost >= sum_C beta_C ell(G_root(C) H_C G_root(C)^-1).

Minimizing over the shared admissible frames provides a valid
certificate. Replacing those shared minima by individual minima
weakens the certificate. Even all scalar cycle packing inequalities
may leave a gap: restrict labels and frames to {I,H} on K7, every
edge labeled H, weight one. A frame assignment splits vertices
into two classes, and its residual cost is the count of same-class
edges. Minimum binomial(a,2)+binomial(7-a,2)=9 at a=3 or 4.
The 35 triangles with packing weights 1/5 give bound 7. Every
nonidentity closed walk has length >=3, so total positive packing
weight cannot exceed 21/3=7. This gap survives integer rounding.
It is the familiar signed graph frustration/MaxCut obstruction.

## Exact finite compiler and controls

Every edge is a pairwise factor in the frame labels. Unary fees
are separate factors. Eliminate a vertex by summing all factors
containing it and minimizing over its allowed labels for each
remaining assignment. Store attaining labels; reverse elimination
to recover a witness. Induction preserves the conditional optimum.
Table work is polynomial for fixed induced width and group order,
exponential for unrestricted graphs. The minimum-degree heuristic
does not claim optimal treewidth. All costs are exact integers.

If the original physical port convention is required separately on
every traversal, charge both adapters. By word subadditivity,

    ell(U_e)<=ell(G_v^-1)+ell(V_e)+ell(G_u).

Set alpha_v=sum_(incident e) w_e. Then edge cost plus
sum_v alpha_v ell(G_v) is >= the original cost. Identity frames
attain equality when allowed. A frame-saving compiler must really
share port conventions or fuse the adapters.

Projective-phase negative control: (HS)^3=e^(i*pi/4) I as matrices,
though its one-qubit channel is identity. Coherent control can
observe the relative phase. Projective labels cannot certify that
replacement in a coherently controlled path. Exact unitary lifts
and phase-aware controls are required.

## Relation to TGB-14

Local unitary changes leave the squared Schmidt spectrum across
every fixed bipartition unchanged, hence leave the TGB-14
Schmidt-mass communication witness and Gaussian-cut integral
unchanged. The gauge compiler can remove redundant basis work;
it does not reduce message dimension or distance in this model.
Nonunitary tensor gauges require a separate physical implementation
and success/error ledger. No cryptographic-scale or physical
speedup is claimed.

## CPU evidence

The exact optimizer and 9 tests were run locally and from a clean
extraction of the full local proof/source archive. Independently
replayed the published TGB-14 archive (10 tests and receipt).
The new executable payload contains gauge.py, study.py, receipt.json,
and SHA256SUMS. The tests cover exact group closure and shortest words,
400 covariance path checks, 36 weighted-cycle formula comparisons,
18 pinned tree path cases, 8 small complete graphs against brute force,
shared-root minimization, signed K7, full conversion fees, and complex
matrix checking of the projective-phase counterexample.

| Synthetic case | Original gate-work | Optimized shared frames | Full per-edge conversion charges |
|---|---:|---:|---:|
| Flat seven-site tree | 38 | 0 | 38 |
| Two parallel H holonomies | 2 | 2 | 2 |
| Two noncommuting holonomies | 4 | 4 | 4 |
| Signed K7, binary frame domain | 21 | 9 | 21 |

The 38->0 case is an interface-convention example, not a measured
hardware improvement. The exact counterexamples and charged controls
are the main findings.

## Related work

Lerman and Shi, Robust Group Synchronization via Cycle-Edge Message
Passing, https://doi.org/10.1007/s10208-021-09532-w .
Signed graph frustration,
https://doi.org/10.1002/net.21907 .
Clifford generators,
https://www.nature.com/articles/s41534-021-00424-z .
Geometry motivation: TGB-14 and OpenAI's Euclidean tensor geometry.
These finite identities and examples are self-contained. No claim of
priority or derivation from unpublished absolute shtuka theory.
