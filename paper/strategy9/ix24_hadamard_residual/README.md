# IX-24: Hadamard residual estimation for Strategy IX

This study connects the Hadamard shell compiler in tensor-lab with the signed residual contract from IX-16. It gives an exact correction formula for a compact classical trajectory, a smaller normalization obtained by centering the acceptance observable, and explicit conditions for preparing the quantum correction.

The mathematical proofs below apply at the stated level of access. The accompanying CPU audit checks small dense instances and exact rational controls. It uses zero QPU seconds. The work supplies a conditional route to estimating a restricted circuit family. The public compiler and cost certificate for the ECDLP verified-event family remain open.

## Source chain

The Strategy IX parent is [IX-23 at 7cb7cfc](https://github.com/patrickdugan/semaev-index-calculus/tree/7cb7cfcaedc7614b7454e1cca39d5dc252bf1156/paper/strategy9/ix23_linear_quotient). The latest [IX-22 diagnosis at 77b7c8b](https://github.com/patrickdugan/semaev-index-calculus/blob/77b7c8b0e9755c4240278a70de939dd422f71255/paper/strategy9/ix22_nonlinear_quantum_hybrid/single_mark_diagnosis.md) is preserved in this branch.

Hadamard sources are pinned at [tensor-lab 14e9027](https://github.com/patrickdugan/tensor-lab/tree/14e902728a77fe5fdb6a8292664e415a1d042151/experiments/hadamard_qft):

- HAD-QFT-05 gives normalized shell embeddings, exact phase leakage, and unnormalized projected evolution.
- The fixed-packet construction in HAD-QFT-15 supplies a different approximation whose overlapping terms require explicit norm accounting.
- HAD-QFT-17 merges equal coefficient labels before computing their absolute mass.
- HAD-QFT-18 provides a stronger classical sweep and charges admission and fallback work.

SOURCE_PINS.json records the exact files and Git blob hashes. The source branch's successful hosted workflows establish replay status; this study makes no use of its timing values.

## 1. The classical contribution from the Hadamard compiler

Let B embed normalized uniform states on disjoint orbits S_j, and let P=BB^\dagger. For a diagonal phase layer U=diag(e^{iv_x}), define

\[
z_j=\frac{1}{|S_j|}\sum_{x\in S_j}e^{iv_x}.
\]

HAD-QFT-05 proves

\[
B^\dagger U B=\operatorname{diag}(z_j),\qquad
\|(I-P)UP\|=\max_j\sqrt{1-|z_j|^2}.
\]

If the current compact state is Bc, its actual local defect has the more specific norm

\[
\alpha^2=\|(I-P)UBc\|^2
=\sum_j |c_j|^2(1-|z_j|^2).
\]

Disjoint orbit supports make the leakage columns orthogonal, which proves the identity. A Fourier layer preserving this orbit space has zero defect in exact arithmetic. For the full-unit action on a cyclic group of order p^n, there are n+1 shell coordinates. The supplied shell transform evaluates such a layer in O(n) arithmetic.

Computing each orbit average is part of the cost. A phase mask described by residue classes has an analytic intersection formula. Arbitrary phase data may require reading the ambient domain. Input encoding and arithmetic precision also belong in the accounting.

The terminal contribution uses the compressed event matrix \(B^\dagger\Pi B\). Constructing or contracting that matrix receives a separate cost. IX-23 supplies one public reduction for invariant Boolean events; a verified ECDLP output predicate needs its own terminal certificate.

The contraction update is c'=(B^\dagger U B)c. Preserve its norm. A normalized projected state denotes a different approximation and needs a separate error calculation.

## 2. Exact correction from local defects

Let U_1,...,U_T be the original unitary circuit, with normalized initial state \(\psi_0\). Suppose a classical algorithm supplies vectors \(\phi_i\), starting with \(\phi_0=\psi_0\). Define

\[
d_i=U_i\phi_{i-1}-\phi_i,\qquad
e_i=U_T\cdots U_{i+1}d_i .
\]

Successive substitution proves the exact telescoping identity

\[
\boxed{\psi_T=\phi_T+\sum_{i=1}^{T} e_i.}
\]

The true unitary suffix preserves \(\|e_i\|=\|d_i\|\). Set

\[
r=\|\phi_T\|,\qquad
\alpha_i=\|d_i\|,\qquad
S=\sum_i\alpha_i .
\]

For nonzero terms write \(v_i=e_i/\alpha_i\), and write \(v_0=\phi_T/r\) when r>0. Terms with zero weight are omitted. The sum S bounds the final vector error. Triangle inequality also gives \(r+S\geq1\).

For the Hadamard projected trajectory, \(\phi_i=PU_i\phi_{i-1}\), starting with \(\psi_0\) in the range of B. Each update is a contraction, so \(r\leq1\), and the phase-layer formula above computes each \(\alpha_i\) from the current shell coefficients. A different compact approximation can have r>1. The identities below still hold; bounds that use \(r\leq1\) are then unavailable.

An approximate initial encoding is covered by an additional defect \(d_0=\psi_0-\phi_0\), propagated through the complete circuit. Its norm enters S.

## 3. Center the acceptance observable

Let \(\Pi\) be the projector corresponding to the accepted output, and define

\[
p=\langle\psi_T|\Pi|\psi_T\rangle,\qquad
a=\langle\phi_T|\Pi|\phi_T\rangle,\qquad
W=2\Pi-I,\qquad
a_c=a+\frac{1-r^2}{2}.
\]

W is a unitary reflection. The norm correction in \(a_c\) follows directly from replacing \(\Pi\) by \((I+W)/2\). For a contraction proxy, \(a_c\) lies in [0,1].

Let \(\Delta=\sum_i e_i=\psi_T-\phi_T\). Hermiticity gives

\[
p-a_c
=\frac12\operatorname{Re}
\langle\psi_T+\phi_T|W|\Delta\rangle .
\]

Consequently

\[
\boxed{
p=a_c+
\frac12\sum_i\alpha_i
\left(
\operatorname{Re}\langle\psi_T|W|v_i\rangle
+r\operatorname{Re}\langle v_0|W|v_i\rangle
\right).
}
\]

Every displayed overlap has magnitude at most one. A valid signed normalization is therefore

\[
\boxed{R_{\rm lin}=\frac{1+r}{2}S.}
\]

For the contraction proxy, \(R_{\rm lin}\leq S\). Centering halves the normalization obtained from bounding the corresponding uncentered projector overlaps separately.

This formula requires preparation of the exact final state \(\psi_T\) within the overlap experiment. Its complete circuit cost is charged.

### A construction using the proxy and defect states

Expanding \(\psi_T=\phi_T+\Delta\) also gives

\[
p-a_c=
r\sum_i\alpha_i
\operatorname{Re}\langle v_0|W|v_i\rangle
+\frac12\sum_{i,j}\alpha_i\alpha_j
\operatorname{Re}\langle v_i|W|v_j\rangle .
\]

Its normalization is

\[
R_{\rm quad}=rS+\frac{S^2}{2}.
\]

The required index laws factor into \(\alpha_i/S\) and two independent copies of that law. The T-squared pair sum can therefore be sampled without constructing a T-squared table, provided the weighted index preparation is available.

Since \(r+S\geq1\),

\[
R_{\rm quad}-R_{\rm lin}
=\frac S2(r+S-1)\geq0.
\]

The linear construction has the smaller envelope. Its per-query cost can be larger because it uses the exact final-state preparation. Compare the products of normalization and implemented query cost before choosing an arm.

## 4. The coherent flag and its access contract

For normalized u and v, prepare

\[
\frac{|0\rangle|u\rangle+|1\rangle W|v\rangle}{\sqrt2}.
\]

Apply a Hadamard to the tag. Its zero-outcome probability is

\[
h_{u,v}=\frac{1+\operatorname{Re}\langle u|W|v\rangle}{2}.
\]

This retains the signed overlap. A bare all-zero return experiment after a phase oracle produces a squared overlap and loses its sign.

For the linear estimator, choose i with probability \(\alpha_i/S\). Select the exact-state branch with probability \(1/(1+r)\), and the proxy branch with probability \(r/(1+r)\). Weighted coherent selection of these tagged tests gives a flag with

\[
p=a_c+R_{\rm lin}(2h-1).
\]

The quadratic arm selects the cross term and pair term according to their nonnegative total weights. The same flag identity holds with \(R_{\rm quad}\).

A usable implementation must supply a classical description and error bound for a_c and R, plus coherent index preparation, normalized defect-state preparation, the propagated suffix, and the controlled event reflection. The amplitude-estimation circuit also requires the inverse of its complete preparation. Include workspace and its cleanup.

A formula for \(\alpha_i\) establishes a norm. It does not itself construct \(d_i/\alpha_i\). Rejection from a block encoding of a small defect can cost \(1/\alpha_i^2\) trials. Amplitude amplification can cost order \(1/\alpha_i\), including the cost of the block encoding and its inverse. Those charges can consume the saving from a small R.

A second interface prepares a flagged subnormalized defect,
\(A_i|0\rangle=|1\rangle d_i/b_i+|0\rangle g_i\), with known \(b_i\geq\alpha_i\). Keeping the success flag in a bounded overlap observable permits estimation directly from this state. The normalization then uses the larger weights \(b_i\). An explicit implementation of this interface makes the cost tradeoff reviewable even when normalized defect preparation is expensive.

## 5. A defect whose shape can be prepared directly

The coset geometry in the Hadamard work supplies an explicit constructive case. Let \(|A\rangle\) be uniform on a known atom A, let C be a known subset of A, and set \(f=|C|/|A|\), with 0<f<1. Apply a phase \(e^{i\theta}\) on C and the identity elsewhere.

The compressed scalar is \(z=1-f+fe^{i\theta}\). Direct subtraction yields

\[
U|A\rangle-z|A\rangle
=(e^{i\theta}-1)\sqrt{f(1-f)}\,|\eta\rangle,
\]

where

\[
|\eta\rangle=
\sqrt{1-f}\,|C\rangle
-\sqrt f\,|A\setminus C\rangle .
\]

The two support states are orthogonal. Thus

\[
\alpha=|e^{i\theta}-1|\sqrt{f(1-f)}.
\]

The direction of the residual is independent of the magnitude of the phase angle, apart from a known global phase that must be retained in interference tests. When the support states and their coherent selection have small public circuits, a small \(\alpha\) does not force expensive rejection. For residue-defined cosets, the Hadamard support geometry supplies useful descriptions; the complement and its normalization still require an explicit circuit.

The audit checks this identity for finite atoms and several phase angles. It does not synthesize these preparations into IBM native gates.

### Explicit two-qubit preparation

The companion pilot supplies a logical circuit for \(A=\{00,01,10,11\}\) and \(C=\{11\}\):

\[
|\eta\rangle=\frac{-|00\rangle-|01\rangle-|10\rangle+3|11\rangle}{2\sqrt3}.
\]

PREPARATIONS.json records four \(R_y\) gates, two CX gates, and global phase \(\pi\), with no clean work ancilla. The full preparation unitary and five phase-angle cases are checked in pilot.py.

For \(U_\theta=\operatorname{diag}(1,1,1,e^{i\theta})\), take the positive-Y event on q0. Its exact classical probability is

\[
p(\theta)=\frac12+\frac14\sin\theta .
\]

The proxy uses \(z=(3+e^{i\theta})/4\), has \(a_c=1/2\), and the linear estimator reproduces the event through explicit Hadamard interferometers. At \(\theta=\pi/8\), the receipt gives \(R_{\rm lin}=0.167738746133241\), flag probability \(0.785178172296809\), and reconstructed acceptance \(0.595670858091272\).

The global phase of the defect preparation becomes a relative phase inside its tagged branch. Dropping it reverses the signed correction and causes absolute event error \(0.191341716182545\) at either signed \(\pi/8\) angle. This supplies a concrete compiler regression.

Each overlap circuit has two data qubits and one Hadamard tag. The receipt combines its two branch probabilities with the specified weights. A single coherent preparation for amplitude estimation also needs implementation of the branch selection; that resource is outside the four-\(R_y\), two-CX component count. The pilot establishes explicit small defect access on a classically solved fixture.

## 6. A separate theorem for one final projection

Suppose the actual normalized final state has decomposition

\[
\psi=\sqrt{1-\epsilon}\,\phi+\sqrt\epsilon\,\eta,
\qquad P\phi=\phi,\quad P\eta=0,
\]

with normalized orthogonal \(\phi,\eta\). Here \(\epsilon=\|(I-P)\psi\|^2\) refers to the actual final state.

For an acceptance effect A satisfying \(0\leq A\leq I\) and \([A,P]=0\), the cross term vanishes:

\[
p=a+\epsilon(b-a),\qquad
a=\langle\phi|A|\phi\rangle,\quad
b=\langle\eta|A|\eta\rangle .
\]

This gives an error bound \(|p-a|\leq\epsilon\) around the original baseline. When a and \(\epsilon\) are known, absorb the baseline contribution into the offset:

\[
p=\left((1-\epsilon)a+\frac{\epsilon}{2}\right)
  \frac{\epsilon}{2}(2b-1).
\]

The centered envelope is \(R=\epsilon/2\), and its flag is the ordinary acceptance test on the complementary state \(\eta\). This avoids preparing the reference state within each correction query.

For a general effect, coherence contributes

\[
2\sqrt{\epsilon(1-\epsilon)}
\operatorname{Re}\langle\phi|A|\eta\rangle .
\]

An exact signed representation follows from the rank-two operator
\(\rho_\psi-\rho_\phi\). For \(t=\sqrt\epsilon\), define

\[
\chi_+=\sqrt{\frac{1-t}{2}}\,\phi
       +\sqrt{\frac{1+t}{2}}\,\eta,\qquad
\chi_-=\sqrt{\frac{1+t}{2}}\,\phi
       -\sqrt{\frac{1-t}{2}}\,\eta .
\]

These are orthonormal, and

\[
\rho_\psi-\rho_\phi
=t\bigl(|\chi_+\rangle\langle\chi_+|
       -|\chi_-\rangle\langle\chi_-|\bigr).
\]

Hence

\[
\boxed{
p=a+\sqrt\epsilon\,(b_+-b_-),\qquad
b_\pm=\langle\chi_\pm|A|\chi_\pm\rangle .
}
\]

The envelope \(\sqrt\epsilon\) is sharp over acceptance effects: choose \(A=|\chi_+\rangle\langle\chi_+|\). The finite control at \(\epsilon=1/64\) attains an acceptance change of 1/8.

Coherent preparation of \(\phi,\eta,\chi_\pm\) is part of this theorem's access contract. Orthogonality alone does not erase a branch label or synthesize their superposition. A supplied isometry mapping a logical two-state basis to \(\phi,\eta\) suffices.

### Why a projected trajectory needs its own residual ledger

For repeated orthogonal projections,

\[
\sum_i\alpha_i^2=1-r^2.
\]

The identity follows from Pythagoras at each step. It gives
\(S\leq\sqrt{T(1-r^2)}\), which can accumulate across many layers. The quantity \(1-r^2\) belongs to the proxy trajectory.

A concrete control exposes the difference from final-state leakage. Take \(P=|+\rangle\langle+|\), \(U=\operatorname{diag}(e^{i\theta},e^{-i\theta})\), repeat U m times, and choose \(\theta=\pi/(2m)\). The exact final state is \(i|-\rangle\). Repeated projection gives \((\cos\theta)^m|+\rangle\). The event \(|-\rangle\langle-|\) has exact probability one, although \(1-\cos^{2m}\theta\) tends to zero. Both the defect sum and the exact final projection detect this case correctly.

## 7. Merge coherent coefficients before setting R

The Hadamard coefficient work keeps complex phases when contributions share the same canonical atom. Apply that rule to a certified residual representation before taking absolute values. If contributions \(c_1|v\rangle\) and \(c_2|v\rangle\) denote the same prepared state, their combined norm charge is \(|c_1+c_2|\). Two large opposite contributions can cancel exactly.

For propagated defects, the certificate must cover the complete state, including the remaining suffix and global phase convention. Equal local atom labels with different suffix circuits need further evidence before they can be merged. Overlapping unequal atoms retain their coherent cross terms.

HAD-QFT-18's aggregate sweep is the classical comparator for its supported operator class. Charge construction, merges, admission, and failed fallback work. A comparison against an older per-parent expansion would miss the saving already supplied by that sweep.

## 8. Estimation cost and error accounting

With a fixed bounded signed variable of mean m and \(p=a_c+Rm\), independent samples need order
\((R/\varepsilon)^2\log(1/\delta)\) observations for additive error \(\varepsilon\) at failure probability \(\delta\). For the overlap construction, those observations are quantum Hadamard-test shots. Calling them classical Monte Carlo would require an additional classical sampling algorithm for the same variable.

[Amplitude estimation](https://arxiv.org/abs/quant-ph/0005055) gives order \(R/\varepsilon\) coherent preparation and inverse queries at constant confidence, followed by confidence amplification. These are query bounds. Per-query costs include both branches, state loading, the true unitary suffix, event reflection, and all inverse operations. The numerical maximum-likelihood method used in IX-17 is based on [Suzuki et al.](https://arxiv.org/abs/1904.10246); a short noisy schedule needs its own bias and coverage study.

If the implemented flag differs from its specified probability by at most \(\beta_h\), and estimation contributes at most \(\eta_h\), the resulting correction error is at most \(2R(\beta_h+\eta_h)\). Add error in a_c, uncertainty in R, and any omitted residual terms. A signed-normalization certificate does not bound hardware bias by itself.

If the certified residual envelope already fits the allocated absolute error, a_c is the complete estimate and the QPU work can be omitted. For an ECDLP verified-event application, one must first give the public compact compiler, its precision bounds, and this certificate uniformly across the input family.

### Exact IX-17 control

For the existing fixture, \(p_0=3/8\), \(R=1/8\), the conditional signed mean is 1/4, the flag probability is 5/8, and \(p=13/32\).

| Estimator | Variance of one estimate of p | Access charged |
|---|---:|---|
| Direct Bernoulli sample | 247/1024 | One direct sample |
| Coupled unconditioned residual | 127/1024 | Coupled original and proxy evaluation |
| Directly prepared conditional residual | 15/1024 | One disagreement-conditioned sample |
| Conditional residual obtained by rejection | 15/1024 | Eight expected original draws per accepted sample |

The conditional variance ratio against the direct sample is 247/15. Rejection changes the cost per accepted observation; multiplying by eight gives an asymptotic variance-times-expected-draw comparison of 247/120. This product is not the variance of an estimator at a fixed random stopping budget. The fixture also has a closed-form classical answer, which is the strongest reference for that instance.

## 9. Audit and next implementation

Run:

    python paper/strategy9/ix24_hadamard_residual/audit.py --write
    python paper/strategy9/ix24_hadamard_residual/audit.py --check
    python paper/strategy9/ix24_hadamard_residual/pilot.py --check

The hosted workflow uses Python 3.12 and NumPy 2.3.5. The receipt freezes the finite campaign and tolerates binary64 roundoff. The proofs state exact arithmetic identities; the numerical audit supplies regression evidence.

The main campaign passed 3,466 numerical identities and bounds, including 1,512 tagged-interferometer checks. It covers 40 shell-phase cases, 200 state-specific leakage checks, 28 six-layer trajectories with 56 event probes, 18 final-state projection cases, 52 partial-phase cases, four accumulation controls and the exact 64-input IX-17 fixture. Its maximum equality discrepancy is \(9.822\times10^{-14}\).

The explicit preparation pilot adds 77 checks at five phase angles, with maximum discrepancy \(2.30265\times10^{-15}\). Both scripts pass their frozen-receipt replay. These are finite binary64 checks and a written proof; formal proof-assistant verification is a separate task.

Finite dense construction of a vector is counted as audit access. The pilot's gate recipe supplies an explicit preparation for its stated two-qubit family.

NEXT_AGENT_PROMPT.md specifies the next CPU compiler task. It requires explicit preparation circuits and a comparison against the strongest applicable classical method before a hardware plan is selected. No QPU submission or account query occurs in this bundle.
