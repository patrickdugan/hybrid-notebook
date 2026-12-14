# Batched cycle connectivity and masked inverse normalization

## Outcome

The quadratic connectivity bottleneck now has two explicit alternatives: a parsimonious cycle-order certificate checked with one deterministic sorting network, and deterministic cycle-minimum computation by reversible batched pointer doubling. At a node of h input pairs their bit-gate sizes are O(h log^3 h) and O(h log^4 h), respectively, using the implemented Batcher networks. They give full recursive compilers of O(n W log n + n log^4 n) and O(n W log n + n log^5 n), with W the record width. They do not achieve the desired unrestricted O(n log^2 n) total bit-gate size. The first uses uniquely determined certificate words, the second no additional free bits.

The practical winner is a separate optimization of the smaller quadratic checkers: reverse the already existing child routing to scatter successors, then eliminate vertices using constant-hit masked XOR updates and shrinking word widths. Selectively remove dead deterministic gates. The best charged cutoff-32 dyadic hybrid improves on the previous cutoff-8 compiler. The best unscaled parsimonious hybrid uses cutoff 64.

Parent cross-level proof: https://github.com/patrickdugan/hybrid-notebook/blob/853c1980a687cd93aa6d80f15731757a335ad875/research/tensor_geometry/arith_ram_canonical_benes_01/CROSS_LEVEL_REPORT.md

New source and receipts at 96afb9025264568c566e5f7bfe80d5da3d99de0f. These are CPU-only constructions and exact finite circuit tests. All large G7 figures are composite gate estimates, not measured large physical graphs or proving/verification timings.

## 1. Source bits shared across levels

At depth d, the local input slot of source wire i is floor(i/2^d). Its first-switch selection bit in the top branch is therefore bit d of i. The earlier incremental scheme omitted bit zero of the original source index. The batched checkers instead append each selected low bit, including that root bit, to the packet. After the base switch the full k-bit source tag is present (n=2^k), generated from the actual switch controls. No free tag bits are added.

At a node with h pairs, examine the two child outputs before the final switches. For output pair q, T[q],U[q] are the source tags shifted right by d+1, and S[q] is bit d of the top tag. Each T,U is a permutation of 0,...,h-1, by the wiring of the actual child routes. The relative successor permutation is

    N[T[q]] = U[q].

S[q] is exactly the first-switch orientation at vertex T[q]. Thus the local checker receives all relevant connectivity and orientation information in output-pair order, without an independent input-side lookup for S.

The switched-bit units for the full tag along the primary routing network at n>=8 are

    M_full = n/2 * [sum_{d=0}^{k-2} d + (k-1) + (k-2)k]
           = n k(3k-5)/4.

This is O(n log^2 n), and equals 2121728 at n=16,384. At n=4 the child switch controls directly implement the orientation check with no tags; at n=2 there is just one switch. The main-network tag subtotal excludes all auxiliary sorter or inverse-replay switched bits. Those are charged in the full gate models. One cannot interpret it as O(n log^2 n) for all auxiliary traffic.

## 2. One-sort parsimonious cycle-list certificate

For each output pair q, guess a w=log2 h bit rank word r[q]. Form records

    (r[q], T[q], U[q], S[q]).

Use one fixed comparator network to sort by r. Pin all sorted ranks to their actual slot numbers 0,...,h-1, rejecting missing/duplicated ranks. The following deterministic scan validates the resulting list of directed edges.

1. The first source is zero, its orientation is straight, and its source is the first component root.
2. Within a component, every source is at least the current root. An edge closes the component iff its target equals that root.
3. For an edge not closing the component, its target must equal the next record's source. When the previous edge closes, start the next component at a strictly larger root with straight orientation.
4. The last edge must close its component.

Since T and U are permutations, the records list each source and its exact successor once. Following successors from a chosen source either returns to that source or encounters an already used source; the latter cannot be followed by a distinct next record. Thus each valid segment is precisely one full cycle. The minimum check forces its start to be the least vertex; the ordered-root check forces the unique ascending sequence of components. The list exists exactly when the first switch is straight at every cycle minimum. It is uniquely determined by N. Every accepted routing therefore has exactly one extension to the additional ranks. The deterministic sorter and scan have exactly one extension to all their internal signals, with the original COPY3 convention. This is a parsimonious unscaled 0/1 graph, not a signed cancellation argument.

Every output pair contributes one rank word, so there are h log2 h extra free source bits in the node. Their values are uniquely determined when accepted. Across the recursion the number is O(n log^2 n); they are not transported through all ancestor routing layers. The sort moves 3w+1-bit records, and the scan uses O(h w) Boolean gates. With Batcher bitonic or odd-even mergesort this is O(h log^3 h) bit gates per node. A known O(h log h)-comparator sorting network would yield O(h log^2 h) bit gates per node and O(n W log n+n log^3 n) in the full recursive compiler, with the same exact witness argument. The latter is a theoretical substitution, not an implemented small-constant network. Reference for the AKS comparator bound: Asharov, Lin and Shi, *Sorting Short Keys in Circuits of Size o(n log n)*, SODA 2021, https://arxiv.org/abs/2010.09884.

## 3. Deterministic batched pointer doubling with inverse replay

For the deterministic alternative, first sort the output-pair records by T, obtaining successor N[p] and the orientation indexed by p. At iteration t let

    v_t[p] = N^(2^t)(p),
    m_t[p] = min {N^j(p) : 0 <= j < 2^t}.

Start with v_0=N, m_0[p]=p. To double, sort records (v_t[p], m_t[p]) by the first word. Since v_t is a permutation, the record now at q originally came from p=v_t^(-1)(q). Combine its minimum with m_t[q], and pair the result with v_t[q]. Reverse the forward comparator's exact swap controls, in reverse order, to restore the original p indexing. This is an inverse permutation without another comparison sort, guessed permutation, or random access oracle. The new records satisfy

    v_{t+1}[p] = v_t[v_t[p]],
    m_{t+1}[p] = min(m_t[p], m_t[v_t[p]]).

In the last round only the minimum needs to be replayed. After w rounds every forward orbit segment contains all vertices in its cycle (the maximum cycle length is h). Pin the orientation to zero precisely when p equals m_w[p]. This is the same canonical predicate as the cycle-list certificate. No extra free bits are used, and all state and compare controls are deterministic. Reverse swaps and all control fan-out are included in the gate-degree ledger.

Per round there is one Batcher sort on 2w-bit records and one reverse traversal of those controls, plus O(h w) merges. There are w rounds. Thus per node cost is O(h log^4 h), and the recursive sum is O(n log^5 n), besides O(n W log n) data routing. The exact Batcher counts for power-of-two h are h w(w+1)/4 for bitonic and h w(w-1)/4+h-1 for odd-even. No randomization or free memory lookup is counted. Replacing the sorting network by an O(h log h)-comparator network would reduce the theoretical exponent of the full checker to O(n log^4 n); that substitution was not implemented.

The literal local circuit counts below include all COPY3 incidence costs. At each h, use XOR swaps in both methods.

| input pairs h | cycle list, odd-even | deterministic doubling, odd-even |
|---:|---:|---:|
| 4 | 511 | 1146 |
| 8 | 2483 | 8540 |
| 16 | 9955 | 46902 |
| 64 | 116467 | 851490 |
| 256 | 1050691 | 10399662 |
| 1024 | 8051155 | 100319226 |
| 4096 | 55213411 | 828459270 |
| 8192 | 140131627 | 2280248596 |

Literal local counts were checked through h=32; large rows are exact counts of composed calibrated gadgets rather than literal large trivalent graphs. Word-level algorithm controls were separately executed through h=8192, using identity, both ordered full cycles, paired transpositions, a seeded shuffled full cycle, and a seeded arbitrary permutation. The word-level oracle directly traverses each cycle. It independently checks every reported minimum, the unique ordered list's validity, bad root orientations, and duplicate rank rejection. It runs the actual fixed compare schedules and inverse swap control replay; it does not measure physical gate timing. The seed is fixed and is not claimed to sample uniformly.

## 4. Practical direct check: inverse scatter and constant-hit masked elimination

The prior descending-elimination check builds N by a quadratic one-hot lookup of T. The top child already routes pair p to q where T[q]=p. Reusing its actual controls in reverse order on the bottom tag array U therefore gives exactly N[p] at index p. The inverse routing is deterministic, has no free settings, and uses O(h log^2 h) bit gates, compared with the previous O(h^2 log h) lookup. The primary network's incremental pair-index tag is sufficient for this arm, since the actual local first-switch controls are still checked at the input positions.

For the elimination step at p, let x=N[i] for i<p, v=N[p], and hit=[x=p]. The old update was mux(hit,x,v). Because p is a compile-time constant and hit implies x=p,

    x' = x XOR (hit AND (v XOR p))

bit by bit. This uses one XOR and one AND per updated bit, with the difference v XOR p computed once and shared across every i. When p is removed, the restricted permutation takes values below p. Shrink all remaining successor words to ceil(log2 p) bits. The previous descending-cycle invariant proves that omitted high bits are zero on every valid generated permutation. At p=1 no updates are needed since the remaining vertex is zero. The canonical orientation predicate at p is evaluated before deletion: require s[p]=0 if N[p]=p. The proof is unchanged from ordered elimination. This still costs O(h^2 log h) at a large node, but it reduces both the scatter and update cost.

The reverse child replay has additional routed-bit work. If used at every nonbase node with h>=4, the extra switched-bit units are

    M_reverse = n/4 * sum_{l=3}^k (2l-3)(l-1)
              = n(k-1)k(4k-5)/24 - n/4, for k>=3.

At n=16,384 this is 6332416. Thus counting all inverse replay traffic restores a cubic-log term even though the main source tags alone are quadratic-log. Its actual gate and control-copy costs are included in the direct subtree counts. The main routing and deterministic cycle checks still yield a parsimonious unscaled graph, using only the original physical switches as free source bits.

Finally, prune only generated Boolean gates within direct subtrees whose outputs do not feed any exposed output, free source, predicate, or sign. Mark live signals backwards through deterministic generators; remove unused generators and remap the remaining signals. A deleted deterministic gate has exactly one extension for fixed upstream inputs, so marginalizing it multiplies the contraction by one. All free source and non-generator tensors remain; no unused free variable is silently deleted. COPY3 and termination are rebuilt after pruning, and constant caches are isolated at the subtree boundary. The upper dyadic/root-rank modules remain unchanged. Literal composition checks and comparisons of raw/pruned contractions accompany this proof.

| direct wires n | XOR raw inverse graph, W=log2 n+3 | pruned graph |
|---:|---:|---:|
| 8 | 1394 | 1303 |
| 16 | 5490 | 5059 |
| 32 | 19869 | 18364 |
| 64 | 70206 | 65659 |

These are actual compiled small tensor graphs, not extrapolated runtime. Raw/pruned comparison includes canonical, alternate valid routing, single-switch mutation, and seeded arbitrary switch assignments. Counts as a function of payload width are affine because every exposed payload bit passes through the same per-bit swaps and the local checks do not inspect it. COPY3 fan-out of controls is charged; the switch free source and at least one payload incidence make the copy contribution affine from width one onward. The affine count was explicitly checked at widths 1, 2, 5 and compared to literal whole/hybrid graphs at two payload widths through n=32. The larger cutoff models through 256 use that validated count.

## 5. Matched G7 gate ledger and decision

Use the same G7 record widths, strict sort key order, XOR conditional swaps and inherited common RAM term. Direct subtrees receive ancestor metadata in their payload. Replacing a normalized dyadic subtree by a parsimonious graph removes its dyadic denominator and cancellation mass; upper modules are retained. All cutoffs are fixed by size before inspecting the permutation. New sorted-list and jump full-network models preserve the exact permutation weight, but lose to the existing dyadic hybrid at every matched scale. The best finite inverse/trimmed-elimination hybrids improve the charged baseline.

| accesses | previous best dyadic | new best dyadic | previous best parsimonious | new best parsimonious | full cycle-list (odd-even) |
|---:|---:|---:|---:|---:|---:|
| 16 | 59957 | 59051 | 60538 | 59051 | 62121 |
| 64 | 364397 | 358959 | 382516 | 363059 | 406321 |
| 256 | 2075233 | 2053481 | 2292636 | 2214808 | 2654897 |
| 1024 | 11382949 | 11295941 | 13291436 | 12980124 | 17547153 |
| 4096 | 60828182 | 60480150 | 74984732 | 73739484 | 115571185 |
| 16384 | 317883472 | 316491344 | 412755724 | 407774732 | 746545745 |

At 16,384 accesses:
- Previous best dyadic 317883472; new best 316491344, bottom cutoff 32. Saves 1392128 gates (0.438%). Ratio against matched bitonic 889880332 is 2.81171x. The normalization exponent is 146945, down from 178177. The replaced direct subtrees have absolute mass one; remaining upper signed weights still need the previous error and height accounting.
- Previous best parsimonious 412755724; new best 407774732, bottom cutoff 64; saves 4980992 gates (1.207%). No dyadic factor or witness cancellation.
- Full sorted-list odd-even 746545745 gates (unscaled parsimonious). Fully charged deterministic batched odd-even 7379260188 gates (no additional free witness words). These are worse than the best previous dyadic and parsimonious alternatives despite their better asymptotic checking exponents. The sorted-list full model is smaller than the matched bitonic count. The best new sorted-list bottom hybrid is 318850128, also worse than the chosen inverse hybrid.

Larger cutoff controls at the largest matched scale preserve the negative outcomes:

| cutoff | dyadic composite | parsimonious composite |
|---:|---:|---:|
| 32 | 316491344 | 409267980 |
| 64 | 317540944 | 407774732 |
| 128 | 323074512 | 409457164 |
| 256 | 340000848 | 420959308 |

No whole-RAM compiler/proof generation or physical circuit at these large sizes was executed. No measured speedup or accelerator use. Gate counts are not interchangeable with proving time, Boolean non-XOR counts, garbled communication, or a new asymptotic lower bound.

## 6. Verification

The new batch local exact tests exhaust all 24x24 pairs of permutations at h=4. For the list methods the 24 rank permutations are exhaustively evaluated for zero orientations; all other rank assignments fail the distinct sorted rank pins by construction. Every orientation mask is then tested with the unique rank vector, and each single-bit rank alteration is rejected. Deterministic batch methods check every orientation mask with no extra free words. The n=8 physical controls use complete compiled graphs and exact tensor entries.

| check | result |
|---|---:|
| Batch local + whole literal/composition checks | 112 |
| Local rank permutation assignments tested | 27648 |
| Local orientation and rank-mutation controls | 46080 |
| Batch physical n=8 canonical / alternate-coloring tests | 2048 each |
| Batch physical n=8 rank mutations rejected | 1024 |
| Large fixed-schedule word-level cases through h=8192 | 144 |
| Large word-level negative controls | 432 |
| Forward comparison executions in scale audit | 215087616 |
| Masked/inverse literal whole/hybrid cost checks | 440 |
| Masked/inverse exhaustive n=4 source assignments | 3072 |
| Masked/inverse n=8 canonical / alternate / switch mutations | 5120 each |
| Independent word-level canonical switch enumeration, n=8 | 1048576 |
| Raw/pruned physical agreement controls through n=64 | 768 |
| Larger cutoff negative models | 4 |

The 8-wire exhaustive switch enumeration uses the independent graph-component predicate and checks exactly one accepted configuration per permutation; it is not exhaustive physical tensor contraction at n=8. The four-wire physical tests are exhaustive. All deterministic generators, controls, and source words are explicit. The rank-certificate and inverse-pruning proofs supply the general soundness/uniqueness arguments beyond finite tests. Independent Node CLI retrieval of GitHub remains blocked (git ls-remote reports "Could not resolve host: github.com"); the available local Node version is 22.16.0, Lean was not found on PATH. All new receipts were generated in V8 using the pinned repository builder.

## 7. Replay and next gate

The previous cross-level bundle and checksums are preserved. This study uses a separate incremental bundle linked to its exact parent rather than duplicating the expanding archive. Replay requires both bundles. With their payload files extracted into the same directory after SHA-256 verification:

```sh
node batch_cycle_checker.js > replay-batch.json
diff -u BATCH_CYCLE_RECEIPT.json replay-batch.json
node batch_cycle_scale.js > replay-scale.json
diff -u BATCH_CYCLE_SCALE_RECEIPT.json replay-scale.json
node masked_inverse_normalizer.js > replay-inverse.json
diff -u MASKED_INVERSE_RECEIPT.json replay-inverse.json
node masked_inverse_audit.js > replay-audit.json
diff -u MASKED_INVERSE_SCALE_RECEIPT.json replay-audit.json
```

The next substantive target is a circuit that verifies the canonical cycle list or computes cycle minima with O(h log h) bit gates per node, instead of sorting w-bit records through O(h log h) or O(h log^2 h) comparator networks. A deterministic linear-time word-RAM cycle walk does not meet that goal by itself: variable-address accesses must be compiled and charged. Keep the current inverse cutoff for finite use, and preserve the unscaled and dyadic interfaces separately. The unrestricted quadratic-log total bit-gate target remains unresolved.
