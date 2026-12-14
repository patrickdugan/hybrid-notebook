# CL-TENSOR-05: CRT conductor strata and a linear low-conductor budget

Status: **LOW_CONDUCTOR_LINEAR / MIXED_AXIS_CONTROL / HIGH_CONDUCTOR_OPEN**.
Parent: CL-TENSOR-04 `f019b637cc31d87de2db7702ee2d10d917879cdd`. This is an independent continuation of the relaxed norm-fiber model, using the linear zero-mode theorem of CL-TENSOR-03. The main advance is a simultaneous bound on all low-conductor strata, including composite, even and bad moduli. The high-conductor estimate needed for a bounded average of 7-torsion is open. These are written elementary proofs with computational regressions, not Lean-certified results or a verification of DeepMind's work.

## 1. Uniform local curve and exact conductor projection

Fix an odd prime p>=5. In the dyadic discriminant window [X,2X), use squarefree g>=1, positive m, gm<=A=floor(sqrt((2X-1)/3)), and the parent enlarged domain (drop gcd(g,m)=1). For odd y set u=y, b=2; for even y set u=y/2, b=1 and require g,m odd. Require gcd(g,y)=1. Put q=u^2 and use the integer interval I_m of nonnegative w satisfying

    X u^2 <= b^2 g m^p - g^2 w^2 < 2X u^2.

The congruence is g w^2=b^2 m^p mod q with m,w units modulo q. When q=1 use the unique residue pair. The unit curve C_q has the injective parametrization

    m=g^(-1) r^2,  w=b g^(-(p+1)/2) r^p,  r in (Z/q)^*.

Indeed r=g w/(b m^((p-1)/2)); using the congruence gives both original coordinates. The formula works at every prime power, including 2, p and p-2, because b*g is a unit modulo q. Let F_q be the indicator of C_q on the residue torus. A Fourier pair (k,l) mod q has conductor c=q/gcd(k,l,q). For d|q, the orthogonal Fourier projection P_d onto conductors dividing d is the average over coordinate lifts from modulus d. Units reduce surjectively with phi(q)/phi(d) lifts, so

    P_d(m,w)=eta(q,d) 1_{C_d}(m mod d,w mod d),
    eta(q,d)=phi(q) d^2/(phi(d) q^2) <= d/q.

The inequality uses phi(q)/q <= phi(d)/d; it is equality when d and q have the same prime divisors. This extends the CL-TENSOR-04 projection to arbitrary d|q, even if primes are removed entirely. For c|q the exact conductor kernel is

    K_c = sum_{d|c} mu(c/d) P_d.

This follows from Mobius inversion of P_d=sum_{c|d}K_c. All statements hold pointwise for residue functions and after contraction against the actual curved integer domain. No rectangle partition or cross-modulus cancellation is required.

## 2. Both coordinate axes

The horizontal sector (l=0, including the constant) is R_q(m)/q, where R_q(m) is the number of w roots of the congruence at m. Thus its contribution Z=sum R_q(m)|I_m|/q is precisely the CL-TENSOR-03 linear zero mode, O_p(X). The parent root majorant was uniform over m, so the enlarged domain and the even-y restriction used here preserve the bound.

For the vertical axis (k=0), let V_q(w) count the r giving w under the pth-power coordinate map. This multiplicity is periodic with period T=gcd(q,p rad(q)), where rad(q) is the product of its distinct prime factors. At a prime ell different from p, membership in the pth-power image depends only on the residue modulo ell; the power map on principal units is bijective (also for ell=2, since p is odd). At ell=p, the unit group of Z/p^e is cyclic; for e>=2 the kernel size is p and membership is determined modulo p^2. For e=1 the map is bijective. The unit restriction and multiplication by a fixed unit preserve these periods. By CRT, V_q has the stated period, including q=1. It is nonnegative and has mean phi(q)/q. On any integer interval, complete periods cancel in the deviation from the mean and the remainder has absolute deviation at most T (its total full-period mass is at most T). Therefore

    |sum_{w in I_m} (V_q(w)/q - phi(q)/q^2)| <= T/q <= p/u.

This is the contribution of the nonconstant vertical axis. Sum over g,m and u<=b sqrt(g m^p/X), using sum 1/u=O(log(2X)) and sum_{g<=A} floor(A/g)=O(sqrt(X)log(2X)). The absolute aggregate bound is O_p(sqrt(X)log^2(2X))=o(X), without a character sum. This includes the exceptional p-adic sector and even moduli.

## 3. Simultaneous low-conductor theorem

For fixed g,m,u,b let L=|I_m|. Remove the horizontal axis from P_d and contract over w in I_m. Its deviation is

    D_d=eta(q,d) (N_d(m,I_m)-R_d(m)L/d),

where N_d counts the integer representatives of the R_d(m) admissible roots. Each residue differs from its interval mean by at most one. Hence |D_d|<=eta(q,d)R_d(m)<= (d/q) R_d(m). The exact nonhorizontal conductor contribution is Delta_c=sum_{d|c}mu(c/d)D_d. If both axes are removed, the same estimate holds with R_d(m)+1 in place of R_d(m): the vertical deviation of P_d is at most eta(q,d) T_d/d<=eta(q,d) by section 2. Thus the following bound holds for either nonhorizontal or mixed-only Delta_c.

For any H>=0,

    sum_{c|q,c<=H}|Delta_c| <= (4 H/q) tau_8(u).

To prove this, R_d(m)<=2*2^{omega(d)} for unit quadratic roots, including the 2-adic factor and d=1. Bound R_d+1 by 4*2^{omega(d)}. Drop c<=H in the remaining divisor-pair sum after using d<=c<=H. Its multiplicative factor at ell^e||u is

    sum_{j=0}^{2e} sum_{i=0}^j |mu(ell^(j-i))| 2^{1_{i>0}} = 8e.

For e>=1, 8e<=binom(e+7,7) (e=1 is equality, and the ratio of consecutive binomial coefficients exceeds (e+1)/e). Their product is bounded by tau_8(u), the number of ordered factorizations of u into eight positive integers. This improves over applying a separate absolute bound to every common-divisor projection without removing the axes. The inequality even allows arbitrary weights of modulus at most one on the selected strata, varying with g,m,u.

### Aggregate theorem

For 0<theta<=1, set H(u)=u^(1+theta). Sum the preceding inequality over all eligible norm-fiber triples, counting the two coordinate conventions separately. The elementary estimate sum_{u<=Y}tau_8(u) <= Y(1+log Y)^7 follows by summing over the first seven factors. Dyadic summation gives

    sum_{u<=Y} tau_8(u) u^(theta-1) <<_theta Y^theta log^7(2Y).

For m in a dyadic block [M,2M), u<=Y=2 sqrt(g(2M)^p/X). Summing over at most M integer m, then over blocks with gM<=A, yields

    sum_M M Y^theta <<_{p,theta} X^(1/2+theta(p-2)/4) g^(-1-theta(p-1)/2).

Sum over g; the exponent is strictly greater than one. Consequently the total absolute nonhorizontal (or mixed-only) low-conductor budget is

    O_{p,theta}(X^(1/2+theta(p-2)/4) log^7(2X)).

At theta=0, use the harmonic divisor sum O(log^8(2Y)) and the harmonic g-sum to obtain O_p(sqrt(X)log^9(2X)). These statements apply simultaneously to all moduli, without a squarefree restriction on u, and to all c<=H, not just a selected divisor for each u. Empty intervals contribute zero. All estimates use absolute values after grouping by exact conductor and removing axes; they do not assert absolute bounds on individual Fourier terms inside a conductor stratum.

At the critical theta=2/(p-2), replacing H by u^(1+theta)/log^7(2u) cancels the divisor logarithm in the dyadic u-sum (each block is O_{theta}(T^theta)). The resulting absolute budget is O_p(X). We may take the union with c<=u, whose budget is sublinear. In particular for p=7:

* c<=u: O(sqrt(X)log^9(2X)).
* c<=u^(4/3): O(X^(11/12)log^7(2X))=o(X).
* c<=u^(7/5)/log^7(2u): O(X).

The linear result includes the union of mixed lower-conductor sectors from arbitrary CRT factors, including bad and even prime powers. For good odd q it corresponds to common frequency gcd h=gcd(k,l,q) at least u^(3/5)log^7(2u). The unnormalized critical cutoff u^(7/5) has only the proved X log^7(2X) bound here. The displayed estimates are asymptotic and their constants are not optimized.

## 4. Exact CRT conditioning and its sign problem

For q=prod q_ell with q_ell=ell^(2e), let c=prod ell^j. Because eta and the curve indicator factor across coprime moduli, the conductor kernel is the tensor product of local factors

    K_{q_ell,0}=P_{1}^{(q_ell)},
    K_{q_ell,j}=P_{ell^j}^{(q_ell)}-P_{ell^(j-1)}^{(q_ell)}  (j>=1).

In particular at full conductor c=q the local factor is

    1_{C_{ell^(2e)}} - (1/ell) 1_{C_{ell^(2e-1)}}.

It vanishes if the lower congruence fails. Otherwise it is 1-1/ell for a successful lift and -1/ell for a failed lift. The sign of the global kernel is (-1)^s, where s counts failed lifts, provided all lower congruences hold. This supplies an exact conditioning rule for any small-factor split; the curved domain couples the local variables, so the product identity by itself supplies no independence. A pointwise obstruction is q=225, p=7, g=1, b=2, (m,w)=(1,17): it lies off C_q but both lower congruences hold, and the full-conductor kernel equals (+1/15). Thus even the sign of the primitive-sector contribution off the full curve is not uniformly negative. This is a residue-torus counterexample, not a claim about the sign of an arithmetic window.

For good local primes ell not dividing 2p(p-2)g, a primitive frequency pair at conductor ell^a, a>=2, must have both coefficients units for a nonzero complete curve sum. If exactly one is a unit, the derivative of k g^-1 r^2+b l g^(-(p+1)/2)r^p is a unit at every unit r. Summing over the top-digit orbit r+ell^(a-1)t cancels exactly. This is a useful local support restriction for high-conductor CRT conditioning; the bad local factors are retained exactly by the preceding kernels. At full good odd conductor the algebraic stationary-phase formula and rational-root budget from CL-TENSOR-04 remain applicable. The nonrational algebraic roots and high-conductor composite terms still need signed cancellation.

## 5. Exact finite checks

The standard-library Python program computes every conductor stratum through root lifting, exact rational projection weights and Mobius inversion. Independent direct Fourier sums on small tori check both the nonhorizontal and mixed-only definitions (complex floating point is used only for this test). Explicit enumeration checks all divisor projections, vertical periods including p-adic factors, CRT kernel factorization including even and bad prime powers, the off-curve positive example, top-digit orbit cancellation, the divisor majorant for u<=1000, and interval endpoints. All seven unittest groups passed. Every finite fiber used in the census satisfies the exact rational telescoping identity sum_c Delta_c=raw-horizontal and the local cutoff inequality for c<=u^(4/3). The four windows total 35,275 eligible integer interval instances. These are relaxed raw unsigned counts, not class-group counts. Aggregate diagnostics are floats rounded to ten decimals from exact local fractions.

| X | instances | raw | horizontal | abs budget c<=u^(4/3) | signed low contribution | high residual |
|---:|---:|---:|---:|---:|---:|---:|
|32|39|2|7.379946|1.149019|-0.325272|-5.054674|
|128|801|42|63.346620|10.081599|0.213504|-21.560125|
|512|7475|199|253.823834|32.091803|-1.425503|-53.398330|
|1024|26960|460|616.089702|83.021033|-1.243375|-154.846327|

In the final window 229 of 460 raw counts come from even y and 207 have gcd(u,2p(p-2))>1. The high residual is negative in these four windows. This is finite evidence only; there is no asserted sign theorem. The local cutoff bound uses the exact sum of absolute contributions over instances and conductors, not cancellation between instances. The numerical residual removes the horizontal axis and c<=u^(4/3) nonhorizontal terms; it still includes any vertical terms outside that cutoff.

## 6. Reproducibility and remaining gate

Run `sha256sum -c SHA256SUMS`, `python study.py -v`, and `python study.py --receipt > replay.json`, then compare with receipt.json (integer fields exact; decimal diagnostics tolerance 1e-8). The full receipt replay matched byte for byte locally. No GPU or random sampling. The upstream PDF retry failed with curl error 6 (raw.githubusercontent.com DNS resolution); Lean/Lake are absent. The prior DeepMind formalization audit remains blocked. No claim of priority or improvement to the known full class-group estimates.

Let H(u)=max(u,u^(7/5)/log^7(2u)) for p=7. Remove the horizontal and nonconstant vertical axes and the mixed conductor strata c<=H(u). All of these contributions are now O(X). The sufficient remaining acceptance gate is the one-sided signed sum of mixed strata c>H(u), bounded above by O(X) over the enlarged curved domain; the rational good full-conductor branch can be separately removed using CL-TENSOR-04. The next attack should exploit the exact local signed lift kernels in section 4, keeping their parity and the arithmetic domain together, rather than assume CRT factors are independent. This gate is equivalent to a linear bound for this enlarged raw count, because the removed contributions are bounded in absolute value (including the nonnegative horizontal sector). It is stronger than what is needed for actual torsion, whose filters can only reduce the raw upper count.

References for context: Heath-Brown and Pierce, *Averages and moments associated to class numbers of imaginary quadratic fields*, Compositio Math. 153 (2017), doi:10.1112/S0010437X1700728X; Hooley, *On the location of the roots of polynomial congruences*, Glasgow Math. J. 32 (1990), doi:10.1017/S0017089500009393. General polynomial-root distribution results do not automatically give the needed growing-frequency, square-modulus, curved-domain estimate. Upstream release: https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md.
