# ARITH-AMPLIFICATION-07: nonzero-budget rigidity and artificial radial surplus

2026-12-14. Parent 56824f0cc018872f4476b90fd519d466b1ffd375 (PR #128, push and PR CI passed).

This campaign establishes two upper bounds for the actual multipartite spectral excess. The first is a general residue-defect theorem, without code or flattening-rank hypotheses. The second uses a two-shift enlargement of the low frequency bands to manufacture enough arithmetic surplus at arbitrarily small sensor scales. For the bands actually used by the primary digit construction it gives an extra factor O(log m/m). As an application, sufficiently strong affine squeezing of that entire construction cannot preserve growing excess. The universal quadratic barrier and an admissible subquadratic family with growing excess remain open.

## 1. Sources, assumptions and notation

Primary source inspected at commit 0a7d702ba75db81ba09de7600adeefcd637588c1 of openai/math, blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex

Relevant labels and line ranges: r:budget, r:admissible, r:normalized (Section 5); t:reveal; r:residue; r:interface (5501 onward); r:activation, r:sectorbounds, r:budgetB, r:gaincost (5813--6226); r:lowcost, r:eligible (6263--6382); high sensor shapes, r:boost and r:propagatecost (6383--6558); r:extraction (6559--6693); r:weightedbudget and r:deeper (6694 onward); low-digit bands in t:born (8943 onward), high-digit bands a:band (10558 onward). We use the stated transfer, activation, envelope, copying and extraction results of the primary source as mathematical inputs. No independent full proof verification or Lean formalization is claimed.

Fix a Galois number field K/Q of degree d, fixed eligible split digit prime q with principal place (alpha), automorphism h as in regular data, fixed H,J related by r:residue, and a finite centered integral label tensor T with n output lanes and full tag count m. The exact output height bound is h_y<=m log(q)/d+o(log m) for the growing-family corollaries. At each fixed instance the tag test holds for all sufficiently large allowed p at places with Frobenius h^-1, for every l in L^circ. No prime-excess hypothesis is used here. The original finite instance is kept fixed when choosing any further sensor scale, and the barred pressure limits are taken before passing to the growing family.

Put G=3/4, D=(1,0), s(P)=D.P, and dmu=half arc measure on the unit circle with integral s_+ dmu=1. Let K_i contain O and hold exact low signal x_i, whose residue is copied to V_i=v_i D. Define
    Delta_i(w) = integral (w s-h_{K_i})_+ dmu, w>=0.
Then Delta_i(w)=W(K_i union {wD})-W(K_i), nondecreasing, continuous, convex, Delta_i(0)=0. The allowance B_low=(log q) sum_i Delta_i(v_i). The full e_v uses final exact output copies at vD, 0<v<G. Let C be the original angular budget and C_tau the weighted budget of r:weightedbudget; h_i are log-width bounds, s_i<=inf S_i the frequency floors. Let B_K be the field-dependent bound log |alphabet(x_i)|<=B_K(1+h_i) from campaign 05.

## 2. A general residue-defect theorem (all centered label tensors)

For each i define D_i=max over residue values of the number of distinct exact x_i values in that residue fibre. This is a property of the actual finite alphabet and need not be a group homomorphism. Choose any l in L^circ and any v/G<tau<=1. Put
    vhat_i=min(v_i,G l/s_i),  w_i=tau vhat_i.
Then
    n e_v <= sum_i Delta_i(w_i) log D_i.                       (1)

Proof, with a reduction to zero-low rigidity. First extend the fixed-instance no-low theorem of campaign 06 from Q to fixed Galois K. It suffices that the no-low holding premises force tag m for the conjugated outputs h(y) at s=1, gap G' > 0, at all sufficiently large places with Frobenius h^-1. Rescale as in r:eligible and use r:interface to certify any finite group of two-clause output sensors of depth strictly less than G'. For each active facet the arithmetic gain is m times the sum of d_p log p times normalized local degrees over the selected places. That sum diverges as the finite prime list grows: the mean place weight on rational primes is 1/d by a:placeweight and the fixed-field Chebotarev prime theorem (the same partial summation used in r:boost). The sector norm bound of r:activation is finite and independent of that list. Therefore every activity vanishes, so each finite group has zero normalized H-pressure increment. Dense differentiability points and envelope continuity handle an arbitrary configuration with a strict depth margin. Exact extraction at any depth below G' follows by the characteristic-zero catalyst interpolation of r:extraction, with arbitrary error tolerance: choose the repetition count large, then the integral-basis box large compared with the common interpolation shifts, then a completely split auxiliary prime larger than the norm bound on differences in the box. A finite set of sensors of bounded slopes covers the logarithmic circle modulo this prime. This is the fixed-instance argument of campaign 06 with the source's integral-basis box in place of an interval. The exact labels h(y) and y are interchangeable. Thus appending outputs below G' costs zero in H.

Now append the original residue copies at v_i D to T over characteristic zero (they are ordinary basis labels). The reveal lemma bounds this total cost by B_low. Index the exact values in each residue fibre by an integer in [D_i], using an arbitrary fixed enumeration for each fibre. This index is known on K_i. At w_i D the residue is freely available by convexity, since w_i<=v_i and O belongs to K_i. Reveal the fibre index there at cost at most Delta_i(w_i) log D_i, recover exact x_i locally, and retain the exact copy.

In this augmented tensor, use only holding premises at gap G'=tau G. They imply every original holding premise at gap G. They also imply every original low premise at the chosen l: if l s(P) belongs to int S_i then s(P)>s_i/l, and if v_i s(P)>G, both v_i and G l/s_i have product with s(P) strictly larger than G. Thus w_i s(P)>tau G. The conjugated reduced low value is held at w_iD. All these implications hold on the compactification as well (the low premise has finite horizontal coordinate, and the support at a horizontal point only uses that coordinate). The original universal tag test gives the no-low tag implication for the augmented tensor at G'. Since v<G', the rigidity result just proved adds its exact outputs at zero H cost. Reduce coefficients, apply J<=H, and forget the exact low copies and fibre indices; the remaining tensor is T^+. Subtract H(T)+B_low. This proves (1).

Consequences:
* If all low exact alphabets inject into their residue alphabets, D_i=1 and e_v<=0 for arbitrary centered tensors. This extends the code-only injective-residue statement of campaign 06 to the multipartite setting.
* Taking tau down to v/G in (1) is justified by continuity. Since Delta_i(w_i)<=w_i integral_{s>0, h_{K_i}<=2v_i s} s dmu, it yields the universal bound
      n e_v <= v l B_K C.                                  (2)
  Optimize over l in L^circ. It uses neither conditional cut ranks nor an assumption that an averaged cut rank is spectral.
* By convexity Delta_i(w_i)<=min(1,G l/(s_i v_i)) Delta_i(tau v_i), giving
      n e_v <= G l B_K C_tau                               (3)
  for v<G tau<=G. These estimates have no multiplicity factor m. They are weaker than the code-specific bound of campaign 06 in that respect.

## 3. Artificial surplus via common logarithmic shifts

A second bound uses the full arithmetic machinery and does produce an inverse-m factor for a broad class of bands.

Write b=log q, E=log L^circ, E_i=log S_i. Thus |E_i|=b and |E|>=b-m^-3 in regular data, where bars here denote one-dimensional Lebesgue length. Choose a finite union A of compact intervals or points with 0 in A (two points suffice below). Define expanded bands by
    E^A=E+A, E_i^A=E_i+A,
    L^A=exp(E^A), S_i^A=exp(E_i^A),
    d_i(A)=|E_i^A|-b >=0.
They are finite unions of compact intervals. Let lmax=max L^circ and now set
    vhat_i=min(v_i,G lmax/s_i),  w_i=tau vhat_i,
    v/G<tau<=1.
Let hmax be the common output log-width bound in every embedding, and suppose
    m |E^A|/d - hmax > r > 0.                              (4)

Theorem (asymptotic form). For a family with fixed K,q,v,tau, m growing and hmax=O(m), with the actual tag test holding at every sufficiently large allowed prime at each finite instance, one has
    e_v <= (1/n) sum_i d_i(A) Delta_i(w_i)
                  + O_{K,v,tau}(m^2 exp(-r)+m^-2).          (5)
The constants in the remainder can also depend on the fixed uniform constant in hmax=O(m); it does not depend on the number of low signals, components of the expanded bands, the prime threshold, n, or sizes of earlier archimedean allowances. Auxiliary sensor scales are free to become arbitrarily small at each fixed instance. This is not a bound with sensors constrained to the original prime window X.

Fixed-instance form: choose an auxiliary completely split prime ell and extraction box/repetition count as described in Section 2. Then m^2 in the remainder can be replaced by 1+log ell, and m^-2 by any specified upper bound on the extraction error per lane plus an arbitrarily small sensor error. The argument fixes the box and ell before choosing the high sensor scales. It does not assert that arbitrary precision at fixed r is possible without changing ell or r.

### Proof: low sensor installation and certificate transfer

Install low sensors on the expanded bands S_i^A with slope w_i. The proof of r:lowcost applies without the fundamental-domain restriction: it uses only the integral over the band, and for each fixed finite union one can make the extra neighborhoods and slope errors arbitrarily small. More explicitly take finite logarithmic nets and the source tents
    W_c(s)=(1+eta) w_i s-(w_i/eta)|s-c|
at centers c in S_i^A. Their maximum is at least w_i s on a small neighborhood of S_i^A, is at most (1+eta)w_i s where positive, and vanishes outside a shrinking logarithmic neighborhood. The radial identity in r:lowcost gives total normalized pressure increment at most
    sum_i |E_i^A| Delta_i(w_i) + epsilon
for arbitrary epsilon>0. The finite list of sensors also has a finite prior archimedean allowance U in r:gaincost: use r:sectorbounds and r:pay at R=0 for every sensor. We do not require U to have any particular growth rate as m grows. There is no quasi-polynomial restriction on auxiliary masks or their scales in the cited source lemmas.

At a target horizontal momentum sigma>0 and prime p with p sigma in L^A, choose l in L^circ and a in A such that p sigma=e^a l. The same choice is used for all low signals. At any normalized momentum Q/sigma where the original low band condition holds,
    l s(Q)/sigma in int S_i
implies
    p s(Q)=e^a l s(Q)/sigma in S_i^A.
The Frobenius tag-one read from the installed low sensors on h(x_i) consequently has depth at least w_i s(Q). If the original copy-reach condition v_i s(Q)/sigma>G also holds, clipping preserves the strict threshold because s(Q)/sigma>s_i/l>=s_i/lmax. Thus w_i s(Q)>tau G sigma. Original holding constraints at gap G sigma are also implied by the smaller gap tau G sigma. Transport the virtual algebra by momentum dilation, and apply r:interface with the continuous gap tau G s. This supplies tag-m certificates on h(y) above depth tau G s on compact intervals of eligible horizontal momenta. The neighborhood buffer of the low tents ensures the same p works in a fixed small logarithmic neighborhood of a chosen target (keep l fixed, allow a small error in a). The argument is exactly the geometry of r:eligible with the expanded bands and clipped depths. Every prime list used is finite; transfer is applied to each place and the required closed active-set neighborhood. No count of primes is multiplied by the number of representations of a point of E^A.

### Proof: first-stage surplus at arbitrarily small scales

For fixed finite E^A and K, the prime theorem/partial summation in r:boost gives
    sum_{p sigma in L^A} d_p log p sum_{v|p,Frob_v=h^-1} n_v
       -> |E^A|/d  as sigma downarrow 0.
The convergence holds for all sufficiently small sigma, and the prime threshold and p>m are then satisfied. This uses no uniform analytic prime estimate in m. In view of the strict inequality (4), for all sufficiently small scales each active facet of a high sensor can obtain gain >=hmax+r. As in the primary construction, make the active sets short enough that the prime selected at one point certifies the entire closed neighborhood. Choose sensor depth strictly between v and tau G, uniformly bounded slopes, core of fixed positive logarithmic radius where W>=v s, cutoff S/2 and peak P_W<=c S. The piecewise-linear approximations of the two-clause tents in the source's high sensor shape construction give these properties and arbitrarily small active-set diameters simultaneously. Strict margins persist under the small perturbations needed for differentiability and a unique g_0.

Take one batch of n sensors at a time. With U a finite bound from the already fixed previous sensors, r:gaincost with its free parameter a=1 yields
    sum_new kbar <= U + exp(1-r) sum_new Dbar_f.
By r:sectorbounds and r:budgetB the batch costs at most
    c S U + 2c n exp(1-r).
The first term can be made arbitrarily small: choose the next S after all previous sensors are fixed. This sharper use of the free parameter costs O(n exp(-r)) per batch. If necessary use dense differentiability points with all margins preserved.

### Proof: cover the extraction period directly and cancel the original allowance

As in r:extraction, choose ell completely split with m^2<=log ell<=2m^2 for all large m (fixed-field Chebotarev). Fix a box Z of integral-basis coordinate radius exp(C_1 m) for sufficiently large fixed C_1, and a slightly enlarged box Z' of radius exp(C_1 m)(1+exp(-m)). The height assumption gives the alphabet bound and interpolation shifts used in the source; use B_rep=m^3. The total extraction error per lane from r:extraction is O(m^-2+exp(-m)), uniformly, and the box injects modulo ell. For fixed finite data an arbitrarily large box/ell and repetition count can be used instead.

Cover the log circle of circumference log ell by O(1+log ell) high sensor cores. Choose a representative of each center arbitrarily far to the left, subtracting multiples of log ell. This simultaneously achieves the required prime surplus, the batch's small-scale bound, and a summably small c S U term. There is no need for the two propagation stages of the primary proof: every batch receives the artificial surplus directly. The total high pressure increment per lane is O(m^2 exp(-r)), plus an arbitrarily small error. The bounded slopes ensure the interpolation index in r:extraction remains on a bounded segment, independent of the scales and number of facets.

Recover the exact output copies at vD by the source's catalyst and interpolation argument. Reduce at (alpha), recover the low residues at w_i D via r:frobread (S_i is contained in S_i^A and covers modulo q^Z), and delete the sensors. Finally extend each residue to v_i D by t:reveal. That last cost is at most
    (log q) sum_i [Delta_i(v_i)-Delta_i(w_i)].
Together with the low installation bound this is B_low+sum_i d_i(A) Delta_i(w_i)+epsilon. Subtract H(T)+B_low and divide by n. Taking the auxiliary errors as small as needed proves (5). We have only used the original universal tag condition and fixed-field prime theorem; the analytic off-line-zero hypothesis is absent.

## 4. A two-shift lemma and a multiplicity-dependent bound

Lemma (small shift of prescribed measure). Let E be a bounded finite union of intervals of length B>0. Define g(t)=|E union (E+t)|-|E|. For 0<h<=B,
    integral_0^h g(t) dt >= h^2/2.                         (6)
Proof. The left side equals Bh minus the integral of the overlap. Twice that overlap integral is the measure of ordered pairs x,y in E with |x-y|<=h. The monotone mass coordinate F(x)=|E intersect (-infinity,x]| pushes Lebesgue measure on E to Lebesgue measure on [0,B], and |F(x)-F(y)|<=|x-y|. The ordered-pair measure is therefore at most 2Bh-h^2, the corresponding interval measure. This proves (6). By continuity of g, for any 0<kappa<=B/2 there exists 0<t<=2kappa with g(t)=kappa: use h=2kappa in (6), obtain a shift with g>=kappa, and interpolate from g(0)=0. This argument is independent of component count and gap sizes.

Let delta_0=b-|E|<=m^-3, hslack=max(0,hmax-m b/d), choose r=5 log m, and set
    kappa=delta_0+d(hslack+r+1)/m.
Under the primary height bound, kappa=O(log m/m) and is below |E|/2 for all large m. Choose t by the lemma and A={0,t}. Then |E^A|=b+d(hslack+r+1)/m, so (4) holds.

The primary digit circuits use only two types of low bands: translates of log L (low-digit S_i=L/m), and single intervals of logarithmic length b (high-digit bands [s_i,q s_i]). For the first type, since E is contained in log L and their lengths differ by delta_0,
    d_i(A) <= g(t)+delta_0 <= 2 kappa.
Indeed the two unions differ in measure by at most 2 delta_0, and their original lengths differ by delta_0. For the interval type d_i(A)=min(t,b)<=2 kappa. This does not require that every component of L survive trimming or that L have few components. More generally for any log S_i with J_i components we have d_i(A)<=min(b,J_i t)<=min(b,2 J_i kappa). The exact d_i(A) may be far smaller than that generic bound.

For the two primary band types, (5) therefore yields
    e_v <= (2 kappa/n) sum_i Delta_i(w_i) + O(m^-2).
Using w_i<=tau G lmax/s_i and the indicator budget gives
    e_v <= (2 kappa tau G lmax/n) C + O(m^-2).               (7)
There is no factor B_K in this bound: the pressure cost of low-band installation depends on logarithmic band length and width increment. The weighted version is
    e_v <= (2 kappa G lmax/n) C_tau + O(m^-2)               (8)
by convexity of Delta_i, as in (3). In both cases the clipped slope removes any dependence on the potentially huge product v_i s_i. Under regular lmax<=m^xi, (7) gives
    e_v <= O(m^(xi-1) log(m) C/n)+O(m^-2).
Thus growing excess in this band subclass requires C/n=omega(m^(1-xi)/log m). An excess at least c sqrt(log m) requires C/n=Omega(m^(1-xi)/sqrt(log m)). For arbitrary bands the theorem retains their weighted log-growth costs; no component-independent inverse-m bound is claimed without a comparison to the chosen common shift.

## 5. Application: rigorous obstruction to strongly squeezed full assembly

Campaign 03 proved exact affine covariance of the full tag test under
    (x,y) -> (x+(5/2)y, lambda y),
and the original assembled digit family's transformed budget
    C_new/n <= lambda^2 m^(2+12xi).
Its low frequency bands are unchanged, and are precisely the two types of Section 4. Its height allowance, fixed q, field, and output depth v=1/100 are unchanged. Consequently, for the entire transformed tensor (not just its mirror seed),
    e_v(T_new) <= O(lambda^2 m^(1+13xi) log m)+O(m^-2).     (9)
In particular if lambda=m^(-3/5) (or any fixed exponent > (1+13xi)/2), the limsup of e_v is <=0. The aperture still has mass tending to one, and the entire tag test remains valid. This upper bound therefore rules out growing excess from sufficiently strong pure affine squeezing even if a different mirror witness were found. It does not exclude the milder lambda=m^-1/10 regime studied initially or a redesigned controller/circuit with different geometry and bands. It supplies a restricted obstruction, not a universal quadratic lower bound.

## 6. Status and next problem

PASS: general residue-defect upper bound with injective-residue rigidity; arbitrary-band artificial-surplus bound under the published pressure machinery; small-shift lemma; multiplicity-dependent bound for the actual source band types; obstruction to strong affine squeezing of the full original digit construction.
OPEN: a universal quadratic budget lower bound, the mild squeeze regime, and any admissible subquadratic/growing-excess family. The new bounds remain deductions from the published ATG/ERH lemmas, not a standalone verification of them.

A useful next task is to sharpen (5) using optimized shift sets and spectral loss from the joint mask rather than summing low-signal allowance independently. Another target is to derive an intrinsic tradeoff between the remaining near-linear lower bound (7) and the source's need for N independently masked digits, using a multipartite certificate that detects the controlled-permutation gap of campaign 06.

## Reproduction

Run node check.mjs. Exact finite regressions check the averaged translation-loss and rational shift-selection identities on unions of grid cells, trimming comparisons, interval growth, clipping and convex support bounds, arbitrary residue-fibre encodings and the exponent inequality. They are not computations of H,J, pressure limits, an independent proof of the primary analytic lemmas or Lean verification. No GPU/QPU/Colab used.
