# Finite exchange obstructions

The setting here is algebraic. The operational quantum problem has a different error metric and an independent proof in [CHANNELS.md](CHANNELS.md). The notation follows the [Tate manuscript, section 2](https://github.com/openai/math/blob/25d68c071b4859f800ddbe07a3d51f37830104d2/preprints/The-Tate-conjecture-for-divisors-in-positive-characteristic-December-19-2026/build/main.tex), especially `lem:swap`, `lem:sumclosure` and `sec:rectangle`. All logarithms below are base two.

## 1. An elementary lower bound

Let $S$ exchange two $N$-dimensional factors and preserve spectator factors of dimensions $d_A,d_B$. Suppose $P=\sum_{i=1}^r A_i\otimes B_i$ across this cut. Over any field,

$$
\operatorname{rank}(S-P)\ \ge\ d_A d_B\max_{0\le k\le N,\ k\in\mathbb Z} k(N-rk).
$$

Restrict A's message input to a fixed $k$-plane, leaving its spectator unrestricted. The A output of $P$ lies in the span of the $r$ images of this subspace, of dimension at most $rkd_A$. Quotient the A output by that span. This kills $P$. The restricted swap fills all A coordinates and a $kd_B$-dimensional subspace at B. Its projected rank is at least $(N-rk)d_A kd_B$. The nearest integers to $N/(2r)$ suffice for $r>0$. The zero operator gives equality at $r=0$.

This also applies to a limit of sums with bounded error rank $R$. For each fixed test plane use the incidence variety of output subspaces of dimension $\min(rkd_A,Nd_A)$ for which the projected test has rank at most $R$. On Grassmannian charts the condition is determinantal. Projection to the operator space is closed by projectivity of the Grassmannian. One can extend the ground field first. The subspace may depend on the test plane.

One listed block of width $w$ has operator Schmidt rank at most $w^2$ by expansion in matrix units. A direct sum with types of dimensions $d_j$ uses at most $\sum_j d_j^2$ terms regardless of the repeat counts. Multiply these bounds for a product, including when decompositions change. Local maps cost one term. This test becomes weak when the product grows.

## 2. A sharp contraction bound

Over the complex numbers assume $\|P\|_{\rm op}\le1$. Write $D=N^2d_A d_B$. The normalized vectorization of $S$ has $N^2$ equal Schmidt coefficients $1/N$ across the two laboratories, each keeping its input and output indices. The spectators contribute local unit vectors. Orthogonal projection onto the first operator's Schmidt support and Cauchy–Schwarz give

$$
|\operatorname{tr}(S^*P)|\le D\sqrt{r}/N.
$$

Indeed $\|P\|_F\le\sqrt D$. If $S^*P$ agrees with identity on a space of dimension $D-R$, choose an orthonormal basis beginning there. The remaining $R$ diagonal entries have real parts at least $-1$. Thus

$$
R/D\ge (1-\sqrt r/N)/2.
$$

For $N=dt$, exchange the $d$ factors alone. This uses $r=d^2$ and misses a swap on the two $t$ factors. The antisymmetric space has dimension $t(t-1)/2$, giving equality for each such divisor. The program checks 64 cases by permutation cycles. Over complex numbers, approximation in Frobenius norm obeys a different bound $\|S-P\|_F^2/D\ge 1-r/N^2$ by the same projection. An arbitrary low-rank perturbation can have unbounded norm.

## 3. Conditional rectangle test at finite dimension

**Dependency.** Assume the compatible Euclidean prices of [Theorem 1.1, Euclidean geometry in the asymptotic spectrum of tensors](https://github.com/openai/math/blob/25d68c071b4859f800ddbe07a3d51f37830104d2/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/build/intro.tex). Use one spectral point for the entire comparison. Its price for a binary shared label is normalized mean width. The arithmetic conjectures in family 386 play no role in this hypothesis. To use only the finite-plane wire assumption instead, keep the gathering site on a horizontal side and apply the paper's tree argument. Interior gathering sites require the compatible theorem or an additional tree construction.

Let the two registers have log dimensions $a,b$, message log dimension $m$, and put their inputs at $(0,h),(0,0)$ and outputs at $(1,h),(1,0)$. Work with a fixed common finite set of sites. The swap has excess price over $a+b$ equal to

$$G=2m(\sqrt{1+h^2}-1).$$

The convex hull of all sites is the rectangle. The price scale is $\delta=1+h$ since projected widths of two perpendicular segments add. Equivalently, use the Gaussian maximum formula on the four corners. The more conservative comparison in `tree=True` uses the upper bound $2+h$ on the **same** compatible price scale, holding the other choices fixed.

For stage $i$ of duration $u_i>0$ with $\sum u_i=1$, embed A into identical rows of width $2^{w_i}$ with log expansion $p_i$. Send the width register to B at midpoint and return it. Straight wires occupy the remaining space. The resulting excess is bounded by

$$ P=\sum_i \left[u_i p_i+w_i(\sqrt{u_i^2+4h^2}-u_i)\right]. $$

If a type of size $d_j$ occurs $n_j$ times, $r$ identical rows need width $\sum_j d_j\lceil n_j/r\rceil$ for this layout. Embed whole copies, pad, and recover by local projection. Charge all padding. The function `row_layout` gives the unrounded width and bit ceiling, while `price` takes the declared widths and overheads. Each numerical sweep uses exact power-of-two factorizations without padding. A certificate for one proposed layout alone cannot exclude alternative implementations unless its costs upper-bound the entire class under test.

Suppose the additive correction has rank at most $2^{a+b-\ell}$. Gather both inputs to one site at time $(1-q)/2$, carry the rank factor horizontally for $q$, then expand to the outputs. Put $d=1-q$ and let $z$ be the fraction of the height from A to the gather point toward B. Its excess cost is at most

$$ E=a(\sqrt{d^2+4z^2h^2}-d)+b(\sqrt{d^2+4(1-z)^2h^2}-d)-q\ell. $$

The default $z=b/(a+b)$ minimizes the quadratic upper bound. For equal registers it minimizes the exact expression by symmetry and convexity. A zero correction simply drops the second summand below.

**Finite exclusion rule.** If

$$2^{(P-G)/\delta}+2^{(E-G)/\delta}<1,$$

the swap lies outside the Zariski closure of these sums. The spectral point is additive on direct sums. Folding the two copies at every site makes the sum a restriction. To pass to closure, take the $j$th tensor power at fixed ambient dimension $D_0$. The polynomial power map puts the target power in the span of powers of the sums. At most $\binom{j+D_0-1}{D_0-1}$ span generators are needed, including in positive characteristic by grouping monomials. Folding their direct sum incurs this polynomial factor in spectral value. Taking $j$th roots removes it. This preserves the sum of spectral values before taking logarithms. Finite unions of layouts with a common bound are allowed. In this argument all sizes and layouts are fixed before the power limit.

## 4. Growing schedules and an explicit constant

For $a=b=m\ge64$, take $h^2=1/m$, $q=z=1/2$. Suppose

$$\sum_i u_i p_i+\frac{2}{m}\sum_i\frac{w_i}{u_i}\le1/8.$$

Then **rank error at most $1/64$ of the full dimension is impossible** under the price hypothesis. Indeed $G\ge1-1/(4m)$, $P\le1/8$, $E\le2-6/2=-1$ and $\delta\le9/8$. The two normalized gaps exceed $3/4$ and $7/4$, so the sum is below one. Uniform unpadded stages of common width $2^w$ satisfy the condition whenever $L^2w\le m/16$. This permits the number $L$ of stages to grow. For positive heterogeneous widths choose durations proportional to $\sqrt{w_i}$ to minimize $\sum w_i/u_i$ by Cauchy–Schwarz. The schedule receipt compares widths with logs 1 and 4. For zero width absorb a purely local stage. The calculation does not assert optimality for the full objective with unequal padding.

More generally suppose the weighted padding vanishes and $C=\limsup_m\sum_i w_i/(m u_i)<1/2$. Set $A=1-2C$, $B=q/(1-q)$ and $h^2=x/m$. The symmetric gathering cost above baseline is at most $x/(1-q)+q\log_2\rho$, while the swap gain tends to $x$. The limiting upper bound for error fraction $\rho$ is

$$ 2^{-Ax}+\rho^q 2^{Bx}. $$

For a sufficient threshold maximize $(1-2^{-Ax})2^{-Bx}$ by setting $2^{-Ax}=B/(A+B)$. Every fixed fraction strictly below

$$\left[\frac{A}{A+B}\left(\frac{B}{A+B}\right)^{B/A}\right]^{1/q}$$

is excluded eventually. For $C=0$ and $q=1/2$ this gives $1/16$. With $q=1/3$ it gives $(2/(3\sqrt{3}))^3$. The finite sweep varies $x,q$ and can exploit the exact square roots. Equality in the threshold has no conclusion.

## 5. What the computations determine

Each price decision encloses square roots on a 48-bit grid, rounds each positive normalized gap down to multiples of $1/256$ and encloses its negative exponential from above using an integer 256th-power comparison on a 24-bit grid. A nonpositive gap contributes at least one and stops exclusion. Tests recompute every accepted witness independently using unrounded floating expressions as a diagnostic. The proof rests on the outward arithmetic.

Of 28 schedules per scale, 24 produced witnesses under each scale. Every paired success improved the smallest tested integer loss by four or five bits under mean width. At $m=64,L=2,w=1$, the loss moved from ten bits to five. The tested error fraction therefore grew by a factor of 32. Four schedules remained undecided on this grid. This is an improvement over our conservative implementation of the comparison, with no claim of a best possible threshold.

The elementary search enumerates all 65,536 binary $4\times4$ operators with error rank binned by operator Schmidt rank. The exact minimum errors at ranks $0,1,2,3,4$ are $4,1,2,1,0$. A budget of **at most** two includes the rank-one solution. Conflating exact rank with a cap would produce a false nonmonotonicity.
