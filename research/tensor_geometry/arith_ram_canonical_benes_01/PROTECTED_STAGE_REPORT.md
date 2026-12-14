# Stage-scoped cut protection and exact switchable Tag

Parent: 84e7448723f51eb26f84bbf2ee4ee2d6a9b00782 (isolated plane cut theorem).
Source manuscript: openai/math@2c4c41bc28c6b9ea621a8ca587988cfff55c269c, preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex.
Relevant source intervals: 2776-2835 (digit lemma), 3130-3296 (six-point and restoration), 3429-3509 (repacking), 3590-3650 (digit reset and raw count), 3870-3910 (Tag and stage definitions), 4634-4676 (local point operations and selected demand cuts), 4760-4776 (child-call incidence counting), 4820-4855 (height schedule), 4990-5043 (error propagation and exact elimination). Source text is not redistributed.

## 1. Protected substitution theorem

Let an integer tensor network G have factors T_v with entries 0,+1,-1. Choose any subset E of its old wires, free both ends of each, and fix any remaining exterior pins. Replace selected factors by physical networks H_v with exactly the same boundary stubs. For every assignment a of those stubs require:

- if T_v(a)=0, H_v has no nonzero internal path;
- if T_v(a)=+/-1, H_v has exactly one nonzero internal path, of that weight.

Never cut a private wire of H_v during the current logical substitution. An old wire is represented by its unchanged attachment, or an explicitly designated identity interface. If an old wire is cut, cut one designated interface per original bit; the two endpoint bits are still counted separately. Cutting additional segments of that same wire would be a different cut problem. No new settings are added.

Then the signed contraction and its raw absolute path mass after the E cuts are **exactly equal** before and after the physical refinement, for every exterior pin assignment and every setting. This holds for simultaneous replacements, signed surrounding factors, cyclic wiring, and free exterior pins. Proof: restrict a nonzero refined assignment to its original wire and cut-stub values. Each replacement has a unique extension iff its original local factor is nonzero. The extension is therefore a weight-preserving bijection, including the product of signs. A cut on an attachment is part of the old interface, so the same argument applies to either value of its now-independent stubs. Summing absolute values or summing signed weights gives the claims. Equality of contracted tensors alone is insufficient: three internal terms +1,+1,-1 produce tensor entry 1 and raw mass 3.

There is also a deterministic-module version: a local computation x -> f(x) may replace its functional graph tensor, with forced intermediate variables. For every input, outputs are forced and all-P auxiliary witnesses are unique. If the original proof counts only structural input buffers, external free stubs, and cut ends, refining this computation adds zero to the logarithmic raw-count budget. One need not free the entire explicit record list merely to count auxiliary variables. This follows from the same bijection or conditioning on the original buffers and cut ends.

## 2. Source-specific lowering policy

For the routing lemma (4634-4676), the semantic demand inventory consists of addressed point-pair bundles, with their offsets and widths fixed by a history of addresses and histograms. Selected demands are segments of these bundles and catalyst channels. The local point operations implement the assignment of data bits to these segments, including local sorting, and are not a new inventory of candidate demands. Make this distinction an explicit graph boundary in the implementation: retain each point-local operation as an opaque functional tensor until the semantic channels and all selected offsets have been assigned. Lower each sort inside its point; keep its private wires absent from the demand registry. Preserve old input/output interface stubs. At each substitution the cut set is pulled back only to old demand-channel stubs. The construction is uniform across histories; it is based on the type of a wire, not the values of any bits. This yields C_i^lab=0 for these inserted point-local sorters, hence sum_i (g_i-1) C_i^lab=0.

This is a sufficient source-compatible policy, not an audit of every possible early physical expansion. The source has a fixed number of steps, bounded local incidence, and O(w) structural guessed buffers per point with precision-independent constant. Use the original deterministic processing, with stable sorts on L=O_c(w) records of O_c(log g) bits. Pad to a power of two and append original positions as tie breakers; sentinels and the original positions are deterministic. Set k=ceil(log2 L) after padding. A distinct-key ordered output list determines the demanded permutation uniquely. The all-P isolated Tag for that permutation is parsimonious; the order predicate and padding are deterministic. For any input the entire stable-sort graph thus has exactly one internal extension and the correct output. Attach the sort to the old functional interface, not to the registry of selected demands. The added bit-gate count is O_c(L log^3(2+g)) using the parent O(L W k+L k^3) bound and W=O_c(log g). This fits the manuscript's O_c(w polylog g) local hardware bound. Its structural raw bound is unchanged, even if the explicit record bits exceed the guessed buffer bound. This argument does not assume record width >= local sort height: the exact count and gate estimate apply directly.

For active Tag calls in Sections 12-14, keep the calls atomic until their designated replacement. When an incidence is opened, use the original width budget at that interface; do not lower large active Tag macros early. Section 14 exact elimination uses height k<(log h)^2 and total physical volume O(W_last). The all-P replacement, with w(k)>=k, costs O(nw k^2) per call, so its gate count is volume times polylog(h). The protected substitution theorem also applies to intact calls or call-boundary cuts. The source does not perform another selected-demand replacement on these newly expanded interiors within that descent.

## 3. Exact switchable wrapper

Write Tag(x,t,y)=1 precisely when t is a permutation and y_j=x_{t_j}. Let D(x,t,y) be the inactive predicate (all words zero and t_j=j). D implies Tag=1. The switchable tensor is

    Tag(x,t,y) * [f OR D(x,t,y)].

Equivalently, guard each original tagged output record by

    [f OR (t_j=j)] * [f OR (y_j=0)].

The ordinary Tag already forces all input words zero in the inactive case. Each guard is a deterministic Boolean computation with a final assertion. It shares the original records through distinct ports and adds no guessed sources. With f=1 the guard is forced and accepts every valid Tag; with f=0 it accepts exactly the specified inactive assignment, itself a valid Tag with one all-P witness. Thus for all boundary pins, accepted or rejected, the raw mass is the desired 0/1 entry. The physical wrapper in protected_stage_audit.js uses the prior exact Tag as one module and adds the guard plus its COPY3 trees. Size overhead O(n(g+w)), including flag distribution. This is a new executable exact switchable graph, separate from the previous inlined switchable compiler. It is protected-only: the wrapper coalesces provenance of the base graph into one module and is not a new arbitrary-interior-cut damage classifier.

## 4. Why a persistent origin-weighted condition fails across descents

The six-point/restoration compression in Section 10 is a separate operation on an entering trivalent stage, before the new Tag calls of that descent are generated. Its unit of representation is a field between current tables. The source uses the six-point assignment with K_d=2^(2d+1)d, n'=n/K_d, K_d/4 AB arcs per bundle and 3K_d/4 distinct CD arcs. The number of motif occurrences is n' d (3K_d/4)=3nd/4, hence there are nd/4 AB arcs in the bundles and 3nd/4 CD arcs. The assignment partitions the nd actual arc slots. Splitting and concatenation preserve the original bit count. In restoration, the ordered distinct port ties are the demands; same-port ties are local. Neither selection uses the historical module provenance of an entering trivalent graph.

In particular, consider a family of entering trivalent stages containing previously elaborated all-P isolated Tag checkers with fixed cutoff 2, height k tending to infinity, n=2^k and w between k and O(k^(1+kappa)), 0<=kappa<1. These can be replicated identically along lanes; closing checker boundaries costs O(n(w+k)) additional factors per copy, and fixed-degree padding adds at most a constant multiple of the original factor count. Uniform replica loads give no exceptional slices. Repacking groups lanes at the same old base, preserving the old inter-base fields by concatenation and deterministic split/trunk interfaces. Each original bit of such a field has a corresponding transport segment in the repacked network. The first six-point step opens every active field, so every such bit has an opened segment. This is a statement about the pullback of the semantic field inventory to old origins, not a claim that old literal wire identities survive repacking.

For a plane at height l>=3, each child has 2^(l-1) lanes and 2l-3 switch layers. A P label has 2(l-1) bits. Across the two child networks the distinct physical between-layer label links number

    2^l * (2l-4) * 2(l-1).

All these links are private, with no shared master control port; the independent module gluing leaves them as separate binary wires. Summing over n/2^l planes per level gives

    C_private >= (4/3)n(k-1)k(k-2) = Omega(n k^3).

The parent compiler uses O(n(w+k)k+n k^3)=O(n k^3) factors in this width range. It has at most 3/2 times its factor count in internal wires. Therefore the private wire count is Theta(n k^3). The weighted origin charge when all those fields are opened is Omega(n k^4). Relative to the initial reference load X0=C_S S of an input of S=Theta(n k^3) factors per replica (or its many-copy aggregate), it is Omega(k), unbounded. The conclusion persists under lane grouping and fixed degree padding as a charge to old bit origins. It also shows why width alone cannot imply the proposed weighted condition. There is no assertion that this is the precise literal cut set of a fixed old checker after repacking, since the old graph has been reorganized. No claim is made about the unpublished detailed geometric layout of the cited slot assignment.

A different bound is appropriate at that point in the manuscript. Compression starts from the current trivalent size, then at each substep performs local sums and replaces integer tables by their exact signed binary digit slices (3590-3650). Those tables are *current factors* of magnitude at most one, and their selected fields are counted with current load X. The source bounds current active field widths, both opened demand ends, settings and old exposed fields directly by O(X). A local sum absorbed into a table is evaluated before its digit slice enters the next expression; it is not an extra free contraction path. Counting the obsolete original checker certificate assignments in every later digit expansion would change the representation being counted. Thus an origin-weighted private-plane bound is unnecessary across the next descent. Within the initial trivalent graph one can also simply charge its physical size, or use the previous F+C cap where whole checkers are still identifiable. The stage-scoped exact lowering leaves the source's original raw count intact where it is used; no need to assert the global weighted condition for all six-point/degree-restoration cuts in the historical physical implementation.

This resolves the safe insertion rule for the local routing sorts and final exact Tag checkers. It does not prove that an arbitrary persistent or early-lowered certificate plane survives every geometric substitution with a small weighted cut charge. To study that stronger variant, one needs a separate labeled layout construction that preserves module boundaries through regrouping, or a new analysis of the reorganized representation. No change to the manuscript's geometric inequalities, precision constants, speedup exponent or induction is claimed.

## 5. Verification and replay

The CPU-only V8 audit checks the literal switchable wrapper exhaustively on all two-record boundary fibers, including invalid addresses and flag zero; every subset of its seven old attachment wires against a signed exterior; all valid four-record boundary/flag cases at one-bit word width via the canonical witness, plus full source enumeration on selected fibers and wrong-output rejection. It checks stable ties, counts actual private wire owners up to 128 records, compares the factor model with literal graphs, and checks six-point slot cardinality. Stable-sort testing checks the order predicate and Tag witness, not a separately lowered sorting circuit. It does not simulate the cited six-point placement or formalize the proof in Lean.

The wrapper has 18 and 47 additional factors at n=2 and n=4 respectively, with no additional free sources. See PROTECTED_STAGE_RECEIPT.json for exact counts and PROTECTED_STAGE_DEPENDENCIES.json for the pinned dependency blob IDs. Replay with Node 18+ after reconstructing the seven parent archives as described in ISOLATED_PLANE_REPLAY.md; verify PROTECTED_STAGE_BUNDLE.sha256 and the four payload hashes, extract the delta into the reconstructed directory, then run:

    node protected_stage_audit.js > replay-protected.json
    diff -u PROTECTED_STAGE_RECEIPT.json replay-protected.json

The parent source and reports remain unchanged. Git CLI retrieval failed with DNS exit 128 in this environment; Lean/Lake unavailable. Tests ran in V8 against fetched pinned modules. No accelerator was used.
