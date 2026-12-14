# Isolated certificate planes: logarithmic damage per physical cut

## Result

The previous mixed-level routing compiler paid a quadratic-logarithmic damage allowance per arbitrary internal cut. The new physical topology separates every recursion node's label transport into its own certificate plane. All planes and the payload use the same original switch sources, with independent receiving control ports. This changes the fault argument: after fixing source switch values and downstream cut bits, a coherent control change can affect many planes without making any of their local permutation checks ill-defined. An actual damaged label-transport or label-check gadget belongs to just one plane.

For n=2^g, upper schedule of P (parsimonious root/rank) and S (signed telescoping) nodes, and direct bottom cutoff c, write S_sw=n(2g-1)/2 and U_S for the previous integer upper bound on log2 maximum intact raw mass. At any fixed external pin assignment and for C arbitrary physical internal binary wire cuts in the **new specified topology**,

    log2 A_cut <= C + S_sw + U_S + 4(g-1) C.

Use the minimum with F+C, where F is the total free source count. A sharper per-plane expression appears below. In particular, with w>=g and U_S=O(nw), C=O(nw/g) suffices for a structural O(nw) log-path bound even with all Tag boundary pins free. The prior sufficient arbitrary-cut threshold was O(nw/g^2) for fixed c.

The exact same uncut mixed Tag tensor is preserved; all-P retains a unique physical witness. The number of free sources is unchanged. The separately lowered full Tag models add zero factors at cutoff 2 and n factors at the other tested cutoffs relative to the prior mixed model. A single physical assertion cut can create n/2 distinct positive witnesses at fixed original switch settings and identity data. Thus the new order-logarithmic local damage term is of the right order in this topology's conditional witness-count problem.

This is a structural theorem for an explicit integer trivalent implementation, not a proof of the source manuscript's geometric cut distribution or an optimal circuit lower bound.

Prior mixed-level report: https://github.com/patrickdugan/hybrid-notebook/blob/0bb691bf5f848132dc0e6da4f8b8080d956df67a/research/tensor_geometry/arith_ram_canonical_benes_01/MIXED_LEVEL_REPORT.md

New source and executed receipts: commit eaa1a6155ebf893c17a3e693599c34c27ffe7b60. Primary manuscript: https://github.com/openai/math/blob/2c4c41bc28c6b9ea621a8ca587988cfff55c269c/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex . The source ranges 4634–4676, 4707–4740, 4760–4776 and 4990–5043 were inspected in this turn, in addition to the preceding source audit. Its contents are not redistributed.

## 1. Physical topology and exactness

Use the ordinary recursive Beneš switch topology. Every original physical switch has one master free bit. Order these bits recursively as first-layer switches, top subtree, bottom subtree, last-layer switches. Build a source module per master bit with one output port for each use. Its ONE source and COPY3 tree contain no label-dependent factors.

There are three classes of consumer:
- the separate payload network, using one control port per physical switch;
- for each upper recursion node v, its own certificate plane, using an orientation-control port at each label source and one control port per switch in each of its two child routing networks;
- for each direct bottom subtree larger than two wires, a control-only canonical checker.

Inside every certificate plane, the first pair modules produce the two copies of the local label at a vertex. They check the original P or S local input predicate. These copies pass through the actual switch topology of the two child subnetworks in a separate lane. The local output pair modules check the original root/rank successor condition for P or label equality for S. A S plane emits the original component phase using its own low label bit, local switch crossing phase and prefix-shuffle phase. All phase-prefix wires are internal to that plane. A two-wire direct base requires no extra check. Larger direct checkers run the old canonical connectivity computation on dummy payload, taking all controls through input ports instead of guessing new sources. Dead deterministic dummy gates are pruned, retaining every acceptance predicate and every control input.

Compile each master, label source, single lane swap (including its local phase factors), label end check, direct control checker and terminal check independently. Distinct output incidences, including copies of the same logical word, have distinct physical ports unless a module is a mere pass-through. Connect producer and consumer ports by physical degree-two wires; do not fuse their local COPY3 trees into a global logical-signal lowering. The gluing code checks the physical arities, degree counts, unique drivers and oriented copy forest. Its control-interface list explicitly records the receiving port wires of the master modules.

There is no additional free control bit. Master copy trees supply their port values; each lane's local copy tree uses the single received control. The new source order puts all master switches first and then the independent per-node label vectors in preorder. The executable witness conversion is a permutation of the prior interleaved source vector.

With no cuts, every master port has the same value as its original switch bit. For fixed switches and all private label assignments, the payload movement, root/rank predicates, telescoping predicates and phases agree exactly with those of the former inlined mixed graph. The direct control check is the same deterministic predicate after deleting dummy gates. All remaining generators and copy trees have unique extensions. Thus both the signed boundary tensor and the uncut raw witness multiplicities coincide with the prior compiler, including the maximum attained at identity:

    A_max = product_{l: level l is S} ((2^l-1)!!)^(n/2^l).

The full nonswitchable Tag terminal check pins each sorted tag to its index and equates its payload to the matching input word. The closed distinct-key sorter instead uses strict sorted-order pins. The independently lowered implementation in this study does not include the switchable flag; the earlier inlined switchable compiler remains in the repository. A flag checker can be added outside the certificate planes without changing the local fault argument, but no new modular flag graph is claimed.

## 2. Cut-sensitive conditional factorization

Fix every original master bit and every downstream bit of the C cut internal wires. Also fix the external pins. As in the prior deterministic-source lemma, propagate all deterministic generators in topological order. An upstream cut end is still determined by its original driver. Each downstream cut end is the independently fixed bit, propagated into the appropriate branch of its COPY3 tree. Hence at most one remaining physical extension exists per complete assignment to the original source bits and those C new bits.

After this conditioning, all controls at all master ports are constants. They need not agree across different consumers. A cut in a master COPY3 tree, or at a receiving control interface port, changes the coherent control supplied to that consumer. It does not break any label relation by itself. In a clean lane swap module the received bit is copied locally, so that module implements either the straight or crossed permutation on the **whole** label word. The same statement holds when many distinct consumers of the same master receive different bits after a cut.

The payload, master sources, direct checkers and terminal check form the exterior factor. They have no dependence on plane label sources. Each certificate plane depends only on its own private sources and on master control inputs. The dependency audit verifies this stronger statement at the logical-factor level: every cross-group input to a plane is an original master source, not a generated exterior signal or a label from another plane. Cutting wires cannot create new dependencies. Therefore the conditional signed sum and conditional raw absolute mass factor over the exterior and the planes. The former can reject, and has absolute weight at most one. The latter may be counted independently, even in cases where the exterior rejects.

This is why a coherent master cut affecting several planes does not accumulate a per-ancestor label damage penalty. In each plane define its **own** ideal permutation using the control values at the local receiving ports, before any intra-gadget fault. Its two child switch networks always define permutations. The ideal permutations need not agree with the actual payload permutation, and are not required to coincide across different certificate planes. The local root/rank and signed-label bounds below hold for every such permutation and arbitrary first orientation bits. Acceptance of inconsistent controls is therefore harmless to this upper bound, although the cut graph no longer implements the uncut boundary relation.

## 3. Local fault accounting

For a plane at a node with 2h=2^l input wires, let N=Q_bottom^{-1} P_top be its ideal relative child permutation. Its directed edges are cycles of input-pair vertices. This N is fixed by the already conditioned controls, before choosing label values. For each cut that is not on a master tree or receiving control port, mark its owner module dirty. Multiple cuts in a module are charged once.

A dirty label-source module at p may corrupt its predicate or either of its output copies. Delete both cycle edges incident to p and declare its vertex predicate bad. These two edges already cover both output copies: top and bottom copy paths terminate respectively at the outgoing and incoming ideal cycle comparisons for p. A dirty lane swap may corrupt at most two output packet words, and they travel along at most two ideal paths through subsequent clean swaps; delete the affected comparisons. A dirty end-check module can corrupt only one comparison. If a clean lane receives a corrupted label, its actual switch remains coherent and moves the corrupted label to exactly its ideal destination. If another dirty lane also changes its output labels, that lane is charged separately. Prefix state faults affect signs but do not enter the root/rank or label-equality predicates; marking such a module dirty is a conservative relaxation. Master and receiving-control interface cuts, payload-only swaps, direct control-only checkers, and terminal checks contribute zero label edge damage.

Write d_v for the number of deleted directed edges in plane v in this relaxation, upper bounded by the sum of these allowances capped at h_v. In particular, the sum of d_v across all planes is at most 2C; the same bound remains true if any of the cut wires are in the exterior. For a local label source, both incident edges are counted once even if its two copies and predicate are all corrupt. Every dirty gadget has just one owning plane, rather than all its ancestors.

Deleting E edges from a disjoint union of directed cycles leaves exactly E directed paths, including isolated vertices as paths of length zero, and some untouched cycles. In a P plane, on every untouched cycle the root is forced to the minimum vertex by r<=p, zero rank iff r=p, and the increment/reset rules. Its distances and orientation predicate give at most one assignment. On each remaining path at most h^2 first (root,rank) pairs are possible; at each next good vertex the root stays fixed and the rank is forced. Bad vertices are isolated by the deletion relaxation. Thus there are at most h^(2E) P label assignments. In a S plane, each remaining path has at most h constant labels, and an untouched cycle of minimum m has at most 2m+1 choices. The product of the latter is at most (2h-1)!!. All raw path weights are 0 or +/-1.

For fixed master and cut bits, the per-plane conditional label count is therefore bounded by

    product_{v:P} h_v^(2 d_v)
    * product_{v:S} [(2h_v-1)!! h_v^(d_v)].

Summing over the S_sw master bits and C cut bits yields the exact stated conservative bound

    log2 A_cut <= C + S_sw + U_S
                 + sum_{v:P} 2 log2(h_v) d_v
                 + sum_{v:S}   log2(h_v) d_v.

Since log2(h_v)<=g-1 and sum d_v<=2C, the damage term is at most 4(g-1)C. The estimate is independent of the direct cutoff because direct checking has no private label sources. The unconditional F+C estimate remains available and can be smaller. For C=0 and fixed accepted Tag boundary use the sharper exact intact mass bound U_S (all-P gives 1); summing over all free nonswitchable Tag pins then gives at most 2^(nw) n! A_max. For arbitrary cuts, the coarse bound can sum over every boundary assignment using at most n(2w+g) additional bits. This still gives O(nw) for w>=g.

All these are raw absolute path counts in the explicitly lowered physical graph, before any normalization or cancellation; all tables are integral. For a single replacement factor of absolute entry bound epsilon, the low-error contribution is bounded by epsilon times the resulting absolute-path estimate, and integer high-divisibility is unchanged. With multiple replacements use the manuscript's full error expansion, accounting for descriptors, widths, exponents and other factors as in the previous report.

## 4. A real logarithmic damage lower bound

The logarithmic term is needed even when the original switch vector is held fixed. Use an all-P graph and identity input; all original switches are straight, every root component is a singleton, and all uncut certificates are forced. At the last root input pair p=h-1 the P predicate includes an EQ2 sink equating the root indicator [r=p] to [d=0]. Cut the physical input wire supplying the first indicator to this EQ2 sink and set its downstream bit to one. Other copies of the indicator remain unaltered. Set d=0 and choose any 0<=r<=p. The r<=p check holds; the cut equality now holds; s_p=0 satisfies the orientation check. Both transported copies agree, and the singleton successor condition permits d=0. Every other label remains canonical. All these assignments have positive physical weight.

Thus the single cut gives at least h=n/2 distinct positive paths for the same boundary and master assignment, compared with one uncut. This is an Omega(g) increase in conditional log raw mass. It is not a lower bound on all conceivable routing implementations or on the additive term of a bound already charging every master vector. Cutting several such predicates at distinct singleton vertices permits their independent choices, giving a product of their p+1 counts. The following actual graph controls verify the family:

| wires n | root pair | distinct positive assignments, one cut | log2 lower |
|---:|---:|---:|---:|
| 4 | 1 | 2 | 1 |
| 8 | 3 | 4 | 2 |
| 16 | 7 | 8 | 3 |
| 32 | 15 | 16 | 4 |
| 64 | 31 | 32 | 5 |
| 128 | 63 | 64 | 6 |
| 256 | 127 | 128 | 7 |

At n=16, two actual cuts at pairs 6, 7 admit all 56 assignments in the indicated Cartesian family. The evaluator follows the physical COPY3 forest and checks every raw generator/constraint with both cut ends represented. It holds master and cut bits fixed; this is not an exhaustive full free-source contraction for n=256.

## 5. Charged factors and equal-budget search

Let W=g+w for a Tag record. Payload switches cost O(n W g). At an upper node of height l, its independent plane moves one or two (l-1)-bit words through the two child subnetworks, for O(2^l l^2) factors. Sum over levels for O(n g^3). Local predicates, phase factors, master fanout, direct checks at fixed cutoff, and terminal pins fit these bounds. Thus the previous O(n W g+n g^3) total factor bound is preserved. For w>=g it remains O(n w g^2). The unrestricted quadratic-log total bit-gate problem remains separate and unresolved.

A master ONE with t output control ports costs exactly t physical factors (the source plus t-1 COPY3 factors). Each consuming lane also pays all of its own internal control fanout. The model explicitly sums local source, lane, phase, end-check and control-only direct gadget counts; no master distribution work is free. Public-index class sums are checked independently. For closed graphs, local terminal checks consume outputs; exposing them again as a strict checked pass-through changes its gate count by n(2K-W) for K key bits and W total bits: each used key bit acquires an extra copy incidence and every unused payload bit drops its ONE termination. This identity was checked on 90 small terminal graphs. Joining the tile boundary wires adds no tensor factors. The actual full physical counts match the models for both swap variants through n=32 and full Tag through g=6. The larger tile models use the exact local composition counts, not measurements of a large physical graph.

For every candidate in the equal-budget sweep, the isolated model and the previous mixed model use exactly the same original free source count and the same uncut mass. Across the tested size, schedule and cutoff grid, the full or open-tile graph count difference is zero for cutoff 2, and n factors at cutoffs 4,8,16,32,64. This is a finite checked model identity; the asymptotic argument above does not rely on it.

Use the previous illustrative g=14,w=16,n=16384 and R=nw=262144. The cut cap is on log raw mass at fixed external pins, with C bits budgeted explicitly and an additional R bits available for witnesses and damage. Other RAM/descriptor/boundary sources are excluded from this illustrative cap. For a tiling with L=n/m, intact per-tile mass ceiling U_t, free bits F_t, switch bits S_t and damage coefficient K_t=4(log2(m)-1), let D<=min(C,L) be the number of tiles hit. A conservative total raw log-path bound is

    C + min(L F_t, L U_t + min(D(F_t-U_t), D S_t + K_t C)).

The previous tiled bound used K_t=max(c,4)[ell(ell-1)-j(j-1)]. The same acyclic shell and disjoint tile interfaces are used. Bound each dirty tile by the smaller applicable estimate and every intact tile by U_t; count independent downstream cut bits once. Shell-only and coherent-control cuts need not consume label damage. The optimization uses the worst case all C cuts can hit tile interiors, with no assumed geometric distribution. Fixed choices of tile size, direct cutoff and P/S schedule are made before seeing data.

| C | New tile | Schedule | Cutoff | New gates | Previous gates at same cap (where recorded) | New sufficient log2 bound |
|---:|---:|---|---:|---:|---:|---:|
| 0 | 2048 | SSSPS | 64 | 208515382 | 208498998 | 256064 |
| 1 | 2048 | SPSSS | 64 | 212555382 | 212684486 | 261257 |
| 8 | 1024 | SSPS | 64 | 218785734 | 220942566 | 255880 |
| 64 | 512 | SSP | 64 | 227208678 | 232306214 | 257088 |
| 256 | 512 | SPS | 64 | 228836582 | not swept | 255360 |
| 1024 | 256 | SS | 64 | 232322598 | not swept | 230400 |
| 4096 | 256 | SS | 64 | 232322598 | not swept | 233472 |

The model searches 32250 candidates at this scale, including deterministic odd-even as fallback (264093350 factors; bitonic 298106880). The larger arbitrary-cut allowances 256,1024,4096 are new finite design tests. Compared with the earlier robust optimum at C=64, the new design saves 5097536 factors. With zero cuts the previous optimum remains slightly smaller because it need not isolate the planes.

For the full all-P cutoff-64 Tag, the same bound C+R permits 4 cuts with the earlier uniform certificate penalty 9728 per cut, and 787 with the new 52 penalty. This is a sufficient capacity comparison, not a measured failure threshold. Its full factor model is 267036416; it is slightly larger than deterministic odd-even at this finite width. The finite tile optimum is the more economical zero-mass option. At large g and w=Theta(g^(1+kappa)), fixed 0<kappa<1, the architecture's asymptotic count divided by the conventional Batcher bit-comparator count is O(1/g+g/w), as in the previous all-P result. It is not a comparison with the best possible deterministic sorter.

## 6. Source compatibility: what the new locality statement supplies

Section 13 of the pinned manuscript specifies local work of O_c(w polylog g) gates per point, O(w) structural guessed buffers per point, and a precision-independent raw path count after opening the selected demands (4634–4676). It separately checks all child-call incidences and exterior ports (4760–4776). Section 14 uses a geometric sum of those raw bounds to choose precision, and at its final small-height exact call elimination it uses deterministic Batcher checkers (4990–5043). No new accuracy-dependent parameter is needed by the isolated planes.

A useful weighted sufficient condition for a collection of inserted nonswitchable exact Tag checkers is the following. Suppose their aggregate volume sum_i n_i w_i is O(U), w_i>=g_i, each intact raw ceiling U_i is O(n_i w_i), the other retained hardware satisfies its own structural bound, and all opened edges and outside/boundary indices are counted. Let C_i^lab count cuts not in the master/control-port/exterior categories that may hit a private certificate gadget. It is enough that

    sum_i (g_i-1) C_i^lab = O(U),   total number of cuts = O(U).

Then the raw path count contributed by the checkers is 2^O(U), even when their boundary pins are free. A more accurate certificate uses the actual per-plane d_v sum. Cuts only on payload paths, master sources or coherent control interfaces can be arbitrarily distributed within the total O(U) width budget, because their certificate penalty is zero. In a cyclic exterior composition one can overcount by freeing all checker boundaries, whose total width is O(U) under the stated volume hypothesis.

For local bit-record sorts co-located within a point, the original input buffers and local deterministic computations may be much smaller than the explicit record-list bit volume. If these local checker interiors are untouched, an all-P sort gives a unique auxiliary extension given the original local buffers and maintains their original raw-count property. With signed levels one must allocate the actual raw mass allowance at those fixed local sites. The per-point circuit size with fixed cutoff and local list sizes O_c(w), address words O_c(log g), is within O_c(w polylog g). These statements do not justify charging the coarse free-boundary volume formula to an O(w) buffer budget if the explicit record volume is larger. Nor do they prove that every local sorting site or selected demand in the manuscript has the needed placement.

The actual source bounds total selected demand width by O(U); they do not currently imply the weighted private-plane cut condition above. The selected-demand set is not the separate exceptional-field set from Section 10. One must either keep private checker interiors at allowed local points and prove that the selected substitutions do not enter them, or charge their actual weighted fault count. Earlier expansion of large active Tag macros would also introduce the full O(nw g+n g^3) factor network, which does not have the earlier local volume-times-polylog(h) size requirement when g is comparable to h. Preserve those macros until their designated smaller-height elimination or restrict expansion to proved small local interfaces.

The final exact-call elimination remains a safe tensor replacement under the previous hypotheses, since g<(log h)^2 and the bound is volume times polylog(h); all-P also retains literal unique extension. No result here changes the manuscript's modular spectral inequality, uniform geometric placement, actual precision constant, descriptor/controller cap or induction exponent.

## 7. Executed verification

| Check | Result |
|---|---:|
| Literal graph factor and source-count comparisons | 74 |
| Positive / rejecting fixed-source controls | 194 / 194 |
| Exhaustive four-record complete source assignments | 30720 |
| Every single internal cut on both four-record identity graphs | 504 |
| Those cuts at coherent master receiving ports | 20 |
| Eight-record complete support fibers | 192 |
| Physical support terms in those fibers | 2150 |
| Independent static dependency audits | 15 |
| Conditional four-record sums vs complete label enumeration | 256 |
| Whole-label assignments in that comparison | 2560 |
| Exact eight-record conditioned plane products | 13 |
| Explicit one-cut positive witness family through n=256 | 254 |
| Two-cut Cartesian witness family | 56 |
| Exact terminal exposure count comparisons | 90 |

The fixed-source support tests enumerate the prior theorem's potentially nonzero routing support and evaluate all those terms on the new physical topology. The four-record source tests enumerate the full raw domain. The cut tests enumerate the full source and downstream-cut domain for the stated small graphs. The n=8 conditioned tests fix masters and downstream cut bits and enumerate every label source separately in each plane, using the verified dependency decomposition. In the three schedules tested, an actual master-tree branch can alter coherent controls in two planes while leaving the payload unaffected; the measured label damage ledger is zero. A particular such flipped master value rejects in the tested case, and is correctly included in the upper-bound argument. The larger lower-bound tests are explicit families of positive assignments, not exhaustive contractions. At g=6 the maximum single-cut ledger is 20 bits for all-P and 10 bits for all-S, versus the uniform bound 20.

The source adapters use the pinned earlier direct/phase compiler and physical gluing code; the new gluing adapter additionally records the exact master-to-consumer interface wires. The local Node CLI is v22.16.0. A fresh git ls-remote on this branch exited 128: "Could not resolve host: github.com". Lean and Lake were absent from PATH. All new tests ran in V8 through the GitHub connector; no independent local Node replay, Lean kernel proof, full large-scale RAM/proof timing or accelerator use is claimed. AGENTS.md was absent at root and all checked ancestor directories.

Replay with Node.js 18+ and all verified parent payloads:

    node isolated_plane.js > replay-isolated.json
    diff -u ISOLATED_PLANE_RECEIPT.json replay-isolated.json
    node isolated_plane_audit.js > replay-plane-audit.json
    diff -u ISOLATED_PLANE_AUDIT_RECEIPT.json replay-plane-audit.json
    node isolated_plane_budget.js > replay-plane-budget.json
    diff -u ISOLATED_BUDGET_RECEIPT.json replay-plane-budget.json

The next task is to establish actual cut locality for the six-point and degree-restoration substitutions, charging the weighted private-plane count and full local interfaces. Another useful refinement is to exploit the fixed demanded permutation when payload and master controls remain intact, reducing the coarse S_sw term for certificate-only cuts. Neither refinement is needed for the logarithmic per-cut theorem proved here.
