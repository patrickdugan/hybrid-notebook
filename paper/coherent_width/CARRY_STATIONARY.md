# Stationary carry transfer, spatial mixing, and temporal compression

Companion to [Carry Spectrum](CARRY_SPECTRUM.md), [Carry Robust](CARRY_ROBUST.md), and the [eleven-layer common-kernel discovery](https://github.com/patrickdugan/hybrid-notebook/blob/e9e9d75315d93c66fc7f4dfd0a35933e53f66a09/paper/coherent_width/CARRY_OBSTRUCTION.md). All previous proofs and bundles remain unchanged. We distinguish mixing in spatial width from the unresolved rate of decay of purity in arithmetic depth.

## 1. All-depth spatial mixing theorem

Let K>=1, D=2^K. Use the normalized real carry tensors M_alpha and completely positive transfer F(X)=sum_alpha M_alpha X M_alpha^T, E=F^*. The signs of the K additions/subtractions can be arbitrary; the interleaver is H on every wire. Write

    G_t=E^t(e0 e0^T), H_u=F^u(J), J=11^T.

Here G_t is positive with trace 1 and H_u is positive with diagonal 1. These are the lower and upper history Gram matrices, respectively. Let C_n be the unnormalized Choi matrix of F^n with indices (a,d),(a',d') in incoming/outgoing history order. Its trace is D.

**Theorem.** The limits G_inf and H_inf exist separately. Put q=2K+1. For every integer b>=1 and n>=(2q+1)b,

    || C_n/D - (H_inf/D) tensor G_inf ||_1
        <= 32 K sqrt(q+1) 2^(-b/2).

Thus the transfer converges, at every fixed arithmetic depth, to a rank-one linear map

    F^n(X) -> P(X) = H_inf tr(G_inf X).

The eigenvalue 1 is algebraically simple, and every other eigenvalue satisfies

    |lambda| <= 2^(-1/(8K+6)).

This gives a universal spatial spectral gap of order at least 1/K, including depths where the carry tensor has a common kernel. No claim of full-rank stationary matrices is required. The proof works by separating two boundary light cones in a controlled history experiment.

## 2. The two-boundary history experiment

On an n-site register let a and d be K-bit incoming and outgoing carry histories. Denote by L_(a,d) the product of the K reversible arithmetic Kraus maps with prescribed incoming bits and recorded outgoing bits, interspersed with H. A single step with incoming c maps (x,y) to (x,y+s(x+c) mod 2^n) and records whether an overflow or borrow occurred. For fixed c it is a permutation followed by a two-projector measurement in the output basis. Write its record coherently into a fresh history qubit. Prepare incoming histories A in the uniform coherent superposition, outgoing history qubits B in zero, and physical input/reference pairs locally maximally entangled. At time j control the arithmetic by A_j and write the outgoing bit into B_j. The final pure state is

    D^(-1/2) sum_(a,d) |a>_A |d>_B |L_(a,d)>>,

where double kets use normalized physical Choi vectors. Tracing the physical output and its reference gives precisely Omega_n=C_n/D, by the carry tensor expansion. The one-ended versions of this experiment are:
- incoming controls, no outgoing record: history marginal H_n/D;
- outgoing records, fixed zero incoming: history marginal G_n.

These identities concern coherent histories, not distributions obtained by dephasing them.

## 3. Approximate arithmetic with both boundary operations

Partition the bits into N blocks of width at least b, in increasing significance. At each arithmetic step first perform the block-local base modular adders. If there is an incoming history control, apply its controlled increment/decrement in the first block. Then apply the controlled corrections along consecutive block edges, first one edge color and then the other, as in Carry Spectrum. On each edge read the comparison in the current lower block's output coordinates: z<x for addition and z+x>=R for subtraction, where R is that block's radix. If recording an outgoing bit, use the same comparison on the final block after the edge layers.

Here is a basis-column error bound that also accounts for the outgoing record. With block-local base output z, exclude z=R-1 or z=x-1 for addition, and z=0 or z=R-x for subtraction. On the remaining inputs an incoming unit correction neither wraps the block nor changes the comparison used to read its base carry/borrow. The true full arithmetic carries therefore equal the base carries wherever needed, and the two-color schedule produces the correct modular output and the correct final outgoing bit. This applies for either edge order and each incoming control value. The uniform fraction of bad columns is at most 2N/2^b by the union bound. The full and approximate single-step isometries agree on good columns; on bad columns their distinct basis outputs are orthogonal. Their normalized Hilbert-Schmidt distance is at most 2 sqrt(N/2^b).

The error telescopes over K steps of the entire history experiment. To justify using the normalized Hilbert-Schmidt distance at every step, condition on a complete computational incoming word a. The physical reduced state at each intermediate time is maximally mixed: arithmetic and interleavers are unitaries for that word, and tracing any prior coherent record is unital projective dephasing. The same holds for the approximate circuit. Fresh record qubits are zero, and the error acts diagonally on A, so different incoming words contribute orthogonally to its squared norm. Consequently the full pure-state Euclidean error is at most 2K sqrt(N/2^b), even though earlier histories remain coherent. The trace norm of any reduced density matrix differs by at most twice this bound.

## 4. Disjoint history cones and stationary fixed points

In the two-ended experiment for n>=(2q+1)b, take q blocks of b bits at each end and one central residual block of width >=b. There are 2q+1 blocks. Only the 2K nearest-neighbor edge layers can enlarge a backward support on the physical blocks. Other gates act within individual blocks, or between history qubits and their adjoining boundary block. Thus the backward cone of either full boundary history register reaches at most q blocks at that end. The cones are disjoint. For the approximating circuit every product of two history observables pulls back to a product supported in disjoint initial subsystems, which are initially in a product state. Its two history registers therefore have an exactly product reduced state.

Moreover each marginal is identical to the corresponding one-ended approximate experiment on qb sites: restrict to the q blocks at that end, retaining the edge coloring. The omitted outer edge cannot enter the backward cone in 2K nearest-neighbor layers. This is true for arbitrary history observables, and includes the case where a cone just reaches the qth block. The history gates at the opposite end are outside the cone. Comparing the approximating two-ended state and its two reference marginals with the corresponding exact experiments gives

    || Omega_n - (H_(qb)/D) tensor G_(qb) ||_1
        <= 4K (sqrt(2q+1)+2 sqrt(q)) 2^(-b/2).

The same one-ended argument, using q boundary blocks and one extra outer block, compares any one-ended experiment of width t>=(q+1)b to its reference qb. Each marginal obeys

    || G_t-G_(qb) ||_1,
    || H_t/D-H_(qb)/D ||_1
        <= a_b := 4K (sqrt(q+1)+sqrt(q)) 2^(-b/2).

For any desired tolerance choose b large enough; this is a Cauchy estimate separately for both families. Taking t to infinity bounds each reference-to-limit error by a_b. For tensor products of normalized density matrices the trace norm difference is at most the sum of the two marginal differences. Combining the inequalities proves the theorem with constant 32K sqrt(q+1).

With the stated index convention the Choi product H_inf tensor G_inf represents X -> H_inf tr(G_inf X), since the matrices are real symmetric. The limit of powers of F is therefore rank one, commutes with F, and is idempotent. Its normalization is tr(G_inf H_inf)=1. Both F and its adjoint have one-dimensional fixed spaces. In any fixed matrix norm the Choi estimate implies an exponential convergence bound for F^n-P, since Choi reshuffling is a finite-dimensional linear isomorphism. Choose b=floor(n/(2q+1)) and apply the nth-root test to any eigenvector with eigenvalue lambda!=1. This yields the displayed bound on |lambda|. Convergence to a rank-one projection also excludes a Jordan block at eigenvalue 1.

Since F has rational entries, H_inf is the unique solution of the rational linear equations F(H)=H, tr(H)=D. Similarly E(G)=G, tr(G)=1 uniquely defines G_inf over the rationals. The limiting Schmidt purity is **exactly rational** at every fixed depth and sign string:

    P_inf(K)=tr(G_inf H_inf G_inf H_inf).

A full-rank exact-length Kraus span at some h is equivalent to both stationary Gram matrices being positive definite. In one direction the positive Choi minorization from Carry Robust forces both stationary matrices positive definite. Conversely, if the stationary Choi product is positive definite, the trace norm convergence proves positive definiteness of C_n for all sufficiently large n, giving the exact-length full span. The new common-kernel obstruction for all-addition K>=11 implies G_inf is singular there. The rank-one transfer theorem survives that obstruction; it is not a claim of positivity improvement on the full carry space.

## 5. All-depth sign symmetries of the limiting spectrum

Inverting all signs on odd arithmetic steps, or all signs on even steps, preserves the limiting operator Schmidt spectrum. To prove this let C_x be bitwise complement on the x register and Z_x the product of Z on its bits. Both are local across every paired spatial cut. They are exchanged by H. Z_x commutes with any adder, and

    C_x A_s C_x = S_y^(-s) A_(-s),

where S_y increments y by one modulo 2^m. Choose alternating boundary frames C_x,Z_x (either starting choice) and telescope across H. The transformed chain equals the parity-flipped sign chain with an extra increment/decrement on y at every flipped island.

At fixed K, these extra shifts do not affect the limiting paired-cut Schmidt spectrum. For any b and sufficiently wide shores, place q full b-bit blocks on each side of the cut and aggregate the remainder on each side into an outer block of width >=b. Use the two-color approximation of Carry Spectrum for every adder. Replace each extra global unit shift by the same modular shift on the lowest outer block alone. Its normalized Hilbert-Schmidt error is at most sqrt(2/2^b), since it differs only on a wrap. The added shifts are then block-local gates in an outer block beyond the crossing light cone. In the interaction-picture factorization of Carry Spectrum, every conjugated crossing is unchanged, so the two approximating chains differ by a bipartition-local unitary. All approximation errors vanish as b increases, giving equality of limiting Schmidt spectra. This argument does not assert exact finite-width sign invariance.

Reversing the sign string also preserves the limiting spectrum, since taking the adjoint reverses the sequence and flips all signs, and the adjoint preserves the operator Schmidt coefficients. Combine this with both parity flips. The exact purity calculations below check these symmetries at every sign string through K=4.

## 6. Exact stationary purities

Use the unique rational fixed-point characterization in Section 4. The checker constructs the integer transfer matrix, denominator 4^K, and solves the stationary equations with a trace normalization. It proposes sparse symmetric supports using floating iteration, then performs modular Gaussian elimination and Chinese remaindering, rational reconstruction, and verification of every equation with unbounded integers. The floating proposal can only influence runtime: a candidate is accepted only when it satisfies the full exact stationary system. Exact uniqueness supplies the certificate's soundness. Modular nonsingularity checks additionally certify full rank of both Grams at all tested sign strings.

| K | Exact purity (decimal shown upward to six places) |
|---:|---:|
| 1 | 0.500000 |
| 2 | 0.268889 |
| 3 | 0.151198 |
| 4 | 0.086338 |
| 5 | 0.049646 |

The first three all-addition fractions are 1/2, 121/450 and 12152089/80372250. The larger exact fractions are in the receipt. There are 1,1,2,3 distinct purities over all signs at depths 1,2,3,4 respectively. The all-addition depth-five result is exact; other depth-five sign strings were not tested. The finite table does not establish a bound on the decay rate in K.

## 7. A stronger temporal kernel bound by an eleven-state automaton

The parallel common-kernel result has three forbidden six-odd-layer words, and overlaps can be counted without assuming independence of disjoint eleven-layer windows.

For all-addition, use the computational basis on odd outgoing-history bits and the X basis on even outgoing-history bits. For an odd carry value d, maintain the set S of possible physical bit pairs (x,y), starting from all four, as incoming bits are allowed to vary. If the following even basis symbol is plus, the coherent sum of outgoing carries gives the signed reverse CNOT of Carry Obstruction; signs do not change possible transitions. The update is

    T_d(S) = { (x xor p,p): (x,y) in S, c in {0,1},
                         x+y+c has carry d, p=(x+y+c) mod 2 }.

If the even symbol is minus, H (A_(0,c)-A_(1,c)) H is dense on the four physical symbols for either incoming c (its unnormalized entries are +/-2). An upper bound on its reachable set is thus all four symbols if T_d(S) is nonempty, and empty otherwise. This is a support overapproximation and never relies on the absence of interference. An empty reachable set certifies a zero column for every incoming word and both physical endpoints. For a terminal odd layer the same nonemptiness condition applies without the reverse CNOT; for a terminal even layer the signed sum without the last H is an invertible signed permutation, so the pair counting rule still applies.

Encode subsets as masks over the symbols x+2y. The nonempty reachable states in breadth-first order are

    S = [15,13,7,9,3,6,2,12,4,8,1].

For each state, count the four possible (odd carry, even basis sign) symbols that lead to each nonempty state by the preceding rules. This defines a fixed nonnegative integer 11-by-11 matrix M. Let b(S)=number of d with T_d(S) nonempty. An upper bound on the number of nonzero mixed-basis columns of the local carry tensors is

    B_(2j)= e_15^T M^j 1,
    B_(2j+1)= e_15^T M^j b.

The vectors of excluded columns form an orthogonal common right kernel, and every positive-length word annihilates them. The same prefix/suffix factorization as Carry Obstruction therefore gives exact paired-cut operator Schmidt rank <=B_K and an MPO compression with this bond. We do not identify the rank with B_K: additional cancellations may lower it. At K=11 the three forbidden words are 001000, 111000, 111011, giving B_11=2045; at K=12, B_12=4090. At K=20, B_20=1040902; at K=22, B_22=4157496. This upper bound accounts for overlapping forbidden substrings on the chosen parity.

For a uniform depth estimate, the positive integer vector in the above state order

    w = (1000000,998042,996086,990222,980454,964852,
         918015,873287,748654,491935,498287)

satisfies 5000 M w <=19971 w, by explicit integer multiplication (minimum slack 173885). Positivity then bounds B_K by (max w/min w) * 2^(K mod 2) * (19971/5000)^floor(K/2). In particular

    B_K <= 3 (1.99855)^K.

This gives an all-depth exact compression theorem stronger than simply repeating disjoint forbidden words. It also implies a lower bound on the stationary purity, P_inf(K)>=1/B_K, because a normalized spectrum of rank at most B_K has collision probability at least 1/B_K. This is a constraint on how fast purity can decay; the desired exponential *upper* bound on purity remains unproved. The new spectral gap concerns spatial transfer length, not temporal purity decay.

## 8. Verification and reproduction

Use Python 3.10+ with NumPy and SymPy:

    OPENBLAS_NUM_THREADS=1 python carry_stationary_checks.py > regenerated_carry_stationary.json
    cmp carry_stationary_receipt.json regenerated_carry_stationary.json

The successful local run reconstructed and checked stationary systems for 31 sign strings (all through depth 4, plus the depth-five all-addition case). It compared 67,648 exact Choi entries across 28 fixtures against independently constructed dense recorded-carry operators, checked 149,760 segmented-arithmetic basis cases including incoming control and outgoing record, and independently multiplied 6,144 exact zero physical products for the three forbidden words over all 11-bit incoming histories. The automaton counts and integer super-eigenvector certificate are checked exactly. No floating eigenvalue is used as a bound. Source and receipt were hashed locally; the bundle preserves their exact bytes. No compiler, QPU, or GPU runs were performed.

The all-depth spatial convergence proof and automaton upper bound are mathematical working results pending external semantic review and formal verification. The common kernel shows that full 2^K saturation is false for the fixed all-H chain from depth eleven. The all-depth rate of temporal purity decay, tight compression rank, sharp approximate quantum communication price and unrestricted simulation remain open.
