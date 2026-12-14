# Cross-level normalization: joint population obstruction and shared source tags

## Results

A one-bit signed component alphabet at the root cannot be rescued by an arbitrary joint linear functional of the independent per-node color populations. A three-permutation identity proves this for eight wires and lifts to every larger power-of-two network, even with arbitrarily wide descendant alphabets. This result applies only to the stated population model.

A different construction does escape the independent-node state-transport restriction. A single deterministic source tag assembled from actual switch controls supplies every ancestor with the relative child permutation. Ordered cycle elimination canonically orients the cycles. The full network is parsimonious, uses no additional free certificate bits, and transports O(n log^2 n) auxiliary switched-bit units. The direct successor and elimination circuitry costs O(n^2 log n) gates, so this is not a quadratic-log bound on total circuit size. Small bottom subtrees give a fully charged, modest improvement over the previous practical compiler.

Parent hook-state result: https://github.com/patrickdugan/hybrid-notebook/blob/e12f866d68ff173c4bf0dcec78cc9d5e251841a9/research/tensor_geometry/arith_ram_canonical_benes_01/HOOK_STATE_REPORT.md

New source and receipts pinned at 174c6d24d6a898d059b636625942e79f14edc53f. Prior source and receipts remain unchanged. Original proofs below, supported by exact finite tests.

## 1. Joint population functional: explicit obstruction

At each nonbase node v, a component of length l contributes x_v^l-y_v^l for a 1|1 alphabet. More generally, a fixed signed alphabet at v contributes the difference of its positive and negative power sums. Component colors are independent across nodes before applying the global functional, labels are constant on the actual alternating cycles, and the weight of a color is determined by its population at that node. For a demanded permutation pi, sum the products of these factors over all valid full switch routings. This gives a multivariate polynomial G_pi. Any permutation-independent joint rational-linear functional of the node populations must send every G_pi to 1. The functional may couple all nodes, with no product or independence assumption on its weights. It may not read positions or switch masks, compute the demanded permutation, or alter the within-cycle label transport.

Consider the following three source-to-destination permutations at n=8:

| pi | root cycle type | number of root colorings |
|---|---|---:|
| 0,1,4,5,2,3,6,7 | 1,1,1,1 | 16 |
| 0,1,4,6,2,5,3,7 | 1,3 | 4 |
| 0,2,4,6,1,3,5,7 | 2,2 | 4 |

For every root coloring of each of these demands, both child permutations have the same cycle type (2) on their two input pairs. The four-wire child polynomials are thus identical for each child position, even if the children use arbitrary different signed alphabets. Setting the root positive variable to 1 and writing the negative variable as x, the three root factors (including the number of colorings) are

    R1 = 16(1-x)^4,
    R2 = 4(1-x)(1-x^3),
    R3 = 4(1-x^2)^2.

They satisfy R1 - 16 R2 + 12 R3 = 0. This identity also holds with both root variables retained by homogeneity. Multiplying by the common product of descendant polynomials proves

    G_pi1 - 16 G_pi2 + 12 G_pi3 = 0.

A normalizing linear functional would send the left side to 1-16+12=-3, a contradiction. This is an exact certificate with three demanded permutations, and does not depend on the size of the lookup implementing the joint population weights.

For all n=2^k >=8 extend each pi by identity on the remaining contiguous n-8 wires. At the root the extra pairs contribute independent singleton components and identity child blocks. At the next depth the first four wires of each child are one of the above four-wire demands with cycle type (2); the rest is identity. At depth two the first two wires in each affected subnetwork may be straight or crossed, but induce the same singleton component, and after its split the child permutation is identity. Thus each factor introduced by the padded block or by the formerly base two-wire subtree is independent of the original demand and of its color choices. The same relation holds, multiplied by a common polynomial. This argument allows an arbitrary fixed alphabet at every descendant node. It rules out a 1|1 root in this joint population model at every such size.

The exhaustive finite rank check uses 1|1 at every nonbase node, giving an independent exact audit:

| wires | distinct polynomial rows | columns | rank | rank with target appended |
|---:|---:|---:|---:|---:|
| 4 | 2 | 3 | 2 | 2 |
| 8 | 13 | 45 | 11 | 12 |

At n=8 all 40,320 permutations were checked. The n=16 lift was checked over all 18225 coefficients of the three extended polynomials. The universal lift is the block-factorization argument, not enumeration of all n=16 permutations. This does not rule out a root alphabet of greater width or other forms of cross-level coupling.

## 2. A shared deterministic source tag

The key structural fact is that, at input depth d of recursive Beneš, the local input slot containing an original wire i is floor(i/2^d), regardless of the switch choices on its path. Splitting a pair into the two children discards the low bit of the slot index. In particular, in a fixed branch, each slot has one packet from its corresponding original block of size 2^d.

Let n=2^k. At a nonbase node at depth d, the local input pair index of that packet is

    p = floor(i/2^(d+1)).

Carry a single original source-pair index tag t=floor(i/2), width k-1. At each node, inspect the high bits t>>d at the two child outputs immediately before the last switches. The top array T and bottom array U are each permutations of the local pair indices: each pair sends exactly one packet to each child and descendant switches only permute. Consequently the cycle successor is the permutation

    next[T[q]] = U[q].

The tag can be attached after the root input layer, shared through every depth, and discarded before the root output layer. It is generated deterministically from the fixed source positions, so it does not add free witnesses. The same tag supplies all ancestor nodes rather than independently transporting their root or color certificates.

There is a cheaper implementation that assembles the tag incrementally. At input depth d>=1, the local slot index accounts for all high bits of the original pair index. Only its d-1 low bits need to be physically present. At the first switch, move the existing low bits with the payload. Append the control bit to the top packet and its complement to the bottom packet. This records the selected slot's low bit at position d-1. At the two-wire base, append the final high bit from the base control in the same manner. Every packet leaving a base switch now carries the complete original pair index. Move the complete tag through the output layers until the root check. The original source index low bit is never required for the local pair checks.

For k>=3, exactly n/2 switches at each nonroot input depth d=1,...,k-2 carry d-1 tag bits, the n/2 base switches carry k-2 bits, and the n/2 switches in each nonroot output depth carry k-1 bits. The auxiliary switched-bit units are therefore

    M_inc = (n/2) [sum_{d=1}^{k-2}(d-1) + (k-2) + (k-2)(k-1)]
          = 3n(k-2)(k-1)/4.

The constant-tag precursor uses n(k-1)(2k-3)/2 units. At n=4 the direct check below needs no tags, and at n=2 the switch alone suffices. Both full shared-tag constructions have O(n log^2 n) switched-bit overhead. This counts data movement only; it excludes the direct checking gates and includes no claim of O(n log^2 n) total verification. Tag generation and fanout cost additional O(n log n) gates, charged by the actual builder.

## 3. Canonical orientation by descending cycle elimination

Given the exact permutation next of the h input pairs, eliminate p=h-1,h-2,...,1 in descending order. Before removing p, check:

    first_switch[p] = 1 implies next[p] != p.

Then for every i<p, if next[i]=p, replace next[i] by next[p]. Pin first_switch[0]=0.

Invariant: next restricted to the remaining indices is the permutation obtained by deleting previously removed vertices from the original cycles, i.e. follow the original successor until the next remaining vertex. If next[p]=p, p is the last remaining vertex of its original cycle. Since larger vertices were eliminated first, this occurs precisely at the minimum index of that cycle. If next[p]!=p, its predecessor is some remaining i<p; redirecting that edge bypasses p and preserves the invariant. A singleton cycle has no other predecessor and causes no updates. This proves the invariant by induction and shows the checks enforce exactly the same canonical first-switch orientation as the earlier root/rank certificate.

For a fixed desired permutation at a node, its alternating pair graph has two colorings per cycle. The canonical first-switch orientation at each cycle minimum selects exactly one. The first and last outer switches and both child permutations are then determined. Inductively the entire network has exactly one accepted switch vector; the two-wire base has one setting for each permutation. Every auxiliary signal is a deterministic Boolean function of those switches and fixed source positions, and each COPY3 tree has unique extension. Hence for distinct keys, a strict sorted output requires one particular permutation and the exact signed sum of all physical witness assignments is 1. The direct graph uses only 0/1 tensor entries, is unscaled, and has no extra certificate choices beyond its switch bits. Distinct timestamps and deterministic unique padding tags are still needed when sorting RAM records; tied keys are explicitly rejected.

The implementation obtains next[i] using h equality matches T[q]=i and a one-hot selection of U[q]. Because the two arrays are permutations by construction, exactly one match exists; no additional witness or hash assumption is needed. All h successor words of width w=log2 h cost O(h^2 w) Boolean gates. Descending elimination makes h(h-1)/2 conditional rewrites with the same word width and costs O(h^2 w), including comparison and MUX. Across the full tree these costs sum to O(n^2 log n). Thus the full direct construction has O(n W log n + n^2 log n) total gates for record width W, including shared-tag routing. The earlier pointer-doubling comparison uses O(h^2 log^2 h) local gates. Its depth is smaller, but we did not measure evaluation latency.

For small h we also implemented an invariant-subset check. For every nonempty subset S of {1,...,h-1}, compute whether its membership agrees between T[q] and U[q] at all output pairs. Since T,U are permutations, the final comparison is redundant if the first h-1 agree. The subset is then a union of cycles. If invariant, force first_switch[min(S)]=0. Every cycle with minimum greater than zero appears as such a subset; conversely the minimum of any union is a component minimum. With first_switch[0]=0 this gives the same predicate. It is exponential in h, used only for h<=8, with memoized Boolean membership and simplified constant branches. For h=2, the two child base controls directly determine whether the child permutations agree: pin s_0=0 and require s_1=1 only if the controls differ. No tag is needed for that local check.

This construction escapes the previous hook-state lower bound by computing the child permutation from shared deterministic source information and applying a nonlocal order-sensitive check. It is neither a transported independent per-node state alphabet nor a global weighting of independent populations.

## 4. Charged compiler economics

For a hybrid, use the former dyadic or parsimonious root/rank construction in the upper levels and the direct graph at every subtree of a fixed bottom size m. The direct graph works on arbitrary payload bits, including the ancestor metadata, and has exact weight 1 for the required permutation. It can therefore replace a normalized subtree compositionally. If the upper construction is dyadic, remove the replaced subtree's denominator exponent from the global scale. The literal circuit uses the same trivalent builder as previous campaigns. The cost model composes the direct subtree count with the prior upper cost, taking account of the larger ancestor payload, strict order, and the inherited common G7 RAM term. Literal whole-graph equality was checked through n=32; the largest bottom cutoff tested in the model is 64. Methods and cutoffs are fixed by size, not by the demanded permutation.

Matched XOR composite gate estimates:

| accesses | prior dyadic | first shared-tag hybrid | incremental best dyadic | prior parsimonious | incremental best parsimonious |
|---:|---:|---:|---:|---:|---:|
| 16 | 60689 | 60377 | 59957 | 61588 | 60538 |
| 64 | 367325 | 366077 | 364397 | 386716 | 382516 |
| 256 | 2086945 | 2081953 | 2075233 | 2309436 | 2292636 |
| 1024 | 11429797 | 11409829 | 11382949 | 13358636 | 13291436 |
| 4096 | 61015574 | 60935702 | 60828182 | 75253532 | 74984732 |
| 16384 | 318633040 | 318313552 | 317883472 | 413830924 | 412755724 |

At n=16,384, the best tested dyadic hybrid uses bottom subtrees of size 8, method mask; 317883472 composite gates, saving 749568 (0.235%) relative to the previous dyadic compiler. The matched bitonic ratio is 2.7994x. The denominator exponent drops from 204801 to 178177. Since the direct subtree has a unique nonzero assignment for a fixed permutation, its absolute mass is exactly 1; replacing a normalized signed subtree with it eliminates that subtree's cancellation amplification. The remaining upper dyadic coefficient bounds still apply and must be charged. The unscaled parsimonious hybrid uses size 16 and eliminate; it saves 1075200 gates (0.260%).

The full direct graph's transport-only number at n=16,384 is 1916928 switched-bit units, versus 12673024 in the earlier dyadic model, a 84.874% reduction. This is NOT the full direct gate count, and the quadratic cycle computation is unbuilt at that scale. The charged cutoff sweep shows the problem explicitly: larger direct subtrees lose. Selected rows for the incremental dyadic hybrid at n=16,384:

| cutoff | method | composite gates | exponent |
|---:|---|---:|---:|
| 4 | mask | 318313552 | 192513 |
| 8 | mask | 317883472 | 178177 |
| 16 | eliminate | 318478416 | 162817 |
| 32 | eliminate | 321204304 | 146945 |
| 64 | eliminate | 330778960 | 130817 |

These are gate-count models, not measured runtime improvements or full RAM/garbled proof generation. The prior unscaled signed middle-layer architecture was not included in this hybrid sweep. The best finite comparison is still the dyadic hybrid, when a dyadic scalar is permitted; the direct/parsimonious hybrid is a separate unscaled option.

## 5. Exact verification and limitations

The word-level audit enumerates all 2^20 full switch configurations at n=8 independently of the canonical producer and counts exactly 40,320 accepted, with multiplicity one per permutation. This is the graph-component predicate, not exhaustive contraction of the 8-wire tensor. Physical tensor tests independently evaluate every four-wire input and all 64 switch assignments, for both XOR and MUX primitives. At n=8 each method checks 512 canonical routings, corresponding alternative colorings that realize the same demanded permutation with a flipped root component, and single-switch mutations. The direct graph must accept the first and reject the latter two. Mixed dyadic/direct n=8 graphs have 512 exact physical signed controls for q=1 and q=2 in each study. Larger literal graphs verify circuit size and physical incidence.

| check | constant shared tag | incremental tag |
|---|---:|---:|
| Literal/compositional gate checks | 176 | 264 |
| Four-wire source assignments | 3072 | 3072 |
| Eight-wire canonical physical assignments | 2048 | 3072 |
| Alternative colorings rejected | 2048 | 3072 |
| Single-switch mutations rejected | 2048 | 3072 |
| Hybrid signed controls | 512 | 512 |

Reproduce with Node.js 18+:

```sh
node joint_population_obstruction.js > joint-replay.json
diff -u JOINT_POPULATION_RECEIPT.json joint-replay.json
node shared_tag_normalizer.js > shared-replay.json
diff -u SHARED_TAG_RECEIPT.json shared-replay.json
node incremental_tag_normalizer.js > incremental-replay.json
diff -u INCREMENTAL_TAG_RECEIPT.json incremental-replay.json
```

All three new scripts were executed in V8 using the pinned builder. The independent local container has Node 22.16.0 and SymPy 1.14.0. It independently found the n=4 and n=8 joint ranks (11 vs augmented 12 at n=8) in a Python exploratory check, but cannot fetch the repository: git ls-remote exited 128 with "Could not resolve host: github.com". No separate Node CLI replay, Lean/Lake formalization, whole-RAM integration, or accelerator use is claimed. AGENTS.md was absent at the repository root and all ancestor paths inspected.

The next bottleneck is explicit: replace the quadratic successor/elimination circuit with a deterministic near-linear bit-gate cycle-minimum method, with all random-access verification and copying charged. A RAM implementation can traverse cycles in linear word operations once successors are available, but compiling its variable-address accesses is a separate cost and must not be counted as free. The joint population obstruction remains relevant to attempts that avoid computing any such connectivity information.
