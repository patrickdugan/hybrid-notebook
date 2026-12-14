# TGB-MT12: Matched gate pricing and a finite-time separation

**Result.** The MT10 non-diagonal witness preserves exact ideal acceptance 11/32 with the original residence widths (3,2,2,3). Improved circuit compilation saves 17.5% of its core gates and 13.81% of its endpoint qubit-time. The exact coordinate optimum 1/3 has a much cheaper direct product implementation. Nevertheless, at equal target 1/3 a mixture using the quantum witness strictly beats every coordinate-support protocol under the original hard residence caps when each of the four idle intervals lasts at least 51,105 logical ticks. Relaxing the last cap by one wire changes the comparison: a feasible coordinate mixture beats the unmixed quantum witness at 11/32 for every nonnegative idle duration.

## 1. Model and exact coordinate frontier

Keep MT10/11's independent private Bell references, deferred all-pass test, identity port targets, no feedback or postselection, and complete counting of device quantum storage. Six ports A,B,C,G,I,J have dimensions (3,2,2,2,2,3) and intervals [0,1],[0,2],[0,3],[1,4],[2,4],[3,4]. The total label dimension is 144. All attempts count, and classical records and pre-sampled random choices are free.

Use MT11's all-to-all arbitrary-angle logical clock: every RY, RZ, CX, single-wire measurement and single-wire reset takes one serial tick. Free zeros, release, wire relabeling and global phase. A qutrit occupies two padded binary wires. All pending inputs of an endpoint group arrive at its start and are charged during processing. Outputs are released after correction. Memory, dummy legs and scratch are charged. The four residence intervals between endpoint windows each last L nonnegative integer ticks; each protocol executes its own priced endpoint windows. This is an event-window comparison with variable total elapsed duration, not a fixed absolute-deadline experiment. The original caps apply during residence; an overall device peak of eight suffices for every exhibited protocol. No cap of two or three wires is imposed throughout endpoint processing.

The exact coordinate scan uses all 400 width profiles in {0,...,4} x {0,...,3} x {0,...,3} x {0,...,4}, with active label dimensions 12,8,8,12. For any clipped outer cap, enumerate each length-four integer outer count array with entries 0..3 summing to that cap. Each middle relation can be filled to its clipped cap; adding tuples cannot reduce the natural join. Enumerate all such subsets of the eight local triples. For the left side sum BC weights over selected BCG tuples to a marginal on CG. For the right side sum GI weights over selected CGI tuples. The maximum integer dot product counts exactly the largest possible global matched-label support (MT10's natural-join argument). The verifier independently lists all 144 labels to check the maximizing support's cardinality and its four projected caps on every profile. Branchwise Cauchy-Schwarz bounds arbitrary coordinate amplitudes by their support size divided by 144, and MT04's causal support construction gives equality.

For deterministic residence budget k=0,...,14 the maximum coordinate numerator is

    1, 2, 4, 6, 9, 12, 18, 24, 36, 36, 48, 72, 72, 96, 144.

Thus even when reallocating ten width units arbitrarily, a fixed per-branch residence budget 10L (for L>0) yields maximum coordinate acceptance 1/3. Reaching 11/32 needs at least eleven width units on a deterministic coordinate profile. Expected-cost mixtures are a distinct optimization.

For each of these hard profile boxes the exact expected-coordinate residence frontier is the chord between (1/144,0) and (Mmax/144,kmax L):

| Hard width caps | Profiles | Mmax | kmax |
|---|---:|---:|---:|
| (3,2,2,3) | 144 | 48 | 10 |
| (3,2,2,4) | 180 | 72 | 11 |
| (4,3,3,4) | 400 | 144 | 14 |

Both Python and independent JS enumerate the profiles and verify (Mmax-1) k >= kmax (M-1) for every profile. Branchwise application and averaging prove the expected-cost lower bound; pre-sampling the maximum profile and complete dephasing gives the matching ideal residence cost. In the original box the sole profile achieving numerator 48 is (3,2,2,3). Every coordinate-support protocol meeting target >=1/3 with those hard residence caps therefore needs expected residence volume >=10L, even allowing arbitrary adaptive allocations and free endpoint operations.

## 2. Matched compiler and direct coordinate implementation

The parent MT11 builds exact canonical event isometries, pads them to binary registers, and uses symbolic real Givens elimination followed by Gray-path elementary rotations. The same Weyl Bell measurement/correction mechanism implements each input and output event. For each event the new compiler tries the parent route and three sparse-pivot alternatives, selecting pivots by Hamming distance, input-row proximity or magnitude. After exact sparse elimination, complete the pivot map to a permutation. Try the parent permutation compiler, an affine binary completion by GF(2) elimination, and weighted shortest paths in the reversible-permutation graph for up to three wires. Graph generators are X, CX and CCX, priced after decomposing them to the declared primitives; the three-bit graph contains 40,320 states. Select the cheapest realized gate list. Each candidate undergoes matrix replay on the intended input subspace. This is a finite compiler optimization, not proof of globally shortest quantum circuits.

Compile both the parent 91-amplitude quantum tensor and the 48-label uniform product support with local ranks (3,2,1,2,2,2) using exactly the same machinery.

| Protocol | Acceptance | Core ticks | Mean endpoint volume | Peak wires |
|---|---:|---:|---:|---:|
| Parent quantum route | 11/32 | 2720 | 56765/3 | 8 |
| Optimized quantum route | 11/32 | 2244 | 48926/3 | 8 |
| Parent coordinate route | 1/3 | 1344 | 25269/2 | 8 |
| Optimized coordinate route | 1/3 | 736 | 17329/2 | 8 |

Each has residence volume 10L and all four original widths. The improved quantum circuit has mean endpoint duration 8422/3 ticks, giving total volume 48926/3+10L. The corresponding coordinate duration is 3898/3 ticks. Symbolic normalization, core contraction and Givens reconstruction are exact. All 20,736 complete teleport outcome histories have uniform probability by the parent exact paired-unitary orbit identity, preserving the respective Bell acceptance. Each optimized tensor is independently replayed for sixteen full histories with dense elementary matrices. The 278 and 222 symbolic inner-product checks pass; maximum core replay error is below 1.6e-14 and maximum dense conditional acceptance error below 4e-16. Floating gate-angle replay is numerical, not a hardware error certificate.

A much cheaper coordinate reference bypasses the universal tensor compiler. Preserve A,B,G,I, measure C in its basis on arrival and restore the recorded bit on delivery. For J use the uniform rank-two qutrit filter: K_z=1/sqrt(2) times the coordinate projector omitting z, with z=0,1,2. Store a single code bit and the classical outcome. The exact acceptance is (1/2)(2/3)=1/3.

Implement J by preparing a coin in |+>, mapping the qutrit bits and coin reversibly to the outcome label z and a code bit, measuring/resetting the two outcome wires and decoding with the known z at the deadline. For each input x the two coin choices map to the two z!=x exactly once, with distinct code bits for each outcome's two surviving labels. This gives completeness and preserves the desired uniform-filter amplitudes. Enumerate all 64 choices of coin and code order, use the small reversible-permutation solver, and price the encoder at five live wires and decoder at two. The selected padded permutation from input index 2x+coin to output index 2z+code is (3,4,5,1,2,0,7,6). Encoder cost 36 gates including coin preparation; decoders cost 3,4,0. The actual permutation and Kraus matrices are replayed, with maximum target/completeness error 1.11e-15. Logical permutation/filter identities give exact ideal feasibility. The compiled instrument is optimized only within this search, not claimed globally minimal.

The direct comparator's mean endpoint volume is 1291/6, mean duration 269/6, worst endpoint volume 221 and peak five wires. Its residence widths are (3,2,2,3). The quantum endpoint overhead is about 75.8 times larger.

Three other directly implemented policies, with exact expected endpoint ledgers:

| Policy | Acceptance | Widths | Endpoint volume | Mean endpoint ticks | Peak |
|---|---:|---|---:|---:|---:|
| Dephase every port | 1/144 | (0,0,0,0) | 245/6 | 58/3 | 4 |
| Preserve every port except C | 1/2 | (3,2,2,4) | 21/2 | 5/2 | 5 |
| Preserve every port | 1 | (4,3,3,4) | 0 | 0 | 5 |

Measure/reset all padded input wires of a dephased port and prepare its recorded basis label at delivery with RY(pi) on each one bit; expectations use independent uniform valid Bell-input labels. Identity forwarding and free wire relabeling require no endpoint gates. These claims concern the declared identity target.

## 3. Equal-target finite-time separation

Pre-sample the optimized quantum witness with probability 94/97 and otherwise completely dephase. The acceptance is exactly (94/97)(11/32)+(3/97)(1/144)=1/3. All histories obey the original residence caps and overall peak <=8. Its expected serial volume is

    V_Q(L) = (940/97)L + 9198823/582.

The direct coordinate comparator costs 10L+1291/6. The constructed mixture is cheaper than that comparator at integer L>=50409. Section 1's stronger lower bound says that every coordinate-support protocol attaining >=1/3 at the original hard caps costs at least 10L even if endpoints are free. Thus

    V_Q(L) < 10L whenever L > 9198823/180.

For integer L>=51105, the compiled quantum mixture strictly improves expected serial qubit-time over the entire coordinate-support class under the hard residence caps and the declared gate clock, assuming ideal exact logical rotations. It pays for the nonzero endpoint overhead of the dephase branch as well. Its residence slope saves 30/97 width units, or about 3.093% of 10L. This is a sufficient threshold for the specific circuit, not a necessary threshold or an optimal finite-time quantum frontier. At target 11/32 the original hard caps already exclude every coordinate protocol regardless of endpoint cost.

## 4. Relaxed caps change the comparison

Increasing the final cap from three to four wires admits the 1/2 product policy. Mix it with complete dephasing, using the high-acceptance policy with probability 97/142. This gives exactly 11/32 and

    V_C,relaxed(L) = (1067/142)L + 1428/71.

The slope is the exact ideal expected-coordinate residence optimum in the relaxed box; the intercept is an achievable endpoint cost, not an optimum. Both are smaller than those of the unmixed quantum witness. Thus this coordinate mixture dominates that witness at the same acceptance for every L>=0. It may use four residence wires on the final interval, forbidden by the original cap. A second feasible mixture stays closer to the old profile: 15/16 of attempts use the direct 1/3 protocol, 1/16 use the 1/2 protocol; its slope is 161/16 and endpoint cost 1619/8, but it does not minimize ideal expected residence volume in the relaxed box.

With full widths allowed, use full transmission with probability 97/286 and complete dephasing otherwise. The target is still 11/32 and

    V_C,free(L) = (679/143)L + 15435/572.

This slope is again the exact coordinate ideal residence optimum for that box. The comparisons are against the particular exhibited quantum witnesses, not all possible non-diagonal protocols at relaxed caps.

## 5. Reproduce

Parent MT11: 29c50e0b0449aa38526c08828453bd0729513e1c. Its source archive SHA-256 is 8787ccb1f78af4c953c79e7ddc84975d6f0d43b2dbbaab109dfbc13eb7aa4ab0. This directory's source archive contains study.py and receipt.json, SHA-256 706d6c596677453dde291e82a669a615711dc5aaba767678a6b970774846ad62.

    mkdir replay
    tar -xzf ../tg_multitime_gate_realization/mt11_source_repro.tar.gz -C replay
    tar -xzf mt12_source_repro.tar.gz -C replay
    cd replay
    OPENBLAS_NUM_THREADS=1 python study.py --outdir results > replay.json
    cmp receipt.json replay.json

The new study regenerates both circuits from the parent tensor functions. Python 3.13.5, NumPy 2.3.5 and SymPy 1.14.0 used locally. Fresh execution from the extracted full bundle reproduced the receipt and all four generated JSONs byte for byte. The manifest records their hashes. Generated quantum_circuits.json, coordinate_circuits.json, coordinate_profiles.json and product_circuits.json contain gates, profile certificates and detailed results. Floating-angle replay can vary in its final digits across BLAS implementations.

The independent exact JS checker verifies all 400 profile supports, the hull inequalities and rational crossover arithmetic, using imported endpoint costs from the separately replayed Python compiler receipt:

    node coordinate_check.js > coordinate_replay.json
    cmp coordinate_receipt.json coordinate_replay.json

Exact enumeration, cost calculations and mixture comparisons are integer/rational. Numerical elementary matrix replay supplements the exact core proofs; the JS checker does not simulate the circuits. No GPU or QPU was used. Parent CI passed on both push and PR. No Lean proof, fault-tolerant synthesis, hardware noise budget, or original ECDLP arithmetic replay is provided.

The exact unrestricted four-cut optimum is still in [11/32,7/18]. General three-cut optimality, cheaper direct non-diagonal instruments, absolute-deadline compilation, gate-cost-optimal synthesis and reversible arithmetic workspace remain open. This result applies only to the specified observable, hard residence caps and ideal logical event-window clock. No priority or computational complexity claim is made.
