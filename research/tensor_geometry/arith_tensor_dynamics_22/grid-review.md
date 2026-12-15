# Independent review of the nested grids and terminal intervals

I checked ATD-20's `strict.cjs` and ATD-22's `window.cjs` against the derivation in the manuscript and the final receipts for arithmetic horizons 13 through 16. This supplements the displacement audit. I found no mismatch in the reported bounds.

## Folded tail

On the complete period grid of \(P_g=128L\) nodes the Fourier vectors have squared norm \(P_g\). Two frequencies yield identical vectors exactly when they agree modulo \(P_g\). Thus the omitted prime part has norm bounded by \(P_g/L\) times the **largest** absolute class sum. Compression to any requested mesh is a coordinate restriction. In particular the mesh-16 test can retain the mesh-128 bound. Orthogonality on the shortened interval would be false and is never required. The nonnegative background may be dropped. Replacing each retained cosine coefficient by its lower endpoint also decreases the matrix in the positive semidefinite order, even when that endpoint is negative.

For \(p>1\), each half-line in a class contributes at most \(K^{-p}(1+K/(P_g(p-1)))\) by separating its first term and integrating the rest. This counts both signs even for residues zero and \(P_g/2\). Cauchy–Schwarz uses the full primitive energy and \(p=6+4a\). The saved prime allowance is \(U_a\) **before** multiplication by \(\pi/R\). Accordingly the code's multiplier is
\[
 128(2\pi/L)\sqrt{(5+4a)/K+1/P_g}.
\]
For \(U=16\) the numerator envelope consumes \(a\) powers of \(K/k\), leaving \(p=6+2a\) after squaring. The old allowance still carries \(5+4a\) in its denominator. The corrected squared factor apart from \((128\cdot2\pi/L)^2\) is therefore
\[
 C_*^2(5+4a)\left(1/K+1/[P_g(5+2a)]\right).
\]
Both factors match the implementation. Subtracting the upward-rounded cost after flooring the dyadic Gram margin is safe. A successful rotation sequence with nonpositive net lower bound supplies no strict claim.

## Independent arithmetic checks

The accompanying `check-grid.py` accepts the receipts directory and the populated cache directory, in that order. It verifies the SHA-256 links to the four smoother payloads and uses independent rational calculations. For the 4,096 blocks in \([65536,131072]\) at \(U=16,\ a=14\), it reduces the midpoint phase in units of \(\pi\) to the nearest integer distance \(t\). An upper bound for its absolute sine is \(x-x^3/6+x^5/120\) at \(x=22t/7\), by the alternating Taylor bound and monotonicity of this polynomial. Adding the Lipschitz radius and rounding up to 16 decimal places gave a maximum block bound of \(175505868507/10^{16}<2^{-14}\). Beyond that interval \((K/k)^a\le2^{-14}\). This independently supports the stored envelope. Squaring the folded costs and comparing by rational arithmetic with a Machin-series upper bound on \(\pi\) passed for all 32 lower-endpoint sections, including the auxiliary \(T=12\) sections.

## Terminal interval

On each cell of length \(1/m\) the linear interpolation error for the finite real polynomial is bounded by \(\sum_k\omega_k^2\max_{x\in I_k}|x|/(8m^2 L)\). Each of the full alias and omitted tail contributes its pointwise bound twice, once for the function and once for its convex endpoint interpolant. This requires no differentiated infinite tail. The alias gap uses the arithmetic period but the actual requested terminal endpoint, valid also for \((U,T)=(13,12)\).

The independent script checked all five terminal receipts. It recomputed endpoint maxima, bounded curvature with rational arithmetic, and enclosed each decaying exponential from above by the reciprocal of a degree-400 Taylor sum for the positive exponential. All budgets covered the respective controls and each resulting upper was below the enclosed diagonal lower endpoint. This proves a family of two-point tests only. The script uses the stored coefficient and sample enclosures as inputs and does not regenerate prime sums or repeat the large Gram factorizations.
