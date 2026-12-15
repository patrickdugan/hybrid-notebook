# ATD-19: Certified blocked Fourier synthesis and alias-corrected finite repair

2026-12-15. Parent phase: ATD-18 at 4407a7ffde5e4e6379d81be7c22c520c130a3386.

The compact smoother of ATD-17/18 is unchanged. This phase replaces the per-prime, per-mode Chebyshev accumulation with an exact interval-certified blocked nonuniform Fourier transform, doubles the T=12 cutoff, and subtracts the certified archimedean alias before testing finite positivity. A T=13 arithmetic horizon is also evaluated. The T=12 full infinite smoothed kernel is strictly positive on the 193-node 1/16 grid; on the 1537-node 1/128 grid its weighted negative trace is below 3.692e-15. The full strict positivity tests at finer meshes and T=13 remain unresolved. The original unsmoothed kernel and the previous continuum bound are unchanged.

## 1. Certified Taylor-moment Fourier blocking

In the notation of ATD-18, for the positive prime-power atoms let x_a=log(p^m), w_a=log(p)/sqrt(p^m), and consider the complex sum

    F_k = sum_a w_a exp(2 pi i k x_a/L), 0<=k<=K.

The needed prime cosine sum is Re F_k. For the computational grid choose a power of two n>=2K (n=2K in the executed campaigns). Let j_a be a nearest integer to n x_a/L and write

    u_a = n x_a/L - j_a,
    phi_a = 2 pi K u_a/n,
    r_k = k/K.

The code selects the bin using the midpoint of a certified interval, then checks that the whole offset interval lies within [-1/2-1e-10,1/2+1e-10]. No assertion of exact nearest-integer selection at ambiguous bin boundaries is needed. Hence the true phase satisfies |phi_a|<=pi K/n + 2 pi K 1e-10/n. Accumulate the D+1 real moment sequences

    A_m(j) = sum_(a:j_a=j) w_a phi_a^m/m!, 0<=m<=D.

With the positive-sign unnormalized DFT,

    F_k = sum_(m=0)^D i^m r_k^m DFT(A_m)_k + E_k,
    |E_k| <= W (max_a |phi_a|)^(D+1) r_k^(D+1)/(D+1)!,

where W=sum_a w_a. The remainder follows by Taylor's integral formula along the real phase: all derivatives of exp(i t) have modulus one on the real axis. The computed upper enclosure of W and the phase bound are used directly. All moments are accumulated with outward intervals, and r_k powers and the remainder are also outward intervals.

The implementation uses degree D=28. Pair adjacent real moment arrays A_even and A_odd into one complex FFT, Z=DFT(A_even+i A_odd). Since the two inputs are real, for each k,

    Re DFT(A_even)_k = (Re Z_k + Re Z_(-k))/2,
    Im DFT(A_odd)_k = (Re Z_(-k) - Re Z_k)/2.

These are the components required by Re(i^m DFT(A_m)_k). Signs alternate by m mod 4. The unpaired final even moment is packed with zero. This uses 15 FFTs rather than 29.

### Integer midpoint FFT with rigorous block error propagation

The inherited arithmetic lattice is S=10^32. For each bin and moment, choose an integer midpoint, and sum the absolute radii of the bin intervals. The DFT error arising from all input enclosures is at most that sum, uniformly in k, since the exact Fourier phases have modulus one.

The midpoint FFT uses radix-two butterflies and fixed-point integer twiddles. Every 128th twiddle is independently anchored by an outward trigonometric enclosure; between anchors, rounded complex multiplication by the enclosed fundamental root is used. Let e_r be the sum of coordinate errors in the midpoint root, in lattice units. The anchored twiddle error is initially bounded by the sum of its coordinate radii. For each step the code checks the old approximate twiddle has l1 magnitude at most 2S, and increases its Euclidean error bound by 2 e_r+2. This follows from multiplication by the exact unit root, the root midpoint error, and two coordinate roundings, whose Euclidean error is below two lattice units. A common upper bound e_w is the maximum of all these propagated twiddle errors. Selected twiddles also overlap direct interval evaluations.

For an FFT butterfly, take the exact reference operation a+wb or a-wb, where |w|=1, and the rounded midpoint operation using w_hat. Suppose the two input subtransforms have Euclidean error bounds E_left and E_right in lattice units. If M bounds the approximate odd input's l1 magnitude, each output error is at most

    E_left + E_right + ceil(M e_w/S) + 2.

Indeed add the even-arm error, multiply the odd-arm error by the exact unit twiddle, and charge the approximate odd input times the twiddle error and the product rounding. The algorithm propagates this bound per radix-two block, using the maximum M over that block's butterflies. Initial midpoint input errors are zero; the independent bin interval radii are added after the FFT. The paired extraction above averages two real parts and therefore does not increase their common absolute error. This gives outward intervals for every prime cosine sum.

No floating-point FFT result, empirical floating-point error budget, or zeta zero list is used. The small ordinary integer indices and powers-of-two lengths in the executed campaign are exactly representable.

### Complexity and measured operation counts

Ignoring the separate cost of interval log evaluation and prime enumeration, moment accumulation uses O(P D) interval updates for P atoms, and the radix-two transforms use O(D n log n) butterflies, versus O(P K) recurrence steps in the old method. Each butterfly and interval update costs several integer operations, so the counts are not wall-clock speedups. The degree and precision are fixed for this finite campaign; they are not claimed sufficient for arbitrary T.

| T | K | Prime powers | Old Chebyshev update proxy P K | Moment updates | Complex butterflies |
|---:|---:|---:|---:|---:|---:|
| 12 | 8192 | 25047 | 205185024 | 726363 | 1720320 |
| 12 | 16384 | 25047 | 410370048 | 726363 | 3686400 |
| 13 | 8192 | 62419 | 511336448 | 1810151 | 1720320 |

At T=12,K=8192 the raw prime-cosine maximum enclosure width is 28788466468/10^32; at K=16384 it is 46340403042/10^32. All 8193 signed arithmetic coefficients through the ATD-18 cutoff overlap their pinned ATD-18 enclosures in both T=12 runs. Direct interval prime sums at eight selected frequencies are checked at T=12. At T=13 the full direct checks are limited to modes 0,127,K; the error propagation itself is unchanged.

The first T=13,K=16384 attempt hit the execution time limit and returned no receipt. The successful T=13,K=8192 run reduced the number of direct audit modes and records the remaining tail. No timing claim is based on these runs. For an eventual expanding horizon algorithm the analytic Taylor remainder admits adaptive degree selection from W, phase bound and requested error; the existing fixed-point transcendental engine and FFT precision also need adaptive error budgets. Prime enumeration still extends to exp(T+9/16).

## 2. Extended smoothing certificates

The ATD-18 Euler-Maclaurin and infinite compact-product evaluator is parameterized by T, cutoff and a mesh denominator divisible by eight. It uses R=T+9/16 and L=2R. The same exact integer phase grouping synthesizes the periodic polynomial, the exact alias terms are enclosed, and the full samples include the Fourier tail. At T=12 the 1537 resulting full lag intervals overlap all corresponding pinned ATD-18 lag intervals.

| T | K | Mesh | Full sample intervals | Maximum width | Fourier trace-norm tail upper |
|---:|---:|---:|---:|---:|---:|
| 12 | 16384 | 1/128 | 1537 | 6.480e-16 | 3.888e-15 |
| 13 | 8192 | 1/64 | 833 | 1.038e-10 | 6.743e-10 |

Decimals in these tables are rounded upward. At T=12,K=16384 the prime and archimedean tail contributions before division by L are respectively 769842545903446171/10^32 and 44130306527134575/10^32; the eight-factor bound from ATD-18 is selected for each. The T=12 Fourier trace-norm tail is more than 52000 times smaller than the ATD-18 K=8192 bound (2.040964980486...e-10). The alias is not part of this Fourier tail.

## 3. Remove the alias before finite positivity testing

Let P_K be the exact truncated periodic sample Gram matrix of the new smoothed kernel, and A be the exact infinite archimedean alias matrix restricted to the same grid. Put

    C_K = P_K - A,
    M_full = C_K + F_tail.

The two terms defining C_K already have certified entry intervals in the smoother receipt. Subtract those intervals first, center the lags at scale 10^22, bound row error, and run the ATD-17 dyadic Schur positivity test on the row-error-shifted center plus a diagonal correction alpha. A successful test proves C_K+alpha I is positive definite. This removes the entire enclosed infinite alias from the residual rather than charging its absolute trace norm.

The archimedean part of every omitted real Fourier mode has nonnegative coefficient, because p>=0 and H S>=0 on the real axis. Therefore the negative trace of the omitted Fourier tail is bounded by the prime component alone. If U_K^prime is the two-sided certified absolute prime tail before division by L, the vector of Fourier values on n grid points has squared Euclidean norm n and

    Tr(F_tail)_- <= n U_K^prime/L.
    Delta Tr(M_full)_- <= (T+Delta)(alpha + U_K^prime/L).

The second inequality uses the certified positive correction to C_K, the negative part of F_tail, and trace subadditivity. It applies to the actual infinite smoothed sample matrix, regardless of whether the full strict positivity test passes. The verifier also independently tests full sample intervals with a strict margin of 10^-16; if this succeeds the weighted negative trace is exactly zero.

| T | Mesh | n | Certified alpha | Weighted full negative trace upper | Full strict margin |
|---:|---:|---:|---:|---:|---|
| 12 | 1/16 | 193 | 0 | 0 | passes |
| 12 | 1/32 | 385 | 0 | 3.68644e-15 | fails |
| 12 | 1/64 | 769 | 0 | 3.68165e-15 | fails |
| 12 | 1/128 | 1537 | 1e-18 | 3.69127e-15 | fails |
| 13 | 1/16 | 209 | 0 | 6.40954e-10 | fails |
| 13 | 1/32 | 417 | 0 | 6.39421e-10 | fails |
| 13 | 1/64 | 833 | 0 | 6.38654e-10 | fails |

All failing strict-margin tests concern row-uncertainty-shifted matrices; they are not witnesses of negative eigenvalues of M_full. On the T=12,1/128 grid the zero-correction alias-subtracted test fails, while the 1e-18 correction succeeds. On the 1/16 grid the full strict test proves lambda_min(M_full)>1e-16 without dropping the infinite tail. The finest T=12 weighted upper bound improves the corresponding ATD-18 2.059808771...e-10 upper bound by about 55800 times. It is an upper bound and the true trace may be zero.

No new continuum repair bound is computed in this phase; the ATD-18 smoothed continuum bound 4.473e-5 remains separate. The original unsmoothed ATD-17 bound is also unchanged. The finite horizon ladder does not prove a global growth estimate, and the evaluated grids are not the explicit asymptotic polynomial schedule of ATD-17.

## 4. Reproduction and scope

From this directory, with the pinned ATD-18 parent receipts present:

    node coefficients.cjs 12 8192 > /tmp/coefficients12.json
    cmp /tmp/coefficients12.json coefficients12.json
    node coefficients.cjs 12 16384 > /tmp/coefficients12_K16384.json
    cmp /tmp/coefficients12_K16384.json coefficients12_K16384.json
    node coefficients.cjs 13 8192 > /tmp/coefficients13_K8192.json
    cmp /tmp/coefficients13_K8192.json coefficients13_K8192.json
    node smoother.cjs coefficients12_K16384.json 128 > /tmp/smoother12_K16384.json
    cmp /tmp/smoother12_K16384.json smoother12_K16384.json
    node smoother.cjs coefficients13_K8192.json 64 > /tmp/smoother13_K8192.json
    cmp /tmp/smoother13_K8192.json smoother13_K8192.json
    node finite.cjs smoother12_K16384.json > /tmp/finite12_K16384.json
    cmp /tmp/finite12_K16384.json finite12_K16384.json
    node finite.cjs smoother13_K8192.json > /tmp/finite13_K8192.json
    cmp /tmp/finite13_K8192.json finite13_K8192.json

All seven source/receipt pairs were fetched from commit aa921030467f51f605bc2d9e48dcfe0f95bdc359 and independently re-executed through their V8 entry functions with pinned inputs; all receipts matched byte-for-byte. The Node CLI commands are supplied for local reproduction, not claimed as a second independent Node process run. The 876889 new counted arithmetic and structural checks bring the inherited total to 2772539. Most checks are implementation contracts and interval overlaps, not independent mathematical results. Exact source and receipt blob identifiers are retained in replay.json.

Selected choices: nearest midpoint bins, degree 28, radix-two grid n=2K, paired moments, 128-twiddle anchoring, cutoff ladder, mesh denominators, audit frequencies, correction ladder and Schur precision. Applicable AGENTS.md paths returned 404. T=13,K=16384 timed out; the T=13 successful lower cutoff used fewer direct audit modes. No GPU/QPU or numerical zeta zero data were used. The exact arithmetic interval contracts and mathematical proof have not undergone independent external review or Lean formalization. No wall-clock performance benchmark has been run.

ATD-20 should separate prime enumeration and log/event construction from the Fourier transform, checkpoint the expensive interval atoms, and extend the successful T=13 campaign at a higher cutoff. A rigorous rank-structured continuum projection or boundary reconstruction should be tested against the much smaller finite repair budgets. The global subexponential weighted negative-trace bound remains the open mathematical target.
