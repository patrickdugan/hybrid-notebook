# ARITH-AMPLIFICATION-03: power-subquadratic tag geometry, mirror obstruction

2026-12-14. Parent: ca8d038d77a29ce35e8d2cf818402f3f9556c854 (PR #120, push and PR CI passed). This arm constructs power-subquadratic budgets for the actual universal tag test by deforming the existing digit assembly. It does not prove growing excess for the deformed family. A rigorous finite-lane mirror upper bound identifies the obstruction to carrying over the published proof of excess. The desired joint gate remains open.

## Source

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, December 11 edition, pinned primary TeX:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex
Blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce. Relevant sections: 5 (budget, tag test, arithmetic/geometric bounds), 14–15 (digit contract, sharing, assembly), 17 (reflection), 18–19 (filtered powers), 21 (high-digit clock). For unambiguous navigation use the LaTeX labels r:budget, r:axioms, r:admissible, r:construction, t:reveal, t:read, a:full, a:chosenprofile, a:admitassembly, a:assemblyestimate, t:mirrorbound, t:reflected, t:params, t:gates, t:born, a:clock, a:band, a:keeptag. The proofs below invoke those source statements as published; no independent proof audit or formalization of the external manuscript is claimed.

## 1. Quadratic cost in the unmodified construction

Write D=(1,0), m=q^u, xi=delta/1000, N=floor(m^(1+2xi)). Define the weighted directional mass of a set of slopes E by
    W(E)= integral_E dz/[2(1+z^2)^(3/2)].
This is integral of s dmu on positive-horizontal unit momenta with slope z=r/s. The actual source budget is
    C=sum_i (1+h_i) W(E_i)/s_i,
    E_i={z : h_{K_i}(1,z)<=2v_i}, V_i=v_i D.
All K_i contain O; h_{K_i} is their support function.

For each low digit j<N/2 the filtered-power construction uses n scalar low inputs A+alpha Y on K_in. On positive-horizontal momenta
    h_{K_in}(1,z)=W0 max(0,1+z,-T0-z),
where W0 and T0 are the large positive scales in t:params. Thus [-2,-1] is included in E_i for large m. The source specifies frequency floor s_i=m^(-xi)/m, not a computed optimum; h_i>=0. There are N/2-m+O(1)=Theta(N) independently instantiated low-digit circuits in the three-block assembly, all using the same geometry within the first block. Consequently the stated implementation has
    C >= c n m^(2+3xi)
for a fixed c>0 and all sufficiently large m. Even allowing each floor to increase to inf L/m<=m^(xi)/m gives C>=c n m^(2+xi). These are lower bounds for the actual low-digit part alone; no universal obstruction is inferred.

## 2. Exact affine covariance of the universal tag test

Fix b=5/2, 0<lambda<=1 and transform every point in the tensor, including all holding polytopes, by
    A_lambda(x,y)=(x+b y,lambda y).
All V_i=v_i D and final positions vD remain fixed. Values, labels, n, m, bands and height bounds remain unchanged. Define P_old=A_lambda^T P_new. Then s_old=s_new and h_{A_lambda K}(P_new)=h_K(P_old), and V_i.P_new=V_i.P_old.

Claim: the universal tag test is invariant under this invertible transformation, even for the compactified momenta of r:axioms.

Proof: A_lambda^T permutes the linear functionals that define the compactification of momentum space, so it extends to a homeomorphism of that compactification. It preserves the closed addition relation (a homeomorphism maps the closure of the finite addition graph to itself), the origin and affine cuts. For an arbitrary virtual spectral algebra of the transformed test, transport each closed spectrum by A_lambda^T and transport cut operators by the corresponding cuts. The inclusion, product and cut axioms are unchanged. The holding and low premises in old coordinates are exactly the new premises, since s and the support evaluations are preserved. The original universal test gives the final tags in old coordinates; pull back to obtain the new conclusion. No tensor functional covariance is invoked.

All quasi-polynomial size conditions survive since the primal map has bounded norm, is injective and preserves vertex counts. The unchanged output height, field and frequency bands retain their original regularity.

## 3. A genuine power-subquadratic budget for the transformed tag-admissible family

For a positive-horizontal new momentum of slope t, its old slope is z=b+lambda t. Under the above map the directional mass becomes
    dW_lambda,b(z)=lambda^2 dz/[2(lambda^2+(z-b)^2)^(3/2)].
For z<=0 and b>=1, (z-b)^2>=1+z^2; therefore dW_lambda,b(z)<=lambda^2 dW(z).

All low-signal exposure sets E_i in the source assembly lie in z<0 for sufficiently large m:
* Low digit: E_i=[-T0-20m/W0,-1+20m/W0], by its support function and v_i=10m in the source. W0 grows sufficiently fast that the upper endpoint is negative.
* High digit: each low letter is a padded bit on a fan piece U with support at least Z||P|| off its open first-factor sector I_x, with Z>2V. All I_x are retained first-factor negative-slope bins (t:gates and t:born); a:clock retains them in the upgrade. Consequently exposure lies within I_x, regardless of the number of windows, bits or reused letters.

The same property holds for the source's three-block reuse of circuit *types*, since it uses independent instances with unchanged low data and only scales the tagged outputs. Thus every actual angular price is attenuated by at least lambda^2:
    C_new <= lambda^2 C_old <= n lambda^2 m^(2+12xi).
Taking lambda=m^(-epsilon), epsilon=1/10, gives C_new/n<=m^(1.8+12xi), with a fixed power saving for the permitted xi<10^-6. No use of a prime excess hypothesis; this is a family for any regular data for which the source constructs the original tensor. It satisfies the entire formal admissibility contract in r:admissible, with a strictly stronger budget than required.

Also, for z in [-2,-1], b=5/2, lambda<=1, lambda^2+(z-b)^2<=26. Hence W_lambda,b([-2,-1])>=lambda^2/(2*26^(3/2)), giving C_new>=c' n lambda^2 m^(2+3xi) for the original floors. The estimate detects an actual scaling of the low-digit price, rather than merely a weaker upper bound.

The output holding polytope K_y is described by h_{K_y}(1,z)=L0 max(0,2-z,z-3). Its transformed zero-exposure cone is z in [2,3], or t in [-1/(2lambda),1/(2lambda)]. Its mass is exactly
    W_lambda,b([2,3])=1/sqrt(1+4lambda^2),
which tends to one. Thus the geometric capacity of the final copy at vD remains large. This statement refers to its stand-alone independent-label width increment, not the net e_v(T) after cancellation of the mask contribution.

## 4. The mirror witness collapses: finite-lane upper bound

The source's filtered power relies on a mirror seed: independent q-ary vector Y on K_in, permutation pi held on a rectangle S below the horizontal axis, and the read of bvec=pi Y at V=(-1,1). K_in contains K0=conv{O,(-W0,0),(W0,W0)}. After transformation write
    A=conv{O,(-W,0),(W(1+b),lambda W)}, W=W0>=1,
    V_new=(b-1,lambda), V_ref=(b-1,-lambda).
The transformed controller still lies below the horizontal axis, and its axis interval contains the horizontal projections of A and V_new. Let C_n^mirror be the increase in the Euclidean functional J from adding bvec at V_new in the transformed seed, before the circuit splits.

Claim: for every finite lane count n, every allowed J, and 2<=b<=3, 0<lambda<=1,
    0<=C_n^mirror <= n log(q) [W_plane(A union {V_ref})-W_plane(A)]
                 <= n log(q) b lambda^2.
Here W_plane(K)=integral h_K dmu is the half perimeter. No asymptotic reflection identity or transport of J is assumed.

Proof of first upper bound. Let E be the endpoints of the intersection of conv(A union {V_ref}) with the horizontal axis; E is nonempty since O belongs to A. Reveal Y on E using its existing copies on A. By t:reveal this costs at most n log(q)[W_plane(A union E)-W_plane(A)]. The controller makes pi Y available there by local computation. Reveal it to V_new at cost at most n log(q)[W_plane(E union {V_new})-W_plane(E)]. Discard the auxiliary copies. These two bounds add to the displayed width difference: reflection preserves the width of E union {V_new}, and the convex hull is split into upper and lower planar hulls by E, so half perimeters add minus W_plane(E). This works in the full seed context since the reveal bound is context-independent.

For the second bound take a unit momentum P=(s,r), so the integrand is (V_ref.P-h_A(P))_+. For r>=0 it vanishes: for s>=0, the third point of A dominates V_ref.P, and for s<0, V_ref.P<=0. For r<0 and s>=0, positivity implies
    [W(1+b)-(b-1)]s < (W+1)lambda |r|.
The bracket is at least W+1 for W>=1 and b>=2. For r<0,s<0, positivity implies (W+b-1)|s|<lambda |r|. Thus on the support of the integrand |s|<lambda |r|. The integrand is at most b lambda since |r|<=1 and |s|<=lambda; its angular support is an arc of length 2 arctan(lambda), hence mu mass <=lambda. The bound follows.

The reflected point uses ordinary Euclidean reflection after the affine map. For b!=0, this reflection differs from conjugating the old reflection by A_lambda. Consequently the source's proof of the filtered-power residue increment cannot be transported just by changing coordinates. The new mirror bound applies even when the original seed had the full permutation alphabet and arbitrarily many lanes. It shows that its stand-alone mirror increment is O(lambda^2) per lane, while the intended output aperture has constant mass. This rules out carrying over the original constant-mass mirror-gain premise with o(1) errors. It does NOT upper-bound e_v(T) for the entire transformed assembly; later fan splits, masks and digit reads need new semantic analysis, and an alternative witness may exist.

For the original proof route, even if one only tries to retain a coefficient proportional to the original mirror increment, A_extra=o(log m) implies A_extra*lambda^2=o(1) for polynomial lambda. This is a failure of that witness budget, not a universal bound on the deformed tensor's excess.

## 5. Reuse and packing obstructions to simpler alternatives

The source's assembly uses fresh digit circuits and estimates normalized sharing increment in J after revealing the extra output block. Let all residue signals o_j mod alpha be determined by a joint central label of alphabet size at most q^(nr), and retain the free correction identity, the read profile F<=s_+, and n lanes. In addition, Y_0,Y_1 together have alphabet q^(n(m+A_extra)).

Then the normalized increment of reading the assembled masked value on F in J is at most
    n(m+A_extra+r) log q.
Proof: reveal the joint source label and the two output labels from O to D using t:reveal at total cost at most the stated logarithm of their joint alphabet. This determines the substituted masked value w' at D, so reading it on F is free by t:read and available decomposition (one ordinary read at D dominates F). Compare the orders of adding these copies and the read, using nonnegativity of the increment from copies. Free correction makes the original mask read have the same normalized increment as w'. The proof allows arbitrary dependencies among source labels. If the existing context includes some output copies, the bound remains valid, potentially loose.

The original cancellation proof requires a sharing increment >= n N Delta log q-o(nN), with fixed Delta>0, N/m->infinity and A_extra=o(log m). Hence this approach requires r>=N Delta-m-A_extra-o(N), i.e. Omega(N) independent-alphabet capacity. Reusing one digit circuit across all positions, or O(log N) independent circuits, cannot meet that premise. It might allow a lower H-side sharing term; that would be a different assembly proof.

Packing independent data into one arithmetic low signal also carries a price. Fix an integral basis for O_K. If every archimedean embedding of a scalar has magnitude <=exp(h), inverse norm-equivalence bounds its integer coordinates in absolute value by B_K exp(h), so its alphabet has size <=(2B_K+1)^d exp(dh). If a single scalar encodes r independent q-ary digits injectively, r log q<=d h+d log(2B_K+1). Thus (1+h) >= c_{K,q} r for all integers r>=1. If the packed signals have s_i<=c/m and W(E_i)>=w>0, their actual budget is Omega(m sum_i r_i), still quadratic for Omega(m) independently encoded digits per lane. This is a restricted obstruction; it does not exclude packing via compressed angular exposures, non-injective codebooks or a different multiplicity proof.

## 6. Why the analytic converse is not immediate

The source a:weighted isolates an off-line zero by Gaussian smoothing and discards prime powers with an O(X^(-1/2)m^xi log^2 X) error. At beta=1/2 this estimate can dominate the signal. Furthermore, a:target rounds to a common fundamental domain with a Hoeffding exponent proportional to X/(m^2 log^5 m); this loses concentration at m>>sqrt(X). Simply using a known critical-line zero with an enlarged m to contradict a subquadratic-budget construction is unjustified. It requires new control of the prime-power contribution and simultaneous rounding/discrepancy at smaller than the random sampling scale. The paper's a:oneinterval converse bounds the infimum over a fixed-width dilation interval under ERH, but does not furnish such positive excess at enlarged m. These are concrete independent blockers.

## 7. Gate and next direction

PASS: full tag-test covariance, all original data constraints, power-subquadratic angular budget, output aperture mass retained.
FAIL/OPEN: growing net e(T) for the transformed tensor. The existing Euclidean mirror certificate cannot retain its stated positive constant. The above proves a quantitative obstruction for that certificate, not for every possible spectral witness or the entire transformed family.

Next: design a new controlled permutation seam or a direct finite-read lower bound for the transformed digit circuits, with verified H/J cancellation. A tilted seam cannot be inserted by conjugating the old Euclidean reflection: it requires fresh placement of the controller and an independent unfolding proof. Alternatively change the assembly to reduce the precision N of the mask or prove an H-side compression theorem with a matching J lower bound. For a converse based on actual critical-line zeros, solve the independent prime-power and simultaneous rounding obstacles above.

## Reproduction

Run node check.mjs. Exact finite checks verify the elementary density comparisons, aperture and mirror cone inequalities, lattice alphabet capacity, reuse count and exponent range. They do not evaluate H,J, simulate the full digit circuit, formalize the proofs in Lean or verify growing e. Source links are pinned. Zero GPU/QPU/Colab.
