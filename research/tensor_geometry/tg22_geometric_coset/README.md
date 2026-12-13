# TGB-22: geometric signed-Pauli coset decoder

Parent: [TGB-21, 0da2a0d](https://github.com/patrickdugan/hybrid-notebook/tree/0da2a0d0d51450c0b15bfce9cf0429928340416c/research/tensor_geometry/tg21_symplectic_herald). The parent archive manifest and seven-test replay passed. This standalone standard-library study extends fixed-site representative optimization to arbitrary independent commuting signed Pauli generators and a signed Hermitian target. It preserves the TGB-20 two-map contract and gadget ledger. No changes to earlier compilers.

## Phase-aware bounded-width theorem

Write a Pauli as i^r X^x Z^z, with r modulo four. For a signed word with phase h in {0,2}, r=h+#Y. Let P have coordinates (r0,x0,z0) and the ordered stabilizer generators have (rj,xj,zj). For binary coefficients a_j, the product P S(a) has labels x=x0+sum a_j xj, z=z0+sum a_j zj over GF(2), and exponent

    r = r0 + sum_j a_j (rj + 2 z0 dot xj)
           + 2 sum_{i<j} a_i a_j (zi dot xj) mod 4.

The signed-word phase is h=r-#Y(x,z) mod 4. This follows by repeated multiplication using Z^z X^u=(-1)^(z dot u) X^u Z^z. Reject outside-site nonzero labels and odd h. The surviving words are exactly the local Hermitian representatives of the target on the reachable stabilizer code by TGB-21. Recover the original signed product as a witness; neither sign nor imaginary phase can be discarded.

Each wire factor sees precisely the coefficients of generators acting on that wire. It emits the local basis cost, a nonempty-support bit and minus its Y indicator modulo four. Unary and binary factors emit the phase polynomial terms. The primal graph joins coefficients occurring in the same factor. For a given variable elimination order of induced width w, bucket elimination retains at most 8 phase/support states per assignment on the remaining separator. Combine states by adding phases modulo four, OR-ing the support bit, and adding costs; minimize over eliminated binary values and retain a witness. Inductively each message equals the exact minimum over its eliminated coefficients given the remaining assignment and aggregate phase/support state. Joining independent buckets is valid since eliminated variable sets are disjoint. Final minimization over even phases gives the global fixed-site optimum. For fixed order, with polynomially many factors, this takes poly(n,k)*2^(w+1) work and poly(n,k)*2^w table entries (witness masks cost k bits). The implementation builds a min-degree order and reports its induced width; it does not compute optimal treewidth. It includes polynomial preprocessing and an explicit width cap of 16.

## Physical objective

Let k be nonidentity support and B=#X+2#Y. For k>0 the TGB-20 work is 2B+2k-1+2neg and gadget duration is 2B+6k+1+2neg, where neg is the final sign bit. Local additive costs charge 2B+2k work and 2B+6k duration. The residual offsets depend only on phase and support emptiness. Notification distance, latency and live flag volume are charged as in TGB-20. Empty positive and negative identity are handled separately (positive is free; negative has its original gadget cost). The scalar objective permits arbitrary nonnegative integer prices on the five physical ledger components. At a fixed boundary/site the prefix, suffix and worst-input success probability are constant across equivalent representatives, so the local minimum also minimizes expected charged delivery cost under independent restart. Scanning all boundaries/sites gives the scalar itinerary optimum when every query is below the cap. This does not enumerate all Pareto-optimal vectors. Unsupported above-cap queries raise INDUCED_WIDTH_CAP; no optimality claim is made there. The TGB-21 polynomial feasibility solver remains preferable for pure feasibility at large width.

## Results

The path graph stabilizer code has generators X_i Z_(i-1) Z_(i+1) with alternating chosen negative signs (every third generator); omit the center generator. Plant a target from the signed coset of positive Z on the omitted wire. Every nonempty selection of the generators has a nonzero X label (one unique X per generator), so the coset excludes identity. Positive single Z is the cheapest nonidentity gadget under the default prices. The DP finds that word, independently certifying the optimum by this lower bound.

| Wires | Generators | Width | Eliminated assignments | Input support | Optimum support | Input gadget score | Optimal gadget score |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
|32|31|2|230|22|1|7295|239|
|128|127|2|998|86|1|111071|911|
|256|255|2|2022|171|1|438695|1807|

In these fixtures the largest individual outgoing table contains nine retained entries. These are elimination assignments and per-message entries, not all preprocessing operations or total live RAM. All data wires are at one site, the score prices work+volume+latency+classical distance, and the tables report gadget score rather than full expected delivery cost.

A second 256-wire fixture omits 85 generators at positions 1,4,...,253. Its target is in the coset of Z on every omitted wire. Each disjoint triple centered at an omitted wire must contain a nonidentity: either its Z survives or a selected adjacent generator supplies X/Y support to cancel it. Thus support >=85; the all-positive Z word attains the gadget lower bound. Input support 199 falls to 85 and score 395239 to 131503 (66.73%); width 1, 682 elimination assignments, peak four entries per outgoing message.

**Basis obstruction.** In the 32-wire example, replace every generator except g0 by g0*g_j, retaining g0. This invertible basis change preserves the signed group, but all 31 generators now act on wire 0. The same factor representation contains a clique of size 31 and hence width >=30. The decoder rejects it at cap 16. The sparse basis attains width 2. Thus tractability is parameterized by the chosen factor representation, and minimizing over generator gauges is a distinct research problem. It is not a bound from physical network treewidth alone.

**Sign controls.** The earlier XZ/ZZ remote obstruction is rejected. The coset of -ZI with generator -ZZ contains +IZ, which has the same support and lower gadget cost. XI with generator XZ similarly contains the cheaper IZ despite equal weight. These examples explain why a Hamming-only decoder is insufficient.

## Verification and reproduction

Python 3.11+ standard library, assertions enabled. Six test methods pass: 800 seeded small fixed-site cases (400 signed graph-code instances, two sites with random prices) against exhaustive signed multiplication; phase/identity controls; cap rejection; exact analytic scale bounds; basis control; deterministic receipt. For all 105 fixed/random TGB-21 circuit fixtures the optional parent check compares each legal boundary/site scalar optimum and the overall expected-cost optimum against exhaustive TGB-20 enumeration. It also checks the actual selected gadget ledger. Parent seven-test replay passed. Synthetic CPU results only. Lean unavailable; conventional proof, not a formal verification. Applicable AGENTS.md paths returned 404 at the pinned parent. No GPU, QPU or hardware timing claims. Parent compiler unchanged.

    sha256sum -c SHA256SUMS
    python study.py -v

For the parent regression, extract tgb21_cpu_repro.tar.gz from the parent directory at the pinned commit, run its manifest check and python study.py -v there, then run from this study's directory:

    python study.py --parent-check /path/to/extracted/tgb21

Regenerate receipt intentionally with python study.py --write. The bundle contains this report, source, receipt and manifest. A useful TGB-23 goal is to search equivalent stabilizer generator bases for provably small factor width, distinguish representation width from intrinsic code width, and add a Pareto semiring or bounded-gap search when width remains large.
