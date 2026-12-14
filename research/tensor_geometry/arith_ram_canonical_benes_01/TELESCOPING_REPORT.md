# Telescoping signed cycle normalization and sharp constant-label bound

## Result

An exact integer signed projection needs only one root-index word per independent alternating cycle. Its low bit supplies the sign, so there is no separate selected-cycle mask, dyadic denominator, Catalan coefficient gadget, or rank word. Fused trivalent phase tensors reduce the sign-checking overhead. The resulting signed upper layers compose with the existing unscaled parsimonious inverse-elimination bottom subtrees.

At the largest matched G7 size, 16,384 accesses, the best tested model is 306,588,400 gates, a 2.90252x ratio against bitonic and 3.129% fewer gates than the previous best dyadic hybrid. The external normalization exponent is zero. Exact signed weight is preserved; physical witness uniqueness still requires the parsimonious compiler.

The new diagonal constant-label projection is state-optimal in its stated model. At an h-pair node, at least h states are needed if the factor must individually project every orientation to the minimum-straight coloring, with one independent constant label per component and multiplicative local factors. This lower bound does not apply to arbitrary cycle normalization, coupled boundary computations, or general circuits. The unrestricted total O(n log^2 n) bit-gate target remains unresolved.

Parent: https://github.com/patrickdugan/hybrid-notebook/blob/74d0fceb948b7d24f497fec09d876ed35dd5d9ad/research/tensor_geometry/arith_ram_canonical_benes_01/BATCH_CONNECTIVITY_REPORT.md

Source/receipts at ebfb39f99cdb6c446d077d1c465464c5828dcec5. All proofs below are mathematical arguments accompanied by finite exact checks. No Lean certification, whole-RAM build at large scale, proof-generation timing, or accelerator use is claimed.

## 1. Telescoping one-word projection

Let C be a nonempty alternating component of the two child permutations at a Beneš node with h input pairs, and m=min C. The first switch at pair p has orientation s_p in {0,1}, with zero straight. There are exactly two consistent outer colorings on a component, related by swapping all its first and last orientations. Canonical coloring requires s_m=0.

Guess a label r in {0,...,h-1} at each input pair and send the same label through both child paths. Enforce equality of the labels at every output pair. For fixed valid routing this gives exactly one common label per component, without requiring any separate choice of root. Impose at each vertex p the local condition

    r < p OR (r = p AND s_p = r mod 2).

Give the component sign (-1)^r. For all p in C, r>m fails at the minimum. For r<m all local checks hold, irrespective of the orientation. At r=m precisely the orientation s_m=m mod 2 passes. Therefore its signed sum is

    sum_{r=0}^{m-1} (-1)^r + [s_m=m mod 2] (-1)^m
      = [s_m=0].

The prefix sum is m mod 2, which proves the identity for both parities. A canonical component need not have nonnegative contributions; for odd minima its surviving sum comes entirely from smaller labels. Every canonical component admits r=0, including minimum zero. Noncanonical colorings can have nonzero positive and negative physical assignments; these cancel exactly. This is an unscaled signed normalization, not a Boolean existential verifier.

The complete routing sum for a fixed desired permutation is 1 by induction. At each node the product of component sums selects exactly the unique canonical outer coloring. The children then contribute 1 to the required child permutations, and the two-wire base has exactly one switch realization. The argument holds when packets contain additional payload (including ancestor labels) because the labels are transported unchanged and the predicates inspect only actual local orientations and labels. Distinct sort keys or separately pinned destinations identify the intended permutation. The strict sorted-key tests reject ties.

In the compiler the range check is a lexicographic comparison to a public pair index. Begin with ok=s if p is odd and ok=NOT(s) otherwise. From least to most significant bit i, replace ok by (ok AND NOT(r_i)) for p_i=0, and (ok OR NOT(r_i)) for p_i=1. Pin the final result to 1. This yields exactly the displayed condition. The generic comparator/equality version is retained as an ablation.

## 2. Implementing one minus sign per selected cycle

The label's low bit is constant on its component. Let S be the set of input pairs with odd labels. Under the actual child permutations P,Q, the image sets agree because S is a union of cycles of Q^{-1}P. Using the natural ordering on the selected input and output sets,

    (-1)^{|S|} sign(P restricted to S) sign(Q restricted to S)
      = (-1)^{number of selected components}.

This follows from the parity of the permutation Q^{-1}P restricted to S. Thus no independent transported sign bit is needed. The first factor is emitted as SIGN_BIT on each input pair's low label bit. For the two child paths, the restricted permutation sign is a product of:
* one crossing sign (-1)^{s a b} for a switch with control s and its two selected-mask bits a,b;
* the split/merge shuffle sign (-1)^{L t} when a top selection bit t is passed by the prefix parity L of earlier bottom selections.

These factors are multiplied globally. They are compiled directly as PHASE3 and PHASE2 tensors, with all entries +1 except the all-ones entry -1. They have three or two binary legs. The running prefix parity uses ordinary deterministic XOR gates. There is no need for an accumulator of each ancestor's sign to be returned through the tree: multiplication of all local scalar phases is precisely the product of all restricted signs. Every phase is a non-generator tensor with explicit incidences; COPY3 handles every repeated signal. The low bit of the actual label carries the mask itself. The pure compiler transports w=log2 h label bits through each relevant switch and performs O(h log h) local bound/equality and label-source work, plus the accumulated ancestor sign phases. The unchanged recursive metadata transport is O(n log^3 n). This work reduces constants, not that exponent.

The same phase functions also run through the direct inverse/descending-elimination bottom subtrees, using ancestor selection bits in the ordinary payload. There is no local cycle label in these subtrees. The earlier canonical inverse checker ensures a unique switch vector for the demanded permutation. For fixed payload the subtree's absolute mass is one, with the restricted sign determined by its actual permutation. Deterministic pruning treats all phase factors, predicates, source bits and exposed outputs as live. No free source or non-generator factor is removed. Direct modules are isolated for exact incidence accounting, then inlined with their explicit deterministic generators and original free-source order. Counts are affine in payload width and number of ancestor masks: validated at widths 1,2,5 and at zero, one and two masks, with further literal whole/hybrid checks at two widths. Upper-node composition uses exact local degree counts, grouping public indices by their low bit and remaining-bit population count, separately for first/middle/last prefix positions. This grouping was checked against explicit enumeration through w=6.

## 3. Sharp lower bound for the constant-label orientation projector

Model restriction: for every nonempty subset C of the h input-pair positions and every assignment of orientation bits to C, a fixed alphabet of d component labels must implement the individual orientation projector as

    F(C,s) = sum_{r=1}^d lambda_r product_{p in C} f_{p,s_p}(r)
           = [s_{min C}=0].

The weights and local factors can be arbitrary rational or complex numbers, fixed independently of C; absent positions have factor 1. The model permits signed weights and arbitrary dependence on the public vertex index and its orientation. It excludes dependence on the order of traversal, the child permutations, changes of state around the cycle, and coupling to other components or levels. Any nonempty subset and local orientation assignment is realizable as one alternating component: take one child permutation to be identity, the relative permutation to be a cycle on that subset with remaining singleton cycles, and assign outer first bits arbitrarily, choosing the desired permutation by the actual two-child wiring.

For even h=2m, split the vertices into even and odd positions. Construct a (h+1) by (h+1) submatrix of the tensor flattening: on each side use either the absent assignment or an assignment with precisely one of its m vertices present, with either orientation. If both sides absent let the unspecified value be gamma. For a label r, the product over even positions times the product over odd positions gives a rank-one term, so the matrix has rank at most d for every gamma induced by the representation.

Write E_i^0,E_i^1 for the two rows with even vertex 2i present, straight and crossed. Their difference D_i=E_i^0-E_i^1 equals one on the absent column and on both odd-orientation columns whose vertex is greater than 2i; elsewhere zero. The m differences D_i are independent, by the triangular pattern on the odd crossed columns. For the crossed rows B_i=E_i^1, B_0=0. B_{i+1}-B_i is one at the straight column for odd vertex 2i+1 and zero elsewhere (i=0,...,m-2). Under the linear map taking the straight-minus-crossed difference at each odd pair, the D_i vanish, these m-1 differences give the first m-1 coordinate vectors, and the absent row gives the all-ones vector. Thus those m additional row directions are independent modulo the D_i, independent of gamma. The rank is at least 2m=h; the zero row makes it exactly h. Therefore d>=h.

Our h-label telescoping construction attains the bound for power-of-two h. The rank tests check four choices of gamma at each of h=2,4,8,16,32,64,128 by exact fraction-free integer elimination. The full ternary local alphabet inputs (absent/straight/crossed) were also exhaustively checked through h=10. This is a sharper bound for the *individual canonical projection* than the earlier hook-state bound for normalization only after summing orientations. The latter allows a different target. This is not a lower bound for general tensors.

## 4. Exact worst-case absolute mass and denominator ledger

For a fixed component minimum m, the number of nonzero label choices at orientation s_m is

    m + [s_m=m mod 2].

Summing absolute mass across the two colorings gives 2m+1, since each allowed assignment has absolute value 1. Distinct components have distinct minima. Hence their product is at most the product over every possible minimum,

    A_h = product_{m=0}^{h-1} (2m+1) = (2h-1)!!.

All omitted factors are at least one. The bound is attained on the identity permutation: every component is a singleton, and both child permutations remain identities for every outer coloring. By induction the maximum absolute mass over demanded permutations of the full or hybrid network is exact:

    A_max(n,c) = product_{l>log2 c} ((2^l-1)!!)^(n/2^l),

where c is the direct parsimonious cutoff and n is a power of two. No dyadic factor is required. For the old root-plus-mask signed projection the corresponding factors are 4m+1, by its two labels for each r<m and one allowed label at r=m. Identity attains that maximum as well. Complete independent word-level switch enumeration at n=4 and n=8 verifies the exact signed and absolute weight, including maxima 3 and 945 respectively.

For comparison, the previous Catalan dyadic module assigns absolute mass to a node with c components equal to

    2^c sum_{q=1}^h |alpha_(h,q)| q^c

before multiplying by descendant maxima. Each summand is nonnegative and nondecreasing in c, so the maximum c=h is attained by identity, with children also identities for every coloring. The exact numerator of the identity mass is computed via

    A_(h,q) = (-1)^(q+1) [binom(2h,h)/2] binom(h,q)/(2q-1),
    alpha_(h,q) = A_(h,q) / 2^(2h-1).

All terms were summed in BigInt through h=8192 for the exact previous inverse-dyadic cutoff taken from its receipt. The signed singleton moment was checked at each level (raw sum 2^(h-1)), along with the denominator exponent. The absolute max logarithms below are approximations obtained from the high bits of exact integer sums/products.

| Normalizer, n=16,384 | Direct cutoff | log2 exact maximum absolute mass after external scaling | External denominator exponent |
|---|---:|---:|---:|
| Previous best inverse-dyadic | 32 | 761480.539455 | 146945 |
| New telescoping best | 16 | 660563.357929 | 0 |
| New pure telescoping | 2 | 702259.893982 | 0 |
| Old pure root-plus-mask | 2 | 796315.300021 | 0 |

The exact scaled logarithmic worst case decreases by 100917.181527 bits relative to the previous best dyadic compiler. This is a bound/identity for the normalizer at a fixed required permutation; it does not bound a whole original RAM computation with arbitrary summed inputs. The latter's witness mass and the paper's other substitutions and precision budgets still require separate accounting. Smaller absolute mass and zero denominator may simplify such an audit, but no downstream theorem is inferred without it.

## 5. Charged gate ledger

These are matched composite models with the G7 key/record widths, XOR swap primitive, strict key order, and inherited common RAM term. The new phase primitive is a single physical signed tensor (arity <=3), not a conventional unsigned Boolean gate; the comparison is a trivalent tensor count. It must not be translated directly into garbled-circuit AND counts or execution times. The pure old-plus-phase ablation preserves the previous local root/mask constraints but replaces the sign accumulators with the direct phase factors; the generic and optimized telescope arms use the same phase scheme and respectively generic and specialized bound checks.

At n=16,384, pure ablation composite gate counts:

| Arm | Gates |
|---|---:|
| Previous root-plus-mask compiler | 330755866 |
| Root-plus-mask with local phases | 324710128 |
| Telescoping with generic comparison | 313208560 |
| Telescoping with specialized comparison | 307244784 |

Matched best fixed cutoff comparisons:

| Accesses | Previous best dyadic | Previous best unscaled parsimonious | New best signed | Cutoff |
|---:|---:|---:|---:|---:|
| 16 | 59051 | 59051 | 59051 | 16 |
| 64 | 358959 | 363059 | 355420 | 16 |
| 256 | 2053481 | 2214808 | 2011088 | 16 |
| 1024 | 11295941 | 12980124 | 10987984 | 16 |
| 4096 | 60480150 | 73739484 | 58599936 | 16 |
| 16384 | 316491344 | 407774732 | 306588400 | 16 |

All tested cutoff models use size-based choices only. At n=16,384 the cutoff sweep is:

| Cutoff | Composite gates | log2 exact max absolute mass |
|---:|---:|---:|
| 2 | 307244784 | 702259.894 |
| 4 | 307097328 | 695767.888 |
| 8 | 306849520 | 682017.113 |
| 16 | 306588400 | 660563.358 |
| 32 | 306751216 | 631167.839 |
| 64 | 308543984 | 593706.878 |
| 128 | 314929136 | 548117.556 |

The cutoff-16 hybrid saves 9,902,944 gates against the prior best. It does not dominate all other objectives: the cutoff-32 model has slightly more gates and lower cancellation amplification. The previous unscaled parsimonious option remains required where literal witness uniqueness is essential. Literal compiled graphs were built through n=32 for the cost composition tests and through n=64 for seeded fixed assignments. Larger models are exact gadget compositions plus the inherited common RAM term; no full RAM graph, proof generation, or timing was run.

## 6. Verification

| Check | Result |
|---|---:|
| Prefix identity cases | 16384 |
| Local public-index class count checks | 36 |
| Literal whole/hybrid gate composition checks | 132 |
| Exhaustive four-wire physical source assignments, all arms | 73728 |
| Physical eight-wire honest/zero-root flip controls | 2048 |
| Physical eight-wire component-sum cases | 2048 |
| Physical eight-wire individual signed terms in component sums | 4096 |
| Independent word-level switch enumeration n=4,8 | 1048640 |
| Exact flattening rank checks | 28 |
| Exhaustive nonempty ternary local inputs | 65696 |
| New phase and comparator truth entries | 20 |
| Larger physical signed/zero controls through n=64 | 864 |
| Exact prior dyadic singleton moment levels | 9 |

The larger physical controls exercised 498 positive, 113 negative, and 253 zero contractions. The eight-wire word-level audit is exhaustive over the switch vectors but does not enumerate all physical source assignments. The four-wire physical tests are exhaustive. The code uses a pinned copy of the original trivalent builder with only three new fixed truth tables (PHASE2, PHASE3, OR_NOT_B); its primitive entries are independently checked. All code is deterministic CPU-only.

## 7. Next target

The h-state lower bound closes further state compression for the individual constant-label projector. A faster exact algorithm must leave the independent constant-label model or avoid physically moving each label through all descendant layers. The previous explicit cycle-list and batched minimum methods supply a different route, but their total sizes are still above the quadratic-log goal. Useful next investigations are shared certificate state across recursion, a different permutation verification topology, and integration of the now-unscaled signed primitive into the complete signed RAM compiler with explicit padding and precision budgets.

Replay in the directory containing the prior and current source payload:

    node telescoping_normalizer.js > replay-telescope.json
    diff -u TELESCOPING_RECEIPT.json replay-telescope.json
    node telescoping_state_audit.js > replay-state.json
    diff -u TELESCOPING_STATE_RECEIPT.json replay-state.json

The current proofs and exact tests ran in V8 via the GitHub-connected execution environment. The local container's GitHub retrieval failure and missing Lean toolchain were already documented in the pinned parent campaign; no separate Node CLI or Lean result is claimed here. All prior sources and receipts are preserved.
