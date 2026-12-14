# CL-TENSOR-07: conditional lift covariance, all-modulus shift control, and a marginal obstruction

Status: **CONDITIONAL_SHIFT_LINEAR / LIFT_COVARIANCE_EXACT / MARGINAL_TRANSFER_FALSE / ARITHMETIC_TRANSFER_OPEN**.
Parent: CL-TENSOR-06 `ca9a28b77d45c65131e471bbb67b0021ba9145fe`. This is a written-proof study of its enlarged norm-fiber domain. We retain the parent linear horizontal (zero-mode) theorem. The independent conditional-shift experiment below is a null model with the original curved windows held fixed. The actual arithmetic corresponds to the single deterministic shift s=0. A linear bound for that shift, and therefore a full bounded average of 7-torsion, remains open. No priority claim, Lean certification, or verification of DeepMind's proofs is made.

## 1. All-modulus conditional shift identity

Fix odd prime p>=5. Use g,m,b,u as in CL-TENSOR-05: squarefree g, gm<=A=floor(sqrt((2X-1)/3)), b=2 for odd y=u, b=1 for even y=2u (then g,m odd), gcd(g,u)=1. Write q=u^2 and let I be the integer interval of nonnegative w satisfying

    X u^2 <= b^2 g m^p - g^2 w^2 < 2X u^2.

Set h=gcd(4p,u), v=u/h, d=uh. For s uniform modulo v define

    Y_s = # {w in I: gcd(m+4us,u)=gcd(w,u)=1,
                       g w^2 = b^2 (m+4us)^p (mod q)}.

For u=1 take the unique residue class; for gcd(m,u)>1 and u>1 all counts vanish. The actual relaxed unsigned count is Y_0. The window I depends on the original m and is held fixed when shifting its residue argument. This changes the model and is essential; m+4us need not be an eligible leading coefficient.

**Theorem 1 (exact mean).** With N_d(m,I) the number of w in I on the unit residue curve C_d,

    E_s Y_s = (h/u) N_d(m,I) = P_d(m,I),

where P_d is the CL-TENSOR-05 conductor projection on d|q, contracted over I.

Proof: expand modulo u^2. The congruence reduces to

    g w^2-b^2 m^p = 4u b^2 p m^(p-1) s (mod u^2).

The coefficient after dividing by u has gcd h with u, since b,m are units. For fixed admissible w, there is exactly one solution s mod v iff g w^2=b^2 m^p mod uh. Thus the success probability is 1/v=h/u on that projected curve, zero otherwise. Because d and q have identical prime support, the projection coefficient eta(q,d)=d/q=h/u. The identity covers 2-adic and p-adic factors, including u=1; it requires no stationary-phase estimate. In particular, the exceptional primes only enlarge d by the bounded factor h<=4p.

**Root stability.** The number R=R_q(m) of roots mod q is unchanged under m -> m+4us. For odd prime-power factors it depends on the unit square character mod the prime. At 2-adic factors m+4us=m mod 8 when u is even; the root multiplicity of a unit square congruence mod 2^k is determined by mod 4 for k=2, or mod 8 for k>=3. The case u=1 is trivial. Applying Theorem 1 to a full q-period now gives R_d(m)=R_q(m)=R.

Let L=|I| and Z=RL/q, the horizontal contribution. Then

    |E Y_s-Z| <= h R/u.

Each of the R residue roots mod d has interval discrepancy at most one. Furthermore write L=q floor(L/q)+r and split the interval into complete q-periods and one remainder. All complete periods contribute the deterministic constant R floor(L/q); the remainder W_s is between 0 and R. Thus

    Var(Y_s)=Var(W_s) <= E(W_s^2) <= R E W_s <= R E Y_s.

The shared s is retained across all roots of a single tuple. No independence between those roots is assumed. The variance is computed exactly in the finite study by assigning each eligible remainder representative to the unique successful s mod v.

## 2. Global conditional-shift theorem

Choose independent uniform s for each tuple (g,m,b,u) in the enlarged dyadic domain, and sum Y= sum Y_s. For fixed p,

    E Y = Z(X) + O_p(sqrt(X) log^3(2X)) = O_p(X),
    Var(Y) <<_p X log^3(2X).

Proof: R<=4*2^omega(u) <=4 tau(u), h<=4p, and all u<=Y_max=b sqrt(g m^p/X), polynomial in X. Summing tau(u)/u costs O(log^2(2X)); there are O(sqrt(X) log(2X)) pairs (g,m). This proves the mean comparison using CL-TENSOR-03's linear Z(X). For the variance, independence of tuple shifts gives the sum of variances. R^2<=16 tau_4(u), where tau_4 is the four-fold divisor function. The parent interval length bound is L/u^2 << X/(g sqrt(g m^p))+1/u^2. The local variance bound therefore costs at most a constant times

    sum_{u<=Y_max} tau_4(u) [X/(g sqrt(g m^p)) + 1/u].

The elementary divisor estimates sum_{u<=T} tau_4(u) << T log^3(2T), sum_{u<=T} tau_4(u)/u << log^4(2T) follow by expanding the ordered products. The first term costs O_p(sqrt(X) log^3(2X)/g) for each (g,m); summing m<=A/g and g yields O_p(X log^3(2X)). The second costs O_p(sqrt(X) log^5(2X)), absorbed by the first. Both coordinate conventions are included.

Chebyshev gives Pr(|Y-EY|>t) << X log^3(2X)/t^2. For t=X this is summable over dyadic X; the first Borel-Cantelli lemma implies Y=O_p(X) almost surely along the dyadic sequence in this null model (no cross-window independence required). The actual arithmetic phase s=0 has no such randomness. The result does not imply a bound for Y_0. Since d<=4pu, the mean projection lies entirely in the low-conductor range asymptotically, as expected from CL-TENSOR-06. In fact Y_0-P_d is the exact sum of conductor strata c not dividing d; the horizontal contribution cancels by root stability. Bounding its total one-sided value by O(X) is an equivalent remaining gate for the enlarged raw count.

## 3. Exact fully centered lift covariance

First suppose u is odd and coprime to 2pg, and fix a unit lower root w0 mod u, with gcd(m,u)=1. For a shift by us, the lifted root w=w0+u t satisfies

    t = beta + alpha s (mod u),
    beta = (b^2 m^p-g w0^2)/u * (2g w0)^(-1) (mod u),
    alpha = b^2 p m^(p-1) * (2g w0)^(-1) (mod u).

Here alpha is a unit, so using 4us instead multiplies alpha by a unit and leaves the uniform law unchanged. The interval in t is exactly J=[ceil((lo-w0)/u), floor((hi-w0)/u)] with length T. The formula follows by expansion modulo u^2. If u is squarefree, the full-conductor local kernel at each prime ell|u, restricted to the lower root, is

    1_{t mod ell = x mod ell} - 1/ell,

where x is the successful lift digit. Their contraction over J is the fully centered CRT kernel

    C_u(x;J)=sum_{t in J} prod_{ell|u}(1_{t=x mod ell}-1/ell).

For uniform x mod u, E C_u=0. Writing r_d=T mod d, for squarefree u>1 we have the exact variance

    Var(C_u) = u^(-2) sum_{d|u} mu(u/d) r_d(d-r_d).        (1)

This formula also holds as a purely finite kernel identity for squarefree even u, without interpreting it via the odd-modulus lift map. To prove it, multiply two kernels and average over each independent local coordinate. The covariance factor is (1_{t=t' mod ell}-1/ell)/ell. Expanding over divisors d gives u^(-2) sum_d mu(u/d) d A_d(T), where A_d counts ordered pairs of positions equal mod d. If T=qd+r_d, then A_d=d q^2+2q r_d+r_d=T^2/d+r_d(1-r_d/d). The T^2 terms cancel by the divisor sum of mu. Formula (1) follows. Equivalently C_u is the orthogonal projection of the interval's residue-count vector onto the subspace centered in every prime coordinate; complete u-periods vanish, so Var(C_u)<= (T mod u)/u by contraction of the Euclidean norm. If T<=min_{ell|u} ell, (1) simplifies to [T phi(u)+T(T-1)mu(u)]/u^2, since distinct t in that short interval never coincide mod any prime factor.

### Two-block spectral theorem and sharp marginal coupling

Take coprime a,b>1 (here b is a CRT block, unrelated to the norm-equation factor), and T<min(a,b). Let M be the a-by-b matrix of residue occupancies (i,j)=(t mod a,t mod b) over J. It is a partial matching of size T. Let P_a=I_a-J_a/a and P_b=I_b-J_b/b, with J_a,J_b all-ones matrices. For prime blocks the centered matrix C=P_a M P_b is the full-conductor kernel on the lower-root digit interval; for composite blocks it is the corresponding two-block centered kernel. Its nonzero squared singular values for T>0 are

    1 (multiplicity T-1), (1-T/a)(1-T/b) (multiplicity 1).

Indeed M=UV^T for coordinate embeddings U,V of the T matching vertices. The two T-by-T Gram matrices U^T P_a U=I_T-J_T/a and V^T P_b V=I_T-J_T/b commute and are positive definite. Their product has the stated eigenvalues, which are the nonzero squared singular values of C. Thus for T>=2 the unnormalized Euclidean operator norm is exactly one, even as both moduli grow. At T=min(a,b) the last value becomes zero. A pointwise operator-norm contraction on every short interval is impossible.

For any joint distribution of lift digits (x_a,x_b) with uniform marginals,

    Pr((x_a,x_b) is in the matching) <= T/max(a,b).

The bound is attained: put min(1/a,1/b) mass in each matching cell, then fill the remaining nonnegative marginal deficits by their normalized product. The selected cells have a saturated row or column, so the fill adds no mass to them. Independent marginals would instead give T/(ab); uniform marginals alone allow an inflation factor min(a,b). For T<=min(a,b), the expected centered covariance under the maximal coupling is T/max(a,b)-T/(ab), since the two individual expected occupancies are T/a and T/b. This is sharp. The result is a concrete obstruction to replacing a joint CRT lift estimate by two separate marginal equidistribution estimates.

## 4. An asymptotic obstruction at the actual 7-torsion counting scale

The preceding obstruction persists even while retaining the arithmetic lower roots and curved windows. Take p=7,g=1,b=2 and m a perfect square in [sqrt(X)/2,3sqrt(X)/5]. There are order X^(1/4) such m. Take distinct primes ell1,ell2 in [X^(5/8)/5,X^(5/8)/4], and u=ell1 ell2. For large X, m<min(ell1,ell2), gm<=A, and u is good and odd. The prime number theorem gives order X^(5/4)/log^2 X such unordered pairs. The lower congruence has four roots since 4m^7 is an integer square and m is coprime to u.

The chosen constants ensure 4m^7-2Xu^2 is positive and comparable to X^(7/2). Subtracting the square-root interval endpoints shows L=|I| is of order X^(7/4), so for each lower root the interval J of lift digits has T=L/u+O(1) of order X^(1/2), strictly below both prime factors for large X. For one chosen lower root, use the sharp matching coupling of section 3 on its lift digit x. Pull this law back through the unit affine map s -> beta+4alpha s mod u. Both marginals of s at ell1,ell2 are uniform. For every other lower root the lift digit also has uniform marginals, since its affine coefficient is a unit at both primes. The local curve congruences and the original curved windows are retained, but the joint shift law is now adversarial rather than uniform on the product. It may vary with the tuple.

The expected raw count for the selected root is at least T/max(ell1,ell2) of order X^(-1/8). Other roots add nonnegative counts. Hence over this subfamily the adversarial expected total is

    Omega(X^(11/8)/log^2 X).

It exceeds any fixed multiple of X eventually, despite exact uniformity of every one-prime lift marginal for every lower root. This countermodel is for the proposed marginal-based proof strategy, not a counterexample involving actual class groups. It uses shifted residues m+4us with the original windows transported unchanged. The true arithmetic uses s=0. A valid transfer requires quantitative joint correlation control, or another estimate that uses the arithmetic dependence of the phase and interval; the low-conductor and single-factor information alone cannot supply that transfer.

## 5. Exact regression and finite diagnostic

The standard-library Python study checks affine lifts against independent modular root enumeration, all-u conditional distributions (including powers of 2 and p), the CRT variance formula against brute-force uniform phases, exact Gram matrix polynomial identities and trace moments for the spectrum, and sharp couplings with exact rational marginals. Seven unittest groups passed. Each scan checks the original raw count against the parent root enumeration, the exact projected mean, root stability and the variance inequality. Five dyadic windows contain 116,757 interval instances in the enlarged domain, including nonunit m with zero counts and u=1. No random draws are used. All local counts, probabilities and variances are exact rationals; aggregate display sums are floating diagnostics. The parent counts for X<=1024 are reproduced.

| X | instances | actual raw | horizontal | conditional mean | conditional variance | (raw-mean)/sqrt(var) |
|---:|---:|---:|---:|---:|---:|---:|
|32|39|2|7.379946|6.762979|4.612152|-2.218|
|128|801|42|63.346620|63.190421|37.912678|-3.441|
|512|7475|199|253.823834|252.397559|146.409256|-4.413|
|1024|26960|460|616.089702|611.318378|405.775588|-7.512|
|2048|81482|914|1122.441469|1120.538464|768.336684|-7.451|

At X=2048 the good odd sector has 48,046 instances and raw 547 against conditional mean 676.671519; the good balanced semiprime sector has 2,315 instances, raw 10 against mean 21.954296. The longest sector g*u>sqrt(X) has raw 615 against mean 821.678799. The standardized gap in the table uses the independent-shift model's variance only as a scale; it is not a p-value for the deterministic arithmetic, which need not follow the shift law. The negative discrepancies indicate a systematic finite difference worth investigating; they do not establish a limiting sign. Exact local identities and countermodels, not the numerical signs, prove the results.

## 6. Reproducibility and next gate

Run `sha256sum -c SHA256SUMS`, `python study.py -v`, `python study.py --receipt > replay.json`, and compare replay with receipt.json (integer fields exact, decimal aggregates 1e-8 tolerance). Python 3.10+, standard library only. The byte-identical CL-TENSOR-05 `parent.py` provides the independent root and interval routines. A complete archive and SHA-256 manifest accompany this checkpoint. The upstream DeepMind manuscript retry again failed with curl error 6 (raw.githubusercontent.com DNS resolution), and Lean/Lake are absent. The upstream release README was accessible and lists its formal scopes. No new 7-torsion asymptotic or Lean certification is claimed. Background: Heath-Brown and Pierce, Compositio Math. 153 (2017), doi:10.1112/S0010437X1700728X; pinned DeepMind release https://github.com/google-deepmind/superhuman/blob/40c1a885f5c9a8fee7fd857fce1d661ceb8210d9/cohen_lenstra/README.md.

Next: derive an arithmetic bilinear estimate for matched lift digits on balanced semiprime moduli. The exact phase for a chosen lower root is beta at s=0. The short-interval matrix has norm one and the maximal uniform-marginal coupling provably violates the required scale, so a successful argument must bound the joint occupancy itself using the actual congruence and boundary. For prime moduli the remaining issue is the distribution of the single deterministic lift digit. An unconditional O(X) bound for the total one-sided Y_0-P_d across all tuples remains the acceptance gate.
