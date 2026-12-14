# TGB-MT14: Arithmetic-specific instruments and rank-aware memory gauges

**Result.** Keep the exact MT10 non-diagonal witness, the ideal acceptance 11/32 and the hard residence widths (3,2,2,3). This specialization reduces the mean endpoint volume from 10454/3 to 7097/3 qubit-ticks, and the sufficient equal-target crossover against all coordinate-support protocols from 10,923 to 7,417 idle ticks per residence segment. The device peak remains six binary wires. The original 288 histories are retained. We also prove a four-outcome lower bound for RG in the fixed-core paired-unitary instrument class.

## 1. Model and source

The MT10 six-port schedule has dimensions (3,2,2,2,2,3), total dimension 144, independent private Bell references, deferred all-pass Bell tests, and every outcome counted. The device never accesses the private references or previously delivered outputs. No verifier feedback or postselection is used. MT11 gives an exact normalized 91-amplitude tensor with squared Bell overlap 11/32. MT13 gives its causal cyclic/Weyl implementation. We specialize that implementation without changing the tensor. Parent MT13 commit: b8af02e0f61d5b2a2ac3088684755ac88e5358f7.

The MT12/13 event-window clock charges one serial tick per RY, RZ, CX, single-wire measurement or reset. Fresh zeros, release, relabeling, classical records and global phase are free. A qutrit uses two binary wires with one invalid padded basis value. Pending fresh inputs are charged. The four positive-duration residence intervals each last L integer ticks. Endpoint windows have variable lengths, so this is not a common fixed absolute-deadline experiment. The ledger conservatively holds every allocated event wire through that event's gates and measurement/reset, even when an intermediate wire becomes zero earlier. All results assume ideal exact rotations; numerical gate replay is a diagnostic, not a hardware error certificate.

## 2. A qutrit subtraction circuit

Use the injective qutrit encoding x=0,1,2 in two bits. Conjugate the target register by the four-label affine permutation x -> x+1 mod 4, so that valid qutrit values are represented by the nonzero vectors in F_2^2. Opposite orders of the two elementary CNOT shears give inverse order-three permutations on these vectors. For the control label y with binary digits y0,y1 (only 00,01,10 valid), apply three controlled shears: the first controlled by y0, the middle controlled by y0 XOR y1, and the final controlled by y1. The middle control is computed by a CNOT into y1, then uncomputed. Choose the shear orientation giving x-y modulo three and undo the affine encoding. This gives three Toffolis, two control CNOTs, and the two affine target maps. Its compiled cost is 56 ticks. The verifier independently simulates all twelve pairs of valid y and padded target x, including x=3, verifies control restoration, and replays the elementary matrices. No claim is made about behavior on invalid control y=3 or global gate minimality.

RA now uses this subtraction after its original exact memory-preparation isometry. Its base endpoint ticks are 68, down from 95.

## 3. RJ memory gauge and subset compression

The old memory at RJ has three labels m=0,1,2. Inspect the exact canonical core: m=0 and m=2 each split uniformly into all three fresh qutrit labels y; m=1 splits uniformly into y=0,1 only. Keep m in two bits and temporarily prepare y in two more. Two multiplexed rotations prepare these amplitudes, costing eight primitive ticks. The nine radical preparation entries are checked against the exact core. The input x uses two further wires. Subtract y from x by Section 2's 56-tick arithmetic circuit. The (m,y) register occupies only eight valid four-bit basis labels, despite its padded sixteen-dimensional space.

Compress these eight labels into three coherent bits by a reversible permutation followed by release of the fourth, known-zero bit. The output ordering can be chosen freely as long as it is propagated to later cores. Consequently search the graph of eight-element subsets of the sixteen binary strings rather than the graph of all 16! full permutations. X, CX and CCX act by permutation on each subset; price each macro by its unsimplified decomposition cost in the logical gate model. Dijkstra finds a minimum-weight path in this declared subset graph to the prefix subset {0,...,7}. This is a shortest macro-path certificate for this generator set and subset objective, not a minimum arbitrary quantum circuit. It discovers all 12,870 subsets and settles 12,841 before the goal. The five-macro path has weighted cost 35, and its elementary list also costs 35. Every valid image is verified, and the full selected permutation is retained in the generated gates.

The resulting ordering of the eight old logical RJ memory labels is mapped to physical labels (0,4,3,1,5,6,2,7). RJ needs 103 base ticks, including its two measurement and two reset operations, compared with 256 in MT13. It temporarily allocates six wires instead of five; the priced volume is 618 rather than 1280. Only three wires are retained after the event.

Do not feed this gauge into a generic output compiler and stop there. An initial such attempt made the OG base cost 480 ticks and regressed total endpoint volume to 12710/3. Instead invert the compression permutation at OG, and extract the original physical labels directly. The old m=0,1,2 encodes (G,I)=(1,0),(0,0),(1,1), respectively, with the qutrit y still present. Thus after inverse compression, G is the complement of the low m bit, I is the high m bit, and J is y. One X and free wire relabeling suffice. The (I,J) memory after OG uses the noncontiguous six-label code {0,1,2,4,5,6}, with I in the high bit. The later OI and OJ cores are wire releases and relabelings before their ordinary outcome corrections; both have zero base gate ticks. The exact integer maps check eight OG, six OI and three OJ coordinate columns, and the elementary matrices check the complete output isometries in these padded gauges.

## 4. RG: a restricted lower bound and fused Weyl circuit

For the fixed incoming isometry V=sum_y |y> A_y on old memory H and fresh qubit, let K(|m>|x>)=A_x|m>. The Hermitian operator K^*K on H tensor C^2 has input-Pauli coefficients proportional to

    D=A_0^*A_0-A_1^*A_1,
    X=A_0^*A_1+A_1^*A_0,
    i(A_0^*A_1-A_1^*A_0).

The identity coefficient is I_H/2 by isometry. For a weighted paired-unitary instrument K_g=sqrt(2 p_g) K (I tensor U_g), with nonnegative p_g summing to one, completeness requires the averaged conjugation of K^*K to be I/2. If these three memory-side coefficients are linearly independent over C, applying dual linear functionals to them shows that the weighted conjugation sends each of the three traceless Pauli matrices to zero. The averaged qubit channel is therefore fully depolarizing. Its normalized Choi matrix is I_4/4 and has rank four, so a sum of fewer than four nonzero weighted unitary Choi projectors cannot realize it. Four standard Weyl unitaries suffice.

For the actual RG core, exact symbolic coefficient rank is three: the diagonal coefficient is nonzero, the symmetric off-diagonal coefficient has entries 1/3 in positions (0,1),(1,0), and the skew coefficient has entries -1/3,1/3 in those positions. They are independent. Thus RG needs at least four outcomes **within this paired-unitary realization of the fixed core**. This does not rule out other non-unitary instruments, a changed core, or a different optimal tensor.

We retain four Weyl outcomes and fuse the sparse preparation into their measurement circuit. With old label m in two bits, prepare one ancillary bit y by a rotation controlled on m: the exact core weights are (0,1) at m=0, (1/3,2 sqrt(2)/3) at m=1, and (1/sqrt(5),2/sqrt(5)) at m=2. Each supported (m,y) has a unique target memory label k, and the map (m,y)->(k,y) is injective on those five columns. Use the parent's weighted three-wire reversible permutation table to synthesize the partial map. Then compute u=x XOR y in the arriving input bit, apply H to y, and measure both u and phase z. The exact Kraus entries are A_(x XOR u) times (-1)^(z (x XOR u))/sqrt(2). Verify all 36 entries of the exact completeness relation and the actual elementary Kraus matrices, including invalid-output leakage. The matching output correction is the same Weyl correction as MT13. RG uses 18 base ticks instead of 66. It still uses a one-bit ancilla and a two-bit Weyl measurement; no elimination of the four-outcome requirement is asserted.

## 5. End-to-end checks and pricing

The code recomputes the exact canonical tensor, checks 278 isometry inner products, all 306 direct cyclic completeness entries, and the new exact arithmetic/support tests above. Every modified and inherited arrival matrix is compared with its intended Kraus columns and checked for leakage. All 288 full histories are then contracted independently from the compiled elementary matrices, including the changed RJ and output gauges. Max absolute conditional acceptance error is 4.9960e-16, max probability error 2.2118e-17, and max orbit amplitude error 3.8129e-17. The ideal branch identity remains the paired-unitary orbit of the normalized MT11 tensor, so its exact conditional acceptance is 11/32 and each history has probability 1/288. All histories count.

| Quantity | MT13 | MT14 |
|---|---:|---:|
| Exact ideal acceptance | 11/32 | 11/32 |
| Residence widths | 3,2,2,3 | 3,2,2,3 |
| Full histories | 288 | 288 |
| Mean endpoint ticks | 4475/6 | 2903/6 |
| Mean endpoint volume | 10454/3 | 7097/3 |
| Worst endpoint ticks | 753 | 491 |
| Worst endpoint volume | 3512 | 2393 |
| Device peak | 6 | 6 |
| Base CX | 343 | 209 |
| Base RY | 158 | 107 |
| Base RZ | 217 | 140 |
| Base measurement/reset | 9/9 | 9/9 |

Mean endpoint volume improves by 3357/10454, about 32.11%, relative to MT13, and by 41829/48926, about 85.49%, relative to MT12. The total duration is 2903/6+4L ticks, and total volume is 7097/3+10L qubit-ticks for the unmixed witness. The direct coordinate protocol remains much cheaper in endpoint cost (1291/6 in MT12).

For equal acceptance 1/3, pre-sample this witness with probability 94/97 and complete dephasing with probability 3/97, as before. Include all endpoint operations. The expected quantum volume is

    V_Q(L) = (940/97)L + 1334971/582.

The exact MT12 coordinate lower bound 10L holds under the original hard residence caps, even granting free endpoint processing. Therefore this circuit beats every coordinate-support protocol in that class when L>1334971/180, namely for integer L>=7417. Against the particular compiled direct coordinate comparator the sufficient strict crossover is L>=6721. The ideal residence slope difference is unchanged. At target 11/32, the relaxed-cap coordinate policies of MT12 still beat this particular unmixed witness, because their endpoint intercepts and residence slopes are both smaller. Neither global quantum optimality nor a finite-time optimum has been established.

## 6. Reproduce

The source archive in this directory contains mt14.py, its original mt14_receipt.json, and the exact pinned MT13 generated gate lists at mt13_results/direct_circuits.json. SHA-256 a36e47abe9a053e7f824adf697fcf0ceba8add24b095150ef73be8f1bbae2734. Its parent modules are unchanged.

    mkdir replay
    tar -xzf ../tg_multitime_gate_realization/mt11_source_repro.tar.gz -C replay
    tar -xzf ../tg_multitime_gate_pricing/mt12_source_repro.tar.gz -C replay
    tar -xzf ../tg_multitime_direct_instruments/mt13_source_repro.tar.gz -C replay
    tar -xzf mt14_source_repro.tar.gz -C replay
    cd replay
    OPENBLAS_NUM_THREADS=1 python mt14.py --outdir generated > replay.json
    cmp mt14_receipt.json replay.json

The full downloadable bundle mt14_repro.tar.gz also contains all four parent modules and mt14_results/mt14_circuits.json. SHA-256 0d4d7f8d75382597acb67ba97d48eab15132124023c9589db88da8e81d1915c7. Fresh extraction and execution under Python 3.13.5, NumPy 2.3.5 and SymPy 1.14.0 reproduced both the receipt and generated gate lists byte-for-byte. Floating-angle last digits may vary on other platforms. The standalone JS ledger check independently recomputes exact rational mixture and crossover arithmetic from the original Python receipt, not the gate matrices.

Parent push and PR CI completed successfully. No GPU/QPU or original ECDLP arithmetic replay was used. This is a constructive gate-priced result in the ideal logical event-window contract; absolute deadlines, hardware noise and routing, optimal gate synthesis, the unrestricted optimum in [11/32,7/18], Lean verification and arithmetic workspace remain open.
