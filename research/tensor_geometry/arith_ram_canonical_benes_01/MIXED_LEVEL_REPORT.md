# Mixed-level exact tagged permutations with localized cut-fault bounds

## Outcome

A fixed schedule of parsimonious root/rank levels and unscaled signed telescoping levels in a single Beneš recursion gives a precise raw-path versus circuit-size tradeoff. Every accepted boundary entry of the all-parsimonious arm has exactly one physical extension. With signed levels, the exact signed boundary tensor remains unchanged and its worst raw absolute mass has a closed product formula. A bounded number of arbitrary physical internal wire cuts can be charged by localizing faults to independently lowered routing gadgets, rather than charging all free certificate bits at every node.

For record count n=2^g, payload width w>=g, fixed direct cutoff c, and a signed-level mass budget log2 A<=O(nw), the mixed compiler has O(n(w+g)g+n g^3) trivalent factors. In an explicitly modular physical topology it retains an O(nw) raw log-path bound with all boundary pins free and O(nw/g^2) arbitrary internal binary cuts. Constants may depend on fixed c, but not on numerical precision or g. This is a sufficient structural bound for this checker, not the manuscript's full geometric cut theorem. It uses raw physical nonzero paths, rather than cancellation across uncut modules.

This bypasses the earlier fixed-cutoff signed-tile obstruction by retaining a full permutation network with parsimonious levels where necessary, rather than replacing the upper network by comparator merges. A mixture of such networks in disjoint tiles followed by a deterministic odd-even shell gives better finite tradeoffs still.

Parent report: https://github.com/patrickdugan/hybrid-notebook/blob/fdbbcf7dad35a48f09260db12a3f81edd2e438e0/research/tensor_geometry/arith_ram_canonical_benes_01/MODULE_GROUPING_REPORT.md

Pinned primary source: https://github.com/openai/math/blob/2c4c41bc28c6b9ea621a8ca587988cfff55c269c/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex. In this turn inspected the source on sparse compaction/short-sort lifting (3816–3856), routing locality (4150–4389), structural raw paths and local buffers (4655–4776, including the earlier turn's complete 4550–4776 retrieval), and final error propagation/exact calls (5008–5043). The prior report records the other source ranges. No new manuscript claim is inferred from model-size benchmarks.

New code and receipts at ac803b4c65d05a5fa2bf89abdb090235528e33af. The source construction is derived below. Finite test counts are not asymptotic proofs by enumeration.

## 1. Mixed level architecture

Use n=2^g records of W bits, where W=g+w for Tag. Write c=2^j for the direct bottom cutoff. Choose a string of g-j symbols in {P,S}, in order from the root downward; all nodes of a given level use that symbol. The direct subtrees at c use the existing inverse-scatter and descending-elimination checker. These choices depend only on public size and a stated budget, never on actual tags, data, or witness values.

At an upper node with 2h=2^l wires, write P_top,Q_bottom for the two child permutations on h pairs, and N=Q_bottom^{-1} P_top. Its cycles are the alternating pair graph components. The first-switch bit at p is s_p.

* P level: guess one root r and one distance d, each log2 h bits, at every input pair. Impose r<=p, d=0 iff r=p, and s_p=0 when p=r. Duplicate (r,d) onto the two child paths. Before the last switches, require the two root words equal and allow the bottom distance to be zero or the top distance plus one. The modular increment is sufficient since the overflow value zero is already the explicitly allowed reset. Around a cycle there must be a zero rank: otherwise every transition strictly increases the integer rank and no cycle closes. All root words agree; the zero rank identifies vertex r, and r<=p everywhere forces r=min(component). Hence the orientation is canonical and every distance is uniquely fixed in successor order. There is exactly one allowed root/rank assignment for that coloring. This is the earlier root/rank proof, now used at selected levels with the fused ancestor phase interface.
* S level: guess one common root-index label r per component, using equality of the transported copies. Require r<p or (r=p and s_p=r mod 2) at each p, and emit component phase (-1)^r. At component minimum m its signed contribution is sum_{r<m}(-1)^r+[s_m=m mod 2](-1)^m=[s_m=0]. The integer sign is compiled by the existing restricted-permutation phases using the low bit of r. There is no external scalar.
* D subtree: require the unique canonical switch vector by deterministic minimum elimination, while moving every inherited payload bit and emitting ancestor mask phases. The only free sources are the switches.

A P node also emits the phase factors of all ancestor S levels. Its own root/rank fields add no new selected-mask bit. At a S node, append the low bit of its new label to the mask-index list used by all descendants. All phases have magnitude one. Their product for each ancestor is its exact restricted-permutation sign and hence the component sign specified above. In particular the internal choices of descendant P/S labels do not affect the ancestor's sign once the child permutations and inherited label values are fixed.

The root/rank comparison is specialized for a public p: start with true and process bits from low to high, replacing ok by ok AND NOT r_i for p_i=0 or ok OR NOT r_i for p_i=1. The resulting Boolean value is exactly r<=p. The older generic comparison is retained for the local accounting check; the mixed model uses the specialized comparator.

**Exact signed weight theorem.** For any demanded permutation pi of distinct tagged records, the mixed graph has contracted signed weight 1. P levels retain only the canonical outer coloring. Summing the labels at S levels gives that same projector. Conditional on an outer coloring, both children are again the same exact permutation relation by induction, and the base/direct checker has weight one. Hence the recursively routed relation is exact for every payload. If all upper levels are P, it has exactly one nonzero physical source assignment and every generator/COPY3 extension is forced. With S levels there can be multiple nonzero assignments.

To realize Tag(g,w), sort the output records (tag,y) through the mixed graph and pin their tags to the successive positions and their words to the corresponding external input words x. These final pins already force strict tag order, so a second strict-order scan is unnecessary for a single full Tag checker. Duplicate tags, missing tags, or inconsistent payload all give zero. An inactive flag additionally enforces identity tags and zero words on the original input/output lists. These constraints imply the active relation. The flagged inlined implementation preserves the boundary convention exactly; the independently lowered physical cut study below implements the nonswitchable variant.

## 2. Exact worst-case raw mass and free boundary pins

At a S node the number of nonzero labels at component minimum m for a given outer orientation is

    m + [s_m=m mod 2].

Across both colorings this is 2m+1. All component minima are distinct, so the total absolute root contribution is at most

    A_h=(2h-1)!!=product_{m=0}^{h-1}(2m+1).

A P node has exactly one outer coloring and certificate, contributing raw weight one before the children. At identity every root component is a singleton, and every consistent outer coloring at an S node has child permutations equal to identity. At a P node the unique outer coloring does the same. Therefore the exact maximum absolute mass over demanded permutations of the entire checker is

    A_max(n,c,schedule)
      = product_{l: level l is S} ((2^l-1)!!)^(n/2^l).

This counts actual physical nonzero assignments because every physical path has weight 0 or +/-1. It is attained by the identity and applies to a fixed valid boundary entry, independent of the payload. At an invalid boundary there are no nonzero assignments (the final deterministic Tag checks reject every route), not merely a vanishing signed sum.

For selecting schedules use the conservative integer exponent

    U_S = sum_{l: S} (n/2^l) ceil(log2((2^l-1)!!)).

Each ceiling is computed exactly from integer bit length (powers of two handled separately). Then A_max<=2^U_S. Exact products verify every selected winner and the reported log values are approximate readings of those exact products. Selection minimizes the charged finite gate model subject to this integer budget within the tested search family; it is not claimed to be optimal over all possible circuits or even all nonuniform per-node schedules.

If *all* external data and tags of a nonswitchable Tag call are free, the number of accepted boundary assignments is 2^(nw) n!, since the input list is arbitrary, the tag vector is a permutation, and the output words are determined. Thus the total raw mass with all boundary pins free is at most

    2^(nw) n! A_max <= 2^(nw+ng+U_S).

For a switchable call the inactive branch adds at most A_max, giving an extra bit in the upper exponent. This directly addresses the distinction between raw path count and exact signed entry when other calls are cut out and the present checker stays intact. In the all-P arm U_S=0 and the active count is exactly 2^(nw)n!; it has the original unique-extension property.

Across independent checker modules, multiply these raw bounds (charging shared boundary bits more than once only makes an upper bound). With aggregate bit volume O(R_total) and U_S per module <= a fixed multiple of its bit volume, the log raw count is O(R_total). This argument does not rely on taking signed sums before absolute values. It does not make cuts through a checker's own interior free.

The total free switch bits are n(2g-1)/2. Upper P/S label sources add respectively (n/2)*2(l-1) or (n/2)*(l-1) per level. These raw *free source* counts can be much larger than the number of surviving paths. They remain available as the universal fallback under arbitrary physical cuts. Distinguish a cap on U_S from a cap on F; earlier tiled comparisons used the latter.

## 3. Local fault lemma for root/rank and signed labels

Fix arbitrary switch source values, without assuming that they are canonical or that the payload reaches the desired target. At each node their ideal switch permutation determines the relative successor N on its h input pairs. Think of its edges as directed cycle edges. Keep all local label constraints except a declared set of bad vertex predicates and bad edge constraints.

Delete every bad edge and both edges incident to every bad vertex. Removing both edges is an upper-bound relaxation. Write E for the number of distinct removed edges in the node. The remaining graph is a disjoint union of untouched directed cycles and exactly E directed paths, with isolated vertices counted as length-zero paths. This follows from deleting edges from each disjoint original cycle, including a singleton loop.

For a P node:
- an untouched cycle still has at most one permitted root/rank vector, by the proof above;
- an open path is determined by its first pair (r,d), at most h^2 choices. Every good next vertex requires d=0 iff its index equals r. At that vertex the reset is forced if it is r; otherwise the rank must increase by one. If that increment wraps to zero at a non-root vertex, it is rejected. The root is constant along every intact edge. Bad vertices are isolated by the relaxation.

Consequently the number of label assignments in the relaxed P node is at most h^(2E). No choice of the switch source values is excluded in this upper bound.

For a S node, an open path has at most h choices of its constant label, and an untouched cycle has at most 2m+1 choices where m is its minimum. Thus the number is at most A_h h^E. The absolute count does not need to preserve the signs of damaged phase sinks. All bounds hold for every fixed choice of switch values and any other data.

The code exhausts all successor permutations at h=2 and h=4, all removed-edge and bad-vertex masks, and two first-switch orientation masks (all straight and alternating). It deletes incident edges as in the lemma, enumerates allowed root/rank assignments on every resulting component, and independently counts the signed label choices. The 12352 cases include 9229 with nontrivial multiplicity. Fully erased constraints reach h^(2h) and h^h, showing that large freedom is possible when all vertices are dirty.

## 4. Arbitrary physical cuts in an explicitly modular topology

A flat global COPY3 lowering can share constants and fan-out trees across checks. A cut of one such shared wire might corrupt many predicates. We therefore specify a physical topology with local gadget ownership before applying a fault count.

Compile every first pair gadget, last pair gadget, direct subtree, and final deterministic check independently. Each local builder has its own constant sources and COPY3 trees. Expose a separate physical port for each packet bit and prefix-state bit that crosses a boundary (duplicate logical outputs have distinct physical ports). Join exactly two ports for each interface edge, one producer and one consumer, without fusing their local copy trees. Inside a local module, any cut may corrupt every output and predicate of that module. Assign an interface-edge cut to the receiving module, since the upstream half remains determined. A local cut marks its owner dirty. Multiple cuts in a module do not create extra dirty modules.

This is an actual finite trivalent topology. The implementation glues local physical wires and logical-signal identities, preserves the original source order and topological generator order, and verifies degree two and the globally oriented copy forest. There is no extra exterior copy choice. A direct subtree uses the complete existing deterministic checker with its local phases; if dirty, allow all c of its output packets to be corrupted. Its own canonical acceptance can be discarded when upper-bounding raw paths. The final Tag pin/equality block is also a separate gadget; its damage cannot introduce new labels.

Fix the original free switch bits and the C downstream cut bits. Define ideal label paths using those source switch values, ignoring damage to their physical copies. Through every clean gadget these paths are actual permutations of its input packet labels; arbitrary payload cannot alter its switch-controlled label transport. If a dirty pair gadget affects two packets, mark the two ideal outgoing packet paths (or fewer) as potentially corrupted. They remain potentially corrupted until consumed; every clean switch maps these positions bijectively to later positions. For every strict ancestor node, each such path can reach at most one of its output comparisons. Mark all affected label edge constraints at that ancestor. At a dirty direct subtree mark all c output packet paths, so this is at most c edges per strict ancestor. A dirty first-pair gadget can in addition corrupt its own input predicate and at most its two own outgoing label copies. Delete the incident edges of that vertex as well, giving at most four removed edges in its own node. A dirty last-pair gadget can corrupt its own edge constraint, at most one. Phase prefix damage can change a sign but cannot change label transport or root/rank predicates in other clean gadgets; taking absolute value already discards that sign. The terminal deterministic block has no own label predicates.

For each upper recursion node v, let d_v be the sum of these conservative edge-deletion allowances from all its dirty descendant/own gadgets, capped by its h_v input pairs. It bounds the number of distinct edges removed by the relaxation in Section 3. Actual cuts cannot violate constraints along any remaining clean label edge or any remaining good vertex. This uses the explicit modular port ownership; it is not a claim about an arbitrary flattened graph with global constant or control sharing.

For fixed external inputs the prior deterministic-source argument says that any assignment of the original free bits and the C downstream cut bits has at most one physical extension. Instead of charging every label bit, use the local fault lemma to count compatible source assignments. For fixed original switch bits, ideal cycles and the relaxed label constraints are determined by those bits and the marked fault sites. Each node's admissible source-label vector lies in its respective relaxed constraint set; any remaining cross-node restrictions only decrease their product count. Sum over all original switch bits and cut bits. We obtain

    log2 A_cut <= C + S_sw + U_S
                 + sum_{v: P} 2 log2(h_v) d_v
                 + sum_{v: S}   log2(h_v) d_v,

where S_sw=n(2g-1)/2 and U_S is the integer uncut mass ceiling. This counts all outputs even if they are no longer forced by a corrupted sort. Take the minimum with the unconditional F+C bound. When C=0 and the terminal Tag check is intact, the exact sharper bound U_S applies at a fixed boundary. If exterior input bits are unfixed, charge them separately; for Tag that adds at most n(2w+g) plus a flag bit.

At any one upper level, a dirty gadget affects at most one ancestor node at that level and supplies at most B0=max(c,4) removed-edge allowances. There are at most C dirty gadgets. Bounding every level's coefficient by 2(l-1) gives the uniform bound

    log2 A_cut <= C + S_sw + U_S
                 + B0 C [g(g-1)-j(j-1)].

For fixed c, w>=g, U_S<=O(nw), and C=O(nw/g^2), every term (including free boundary pins) is O(nw) with a structural constant. Thus even arbitrary *localized-count* internal physical cuts at that scale do not require an O(n g^2) source term. The threshold is sufficient, not necessary. It can be improved with the actual per-gadget path ledger. Large C can make every node dirty and then the raw F+C fallback may be better. This theorem does not assert that the manuscript's chosen demand cuts satisfy C=O(nw/g^2).

### Literal physical tests

The independently lowered topology was built for 28 closed sorter graphs through n=16 and 11 nonswitchable Tag graphs through g=5. The closed sorter has no exposed outputs, unlike the previous open-output model; its terminal block consumes them. The Tag physical counts and source counts match the exact composed models. The tested nonswitchable Tag boundary has separate input-word and output-record lists, matching the specified tensor. The switchable inlined tests in Section 6 are separate.

For each sampled cut set in the four-record physical graphs, orient the joined COPY3 trees and enumerate all source bits and downstream cut bits, evaluating actual generator and constraint tensors. Compare the measured absolute mass against the per-gadget fault ledger and F+C. All 650 cases pass, including uncut controls and malformed duplicate keys. 0 impossible accounting cases would have indicated a failure; in the implementation best_bound is the minimum of the two bounds. In 424 sorter cases the structured estimate is no larger than the raw free-source bound. These are small finite exact contractions; the universal proof is the fault-localization argument, not a claim that every large cut pattern was enumerated.

## 5. Charged comparisons with equal budgets

For W-bit records, upper routing contributes O(nWg) data switching and O(n g^3) metadata switching/checking. At each upper node the P arm introduces 2(l-1) label bits; the S arm introduces l-1. All ancestor phase masks together add O(n g^2) phase work. With fixed bottom cutoff the direct checker adds only a size-dependent constant per tile plus per-payload movement and phase work. Total size, including terminal Tag comparisons, is

    O(n W g + n g^3), W=g+w.

For the matched Batcher comparator implementation each comparator on a W-bit record costs Theta(W), with Theta(n g^2) comparators. When w=Theta(g^(1+kappa)) for fixed 0<kappa<1 the ratio of the above size bound to that comparator count is O(1/g+g/w)=o(1). The all-P arm already suffices for the structural raw-path budget. Mixed schedules give finite tradeoffs and preserve the same bound if U_S is capped. This is about this matched comparator implementation, not a lower bound for all deterministic sorters or a new optimal sorting theorem. It escapes the previous signed-only tiling obstruction by using parsimonious upper levels rather than paying for a full deterministic merge shell above every signed tile.

The compiler uses exact per-gadget degree counts, affine in payload width and in the number of inherited masks, with the two-variable local calibration checked at multiple widths/mask counts. Canonical public-index classes are checked against explicit sums. The actual mixed cost counts were compared to the literal physical graphs. All-S reproduces the prior G7 best count when using the same strict final order check, including the common RAM cost. For Tag the full-graph model avoids the redundant strict-order scan, as its terminal sorted-tag pins suffice. The baseline deterministic odd-even and bitonic arms use the same XOR primitive.

At g=14,w=16,n=16384, R=nw=262144, the earlier finite choice kappa=.05 gives the following models (Tag circuit only). The cap is on the integer ceiling of the **actual worst-case raw mass at a fixed accepted boundary**, excluding extra boundary bits; it is not a cap on all free bits.

| Architecture | Tile size | Schedule (top down) | Direct cutoff | Gates | Free bits | log2 exact raw maximum |
|---|---:|---|---:|---:|---:|---:|
| Deterministic bitonic | – | – | – | 298106880 | 0 | 0 |
| Deterministic odd-even | – | – | – | 264093350 | 0 | 0 |
| Best unique-witness (mixed tiling, cap 0) | 512 | PPP | 64 | 241251174 | 483328 | 0 |
| Signed-only upper levels, cap R | 1024 | SSSS | 64 | 212684486 | 401408 | 231373.609 |
| Full mixed recursion, cap R | 16384 | SSPPPSPP | 64 | 219548372 | 1196032 | 259473.819 |
| Best mixed tiling, cap R | 2048 | SSSPS | 64 | 208498998 | 557056 | 255921.639 |
| Best with stricter F<=R | 256 | SS | 64 | 232306214 | 229376 | 99338.734 |
| Full signed, no cap | 16384 | SSSSSSSSSS | 16 | 169176036 | 917504 | 660563.358 |

The best cap-R mixed tiling saves 30.06% against matched bitonic, 21.05% against odd-even, and 1.97% against the best same-budget signed-only tiling. The cap-zero option gives literal unique witnesses for accepted Tag inputs. It saves 8.65% against deterministic odd-even. These are finite circuit size models, not a speedup in execution time.

The tiled comparison enumerates all power-of-two tile sizes, all cutoffs in {2,4,8,16,32,64} that fit, and every common P/S level schedule within those tiles. It replaces the corresponding bottom sorts of odd-even mergesort by the exact strict tile sort. The shell is deterministic, and the terminal pins implement Tag. At g=14 this is 32250 candidates. The raw worst mass at identity multiplies across tiles, so the cap on the total mass is a fair comparison rather than the previous free-source cap. The all-direct empty schedule is included in both P and signed-only families. The uncapped all-S full compiler omits the redundant final Tag strict scan, so it is smaller than the prior final-call model with extra strict checks.

For a conservative arbitrary-cut model, let each of L identical tiles have free count F_t, switch count S_t, intact integer mass bound U_t and uniform per-cut damage coefficient K_t=B0[ell(ell-1)-j(j-1)]. All tiles and shell gadgets have separate physical interfaces. Let D<=min(C,L) be the number of tiles hit by at least one interior cut. Count all shell/cut source bits once. The total log mass is at most

    C + min(L F_t,
            L U_t + min(D (F_t-U_t), D S_t + K_t C)).

An intact tile contributes at most U_t and has one output determined by its distinct-key input. A dirty tile can use its raw source bound or the structured switch/mass/damage bound. Propagate the acyclic shell in topological order after fixing sources and independent downstream cut bits, or equivalently multiply the upper conditional masses over successive tiles and shell. This formula uses conservative D=min(C,L), so it requires no actual cut-placement distribution; interface/shell-only cuts can only improve the bound. It is a size model for gluing the independently lowered tile topology and deterministic shell, with the tested per-gadget composition counts; a large tiled physical graph with arbitrary cuts was not built.

With the same additional cap R above C at the largest scale:

| Arbitrary internal cut count C | Selected tile | Schedule | Cutoff | Gates | Sufficient log2 cut-path mass |
|---:|---:|---|---:|---:|---:|
| 0 | 2048 | SSSPS | 64 | 208498998 | 256064 |
| 1 | 1024 | SSSS | 64 | 212684486 | 242139 |
| 8 | 512 | SSSS | 32 | 220942566 | 237352 |
| 64 | 256 | SS | 64 | 232306214 | 229440 |

Even at C=64 the selected model beats odd-even, although its guarantee uses the raw free-bit fallback at that point. The improvement is from choosing a different architecture; the source does not guarantee these particular cuts or mass cap.

For the larger matched G7 memory-sort problem, retaining the same common RAM term and strict order, the optimized all-P model has 404432396 gates, exact raw mass one per distinct-key input, and the all-S model remains 306588400. At the illustrative log-mass cap 16n it selects SSPPPSPP with 356960736 composite gates. These counts are calibrated large-scale models, not large literal full-RAM graphs.

## 6. Executed verification

| Check | Result |
|---|---:|
| Mixed whole-graph count/source composition | 220 |
| Mixed literal Tag count composition | 15 |
| Public-index class sums | 24 |
| Complete physical positive / tie rejection controls | 235 / 220 |
| Exhaustive four-record complete physical source assignments | 61440 |
| Eight-record complete support fibers across four schedules | 384 |
| Physical support terms in those fibers | 4886 |
| Switchable Tag boundary cases (two arms) | 1120 |
| Switchable Tag complete source domain or proven support terms | 655488 |
| Explicit modular graphs, closed sort + nonswitchable Tag | 39 |
| Exact modular physical cut cases | 650 |
| Local fault edge/vertex mask cases | 12352 |

At n=8 the four root-to-bottom patterns PP, PS, SP, SS have exact identity raw masses 1, 9, 105, 945 respectively. The signed weight is one for every tested complete support fiber. The support enumerator independently enumerates outer masks and common labels for S and the unique root/rank witness for P; every potentially nonzero source assignment is evaluated in the compiled tensor. The 4-record tests exhaust the entire source domain. The switchable Tag tests exhaust all 4^4 tag arrays with matched payload and both flags in both arms, and evaluate the additional wrong-payload and inactive-zero-data permutation cases with proven support pruning. Thus 655360 assignments in the Tag test come from complete raw-source enumeration, and the remaining 128 use support pruning. This is not exhaustive over all boundary data words.

The mixed adapter is an exact prefix of the pinned telescoping compiler through its gate-count functions with a small export wrapper; prior source files are unmodified. The prior four-record and RAM cut evaluator was reused to orient the independently glued graphs. All proof and benchmark choices are explicit. Node 22.16.0 is available locally, but git ls-remote on this branch exited 128 with "Could not resolve host: github.com"; Lean and Lake were absent. All new tests executed in V8 through the repository connector. No CPU timing, accelerator use, generic Lean verification, or full manuscript geometric induction was run. AGENTS.md was checked at the repository root and relevant ancestor directories; all returned 404.

## 7. Compatibility with the pinned arithmetic tensor geometry source

The source's retained-hardware raw count after cutting all outstanding calls and freeing exterior ports is structural 2^(B mR) (Section 13, lines 4390–4470 and 4655–4776). In an intact exact local checker the all-boundary raw mass bound in Section 2 gives a sufficient way to include the new circuit in such a count. If all internal cuts are confined to an explicit budget of O(R/g^2), Section 4 is another sufficient rule. With all-P schedules, accepted complete local sort traces have unique extensions. With S levels, signed equality is sufficient for tensor substitution but not for arguments requiring literal uniqueness. All new tables are integers, so no dyadic exponent is introduced.

For an actual use inside the source's earlier local verification at a point, one must establish that the sorts are co-located, that the inputs/outputs are among the prescribed local buffers, that their private variables are not inspected by reports, and that the total source/actual mass charge fits the existing precision-independent structural budget. The source permits O_c(w polylog g) gates per point and local bit-record sorts of O_c(w) positions with O_c(log g) bits. A fixed-cutoff mixed circuit on such a list has size within that local gate upper bound (its own log record count is O_c(log g)). If the original local records are determined by structural buffers and control, use all-P for raw mass one or allocate to the fixed local sort sites a total U_S<=a structural multiple of w. This is a conditional compatibility criterion, not a proof that all the source's local buffer/report identities have been changed successfully. A stable sort must include the original-position and padding tags, as the source requires. The fixed schedules can be declared in the local hardware; no additional exterior settings are needed. Their description length is O(log list length), and an all-P or predetermined budgeted schedule avoids any need for the finite optimizer at runtime.

Replacing a large active Tag(g,w) macro before its geometric shortening is a different operation. The new exact circuit has O(R g^2) size for w>=g; when g is comparable to h, this is not the O(R polylog h) local overhead of the earlier descent. Keep those macros intact until the designated smaller-height exact elimination or use only explicitly small local calls. At the final heights g<(log h)^2 the new bound is volume times polylog h as required by Section 14 (5008–5043); all-P also preserves unique physical extension. The signed/mixed arm is an exact boundary replacement if that weaker property is allowed. The source's Section 10 selected-demand budget remains separate from its exceptional cut budget, and we have not proved that either satisfies the needed localized-count bound in arbitrary new checker hardware. The next descent must account for the expanded trivalent network's actual size and cuts. No reduction of the paper's spectral gap constant, controller advice cap, or asymptotic descent exponent follows from this work.

The unrestricted O(n log^2 n) total bit-gate target also remains open. The new result concerns the raw-mass constraint, including a range of arbitrary internal cuts in an explicit topology, and a competitive finite-size exact Tag implementation. A natural next mathematical problem is to reduce per-cut damage from O(g^2) to O(g) or less by restricting faults on copy branches or designing a different certificate transport, and to prove a placement/interface rule for actual selected motifs rather than assume such a distribution.

Replay, Node 18+ and verified parent payloads:

    node mixed_level_tag.js > replay-mixed.json
    diff -u MIXED_LEVEL_RECEIPT.json replay-mixed.json
    node modular_level_cut.js > replay-modular-cut.json
    diff -u MODULAR_LEVEL_CUT_RECEIPT.json replay-modular-cut.json
    node equal_budget_pareto.js > replay-pareto.json
    diff -u EQUAL_BUDGET_RECEIPT.json replay-pareto.json
