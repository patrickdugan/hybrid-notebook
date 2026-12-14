# CL-TENSOR-06: denominator averaging and sparse high-conductor tails

Status: **CRITICAL_CUTOFF_LOG6_GAIN / POWERFUL_TAIL_SUBLINEAR / GENERIC_HIGH_CONDUCTOR_OPEN**. Parent: CL-TENSOR-05, `812706591fc2b5c747b876df687de23a55d49e21`. This is independent research on the enlarged norm-fiber domain of the previous campaigns. The results below are written proofs with finite regressions. Neither a full bounded 7-torsion average nor Lean certification is claimed. The DeepMind manuscript and archives remain unavailable in this runtime (GitHub DNS failure and no Lean/Lake installation). The parent reductions and their hypotheses are retained.

## 1. Refine the conductor envelope before averaging

Use the notation of CL-TENSOR-05: q=u^2, g squarefree, gm<=A=floor(sqrt((2X-1)/3)), b in {1,2}, u<=b sqrt(g m^p/X). For fixed m the projected nonhorizontal discrepancy satisfies |D_d| <= (d/q) R_d(m). With both axes removed the bound is (d/q)(R_d(m)+1). Exact conductor strata satisfy Delta_c=sum_{d|c} mu(c/d)D_d. We bound the sum of their absolute values, not the individual Fourier coefficients inside them.

For a fixed odd prime p>=5, g>=1, dyadic M,U>=1, and H>=1, with H <= C M^K for fixed C,K, the following improves the parent tau_8 envelope:

    sum_{M<=m<2M} sum_{U<=u<2U} sum_{c|u^2,c<=H} |Delta_c(m,u)|
        <<_{C,K,p} M (H/U) log(2H).                         (1)

All sums can be restricted to the eligible m,u and either coordinate convention; constants are independent of g. The interval in w may depend arbitrarily on m,u. Only the eligibility restrictions of the parent local curve and the interval-discrepancy bound are used. The polynomial restriction on H will hold in every norm-fiber block below.

For c=a*b^2 with a squarefree, let j(c)=ab, the least positive integer with c|j(c)^2. Then c|u^2 iff j(c)|u. The number of u in [U,2U) with that divisibility is at most 2U/j(c), including when j(c)>2U. Bounding u^{-2} by U^{-2}, and expanding the triangle inequality over c,d, reduces (1) to weighted sums of d/j(c) with c<=H, d|c and c/d squarefree. At eligible d, the unit quadratic-root bound is

    R_d(m) <= 4 prod_{ell odd prime|d} (1+(gm/ell)) = 4 B_g(m,d),

where (./ell) is the Legendre symbol. The majorant is nonnegative even on ineligible m. The additive 1 for the mixed version is handled as a separate constant term. We may therefore enlarge the m-sum to the full block before expanding B into characters. Put

    C_h(H)=sum_{c<=H} sum_{d|c, mu(c/d)^2=1, h|rad(d)} d/j(c)

for odd squarefree h, including h=1. It suffices to prove

    C_h(H) << (H log(2H)/h) prod_{ell|h}(2+1/ell).          (2)

### Denominator switching proof

Write d=a*b^2 with a squarefree, and c=d*t1*t2 with t1|a, t2 squarefree, gcd(t2,a)=1. Then j(c)=ab*t2 and d/j(c)=b/t2. For h|ab, cover the condition by h=h_a*h_b, h_a|a and h_b|b, summing over all h_a|h; multiple covers are harmless. For fixed a,t1,t2,h_b, the sum of b over multiples of h_b with b<=sqrt(H/(a*t1*t2)) is at most H/(a*t1*t2*h_b). Including the factor 1/t2 and summing a over multiples of lcm(t1,h_a) costs at most

    H log(2H)/(t1*t2^2*h_b*lcm(t1,h_a)).

Dropping the remaining coprimality and squarefree restrictions on a,t2 enlarges this positive sum. The t2-sum converges. The t1-sum over squarefree t1 obeys

    sum_{t1} 1/(t1*lcm(t1,h_a))
      = (1/h_a) prod_ell (1+gcd(ell,h_a)/ell^2)
      <= C/h_a * prod_{ell|h_a}(1+1/ell).

Summing over h_a|h gives exactly the factor prod_{ell|h}(2+1/ell) in (2). This proves the denominator estimate, uniformly in all the stated parameters.

### Weighted quadratic character lemma

Let S_h=sum_{M<=m<2M}(m/h). For odd squarefree h, w(h)=prod_{ell|h}(2+1/ell)<=3^{omega(h)}. We need

    sum_{h<=H, h odd squarefree} w(h)|S_h|/h <<_{C,K} M.  (3)

The term h=1 is M. On a dyadic block Q<=h<2Q, h>1, Polya-Vinogradov for the primitive Jacobi character gives |S_h| << sqrt(Q) log(2Q). Since w(h)<=tau_3(h), the weighted block costs O(sqrt(Q)log^3(2Q)). For larger Q use Cauchy-Schwarz. The sum of w(h)^2 over squarefree h in the block is O(Q log^8(2Q)), by w^2<=tau_9. The unweighted sum of |S_h|^2 over these h is bounded by the sum over all odd h in the block. Expanding over m,m', the square products mm' cost O(Q M log(2M)): group the pair by its common squarefree kernel. For nonsquare mm'=t*v^2 with squarefree t>1, quadratic reciprocity and inclusion-exclusion for gcd(h,v)=1 reduce the odd h-sum to at most tau(v) primitive-character sums on odd multiples of divisors. Polya-Vinogradov bounds this by O(t^{1/2}tau(v)log(2t))=O(M log(2M)). Thus the second moment is O((QM+M^3)log(2M)), just as in CL-TENSOR-03. The weighted Cauchy bound is O(log^4(2Q) sqrt((M+M^3/Q)log(2M))). Split at Q=M^{3/2}; sum the small-block bound geometrically and the large-block bound over O_{C,K}(log(2M)) blocks. Both cost O_{C,K}(M^{3/4}log^6(2M))=O_{C,K}(M). This proves (3). In the expansion of B_g the factor (g/h) has modulus at most one; the constant 1 is covered by C_1(H). Combining (2),(3) and the factor 2/U proves (1), including both mixed and nonhorizontal versions.

## 2. Critical cutoff: remove six logarithmic losses

In a fixed g,M block put Y=2 sqrt(g(2M)^p/X). The constraint gM<=A implies Y<<_p M^{(p-1)/2}, so every dyadic U<=Y has the polynomial restriction required in (1). For 0<theta<=1 choose H(u)=u^{1+theta}. On [U,2U), (1) costs O_p(M U^theta log(2U)). Summing dyadically over U and then M,g as in CL-TENSOR-05 gives

    sum_{g,m,u} sum_{c<=u^{1+theta}} |Delta_c| 
        <<_{p,theta} X^{1/2+theta*(p-2)/4} log(2X).

Indeed sum_M M Y^theta << X^{1/2+theta*(p-2)/4} g^{-1-theta*(p-1)/2}, whose g-sum converges. For theta=0 the harmonic dyadic sum costs O(M log^2(2Y)), giving O_p(sqrt(X)log^3(2X)) after the g-sum. At theta=2/(p-2), using H(u)=u^{1+theta}/log(2u) instead cancels the one remaining logarithm in (1). We may take the union with c<=u. For p=7 this yields the unconditional bound

    sum_{g,m,u} sum_{c<=max(u,u^{7/5}/log(2u))} |Delta_c| << X.

The parent cutoff was max(u,u^{7/5}/log^7(2u)); the new threshold is asymptotically larger by log^6(2u). The unnormalized cutoff u^{7/5} has an O(X log(2X)) estimate. The bound is simultaneous, covers all CRT factors and both coordinate conventions, and is valid on the actual curved integer intervals. In terms of the common frequency gcd, the controlled sector now extends down to order u^{3/5} log(2u) rather than u^{3/5} log^7(2u). Constants are not optimized.

### A logarithm is intrinsic to the bare positive divisor envelope

For fixed 0<theta<1 and H=floor(U^{1+theta}), define B(U,H)=sum_{U<=u<2U} sum_{c|u^2,c<=H} c/u^2. Then B(U,H) is of order (H/U) log U, with constants depending on theta. The upper bound follows by switching c=a*b^2 as above, summing b and then 1/a. For the lower bound take squarefree a<=U^2/(16H) and b between sqrt(H/(4a)) and sqrt(H/a). Then ab<=U/4, so the number of u multiples of ab in [U,2U) is >=(3/4)U/(ab). Each (a,b) contributes at least a constant times b/U. Summing b gives order H/(a U) for large U, and the harmonic sum over squarefree a is of order log(U^2/H)=(1-theta)log U up to constants, by the positive density of squarefree integers. Each c is represented uniquely, so there is no duplicate counting. This is a sharp scale for the bare nonnegative envelope, not a lower bound on the actual signed discrepancy. Removing the last log from the unnormalized cutoff requires more arithmetic information than this envelope.

## 3. A genuine high-conductor sector controlled in absolute value

Let V_k(u)=prod_{ell^e||u,e>=k} ell^e denote the k-full part of u, k>=2. Fix 0<rho<=1. The number of u in [U,2U) satisfying V_k(u)>=u^rho is O_k(U^{1-rho*(1-1/k)}). To see this, a k-full integer v has a representation v=a_0^k a_1^{k+1} ... a_{k-1}^{2k-1} with a_1,...,a_{k-1} squarefree: split each exponent e>=k into k times a nonnegative quotient plus either zero or k+r, 1<=r<k. Counting a_0 and summing a_1,...,a_{k-1} by the convergent zeta series proves # {v<=T: v k-full} <<_k T^{1/k}. Dyadic summation gives sum_{v>=T,k-full} 1/v <<_k T^{1/k-1}. Every u in the selected sector is divisible by such a v>=U^rho, so the count follows by at most 2U/v multiples. This includes u=1 by adjusting constants.

Apply the CL-TENSOR-05 pointwise bound with H=q: the sum of absolute values of all mixed (or nonhorizontal) conductor strata is <=4 tau_8(u)<<_epsilon u^epsilon. Consequently, for theta_k=1-rho*(1-1/k)>0, summing over the selected u and over g,M as before gives, for any epsilon>0,

    sum_{g,m,u: V_k(u)>=u^rho} sum_{c|u^2} |Delta_c|
       <<_{p,k,rho,epsilon} X^{1/2+(p-2)*theta_k/4+epsilon}.

The epsilon in the divisor bound can be chosen sufficiently small to give the displayed global epsilon. This controls high conductors too, including full conductor and bad primes. For p=7,k=3,rho=19/20, theta_k=11/30 and the exponent is 23/24+epsilon. All cube-full moduli (rho=1) cost O(X^{11/12+epsilon}). More generally rho>9/10 makes the cube-full-tail sector sublinear. This is a sparsity estimate; the remaining generic moduli, including primes, need a signed estimate.

## 4. Finite checks

The Python standard-library study independently compares the direct character coefficients C_h(H) with the denominator-switched enumeration at eight cutoffs up to H=1000. It checks the least square multiple identity for c<=2000, the dyadic coefficient envelope, the local quadratic-root majorant for three coordinate/ramification settings, the k-full representation for u<=3000 and k=2,3,4,5, and the exact integer power cutoff for u<=10000. Seven unittest groups passed. A census on the same relaxed intervals as CL-TENSOR-05 replays 35,275 cases; it uses the parent's exact rational conductor strata. The log cutoff is evaluated numerically only for these diagnostic counts. The old finite cutoff is c<=u, equal to the previous normalized cutoff at the tested sizes. No numerical evidence is used to prove the estimates.

| X | raw | extra strata in new cutoff | old absolute budget | new absolute budget | cube-tail all-strata absolute budget | new signed residual |
|---:|---:|---:|---:|---:|---:|---:|
|32|2|0|1.008927|1.008927|0.260631|-4.991713|
|128|42|46|6.082701|6.106492|1.833677|-21.284224|
|512|199|2580|16.948665|17.412965|11.290096|-53.239471|
|1024|460|18784|33.293752|36.154434|22.567887|-156.192359|

The cube-tail budget sums all strata for its selected intervals, including those already in the low cutoff; the table does not add overlapping budgets. The signed residual in the last column removes the horizontal axis and the new nonhorizontal cutoff only. It includes any nonconstant vertical terms outside the cutoff and the cube-tail terms not yet subtracted; its sign is finite evidence, not a theorem. The unnormalized bare envelope normalized by U/H rises from 1.006565 at U=64 to 1.425677 at U=4096, consistent with the proved logarithmic scale.

## 5. Reproducibility and next gate

Run `python study.py -v` and `python study.py --receipt > replay.json`; compare with receipt.json. Python 3.10+, standard library only. `parent.py` is a byte-identical copy of the pinned CL-TENSOR-05 study.py, included in the local archive. In the repository the source also supports the sibling cl_tensor_05 directory. `sha256sum -c SHA256SUMS` verifies source and receipt files. The local archive replay and remote verification are recorded in the handoff. The new theorem uses CL-TENSOR-03 and CL-TENSOR-05 bounds as stated, with their existing written-proof status. Upstream Lean comparison remains blocked. For context, Heath-Brown and Pierce (Compositio Math. 153, 2017, doi:10.1112/S0010437X1700728X) already prove nontrivial full average bounds for primes >=7. This campaign only bounds restricted sectors of our relaxed model.

The remaining sufficient one-sided bound for p=7 is the sum of mixed strata c>max(u,u^{7/5}/log(2u)) on moduli with V_3(u)<u^{19/20}, after additionally removing the separately controlled rational stationary branch where applicable. The generic squarefree/prime-modulus full-conductor sector persists. A possible next attack is a conditional bilinear lift estimate grouping by two coprime modulus factors and testing the signed covariance of their centered lift indicators against the curved interval boundary. The sharp positive-envelope lower bound explains why continuing to discard signs at the critical cutoff cannot eliminate the remaining log on its own. No full average theorem or priority claim is made.
