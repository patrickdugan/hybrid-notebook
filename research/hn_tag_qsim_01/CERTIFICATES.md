# How to check the numerical claims

[Main results](README.md) · [Cut theorem](THEOREM.md) · [Spectral verifier](spectra.py) · [Final-state verifier](mps.py)

The certification target is the ideal discrete circuit defined in [models.py](models.py), starting in $|0^n\rangle$. Site $i$ is bit $i$ in an integer amplitude index. All saved MPS cores run left to right from site 0. The verifier reverses tensor axes on conversion to a flat vector.

## Reference arithmetic

For either rotation use $\exp(-i\theta P)=(aI-ibP)/d$, with $a^2+b^2=d^2$. The kick has $(4,3,5)$ and the weak and strong interactions have $(99,20,101)$ and $(4,3,5)$. The dense oracle carries two Python integer arrays for the Gaussian-integer numerator. Each kick's common denominator is $5^n d_{ZZ}^{n-1}$. An exact norm check after evolution confirms the squared denominator. For a graph use signed unit numerators and squared norm $2^n$. The direct graph oracle sums edge parities on computational basis strings. Scalar contractions and the conventional circuit path are independently evaluated in floating point.

## Spectral enclosures

For every spin cut let $X$ be the reshaped integer numerator or its adjoint, chosen with fewer rows. Set $G=XX^*$, $N=\mathrm{tr}(G)$, $\rho=G/N$. The approximate eigenvalues $p$ and eigenvector columns $V$ are rounded to multiples of $1/S$ for $S=2^{44}$, with $p$ sorted and clipped into $[0,1]$. The verifier reads only signed integer coordinates and recomputes $G$ from the circuit. It checks sizes, ordering and range. With $P=\mathrm{diag}(p)$, form

$$
e=\|V^*V-I\|_F,\qquad f=\|\rho V-VP\|_F.
$$

Writing $V=A/S$ and $P=B/S$, the respective integer numerators are $A^*A-S^2 I$ over $S^2$ and $S G A-N A B$ over $NS^2$. The program uses unbounded integers, ceiling square roots and ceiling division. Reject if the upper bound for $e$ is at least one. Otherwise the unitary polar factor $W$ satisfies $\|V-W\|_F\le e$ because $|\sigma-1|\le|\sigma^2-1|$ for singular values $\sigma\ge0$. Since both $\rho$ and $P$ have operator norm at most one,

$$
\|\rho-WPW^*\|_2 \le \|\rho W-WP\|_F \le f+2e.
$$

The Hermitian eigenvalue perturbation bound encloses each ordered true probability in $p_j\pm(f+2e)$. [spectra.json](data/spectra.json) records the integer centers and a common outward-rounded radius per cut. The largest recorded radius is $79/S<4.50\times10^{-12}$. For graph states the binary cut rank gives an exact flat spectrum, with omitted coefficients zero.

For a given tail threshold, the first $k$ whose **lower** tail endpoint is below or equal to the threshold gives a necessary rank. The first whose **upper** endpoint meets it gives a sufficient rank for that cut. These endpoints are $1-\sum_{j\le k} p_j \pm k\,\mathrm{radius}$, intersected conceptually with $[0,1]$. The full dimension is always sufficient. All 385 thresholds at $1/400$ resolve without ambiguity. The separate sufficient global bound uses $1/(400(n-1))$ on each cut. Those cutwise sufficient ranks feed a single tensor train construction as proved in [Theorem 1](THEOREM.md).

## Exact error on saved approximations

The simulator keeps a mixed-canonical MPS, moving the center by QR between adjacent gates. At each two-site SVD it retains at most the requested cap and drops singular values at or below $10^{-13}$, keeping at least one. It renormalizes after truncation. Long graph edges use SWAPs to move one endpoint adjacent, then restore all site labels. The reported `sum_sqrt_tail` is a floating-point diagnostic. It excludes finite-precision arithmetic and final rounding.

To certify the actual output, round the real and imaginary coordinates of each core to signed integer multiples of $1/S$. Multiply these integer cores by balanced exact contractions. The common scale cancels. For ideal numerator $z$ and saved MPS numerator $w$, set $B=\|z\|^2\|w\|^2$, $A=B-|\langle z,w\rangle|^2$. Reject a zero norm. The verifier reports the least integer $d$ such that

$$
d^2 B\ge 10^{24} A.
$$

Thus $D\le d/10^{12}$ for the normalized saved state and $D>(d-1)/10^{12}$ if $d>0$. For each reported observable of norm at most one the absolute expectation error is at most $2D$. The verifier also computes both expectations directly as integer ratios and rounds the maximum absolute difference upward in units of $10^{-12}$. Spin observables are mean $Z$, mean nearest-neighbor $ZZ$ and mean $X$. The graph observable is the mean of stabilizers $X_i\prod_{j\sim i} Z_j$.

The [main archive](data/witnesses.npz) stores `family-n-t.cut.p` and `.v` for spin spectra and `family-n-t.cap.siteI` for MPS outputs. The [rounding archive](data/rounding.npz) stores `family-n-t.cap.I` for the separate full-vector SVD construction. No pickle is required. All arrays use signed 64-bit storage and are promoted to Python integers before certificate arithmetic.

## Scope

The check is exponential in $n$ and intended for these finite cases. It covers the saved dyadic state including all prior numerical errors relative to the exact target. It does not certify a hidden trajectory, implementation timing, physical noise, or unexecuted larger systems. Saved timing samples are checked for coverage and median consistency. Peak transient bonds and floating-point truncation logs are simulator instrumentation. The structural graph argument and analytic lower bounds are mathematical proofs, with small-case controls in [test_study.py](test_study.py).
