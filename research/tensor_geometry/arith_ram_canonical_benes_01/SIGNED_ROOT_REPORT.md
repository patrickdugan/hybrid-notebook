# Rank-free signed projection for recursive Beneš routing

**Outcome:** exact signed counting survives a reduction from two transported index fields to one index field and one selection bit. The unrestricted cubic-log metadata term remains. A bounded-root promise gives quadratic-log overhead and has a quantifiable coverage failure. The prior root/rank scheme remains the parsimonious (one physical witness) solution.

Parent source and measurements: [ARITH-RAM-DIAGONAL-01 G7](https://github.com/patrickdugan/hybrid-notebook/blob/27e3ac6ee3b37507c572bd306ea588130e063bc5/research/tensor_geometry/arith_ram_diagonal_01/REPORT.md). Prior proof/compilation: commit a07325d670e413de0427555524bb49f52dce0a11 includes the previous campaign at 0d09e89bf6a16d429ba06614af3adf8ac9b1c1cc and the new executable projection. We use the same explicit trivalent Boolean basis and XOR/MUX variants.

## 1. Exact signed projection theorem

At a recursive node with 2h wires, fix a permutation and any valid switch routing. Write P,Q for the permutations of its top and bottom h-wire subnetworks (both map input pairs to output pairs). T = Q^{-1}P is a permutation of the h input pairs. Its cycles are precisely the alternating components of the degree-two input/output bipartite multigraph. In each component, there are two possible first-layer colorings. The usual canonical coloring puts the even input at the minimum pair into the top subnetwork.

At every input pair p guess a root index r in [0,h) and a mask bit z. Copy (r,z) to both outgoing packets. Use the actual child switches to route these fields. At an output pair require equality of both fields from the two child packets. This enforces that r,z are constant on each T-cycle. Require r <= p everywhere, and if r=p force the first switch straight and z=0. All other constraints are the usual permutation and (for sorting) strict ordering checks.

Let S={p:z_p=1}, and let P|S,Q|S be the induced bijections between the same ordered input and output subsets. Multiply the contraction by

    (-1)^|S| sgn(P|S) sgn(Q|S) = (-1)^c(S),

where c(S) counts cycles of T contained in S. The identity holds because S is T-invariant, P(S)=Q(S), and the sign of a length-L cycle is (-1)^(L-1). The empty restriction has sign +1.

Now fix a component with minimum pair m. Admissible r<m have two mask choices z=0,1 with weights +1,-1, so their sum is zero. The choice r=m has z=0 only, and survives precisely if the even input at m is top. Values r>m violate r<=p at m. Thus the signed sum of root/mask assignments at a fixed routing is 1 exactly for its canonical coloring and 0 otherwise. The result factors across components and across recursive nodes conditional on all switch settings; routing ancestor labels has no effect on child validity. By induction down to two-wire switches, the signed contraction for each distinct-key permutation is exactly 1.

This is a signed projection, **not** an injective witness map. The rejected-in-sum root choices have genuine nonzero physical assignments with opposite signs. A verifier that accepts one witness cannot replace the earlier parsimonious proof by this cancellation argument. For a signed RAM contraction, multiplication by this exact factor preserves the original signed value entrywise, provided all metadata and its signs are summed and no witness is pruned. For the paper's size, description, or absolute-weight budgets the construction must be charged explicitly: per component with minimum m the number of nonzero root/mask assignments is at most 2m+1; total absolute mass is bounded by 2^(number of free switch and label bits), which is 2^O(n log^2 n) for unrestricted roots. No claim that all external paper lemmas still fit unchanged.

## 2. Restricted-permutation sign without a global sort

For each ancestor mask carry its one selection bit through the existing child switches. A switch changes the sign of the induced selected order exactly when both packets are selected and the switch crosses. Grouping interleaved top/bottom packets into separate branches changes sign by the parity of pairs (i,j) with i<j, bottom i selected, top j selected. A prefix XOR of selected bottom flags computes this with O(h) Boolean gates per mask per layer; the inverse grouping at output has the same parity. Add child restricted parities and switch/grouping parities modulo two. At each node combine the new mask's input population parity with its two child restricted parities and emit SIGN_BIT. All parity signals are deterministic and each COPY3 tree has unique extension.

No random hash, field challenge, division, or rational coefficient is used. Gates have at most three binary legs and entries in {-1,0,+1}. Fixed-width inputs, distinct timestamps, and uniquely tagged padding remain required. A tied strict sort is a rejection.

## 3. Transport and cost

Write n=2^k, and let l=log2(m) for a recursive node of size m. Root/mask metadata adds (l-1)+1=l bits per packet between the outer layers. The exact switched-bit overhead is

    M_signed = (n/2) sum_{l=2}^k (2l-3) l
             = n (k-1) (4k^2+k-6) / 12.

The original two-word metadata is n(k-1)k(4k-5)/6. The ratio tends to 1/2, but both are O(n log^3 n). Additional parity work over all ancestor masks costs O(n log^2 n); root comparisons and copies add O(n log^2 n). At n=16384 the signed metadata is 14,057,472 switched-bit units. The earlier canonical metadata was 25,346,048.

For a constant cap b on root bits, a node has w=min(b,l-1) root bits plus one mask. Its signed sum is 1 iff every cycle in the canonical recursion intersects the first 2^b input pairs (using all pairs when fewer), and zero otherwise. Therefore M_cap=O((b+1)n log^2 n); all extra parity/check work is O(n log^2 n) for fixed b. This is a rigorous promise-class reduction only. The data-routing cost is O(n W log n), W=record width. A deterministic comparator network with O(n log n) comparators (AKS and subsequent sorting work) already gives an unrestricted O(n W log n) bit-gate asymptotic alternative; that known result does not give a small practical parsimonious Beneš certificate. See Lin and Shi, https://arxiv.org/abs/2102.11489, and Asharov, Lin, Shi, https://arxiv.org/abs/2010.09884.

## 4. Literal and calibrated evidence

All 48 literal graph/compositional cost comparisons passed through n=16; 12 exact class-count checks. For each swap gadget the exhaustive n=4 full root contraction evaluates 24,576 free assignments: 40 positive, 16 negative, net 24, with value exactly one for each of 24 permutations. The b=0 gate leaves 16 permutations, with 32 positive and 16 negative contributions. Independent restricted parity oracle checked 201984 cases at n=4 and n=8. At n=8, 256 physical honest graphs and 256 paired wrong-root cancellation controls passed (the same compiled graph reused for each input). All 40,320 n=8 permutations were used for word-level coverage and five mask checks per permutation; not exhaustive physical n=8 certificates.

The matched cost ledger uses the common memory/input term from G7. Both bitonic and Beneš arms use identical XOR-based swaps and strict order checks. Exact count composition was validated by literal small circuits; large numbers are modeled circuit sizes, not measured large builds or proving timings.

| accesses | prior parsimonious Beneš | signed Beneš | bitonic | bitonic/signed |
|---:|---:|---:|---:|---:|
| 16 | 61588 | 61114 | 87020 | 1.424x |
| 64 | 386716 | 373002 | 670412 | 1.797x |
| 256 | 2309436 | 2134730 | 4527676 | 2.121x |
| 1024 | 13358636 | 11758650 | 27922220 | 2.375x |
| 4096 | 75253532 | 63037226 | 161435420 | 2.561x |
| 16384 | 413830924 | 330755866 | 889880332 | 2.690x |

At 16,384 accesses the full signed arm is 330755866 gates, 20.07% fewer than root/rank and 62.83% fewer than bitonic under this model. The b=1 conditional model is 230874885 gates; it must not be used for uncovered permutations.

## 5. Why a constant landmark set fails in general

For a uniform permutation on 2h wires, its output pairs induce a uniform perfect matching of the 2h input stubs. Together with the fixed input-pair matching, its alternating components are the cycles of the bipartite pair graph. Mark the first B input pairs. The exact number of matchings with every component intersecting a marked pair is

    (2B-1)!! * product_{j=B}^{h-1} (2j).

Proof: for an unmarked last input pair, its two stubs cannot be matched together (an unmarked isolated component). Delete the pair and contract its two matching edges into one. Conversely insert the two stubs into any of the j existing matching edges, in either orientation (2j choices). This bijection preserves the coverage condition. Start with any matching of the marked stubs. Dividing by (2h-1)!! gives

    Pr(top-level covered) = product_{j=B}^{h-1} 2j/(2j+1)
                          = Theta_B(h^(-1/2)) for fixed B.

Recursive coverage is no larger than this top-level probability. The coverage script enumerates 146599 matchings for h<=7 and checks every B. At n=8 the full recursive coverage counts for b=0,1,2 are 8192, 27648, 40320 out of 40,320. The identity gives a direct counterexample to simply inheriting component roots across recursion: child pair 0 joins parent pairs with roots 0 and 1. Their component labels cannot simply be reused.

The G7 loop's (address,timestamp) sorting permutations were reconstructed from its pinned six instructions and the G1 read/write/fetch order. This is an address-only diagnostic, not replay of the full G1 RAM. Required cap for each observed permutation is reported below. Choosing the cap after seeing a witness is not a uniform compiler guarantee.

| accesses | top-level maximum minimum root | needed uniform root bits | unrestricted root bits |
|---:|---:|---:|---:|
| 16 | 7 | 3 | 3 |
| 64 | 15 | 4 | 5 |
| 256 | 18 | 5 | 7 |
| 1024 | 18 | 8 | 9 |
| 4096 | 4 | 9 | 11 |
| 16384 | 1 | 12 | 13 |

## 6. Replay and open obligations

```sh
node signed_root_projection.js > signed-replay.json
diff -u SIGNED_ROOT_RECEIPT.json signed-replay.json
node root_coverage.js > coverage-replay.json
diff -u ROOT_COVERAGE_RECEIPT.json coverage-replay.json
```

Receipts generated using V8. The previous word-level and trivalent receipts are immutable. No Lean certification, actual garbled-circuit timing, full signed RAM integration, or claim of an unrestricted quadratic-log Beneš certificate. Future work: eliminate index transport without assuming root coverage; if a candidate uses cancellation, audit absolute mass and all consumer interfaces. Keep original root/rank construction when literal unique witnesses are required.
