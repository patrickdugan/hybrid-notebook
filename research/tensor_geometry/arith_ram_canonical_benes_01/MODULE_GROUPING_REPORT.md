# Intact routing modules: cut-sensitive grouping and late tagged-call expansion

## Outcome

There is an exact way to remove the internal cancellation amplification of a normalized sorting module from a numerical substitution estimate: contract that module before taking absolute values, provided the chosen replacement wires and any setting-dependent restrictions leave its interior intact. The remaining cut-path bound charges only the free sources of modules whose interiors are exposed.

I implemented disjoint normalized short-sort tiles followed by a deterministic odd-even merge network. This supplies a controllable gate-count/precision tradeoff. I also compiled the actual nonswitchable and switchable Tag(g,w) boundary tensors defined in the pinned arithmetic tensor geometry manuscript. The final exact-call elimination in Section 14 is a safe *late* location for the new signed implementation, conditional on the manuscript's previous steps: it preserves the contracted stage entrywise, meets the existing polylogarithmic overhead bound, and adds no exterior descriptor choices. No modification to the preceding geometric proof is inferred.

An important negative result survives. Neither the small exceptional-cut budget in Section 10 nor its local dictionary machinery guarantees that arbitrary growing sort modules can remain intact. The raw absolute mass of identity inputs in the fixed-cutoff telescope-tile architecture forces an asymptotically vanishing potential fraction of comparator savings if one imposes a uniform O(nw) log-path budget at a Tag-sized sort with w=ceil(g^(1+kappa)), g=log2 n, 0<kappa<1. This is an architecture-specific obstruction, not a lower bound for arbitrary integer tensor circuits.

Parent RAM/cut audit: https://github.com/patrickdugan/hybrid-notebook/blob/d6e08c764124ec667bf402aa53d10bff9eaac9ea/research/tensor_geometry/arith_ram_canonical_benes_01/RAM_INTEGRATION_REPORT.md

New source and receipts are pinned at 517d8693825ed864936c4345a3015e6f9098e117. Primary source: https://github.com/openai/math/blob/2c4c41bc28c6b9ea621a8ca587988cfff55c269c/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex. I inspected the actual TeX at that commit (Sections 9–15, locators below), rather than using only the earlier source ledger. No external manuscript is redistributed in the bundle. This study is CPU-only.

## 1. Intact-module cut lemma

Consider a finite acyclic directed composition of integer trivalent factors, uniquely driven COPY3 trees, deterministic Boolean generators, and constraint/phase sinks with absolute entries at most one. Some pairwise vertex-disjoint subgraphs M_i have explicit input and output boundaries and form modules in an acyclic quotient composition. Their internal free binary source counts are F_i. Their contracted tensors, conditional on fixed module inputs, are deterministic partial functions: for an accepted input exactly one output vector has entry +1; otherwise all entries vanish. Internal paths may carry signs. The original uncontracted network has F_out free sources outside the modules. Fix its external input bits.

Cut C physical internal binary edges, freeing both ends. Mark a module dirty if a cut enters its interior, if its interior has already been modified, or if a retained setting or restriction still inspects its private internal assignments. Edges between modules or between a module and the surrounding shell are boundary connections, not interior edges. For the purposes of the bound, group only original, intact modules, with fixed tables and no external dependence on their private variables. Call the remaining dirty index set D.

**Exact regrouping.** For every setting, each fixed assignment of exposed indices, and any replacement tensor acting only on the exposed cut ends, the contraction is unchanged by summing the intact modules first.

This is associativity and distributivity of finite integer sums. Fix every boundary index. The module's private sum is exactly its contracted tensor; every outside factor, including the replacement tensor, is independent of the private assignment. This also holds for any sign or dyadic scalar depending only on the fixed setting. Output boundary bits may subsequently be summed or compared. Grouping across different settings with different scalars or private-witness restrictions would require a new identity and is not justified.

**Grouped absolute-path bound.** Before restoring any exterior dyadic scalar, the absolute path mass of the grouped representation is at most

    A_group <= 2^(F_out + C + sum_{i in D} F_i).

Proof: replace each intact module by its contracted partial deterministic relation, with unit weight. Regard it as a deterministic multi-output generator with an optional rejection. In the quotient DAG, each assignment of outside and dirty free source bits plus the C downstream cut bits determines every other output and every upstream cut end, or rejects. The original deterministic-source cut argument applies with the indicated source count. For dirty modules retain the factors and sources of the current representation, with all their cut ends exposed. The stated exponent requires that this remaining representation still satisfies the deterministic-source DAG hypotheses and that F_i counts its current free sources. Previously modified modules with new sources, non-unit factors, or non-deterministic internal maps require their own bounds (or a digit expansion and separately charged exponent). Each nonzero remaining path in the stated model has magnitude one. This counts all output entries too when the outputs are generated, hence also bounds each fixed output entry. For an arbitrary cyclic exterior contraction one may instead fix/sum the boundary assignments and charge their bit count; the DAG formula alone does not cover that case.

This is a bound on the absolute mass **after** exact partial contraction, not on the raw original physical paths. In particular, the signed cancellation is allowed only for intact modules. If there are L identical modules with F_tile free bits each and J interior cuts, at most min(J,L) originally intact modules are hit, giving the simpler sufficient bound

    F_out + C + min(J,L) F_tile

on log2 mass, assuming there are no additional dirty modules from prior substitutions or restrictions. More generally the actual dirty-source sum must be used. The proof does not depend on the numerical accuracy of the replacement.

### Relation to the manuscript's two-error lemma

Lemma digits (lines 2776–2856) uses a bound on absolute integer paths after opening demands. Under the hypotheses above one can apply its truncation argument to the exactly regrouped contraction. Grouping is allowed separately for each fixed setting; it must preserve the full setting, the selected demand set, the correction-count tests and the old exponent. If the relevant exterior setting space contributes at most 2^D_s choices (and signed outer entry selections add at most 2^D_e terms), one can take

    b U >= max(F_out+C+sum_dirty F_i+D_s+D_e, total motif multiplicity, z).

Use the manuscript's low-before-high order and its sufficient rates

    c_L delta/q_* >= 5b+1,
    c_H delta/q_* >= (c_L+M)b+3b+2.

All regrouped tables are integral. There is no new dyadic height for an intact signed sorter: its entries are 0/1. High-error divisibility follows by integer linearity. The low error uses the grouped bound. This is a conditional application/rephrasing of the lemma; it does not establish its actual uniform b for the manuscript's full compression/routing stages. Settings that inspect internal choices or cuts within a module invalidate the proposed grouping. A module touched in an earlier round cannot be counted as original intact merely because the current round leaves it alone.

## 2. Explicit disjoint tiled sorter

For n=2^g distinct-key records, partition into consecutive tiles of size m=2^ell. Each tile uses the existing unscaled telescope sorter with direct parsimonious bottom cutoff c=2^j (j<=ell). Its exact output tensor is the ascending sort relation; local ties reject. Use Batcher odd-even mergesort with the bottom tile sorts removed. Its remaining compare-and-swap schedule merges the ascending tiles. Check global strict order where needed. This gives the exact ascending sort for distinct keys, and zero for repeated keys. It uses only integer trivalent factors, requires no exterior scaling and has disjoint tile interiors.

Let

    B(n)=n*g*(g-1)/4+n-1

be the number of odd-even sort comparators at n=2^g. The deterministic shell has B(n)-(n/m)B(m) comparators. Each uses the same XOR/MUX primitive, with its actual COPY3 incidence charges. Local tile strict pins are included; the global strict check is omitted when a single tile already provides it. No sharing of private constants across tile boundaries is assumed.

The exact number of original free switch/label bits in one tile is

    F_tile(m,c)=m*(2ell-1)/2 + m*(ell*(ell-1)-j*(j-1))/4.

The second term counts one log2(h)-bit label at every pair of each signed upper node; the direct bottom nodes have only switches. Deterministic merges introduce no free choices. The tile model composes exact local gate counts and fixed comparator counts, including the terminal checks; literal count equality was verified for both swap primitives at two record widths through n=32. Separate tile modules plus shell have the same total physical gate/wire counts as the inlined graph in the small cut audit. Their separate physical ports specify the boundary cuts; no claim that every individual COPY3 tree in the inlined graph has identical topology to the modular gluing.

### Actual cut test

The test graph has two four-record tiles (three-bit keys, four-bit records) and a deterministic eight-record shell. Each tile has 295 factors and 8 free source bits; the shell has 590 factors and no free sources. Glue the 32 output/input port pairs. The graph has 1180 physical factors and 1762 wires, matching the independently compiled whole graph's counts exactly.

For each tile and shell, orient actual physical COPY3 trees from their drivers. Enumerate free source bits and independent downstream cut bits, retain both cut endpoint values and every output bit, and sum the signed coefficient of each response entry. Also retain its raw absolute count. Compose those response tensors with an arbitrary tested exterior kernel (equality, all ones, or a signed product on cut-end pairs). Compare all nonzero output coefficients before and after replacing intact tile response tables by their deterministic sort tensors. The composition is exact and factorized; it does not enumerate every possible Cartesian product of all physical edge assignments of the glued graph.

Identity input results with the all-ones kernel (each listed cut breaks the equality unless it happens to be forced by other checks):

| Cut placement | Raw absolute mass | Grouped absolute mass | Grouped signed sum |
|---|---:|---:|---:|
| none | 9 | 1 | 1 |
| interface_one | 9 | 1 | 1 |
| interface_two | 9 | 1 | 1 |
| shell_cut | 18 | 2 | 2 |
| one_dirty_tile | 18 | 6 | 0 |
| both_dirty_tiles | 36 | 36 | 0 |

All 72 output-tensor comparisons passed. Grouping strictly reduced the measured absolute mass in 15 of them; duplicate-key cases and zero paths also occur. Equality reinsertion recovered the original sort entry in every case. The tested upper bound includes the actual number of dirty tile sources and all cut edges.

A sharp warning is obtained by cutting a physical edge entering a SIGN_BIT sink inside an identity tile. Its uncut raw mass is 3; freeing the cut makes it 6. Rejoin by equality and the signed entry is 1. Replace that wire by the all-ones tensor and it is 0, since the independent downstream sign bit sums to zero. The original intact normalized tensor would have predicted 1, so erasing this interior cut is invalid. In 22/32 sampled single-interior-edge tests the cut mass exceeds the uncut raw mass. Rejoining all those edges with equality restores the original entry.

## 3. Cut-locality versus circuit-size tradeoff

The matched G7 ledger uses the same record widths, strict-order comparator accounting and inherited common RAM cost as the preceding telescope report. The deterministic odd-even shell baseline here has the final strict check, as did the compared G7 bitonic model. The local telescope may use the best tested cutoff at each fixed tile size (chosen by size, never by the input permutation).

At n=16,384 accesses:

| Tile size | Direct cutoff | Composite gates | Total raw sorting free bits | Free bits per tile |
|---:|---:|---:|---:|---:|
| Deterministic odd-even | – | 790592282 | 0 | 0 |
| 16 | 16 | 774762266 | 57344 | 56 |
| 32 | 16 | 756267802 | 106496 | 208 |
| 128 | 16 | 699099162 | 229376 | 1792 |
| 512 | 16 | 616354650 | 385024 | 12032 |
| 1024 | 16 | 565990714 | 475136 | 29696 |
| 16384 | 16 | 306588400 | 917504 | 917504 |

The fastest unscaled model remains the single large signed sorter (306588400 gates); ordinary bitonic is 889880332. It can have no extra effective source bits if its entire interior is intact, but a single interior hit makes it dirty for the conservative grouping bound. Tiling loses some gate savings to gain locality.

For a finite illustrative total cut budget C=16,384, constrain the additional dirty-tile source allowance to 16,384 bits beyond C (excluding original RAM/descriptor sources). Choose the fastest tested tile option meeting the conservative grouped bound when at most J cuts hit interiors:

| J | Selected tile size | Composite gates | Additional source bound |
|---:|---:|---:|---:|
| 0 | 16384 | 306588400 | 0 |
| 1 | 512 | 616354650 | 12032 |
| 8 | 128 | 699099162 | 14336 |
| 64 | 32 | 756267802 | 13312 |
| 256 | 16 | 774762266 | 14336 |
| 1024 | deterministic | 790592282 | 0 |
| 16384 | deterministic | 790592282 | 0 |

This is a model based on the cut placement information, not a claim that the manuscript guarantees any J. If only total C is known and C exceeds the number of tiles, all tiles may be dirty. The bound then collapses to the raw source bound. In the actual compression proof, the selected demand edges at each substitution are a different set from the exceptional cut fields.

## 4. Raw-path structural obstruction for growing fixed-cutoff tiles

At an identity tile, each signed nonbase node has singleton alternating components. The exact raw absolute mass of a tile of size m=2^ell, with direct cutoff 2^j, is (previous theorem)

    A(m,c)=product_{l=j+1}^ell ((2^l-1)!!)^(m/2^l).

For h=2^(l-1), the last h/2 factors of (2h-1)!! are each at least h, and all factors are at most 2h. Thus

    m/8 * (ell*(ell-1)-j*(j-1))
      <= log2 A(m,c)
      <= m/4 * (ell*(ell+1)-j*(j+1)).

On sorted globally distinct keys, all n/m tile permutations are identity. Their raw absolute masses multiply; the deterministic merge has unit weight. The lower bound on the raw full-sort absolute mass is therefore

    log2 A_raw >= n/8 * (ell*(ell-1)-j*(j-1)).

This holds before any internal cuts and with fixed external output equal to the input. It is an actual mass, not just a conservative source bound. Hence if the sort itself must obey a literal bound 2^(b n w) with structural b and fixed j, then ell^2=O(w). The sufficient source count F_tile above has the same order, so choosing ell^2=O(w) is also sufficient for its own raw-path term.

Consider a wide Tag-sized list, g=log2 n, w=ceil(g^(1+kappa)) with fixed 0<kappa<1. The record width w+g is Theta(w). Under the structural O(nw) log-mass budget and fixed direct cutoff, ell=O(sqrt(w))=o(g). The comparator fraction removed from a deterministic odd-even network is

    ((n/m) B(m))/B(n) = O((ell^2+1)/g^2) = O(w/g^2) = o(1).

Even granting the signed tile sort for zero gates, this particular tiling cannot asymptotically save a fixed fraction of the comparator work under that literal structural mass budget. In the matched homogeneous comparator implementation the same fraction bounds removable comparator gate cost. The obstruction applies only to this fixed-cutoff architecture and imposed raw sort budget. Increasing the direct cutoff can change the mass bound but also invokes quadratic elimination work; arbitrary coupled or deterministic circuits are outside the theorem. Nor does this lower bound automatically hold for a larger verifier in which other predicates forbid every identity-sort input: it demonstrates why a uniform isolated-sort replacement cannot simply assume the original structural path count.

A more general sufficient check for multiple small-word sorts is to charge their actual packed bit volumes. If the sum of record widths times record counts is O(R) with a precision-independent constant, and each tile choice satisfies ell^2=O(record width) with fixed constants, their extra free-source total is O(R). This handles the raw count even when all calls are cut, provided the rest of the original structural buffer and incidence budget remains valid. It does not supply the unique-extension property or prove that the source's existing local sort interfaces meet the stated bit-volume premise.

The mass formulas and bounds were independently computed with exact integer products at 48 power-of-two size/cutoff combinations up to m=16,384. The reported logarithms are numerical readings of those exact integers.

## 5. Audit against the actual compression, routing and descriptor rules

The following distinctions matter. They are taken from the pinned TeX, not inferred from a generic RAM proof.

| Source location | Actual constraint | Consequence for intact grouping |
|---|---|---|
| §9, lines 2600–2618, 2727–2764 | Deterministic auxiliary checks with unique extensions in the bounded RAM verifier; fixed binary trivalent tables. | The telescope preserves the contracted integer tensor, with extra physical paths. It is not a literal replacement where unique traces are counted. |
| §9, Lemma digits, 2776–2856 | Bound remaining absolute integer paths with all demand ends opened; truncate exponent window, then low corrections, then high. | The grouped lemma applies only if all selected demands, settings and restrictions respect intact interiors. |
| §10, 2890–2934, 2935–3008 | Replicated base graph; open intervals of Q=H/U_0; public reports and task headers fixed before reading lanes; total message/load bounds. | Arbitrary macro grouping cannot split these intervals, cross graph blocks, or depend on private selector paths. |
| §10, 3008–3205, 3520–3670 | Fixed motif layouts/masses, bounded incidence, uniform load halving, selected demands of total width O(X); exceptional cut fields bounded separately. | The small exceptional-cut budget is not a bound on cuts through sorter interiors in the motif expansion. Keeping modules intact needs a new placement/energy argument. |
| §10, 3670–3815 | Table trees with bounded ancestors, key length <=h^.8, local dictionary returns ternary digit value; absorbed selector sums evaluated inside tables; path bound 2^(X_*+o(X_*)). | Intact local sums can be absorbed by this mechanism only when actually co-located, representable and within its work/key/interval budgets. |
| §11, 3857–4082 | Exact Tag(g,w) macro calls; packed short-step verifier uses common tables with keys below h/4 and deterministic checking. | Do not expand Tag into signed trivalent hardware before the routing step. Exact local dictionary evaluation already absorbs a small deterministic sort. |
| §13, 4390–4470, 4550–4776 | Retained hardware after freeing all call incidences and exterior ports has <=2^(B mR) nonzero assignments with B independent of precision; unique local control paths. | Charge raw free sources if physical signed checks are introduced. Grouped mass alone does not establish the literal nonzero-assignment bound. |
| §14, 4794–5043 | Propagate numerical errors using structural path counts. At the end eliminate remaining exact calls with height below (log h)^2 by sorting by tag and checking data. | Safe late expansion location: same Tag tensor, same asymptotic size, no new externally visible settings. |
| §15, 5102 onward | Universal elementary-factor RAM and self-applying controller use prescribed program size, advice and unique canonical traces. | Finite JS RAM integration is not a new proof of the controller size/description or spectral gap. |

### Why the exceptional-cut estimate does not resolve locality

Write S for original graph size, L for the number of independent modules, and s=S/L for average module size in a tiling. Even one interior cut per module uses only L=S/s cuts. If s>=h^.03, this is consistent with a bound of order S h^(-.03), the manuscript's aggregate exceptional-field exponent (actual field widths, rather than just edge count, must be charged). In a unit-width example every module could be hit despite the small fractional cut budget. More importantly, the source applies its numerical substitution lemma after opening the selected demands of width O(X), which is a separate budget. There is no theorem here that those demands avoid module interiors. Repeated rounds can also accumulate dirty modules.

Freezing an extensive collection of still-active internal wires while compressing does not solve this: if their total width is Omega(S), the final load X_*=2^-N C_S S cannot bound that retained width for N growing like a log h. One must genuinely contract them into allowed local tables or rework the energy reduction. The original geometry cannot be assumed invariant under contracting an arbitrary large connected region into a single point.

### Macro port, dictionary and SIMD constraints

The proof starts with w_0=2^floor(.25 log h) replicas bundled at a position and uses gamma=.002, maximum load O(h^(.25+gamma)), and table trees with at most O(h^gamma) initial-position nodes. Dictionary keys are at most h^.8 bits (lines 3520–3815). For an attempted co-located macro with p binary interface bits per lane, w_0 independent lanes require p w_0 boundary bits even before headers. If all those bits are active fields in a single position, a necessary condition for this straightforward grouping within the displayed load exponent is p=O(h^gamma). The interface alone fits the key limit only if p=O(h^(.8-.25)); additional tree/metadata bits also count. If the macro contains q distinct initial-position groups, using the source's existing expanded tree representation also requires q=O(h^gamma). These are conditional necessary checks for that particular one-position grouping; open fields, multiple positions or a different representation can change them.

For a sort tile with m records of width W the full input/output interface has p=2mW. A small short-word tile with W=O(log h), m=h^alpha/polylog(h), alpha<gamma has room in these crude width checks, but still requires actual co-location, tree-node, interval and work checks. A large-word tile with W=Theta(h) cannot fit even the unreplicated h^.8 dictionary key by explicitly listing its interface. A fixed local function could be evaluated offline when its complete key fits; that is already consistent with the paper's dictionary construction, not a new lower-cost online realization. Conversely a large arbitrary macro cannot be treated as a free dictionary gate in a trivalent stage. If grouping flags depend on the actual local plan, compute them deterministically from that plan and charge its local description/work; placing one bit per module into the exterior V^o(1) descriptor may exceed its budget. No new uniform placement rule was established.

## 6. Exact late tagged-call expansion

The manuscript defines Tag(g,w) on n=2^g input words x_i, n output words y_i, and output tags t_i. Its entry is 1 iff t is a permutation of 0,...,n-1 and y_i=x_(t_i). A switchable call at flag zero instead requires identity tags and every data word zero.

Compile a record (t_i,y_i) for each output, sort by tag using the tiled or full telescope sorter, and pin its sorted tags to 0,...,n-1 in order. Equate every sorted word to the corresponding x_i. The strict local checks may reject ties earlier; duplicates across tiles still fail the sorted-tag pins. If tags are a permutation, the exact sorter tensor has weight one at the unique sorted records, so these checks are exactly the desired relation. On a switchable call, enforce the inactive constraints with implications from flag zero; they imply the active relation as well. No external coefficient is required.

All checks are integer trivalent factors, with explicit COPY3. The stage hardware depends only on fixed g,w, flag convention and size-selected tile/cutoff. The existing tag and data pins are unchanged; auxiliary switch and label sources are internal. There are no new exterior descriptor settings. This proves entrywise equality on every pin assignment, including invalid tags, incorrect payload, and inactive calls.

**Late expansion corollary.** In the final exact-call elimination of Lemma descent, the paper has already propagated the numerical errors of all shorter-height substitutions. Replacing each remaining Tag tensor by the exact trivalent checker above leaves the represented stage unchanged by linearity, including sums over prior descriptors and other fixed factors. At the full signed choice m=n and fixed direct cutoff c, the size is O(n(w+g)g+n g^3) including metadata routing and sign/check factors. Since w>=g, this is O(n w g^2). The same bound holds with any deterministic merge shell of the specified form, and inactive checks add O(n(w+g)). For the actual final heights g<(log h)^2, it is volume times polylog(h), as required by the last paragraph of Section 14. It therefore fits the same asymptotic h-slack when using that paragraph's volume bound and fixed positive kappa. No new numerical precision loss is introduced in this step.

This is a scoped substitution into the final exact *tensor* elimination, conditional on the preceding geometry and volume bounds. The original paper additionally describes its final checker as deterministic with unique internal extension. The signed checker preserves its boundary tensor rather than that property. If unique extensions are required by a later interface, retain a parsimonious or deterministic checker. On a subsequent descent the input is again an expanded trivalent graph; its new size/incidences and any cuts must be charged by the general compression lemma. No stronger spectral, SIMD load or uniform precision constant has been obtained.

### Exact tagged-call tests and finite gate figures

The switchable g=2,w=1 test evaluates all 4^4 tag vectors with a matched payload and both flag values, all valid tag permutations with one corrupted payload, and the inactive zero-data condition with every tag permutation. Every source bit of the signed graph is enumerated for each tested boundary assignment. 560 boundary assignments and 143360 complete source assignments agree with the deterministic bitonic graph and the independent Tag predicate. This is not all possible boundary word assignments; the chosen tests exhaust tags in the specified payload/flag families.

Nonswitchable graphs were literally compiled through g=6. At g=6, w=8 (chosen finite test width), using pure signed tiles:

| Architecture | Physical factors | Free sorting bits |
|---|---:|---:|
| bitonic | 104384 | 0 |
| odd_even | 84518 | 0 |
| tile 16 | 82014 | 416 |
| tile 32 | 78666 | 608 |
| tile 64 | 75560 | 832 |

As a larger, explicitly illustrative final-call model choose kappa=.05 and w=ceil(g^1.05), with direct cutoff min(16,tile size). The optional source cap n w or 2 n w is a design constraint, not a requirement of the last exact-call elimination. Gate counts below are exact composed circuit models, without the unrelated G7 common RAM cost.

| g | w | Deterministic bitonic | Deterministic odd-even | Uncapped best | Source cap n w, best |
|---:|---:|---:|---:|---:|---:|
| 2 | 3 | 320 | 270 | 270 (tile 1) | 270 (tile 1) |
| 4 | 5 | 7984 | 6318 | 6099 (tile 16) | 6099 (tile 16) |
| 6 | 7 | 98944 | 80110 | 70116 (tile 64) | 72446 (tile 32) |
| 8 | 9 | 898304 | 749118 | 593496 (tile 256) | 685950 (tile 32) |
| 10 | 12 | 7062528 | 6038278 | 4357720 (tile 1024) | 5412582 (tile 64) |
| 12 | 14 | 47710208 | 41606870 | 28252808 (tile 4096) | 36721686 (tile 128) |
| 14 | 16 | 298106880 | 264093350 | 170945400 (tile 16384) | 239182758 (tile 128) |

At g=14, n=16384, w=16, the full signed model uses 170945400 gates and 917504 free bits. The illustrative cap n w=262144 chooses tile 128, 239182758 gates and 229376 free bits. The uncapped identity raw log mass is 660563.358, compared with 112445.802 for the capped tiling. The determinant/geometry proof parameters have not been instantiated; these are finite architecture comparisons and not physical large circuit timings.

## 7. Verification and scope

| Check | Result |
|---|---:|
| Tiled whole-graph count/word-source composition | 72 |
| Literal Tag circuit count composition | 25 |
| Complete graph positive source controls | 291 |
| Complete graph rejection controls | 366 |
| Full eight-record signed tile support fibers | 96 |
| Complete physical support terms in those fibers | 250 |
| Switchable Tag boundary cases | 560 |
| Switchable Tag exact source assignments | 143360 |
| Intact grouping output-tensor comparisons | 72 |
| Exact intact tile response checks | 36 |
| Sampled interior-edge equality restorations | 32 |
| Independent integer mass bound checks | 48 |

The code uses the pinned prior phase builder, telescope sorter and RAM support enumerator. The cut response tests keep both cut endpoints and all outputs, using the physical factor alignment and oriented COPY3 forest. Complete Tag tests enumerate the entire free-source domain for the small graphs; the larger physical controls evaluate selected exact source assignments. The tiled full-fiber enumeration prunes only assignments forced to zero by strict ordering, label and routing support, and evaluates all remaining support terms. The cut composition is factorized. The source-budget and G7 ledgers are exact formulas/composed counts, not measured whole-RAM or proof runtimes.

Node v22.16.0 exists locally, but a new git ls-remote on this branch failed with exit 128, "Could not resolve host: github.com". Lean and Lake were not on PATH. All three new suites ran in V8 through the connected repository workflow. AGENTS.md was checked at root and all relevant ancestor paths and was absent. No accelerator used.

## 8. Next gate

The useful open problem is a locality-preserving module formation rule compatible with the six-point and bounded-degree restoration steps, or an exact tag checker with small *raw* source mass that can be expanded earlier without worsening the structural buffer bound. The late final Tag replacement is available as a scoped exact optimization. Keep the deterministic baseline wherever literal unique witnesses or precision-independent raw path counts are essential. The general O(n log^2 n) total bit-gate target, uniform geometric improvement, and full controller budget audit remain open.

Replay with Node 18+ and all parent payloads:

    node grouped_sorter.js > replay-grouped.json
    diff -u GROUPED_SORT_RECEIPT.json replay-grouped.json
    node intact_module_cut.js > replay-cut.json
    diff -u INTACT_MODULE_CUT_RECEIPT.json replay-cut.json
    node motif_budget.js > replay-budget.json
    diff -u MOTIF_BUDGET_RECEIPT.json replay-budget.json
