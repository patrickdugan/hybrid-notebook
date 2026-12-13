# ARITH-AMPLIFICATION-02: primary-source audit and actual angular prices

2026-12-14. Parent campaign: 6f17b7b3f1904f83505cd972252e69d987053e98 (PR #118; offline replay CI passed). No previous files changed. This is a mathematical source audit plus restricted theorems, not an independent proof of ERH.

## 1. Primary sources and scope

OpenAI, *The extended Riemann hypothesis for Dedekind zeta functions*, 11 December edition, 12 December release. Primary TeX inspected directly through GitHub:
https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex
Git blob d2783a3cb8cda729d9eec750c3a06c4036ba12ce. Specific labels: a:regular, a:excess, r:normalized, r:budget, r:axioms, r:admissible, r:bound, r:construction, r:activation, r:surplus, r:lowarch, r:deeper, r:weightedbudget. The primary TeX was accessible this turn, resolving the preceding source access blocker. Sections 5, 11 and 12 were inspected at the relevant formulas; no full proof or Lean replay of the external sources.

Michael Rubinstein, *An outline of the shortened proof of the Riemann Hypothesis*, v1.5.15, revised 11 December 2026, sections 9–11 (equations 9.11–9.17 and 10.2, Theorem 10.3): https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/rh-outline.pdf .
For this arm the outline, not the shortened Lean source, supplies the automorphic estimates. It explicitly distinguishes the proved deductions from A/B/C (whose proofs are outlined) from their formal proofs.

Tokuhiro Eto, *Reading OpenAI's Proof of the Extended Riemann Hypothesis*, v1, §§6.6–6.11 and 9: https://hexagonmath.org/pdf/2612.01637v1 . Used as an orientation and cross-check; the ATG formulas below are from the primary TeX. All source equations are restated in local notation.

## 2. Exact ATG price extraction

In the primary definition a low signal x_i is held on a convex polytope K_i containing O; V_i=v_i D, D=(1,0), v_i>0. Denote the support function by H_i(P), horizontal coordinate by s(P), log-width bound by h_i, band by S_i and its lower bound by s_i>0. With angular measure dmu normalized by integral s_+ dmu=1, define

    E_i={u in unit circle: s(u)>0, 2v_i s(u)>=H_i(u)},
    w_i=integral_E_i s(u) dmu(u),
    C_i=(1+h_i) w_i/s_i,
    C=sum_i C_i.

The original budget (5.3) is C<=n m^(2+50xi). This charges each low signal once, with its angular exposure and log width. The primary Lemma r:lowarch bounds the archimedean cost by n m^(2+60xi). It is an upper bound, not a quadratic lower bound on every successful construction. The stronger Corollary r:deeper replaces the exposure indicator by the support increase at tau V_i (0<tau<=1) and assumes a weighted budget O(n X^(1-omega)); this gives final-copy depth up to (3/4)tau. Thus the actual framework is more flexible than a bare sum of reciprocal frequencies.

In the actual tag test the common l belongs to L^circ. A one-tag premise uses l*s(P) in the interior of S_i and v_i*s(P)>G, G=3/4. A function held on a polytope with support >G supplies all m tags. Products add tags subject to a minimum over allowable splittings and truncation at m, except the 0+0 splitting uses max. Empty support gives all tags. Affine cuts are also allowed; the test is universal over the virtual spectral algebras and primes. These are important departures from independent factor allocation.

### Free-read elimination lemma

A low signal with V_i in K_i may be removed from the list of low signals without changing admissibility (provided the rest of the data remain fixed) or excess. Indeed h(x_i) reduced at the test place is also a function held on K_i, since the exact value of x_i there determines it. For a one-tag premise, H_i(P)>=V_i.P>G, so the original all-tag premise implies it. The residue copy at V_i has zero support-function increment and hence zero J cost by the manuscript's reveal lemma and monotonicity; the allowance is also zero. The list size and angular budget only decrease.

In particular w_i=0 implies 2V_i in K_i. Otherwise strict convex separation gives a direction with 2V_i.u>H_i(u)>=0, hence s(u)>0; continuity supplies a positive-measure open arc with positive integrand. Convexity with O then implies V_i in K_i. This argument is valid for actual finite polytopes; the redundant tag inequality extends to the compactified momentum domain by support monotonicity (or by convex combinations of holding points). The converse w_i=0 from V_i in K_i is not asserted.

### Narrow-aperture obstruction (actual price formula)

Take K_i=[(0,-M),(0,M)], V_i=(v,0). This is an allowed holding polytope shape. Then H_i(u)=M|r(u)| and E_i is the arc |tan(theta)|<=2v/M about the positive horizontal direction. Since dmu=dtheta/2,

    w_i=2v/sqrt(M^2+4v^2).

Take v=m, M=m^3, h_i=1, band S_i=[1/m,q/m], lower bound s_i=1/m, with a fixed l in (1,q) for this local test. At P=(1/m,0), V_i.P=1 and H_i(P)=0: the low premise provides a genuine extra tag where the holding premise does not. Nevertheless C_i=4m/sqrt(m^4+4)<4/m. These parameters obey quasi-polynomial shape and band-size restrictions. This example verifies a local premise at one momentum/dilation; it is not a family with a universal tag proof and growing excess. It falsifies any uniform per-genuine-tag price lower bound inferred solely from the local premise and the permitted polytope shapes. A separate obstruction to a global lower bound from the tag test alone is the primary paper's single GHZ output held at O and D: the output passes all tags without low signals and its final copy is free, e=0.

## 3. Embedding theorem for shape-controlled low-source witnesses

Define a genuine low-source occurrence at finite momentum P by the one-tag premise with H_i(P)<=G. Assume:
- all selected leaf momenta are positive horizontally and their horizontal sum in a lane is <=1;
- at least m such occurrences are used in each lane (a sufficient counting hypothesis, not necessary for the actual tag test);
- no source occurs more than R times in a lane, or in more than D0 distinct lanes;
- for each used source, at least one such occurrence has s(P)/||P||>=eta>0 and K_i lies in a ball of radius L v_i centered at O;
- the common l used in each lane is <=ell.

Then the actual C satisfies

    C >= eta^2/(4(2+L)) * n m^2/(ell R D0).

Proof. Let u=P/||P|| for the shape-controlled occurrence. Since H_i(P)<=G<v_i s(P), the support gap 2v_i s(u)-H_i(u)>v_i eta. Its Lipschitz constant in angle is at most (2+L)v_i. Throughout the angular interval of radius eta/[2(2+L)] around u the gap is positive and s>=eta/2 (using eta<=1, L>=0). Integrating gives w_i>=kappa=eta^2/[4(2+L)]. Each genuine occurrence has s_i<l s(P), whence sum_i r_ji s_i<=ell for a lane, where r_ji is its source multiplicity. Cauchy-Schwarz yields
    (sum_i sqrt(r_ji))^2 <= (sum_i r_ji s_i)(sum_{i:r_ji>0}1/s_i),
    sum_i sqrt(r_ji)>=m/sqrt(R).
Each lane thus charges at least kappa*m^2/(ell R); summing charges each source at most D0 times. This proves the inequality (h_i>=0).

The actual tag test does not supply a witness with these hypotheses automatically: full tags can arise from holding reads and empty spectra; the product rule permits reusing a source; splittings can involve negative horizontal momentum and compactified momenta; angular filtering and reflection need separate accounting. No assertion that growing e forces bounded R,D0,L or positive eta. The narrow-aperture obstruction shows why shape must enter or be replaced by an integrated condition. Section 5 of the primary paper gives a sufficient equal-frequency product criterion, not its converse.

## 4. Finite-scale activation inversion

The primary activation theorem r:activation and corollary r:surplus compare degree activity with arithmetic savings. Consider a batch of new sensors with normalized activities k_i>=0, capacities d_i>0, a uniform surplus r over the height, and a nonnegative bound U on the preceding sensors' contribution. Set K=sum k_i and Dtot=sum d_i. When K>0, the theorem and log-sum inequality give

    r K <= U + sum_i k_i log(e d_i/k_i)
         <= U + K log(e Dtot/K).
    r <= 1 + log(Dtot/K) + U/K.

Zero terms use the continuous convention. The log-sum step follows from Jensen for log with weights k_i/K (including unused capacity only enlarges the bound). Alternatively optimize the primary corollary over a>0 rather than fixing a=r/2. If normalized pressure increment B>=b n>0, and B<=Pmax K, then

    r <= 1 + log(Dtot Pmax/(b n)) + U Pmax/(b n).

For a batch at scale S with Pmax<=c S and Dtot<=d0 n/S, this gives
    r <= 1+log(c d0/b)+ c S U/(b n).

At the first prime scales S ~ X^-1 up to band losses, U is bounded by the actual low angular ledger (and any previously installed high sensors). If r>=m Delta - Hextra for the normalized persistent prime excess Delta, then Delta is bounded by the sum of Hextra and the preceding right side, divided by m. This is an explicit conditional finite-scale inequality. The missing step for arbitrary windows is a positive lower bound for B at that prime scale (or a quantitative replacement distributed over the three stages); a large final e(T) is not automatically such a lower bound.

## 5. Direct persistent-excess bound from the two primary theorems

There is already a restricted direct estimate, independent of the analytic implication from zeros. Fix Galois K/Q, h, sufficiently large fixed eligible q, fixed 0<delta<10^-3, xi=delta/1000, regular families (Definition a:regular), and m a q-power comparable to X^(1/2-delta). For s in H define Delta_X(s) by subtracting log(q)/[K:Q] from the weighted sum on the left of a:excess (weight d_p log p times normalized place-degree fraction with Frobenius h^-1). Then for every such regular family, eventually

    inf_{s in H} Delta_X(s) < m^(-1+xi).

Proof: If the opposite inequality holds on infinitely many scales, retain that subsequence. Regularity is preserved. The arithmetic bound r:bound gives e(T)<=o(1) for every admissible family; the unconditional construction r:construction for the same H,J gives one with e(T)>=c0 floor(sqrt(log m))-o(sqrt(log m)), a contradiction. Thus the statement follows directly from those two theorems, without using the zero-isolation lemma a:target or ERH as an input. The exponent is -(1/2-delta)(1-xi)=-1/2+delta+xi/2-delta*xi. For each requested slack, choose delta small enough and q eligible for those fixed data. This only controls persistent excess across the entire regular dilation band; it does not bound the maximum or a single fixed prime window. The constants/threshold may depend on fixed data and regularity. Equivalently, with fixed common regularity and comparability constants, a uniform eventual threshold follows by choosing an infinite sequence of violating bands if uniformity failed. This is a logical corollary of the primary results, not a new estimate stronger than ERH.

## 6. Exact shortened theta-lift ledger from Rubinstein

Write D_A for target dimension, N_A for number of independent short forms (to avoid confusion with the ATG lane and point notation), baseline H_A>=0, I_A for denominator index and E_A=f a(log b)^4, with a=xb. Rubinstein's equations 9.14–9.17 use
    D_A(H_A-3 E_A) <= c+2 I_A,
    c<=N_A(H_A-m rem+E_A),
    D_A(1-4/b^2)<=N_A<=D_A.
Therefore
    N_A m rem <= (N_A-D_A) H_A + (3D_A+N_A) E_A + 2 I_A.
The baseline term is nonpositive; N_A>=D_A/2 gives m rem<=7E_A+4I_A/D_A. The explicit bound on I_A in section 9 gives (M): m rem<=f a(log b)^5 for sufficiently large b.

Section 10 identifies these m-dependent upper costs: comparison operators O(f m^2 b(log b)^2), denominators O(f m^2 b log b), and loss at auxiliary prime N of O(m f b log N) with log N between m log b and 30m log b. Dividing by f b gives quadratic contributions up to logarithms, accommodated in the x-sized ledger (a=xb). The formal data choose m a power of 2 with sqrt(x)<=m<=2sqrt(x); no independent optimization over arbitrary m is justified from this statement. Lemma 10.1 gives a one-sided normalized discrepancy <= phi(Q)(log b)^6/m + |R(x1)| + (log b)|R1(x1)|. Theorem 10.3 supplies R(y)<=y^(-1/2+eta) for sufficiently large y using fixed-modulus PNT errors.

The two constructions have different meanings for the quadratic upper costs. AC pays for operator comparisons, denominators and a growing auxiliary level. ATG controls a directional archimedean activity budget for a pressure comparison, while the geometric witness certifies fresh information. No conserved momentum or reciprocal price on the theta chain has been identified. The actual AC upper bounds do not imply a lower bound or preclude a compressed tower. Thus a common reciprocal allocation functional remains unproved.

## 7. Next obligations

ATG-B: derive a witness-extraction theorem from positive e, with weighted angular exposure and bounded reuse, or construct an admissible family with growing e and subquadratic effective budget. The current result covers a shape-controlled positive-momentum subclass. Inspect the actual reflected packets and angular-clock proof rather than infer occurrence independence from tag count.

AC-B: inspect the pinned shortened Lean declarations underlying A/B/C and the auxiliary-prime/denominator estimates; determine if the upper-cost components can be reduced or if a lower bound holds for the required automorphic maps. The outline does not establish such a converse.

DIRECT-B: use the actual r:deeper depth iteration and propagation of pressure to quantify a positive activation at an initial prime window, or isolate a weaker persistence condition admitting a direct estimate. Current inversion is conditional on an initial pressure increment and current unconditional corollary controls inf over regular dilations only.

## 8. Reproduction

Run node check.mjs here. Finite exact arithmetic tests cover the narrow aperture calculation, bounded reuse, simple shared-lane examples, Gram cancellation coefficients, log-sum aggregation and exponent inequalities. They do not formalize the analytic lemmas or prove universal admissibility. No GPU/QPU/Colab used. See receipt.json and MANIFEST.json. Lean formalization of the new restricted results and independent audit remain outstanding.
