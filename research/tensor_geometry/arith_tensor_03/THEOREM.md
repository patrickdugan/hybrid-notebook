# ARITH-TENSOR-03: reference-preserving spectral transfer

Parent: AT-02 `edd6df9a5232a8b2b6c596ce891ef6bf93b99fc1`, especially ADAPTIVE.md sections 1–4. These are ordinary mathematical derivations, not Lean-verified claims. Fidelity is squared overlap, averaged over all runs; aborts contribute zero.

## 1. Exact dimension frontier

Alice holds the input half of |psi> = sum_j sqrt(lambda_j)|j>_R|j>_A, with descending positive lambda summing to one and rank r. R is isolated on Alice's shore. Bob must receive the corresponding state on RB. Start product across (RA)|B, with no unpriced quantum resources. Allow local instruments, classical communication and a hard product-of-transmitted-dimensions bound d (cap d at r). For attainment assume an available d-dimensional port or a fixed portfolio whose product is d before capping at r, and freely available local isometries. All failures enter the ensemble. The fixed marginal is rho=diag(lambda).

The exact optimal all-run overlap is

$$F_d(\lambda)=\left(a+(d-\ell)\theta\right)^2,\quad a=\sum_{j\le\ell}\lambda_j,\quad \theta^2=\frac{\sum_{j>\ell}\lambda_j^2}{d-\ell},$$

where 0<=ell<d is chosen so lambda_ell >= theta >= lambda_(ell+1), with the upper inequality omitted at ell=0. Existence follows by starting at ell=0 and removing a head entry whenever lambda_(ell+1)>theta; the new theta decreases, the removed entry exceeds it, and at ell=d-1 the remaining square sum is at least lambda_d^2. Ties yield the same value by the proof below.

**Dual.** For any positive diagonal Y=diag(y_j) with sum of the largest d ratios lambda_j/y_j <=1, a pure subnormalized ket x of Schmidt rank <=d obeys

$$|\langle\psi,x\rangle|^2\le\operatorname{Tr}(Y\,\rho_R^x).$$

Apply the rank-d Schmidt overlap bound to (Y^(1/2) tensor I)x and (Y^(-1/2) tensor I)psi. Refine all local discards and instruments to pure branches. The AT-02 cut argument gives the rank cap even with adaptive directions. The valid marginal is <=rho because every failed branch is retained. Hence F<=Tr(Y rho). Put C=a+(d-ell)theta, z_j=lambda_j/C for the head j<=ell and z_j=theta/C otherwise, and y_j=lambda_j/z_j. Then sum of largest d z_j is one, and Tr(Y rho)=C^2. This also proves the minimization over positive diagonal Y is exact once the following strategy is exhibited.

**Attainment.** On the tail choose subsets S of exactly d-ell labels with inclusion probabilities q_j=lambda_j^2/theta^2 in [0,1]. Their sum is d-ell. Existence follows by placing successive intervals of lengths q_j on [0,d-ell), sampling t uniformly in [0,1), and selecting intervals containing t+k for k=0,...,d-ell-1. Endpoint events have zero measure. Every interval is of length <=1, so the chosen labels are distinct and each is selected with probability q_j. The distribution is finite; split [0,1) at fractional cumulative endpoints. For each subset of sampling weight w, Alice applies a diagonal Kraus operator with entries sqrt(w) on head labels, sqrt(w)*theta/lambda_j on selected tail labels, zero otherwise. The sum of K* K is identity, since tail inclusion probabilities are q_j. The subnormalized postmeasurement Schmidt amplitudes are sqrt(w lambda_j) on the head and sqrt(w)*theta/sqrt(lambda_j) on the selected tail. The outcome is announced classically. Alice sends the state encoded into d dimensions and Bob decodes to those labels. The overlap on that branch is w C^2; summing yields C^2. Note w is a sampling coefficient in the Kraus construction, NOT generally the actual outcome probability. The latter is the squared norm of the branch. This distinction matters for energy and expected-count optimization.

For a fixed sequence of ports with product dimension >=d, pad the code and send its mixed-radix digits. A reverse-direction port can first distribute a maximally entangled pair of its dimension from Bob to Alice, then teleport that digit with free classical messages. This proves hard-dimension attainability with any fixed direction string, with no assertion about optimal spectral price in reverse directions. If d=1 the formula gives sum lambda_j^2; if lambda is flat it gives d/r; if d>=r it gives one. For lambda=(1/2,1/4,1/8,1/8), d=2, ell=1, theta^2=3/32, and F=(1/2+sqrt(3/32))^2=0.649936217848... versus free-target 3/4.

## 2. Approximate restriction and mean price

Use AT-01's comparison network: insert local orthogonal support projectors only on the comparison path, without renormalizing, and complete every projection with a failure outcome on the complement of R. Let Q be the sum of actual leakage masses at the chosen crossings. The terminal squared vector residual is <=Q (AT-01 section 3). If all comparison valid branches have rank <=d, the comparison reference submarginal is <=rho by physical completeness. Its all-run target overlap is <=F_d by the dual above, even if the comparison has smaller total mass. The norm triangle inequality on the valid target projection gives

$$ f\le \min(1,(\sqrt{F_d}+\sqrt Q)^2). $$

For one mandatory crossing with nonnegative discrete cost H, cutoff E>0, d(E)=rank 1_[0,E](H), and mean cost mu, Q<=mu/E. Thus

$$\mu\ge\sup_{E>0} E(\sqrt{f_*}-\sqrt{F_{d(E)}})_+^2.$$

Define F_0=0 and F_d=1 for d>=r. The bound is for all-run fidelity, or a lower bound f_* from a trusted joint verification law. Multiple cuts can use the same argument if the product of comparison support dimensions is uniformly bounded and all leakage is charged on the actual trajectory. A mean cost does not imply an exact rank cap. A schedule-dependent bound must preserve the common reference marginal; averaging free independent reference optima is only a relaxation.

## 3. Exact variational forward energy frontier

Let each allowed fixed schedule h use forward (Alice-to-Bob) ports only. Let e_h be the sorted additive tuple spectrum of AT-02, truncated at r. The allowed schedules and any linear constraints on their actual probabilities are exogenous. For a positive reference matrix sigma with trace one and rank <=len(e_h), define

$$C_h(\sigma)=\sum_j e_{h,j}\,s_j(\sigma),\qquad V(\sigma)=\left(\operatorname{Tr}\sqrt{\sqrt\rho\,\sigma\sqrt\rho}\right)^2,$$

where s_j are decreasing eigenvalues. Include zero-send schedules with rank one and cost zero. Use finite ensembles (or infima over finite approximations with separately justified closure for infinite schedules). The exact optimal mean cost under the forward contract is the infimum of

$$\sum_i p_i C_{h_i}(\sigma_i)$$

subject to p_i>=0, sum p_i=1, sum p_i sigma_i=rho, sum p_i V(sigma_i)>=f_*, rank bounds above, and all linear schedule constraints. No assumption that sigma_i commutes with rho is made. This is a convex hull optimization over spectral points, not a claim that a simple SDP has already been found.

**Converse.** Refine the terminal ensemble to pure RB leaves, retaining all local discard indices. For invalid leaves one may replace Bob's output locally by a fixed state and refine remaining systems; their rank and average passive price cannot increase. Their actual fidelity contribution remains zero. The reference average is rho. AT-02's passive crossing inequality and local average monotonicity give cost >=sum p_i C_h(sigma_i) globally. The maximum overlap of a purification of sigma_i with psi is V(sigma_i), by the trace-norm variational principle (or Uhlmann's theorem). This proves the relaxation for arbitrary directions as well. A terminal leaf with a constrained environment can have smaller actual overlap, which only strengthens the converse.

**Forward converse is attainable.** Every finite ensemble of rho is realizable by Alice alone: the unnormalized Kraus operator can be chosen as the transpose of the desired coefficient matrix times the inverse square root of rho (equivalently the purification ensemble construction), and completeness follows from sum p_i sigma_i=rho. More explicitly, for an unnormalized desired coefficient matrix X_i with R as its row index and Alice's output as column index, choose K_i^T=rho^(-1/2) X_i. Then sum K_i^* K_i=I on the input support. Extend arbitrarily outside that support. Choose the purification maximizing V, align its Schmidt vectors with the lowest energy tuples, send the mixed-radix digits in the forward direction and decode at Bob. The branch energy is exactly p_i C_h(sigma_i). The chosen schedule may depend on Alice's local instrument outcome; its probability is p_i, not a freely chosen independent coin. For finite schedules and finite alphabets the convex hull is compact; Caratheodory gives at most r^2+2+b ensemble terms for b independent extra real schedule observables (r^2-1 coordinates for sigma plus cost, overlap and b). This supplies a finite, though nontrivial, optimization target.

For a hard forward portfolio, unused ports can be padded in ground states. Every sublist is dominated by the full list, so feedback cannot lower the price below the single joint variational frontier. For f_*=1, every valid branch must be the target, hence sigma_i=rho. With sufficient alphabet rank the exact fixed forward portfolio price is sum lambda_j e_j, attained by directly encoding the supplied state. This agrees with AT-02 at perfect fidelity, under the forward contract. With imperfect fidelity the reference constraint can matter even with no excitation cost.

## 4. Closed qubit forward frontier

For a full-support qubit with lambda=(a,1-a), 1/2<=a<1, and one forward binary port of energies 0,1, set P=a^2+(1-a)^2. For any normalized qubit reference state sigma, the passive cost c is its smaller eigenvalue, and

$$V(\sigma)=\operatorname{Tr}(\rho\sigma)+2\sqrt{a(1-a)c(1-c)}.$$

This follows by squaring the sum of the square roots of the two eigenvalues of sqrt(rho) sigma sqrt(rho). The average trace term is P by reference preservation. Concavity of sqrt(c(1-c)) on [0,1/2] and the forward variational theorem give f<=P+2 sqrt(a(1-a) mu(1-mu)) for 0<=mu<=1-a, with larger costs unnecessary. Equality at every such mu is attained by an ensemble of diagonal matrices diag(1-mu,mu) and diag(mu,1-mu), with first weight (a-mu)/(1-2mu); at a=mu=1/2 use the singleton rho. Its mean is rho and both determinants equal mu(1-mu). The exact price is zero for f<=P and otherwise

$$\mu_{\min}(f)=\frac{1-\sqrt{1-(f-P)^2/[a(1-a)]}}{2},\qquad P<f\le1.$$

Multiply the price by a positive energy gap if the excited cost is not one. This benchmark permits arbitrary noncommuting ensembles and feedback after the single forward send. For the reverse-only contract, only the perfect endpoint below is established; this qubit forward formula is a lower bound but no reverse attainability is inferred.

## 5. Direction asymmetry at perfect transfer

A single reverse-only binary port (Bob to Alice), energies 0,1, can transfer a full-support qubit input perfectly by Bob distributing a Bell pair and Alice teleporting. Cost 1/2. For lambda=(3/4,1/4), a forward binary port instead costs exactly 1/4 by section 3.

For a matching reverse lower bound, perfect fidelity of a full-rank input purification forces the channel on the input support to be the identity: the Choi vector for the maximally entangled input is obtained by invertible filtering on R, so every refined final Kraus map is proportional to the identity on the support. Every pre-send classical history, obtained by summing its continuations, consequently has input-independent probability (trace preservation of the continuation). Before the unique reverse send the shores have only local operations and classical messages from a product start; conditioned on the complete pre-send history, Bob's prepared message marginal is independent of the quantum input. Its average cost is therefore unchanged if we substitute a maximally entangled input on the same support. The protocol transfers that input perfectly as well. The AT-02 lower bound for a flat rank-two target forces cost >=1/2. This argument presumes the complete history is genuinely dephased, no other crossing or pre-shared entanglement, and the cost is paid at the single reverse transmission. It does not price mixed-direction protocols generally. It demonstrates that the free-target direction symmetry of AT-02 cannot be inherited for energy by fixed references.

## 6. Open problems

Find a computable exact or convergent certified evaluation of section 3, including possible noncommuting reference ensembles. Establish a useful dual that accounts for a shared reference marginal across schedules. Determine the best reverse-only and mixed-direction prices at imperfect fidelity, and whether feedback after the first crossing helps. A hard dimension result alone does not solve these energy questions. Quantify the cost of known-target verifier fidelity versus complete unknown channel transfer. No physical gravity, noise, continuous-spectrum or thermodynamic work theorem follows here.
