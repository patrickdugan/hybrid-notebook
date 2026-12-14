# Carry-spectrum locality and certified approximate Schmidt rank

Companion to [CARRY_TENSOR.md at d0439c3](https://github.com/patrickdugan/hybrid-notebook/blob/d0439c3bcff8dc78e0c8c49557656843082e2661/paper/coherent_width/CARRY_TENSOR.md) and the [active-block obstruction at 516f7e1](https://github.com/patrickdugan/hybrid-notebook/blob/516f7e1f38e8ed9cc4a7266df996cf8616ef4063/paper/coherent_width/ACTIVE_BLOCK_RIGIDITY.md). This note keeps the prior proofs and bundles unchanged.

## 1. Main result and scope

Take K binary modular adders on two m-bit registers, with independently chosen signs s_j in {-1,+1}, separated by all-wire Hadamards. A site is the pair (x_i,y_i); use the paired-bit ordering of CARRY_TENSOR.md. Normalize operators in Hilbert-Schmidt norm by the square root of input dimension, equivalently use the normalized Choi vector with each input reference assigned to the same side as its associated output site.

Let t,u be the numbers of sites below and above a cut, and r_epsilon the minimum operator Schmidt rank of any (possibly nonunitary, unnormalized) operator within normalized Hilbert-Schmidt distance epsilon of the target unitary. The exact carry MPO gives r_0 <= 2^K.

**Spatial localization theorem (all depths, all sign strings).** Put q=2K+1, choose any integer b>=1, and let t'=min(t,q*b), u'=min(u,q*b). After padding the shorter circuit's Choi vector by local maximally entangled reference-output pairs and applying bipartition-local unitaries, the Choi vectors for widths (t,u) and (t',u') have Euclidean distance at most

    delta(K,b) = 4 K sqrt((4K+2)/2^b).

The sorted vectors of operator Schmidt coefficients consequently differ in Euclidean norm by at most delta. For every fixed depth and sign string the coefficient vector has a limit as both cut sides tend to infinity (pad with zeros to length 2^K). For tolerance eta the reference needs only O(K log(K/eta)) sites per side. This is a uniform finite-window reduction in normalized Hilbert-Schmidt norm.

**Certified finite-depth corollaries.** For the all-addition chain, at every paired cut with at least 16 sites on each side:

| K | Reference purity upper | Rank at HS error 0.1 | Hard crossings at half-diamond error 0.1 |
|---:|---:|---:|---:|
| 1 | 0.500016 | 2 | 1 |
| 2 | 0.268906 | 4 | 2 |
| 3 | 0.151210 | 7 | 3 |
| 4 | 0.086345 | 12 | 4 |
| 5 | 0.049653 | 20 | 4 |
| 6 | 0.028757 | 34 | 5 |
| 7 | 0.016932 | 58 | 6 |
| 8 | 0.010090 | 97 | 7 |

These are upper bounds on capped reference purity and lower bounds on the original operator's approximate rank and unknown-input quantum communication cost. Every entry extends to arbitrarily large register widths. The receipt also provides envelopes for cuts with at least 8 or 40 sites per side. The K=8, eight-site threshold gives rank at least 84 and seven crossings. The depth range is finite; no asymptotic exponential-in-K lower bound is claimed.

## 2. Block-local approximation to an adder

Partition the sites into consecutive nonempty blocks of widths b_i with radices R_i=2^b_i. First perform every local modular adder A_s within its block (ignore incoming carry). In the output coordinates (x_i,z_i), the ordinary outgoing carry for s=+1 is c_i=1[z_i<x_i]; for s=-1 the borrow is c_i=1[z_i+x_i>=R_i].

On each edge i -> i+1, perform a reversible controlled increment or decrement of z_(i+1) by s*c_i, using the current block i coordinates as controls. Apply all edges of one parity, then the other. These two layers consist of disjoint nearest-neighbor unitaries. Either color may go first.

For addition, exclude local values z_i=R_i-1 and z_i=x_i-1 at every interior block i (values outside range contribute nothing). On other inputs an incoming increment cannot change the correct base carry or the comparison used by the edge gate. For subtraction exclude z_i=0 and z_i=R_i-x_i; the same holds for decrement and borrow. The true outgoing carry/borrow differs from the value without incoming carry only if the local modular output wraps on adding or subtracting one. The comparison changes only at a comparison threshold or wrap. On inputs avoiding these events all interior carries/borrows equal their base values and are read correctly, regardless of edge order. The first block has no incoming carry; the last has no outgoing carry. The two-layer approximation and full adder agree on every such input.

Under uniform computational basis input the local base output is uniform on its block. A union bound gives mismatch fraction at most 2 sum_(interior i) 2^(-b_i). Both circuits are permutations. Their squared normalized Hilbert-Schmidt distance equals twice their fraction of mismatched basis columns. If all N-2 interior blocks have width at least b, the per-adder distance is at most

    2 sqrt((N-2)/2^b).

Composition of K such approximate adders with exact site-local Hadamards differs from the true circuit by at most K times this bound, by telescoping products of unitaries in the unitarily invariant normalized Hilbert-Schmidt norm. Exceptional inputs can have large individual error.

## 3. Light cone and single-interface theorem

Anchor a cut between blocks. On each side retain q=2K+1 blocks of b bits starting at the cut, or the entire side if shorter. Tile a short side by b-bit blocks from the cut and a possible shorter outermost block. In the wide circuit combine any remaining bits on each side into a single outermost block. The reference uses the same partition with the excess outermost blocks omitted. Color edges consistently relative to the cut. All interior blocks have width >=b; the total number of blocks is at most 2q+2=4K+4, and for the reference at most 2q.

Each approximating circuit has at most 2K nearest-neighbor layers; other layers are block-local. In every layer split off the gate crossing the bipartition, if present, writing the layer as L_j C_j. L_j is local to the two sides, C_j is the crossing gate or identity, and the two commute because gates within an edge layer are disjoint. Define P_j=L_j...L_1. The full unitary is P_T times the time-ordered product of P_(j-1)^* C_j P_(j-1). Conjugation by one nearest-neighbor layer expands support by at most one block per side; block-local layers do not expand it. Every conjugated crossing is supported on the common central window of q blocks per side, or the entire short side. Its value depends only on the shared gates in that support cone. Thus after adjoining identities on omitted blocks the crossing products coincide. The full approximating unitaries differ by a bipartition-local output unitary.

Identities on omitted sites adjoin pure local reference-output states to the normalized Choi vectors. These preserve the Schmidt spectrum. The two approximation errors, transported by the same local unitary, sum to at most

    2K (sqrt((4K+2)/2^b) + sqrt(4K/2^b))
       <= delta(K,b).

This proves the theorem including unequal side sizes. The singular-value perturbation inequality in Frobenius norm applied to the Choi flattenings gives the coefficient vector bound. The vectors have length at most 2^K by the MPO upper bound. For every tolerance choose b large enough: all cuts with t,u>=q*b have their vectors within that tolerance of the same reference, proving convergence by the Cauchy criterion.

## 4. Exact evaluation of reference purity

Use the carry tensor of CARRY_TENSOR.md, including carries or borrows in the virtual index D=2^K. Let T_alpha be the real local D-by-D matrix including all local Hadamard normalizations and an additional 1/2 for normalized Choi input at each site. Define completely positive adjoint maps

    E(X) = sum_alpha T_alpha^T X T_alpha,
    F(X) = sum_alpha T_alpha X T_alpha^T.

Write G_t=E^t(e_0 e_0^T), H_u=F^u(J), with J the all-ones matrix (the last carry is discarded by modular arithmetic, without measurement). The normalized Choi flattening factors into prefix and suffix word amplitudes; their virtual Gram matrices are G_t,H_u. Its squared Schmidt coefficients are the eigenvalues of G_t^(1/2) H_u G_t^(1/2), including zeros. Therefore

    tr(G_t H_u)=1,  P(t,u)=tr(G_t H_u G_t H_u).

**Uniform stability of the transfer.** For all n>=0,

    diag(F^n(I)) = 1.

Fix the incoming vector of temporal carries. On the n-site register each modular adder with its prescribed incoming bit is unitary. Retaining the outgoing carry or borrow as a measured classical label is a complete projective instrument after that permutation. Compose these instruments and intermediate Hadamards. The sum over outgoing temporal labels of squared normalized Hilbert-Schmidt norms of the Kraus operators equals one by trace preservation. These are precisely the squared amplitudes summed on the corresponding diagonal of F^n(I). It is PSD of trace D. Adjointness gives tr(E^n(I))=D. Positivity and the order interval -||X||_op I <= X <= ||X||_op I imply

    ||E^n(X)||_op <= D ||X||_op,
    ||F^n(X)||_op <= D ||X||_op

for Hermitian X, without an assumption about spectral gaps or stationarity.

The checker stores each Gram entry as an integer divided by Q=2^48. It evaluates either transfer exactly before rounding each entry to the nearest multiple of 1/Q (ties toward positive infinity). It splits entries into signed high and nonnegative low 24-bit limbs, evaluates each limb by successive carry maps and Walsh transforms on the doubled local temporal circuit, then traces the physical index. The local array has 4D rows and columns. Carry maps have at most two preimages; the unnormalized Walsh matrix on two physical bits has entries +/-1. The transfer denominator is 4^K. Every int64 intermediate sum is guarded by a conservative overflow check; final purity products use arbitrary-precision integers.

For S=E or F write Xhat_i for rounded iterates. Each local rounding error has operator norm <=D/(2Q), by maximum absolute row sum. The power bound gives ||X_t-Xhat_t|| <= D^2 t/(2Q). Stop iteration at n=40, compute another rounded step, and let a be the exact maximum absolute row sum of Xhat_(n+1)-Xhat_n. The exact residual ||S(Xhat_n)-Xhat_n|| is at most a+D/(2Q). For n<=t<=R, telescoping the initial n rounded steps and t-n repetitions of the fixed approximation gives

    ||X_t-Xhat_n|| <= D[n D/(2Q)+(R-n)(a+D/(2Q))].

For earlier t in [t0,n] the bound is the maximum absolute row sum of Xhat_t-Xhat_n plus D^2 t/(2Q). Take the maximum over the early and late bounds separately for each Gram. Adding this bound times I to Xhat_n gives an exact rational PSD upper envelope for all t in [t0,R]. The rounded approximations need not themselves be PSD.

For PSD G,H, tr(GHGH) is monotone in each argument in Loewner order: with H fixed it is the sum of squared eigenvalues of H^(1/2) G H^(1/2), and analogously with G fixed. Multiply the two upper envelopes and take the trace of their product squared, giving a rigorous upper bound P_bar for all capped reference cuts in the interval. Round upward to a rational number with denominator 10^6. This certifies the table using 40 iterations rather than explicit contraction of very wide registers. The local transfer cost is polynomial in D=2^K.

## 5. Approximate rank and quantum communication

Let p_i be the squared Schmidt coefficients of a normalized Choi vector. Its best unnormalized rank-r approximation has squared error 1-sum_(i<=r) p_i by Eckart-Young. Cauchy-Schwarz gives

    sum_(i<=r) p_i <= sqrt(r sum_i p_i^2).

If the original operator admits rank-r approximation error <=epsilon, spatial localization implies its capped reference admits rank-r error <=epsilon+delta by triangle inequality and local equivalence. Padding cannot reduce its optimal Schmidt tail. Thus

    r >= (1-(epsilon+delta)^2)^2 / P_bar, epsilon+delta<1.

Use b=28, q=2K+1, R=q*b. For K<=8 the exact rational inequality 16 K^2 (4K+2)/2^28 <= (1/64)^2 gives the common bound delta<=1/64. Apply the certified envelopes with t0=8,16,40 to t'=min(t,R), u'=min(u,R). This proves the rank column for all t,u>=t0.

Communication contract: approximate the entire unknown-input unitary channel with local reference systems, no preshared entanglement or free nonlocal gates, and a hard worst-branch budget c on binary quantum crossings. Local operations and classical communication may be arbitrary and adaptive. Start with local maximally entangled input-reference pairs. Every refined pure output branch on the target systems has Schmidt rank <=2^c: local linear maps cannot increase it; a binary wire crossing multiplies it by at most two; refine local environments into rank-one Kraus outcomes. If the half diamond norm of channel error is <=0.1, the output Choi density has overlap >=0.9 with the pure ideal vector by trace distance applied to a projector measurement. Some branch has overlap >=0.9, and its scalar projection approximates the ideal vector with error <=sqrt(0.1)<317/1000. Apply the rank bound with epsilon=317/1000 and r=2^c, then take the ceiling of log2. This proves the last column. No claim about mean variable-length cost, preshared entanglement, or classical-input sampling is made.

## 6. Multiple separated interfaces and ordering

Bipartition sites into two parties consisting of alternating contiguous slabs. Let C>=1 be the number of interfaces. Require each exterior slab to have at least q*b sites, and every interior slab to have exactly 2q*b or at least (2q+1)*b sites. Thus q-block neighborhoods of different interfaces are disjoint, and residual gaps are empty or have width >=b.

Partition near each interface as before, with residual gaps as single blocks. There are at most (2q+1)C+1 blocks. In the interaction-picture factorization of Section 3 split off all crossing gates per layer. The cones are disjoint for different interfaces, so crossing products factor as a tensor product of C independent crossing products, each identical to that of the local approximation on a symmetric q*b by q*b reference. Use the matching edge color for each reference. The remaining unitary is local to the bipartition. Undo local reference factors; compare to the tensor product of the exact reference Choi vectors by telescoping tensor products of unit vectors. Total Euclidean error is at most

    delta_C = 2K [ sqrt(((2q+1)C-1)/2^b)
                    + C sqrt((2q-2)/2^b) ].

The purity of the reference tensor product is the product of its purities. Consequently

    r_epsilon >= (1-(epsilon+delta_C)^2)^2 / P_bar^C

when epsilon+delta_C<1 and P_bar bounds symmetric reference purity.

For K=8, b=28, q=17, C=8 and all-addition, P_bar=10084/10^6 (the symmetric reference has at least 40 sites on both sides). The error is <=63/1024<1/16, using sqrt(279)<=17 and sqrt(32)<=23/4. The exact rational lower bound at epsilon=0.1 is

    ceil( (1-(1/10+1/16)^2)^2 / (10084/10^6)^8 )
       = 8865288198811417.

This separated eight-interface flattening requires approximate rank over 8.86e15 at the given error; the natural paired-order exact MPO uses bond 256. An approximate MPO in an ordering whose prefix/suffix cut realizes this bipartition must pay that bond. Slab widths here are large (at least 476 at the exterior and 952 or at least 980 in the interior). This example is a consequence of the single-reference certificate. It makes no claim that every alternative ordering has such a cut, or that optimal tensor-network contractions, adaptive approximations or general classical simulation obey the same bound.

## 7. Reproduction and open work

Python 3.10+ with NumPy (tested with NumPy 2.3.5):

    python carry_spectrum_checks.py > regenerated_carry_spectrum.json
    cmp carry_spectrum_receipt.json regenerated_carry_spectrum.json

The full invocation exceeded the execution limit once. The successful local replay used depths 1 through 7 (including small oracles) and the isolated call certify(8,[1]*8), appended to the sorted JSON from the first run. All 24 width-threshold/depth certificates completed. The checker compares both transfer numerators with dense local MPO products at K=1,2,3 for plus, minus and alternating sign patterns; it checks the power identity for three powers. Its separate block oracle exhausts 599,168 basis/partition/sign/color cases through m=6. Certificates use integer arithmetic and rational upward rounding, with no floating-point singular-value computation. No QPU, GPU, or native compiler runs.

The spatial localization proof and the uniform transfer bound apply at arbitrary depth under their stated contracts. All-depth limiting spectral behavior, arbitrary-depth rank saturation for the all-Hadamard family, sharp approximate costs, arbitrary site permutations and optimal contraction algorithms remain open. The proof awaits independent semantic review and formal verification.
