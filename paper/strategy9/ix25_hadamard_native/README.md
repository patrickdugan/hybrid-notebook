# IX-25: Two-cell quotient for Hadamard residual estimators

Parent IX-24 8659a47f1cb974d1a0b5825879d6f7d8901ae2f7. This is a CPU-only mathematical and circuit calibration study on explicitly known synthetic phase masks. No EC arithmetic, hardware allocation query, QPU submission, general quantum simulation, or computational advantage.

## A. Exact two-cell reduction

Let A be a known finite uniform support and C a nonempty proper subset, f=|C|/|A|. Write u=|A>, eta=sqrt(1-f)|C>-sqrt(f)|A\\C>. The isometry B=[u,eta] maps one logical qubit to their span. With U acting by exp(i theta) on C, and by one on its complement, U preserves the span and the output from u has coordinates z=1-f+f exp(i theta), beta=(exp(i theta)-1)sqrt(f(1-f)). The pair is normalized. Uniform reflection 2|u><u|-I also preserves this span. Any sequence of gates preserving the span (for example masks constant on each of the two cells and this reflection) can therefore be evaluated with the two-dimensional compressed matrices. More masks may require refinement of the partition; arbitrary Fourier layers need not preserve it. The efficient construction of the original cell descriptions, intersections, compressed matrices, and numerical precision must be charged. This is an exact restriction on a supplied invariant subspace, not a claim that every mask sequence admits such a subspace.

For a general effect E and an isometry B containing the true state, the proxy and all residual vectors, compress E to F=B* E B. Its eigenvalues are in [0,1]. If certified bounds ell I <= F <= u I are available, write F=c I + rho W with c=(u+ell)/2, rho=(u-ell)/2, ||W||<=1, and handle rho=0 directly. For an unnormalized proxy of norm r, center its event at a_c=<proxy|F|proxy>+c(1-r^2). Applying the IX-24 telescoping overlap formula with W now gives a signed envelope rho(1+r)S, S the sum of propagated defect norms. For the corresponding pair estimator the envelope is rho(2rS+S^2). A nonunitary W requires a charged block encoding, dilation or alternative bounded measurement; knowing its norm does not synthesize it. In the present Pauli example W is itself a single-qubit Pauli, so no dilation is needed. The scalar c and rho can be obtained from known structure rather than fitting the true answer. An interval from non-exact bounds remains sound; actual range can be smaller. All required vectors must belong to the same certified subspace, and r, S and F must refer to the original target. Projection loss alone remains insufficient (IX-24).

## B. Explicit compressed measurement from counts

Let A be all N=2^n binary strings, C a subset of cardinality c, and m_i the number of C strings with bit i=1 minus the number with bit i=0. In the real orthonormal basis [u,eta], the Pauli Y_i has compressed matrix

    B* Y_i B = lambda_i Y,    lambda_i=m_i/sqrt(c(N-c)).

Proof: the diagonal entries vanish because Y_i is imaginary skew-symmetric on real vectors. The off-diagonal is <u|Y_i|eta>=-i m_i/sqrt(c(N-c)): each basis state contributes the sign determined by its bit i to <u|Y_i|C>, and <u|Y_i|u>=0. Hence the positive-Y effect compresses to (I+lambda_i Y)/2. The sign can be handled by reversing the binary measurement; use radius |lambda_i|/2. If lambda_i=0 the event is identically 1/2 in this subspace. Substituting the state coefficients gives p=1/2+(m_i/N) sin(theta). This also follows from summing the original pairs of basis states differing in bit i. The count formula is useful for explicit subsets and masks with efficient intersection counts. For arbitrary succinct predicates, computing c or m_i is a separate counting problem.

For the IX-24 singleton C={11}, lambda=1/sqrt(3). The ambient estimator R=(1+r)alpha/2 becomes R'=R/sqrt(3), with the same offset 1/2. The quotient direct estimator uses one wire and p=1/2+lambda(h_Y-1/2), where h_Y is its positive-Y probability. It can be cheaper than the residual interferometer. The exact classical formula is still the strongest comparator. For a dyadic subcube fixing k bits including bit i to one, c=N/2^k and m_i=c. The squared radius lambda^2=c/(N-c)=1/(2^k-1). The symbolic stress receipts record those exact counts through n=512, without ambient state construction. For the singleton k=n, the signal coefficient m_i/N=2^-n; absolute error can already be certified by the classical offset if the requested accuracy is coarser. No physical speedup follows from the abstract dimension.

## C. Complete coherent circuit

Use the pinned IX-24 defect recipe (four Ry and two controlled X with global pi) for ambient data. The quotient exact preparation is Ry(2 atan2(|beta|,|z|)), P(arg(beta)-arg(z)), and global arg(z). Its proxy is |0> with phase arg(z); its defect is |1> with phase arg(beta). In either basis, the coherent mixture uses a selector prepared with probability 1/(1+r) for zero and r/(1+r) for one, and a tag initially |+>. On tag zero, select exact versus proxy conditioned on the selector. On tag one, prepare the normalized defect including its phase and apply Y to data wire zero. Apply H to tag and accept zero. The quotient replaces ambient W by Y and absorbs lambda into the normalization. The selector is left coherent and uncomputed by the inverse preparation in amplitude estimation; orthogonal selector labels give the correct weighted flag. Separate tagged circuits without selector provide stratified estimation alternatives. Zero angle omits the residual entirely.

Build preparation A, inverse A*, and powers k=0,1,2 via the complete Grover amplification using zero-state and flag reflections. The flag probability at power k is sin^2((2k+1) arcsin sqrt(h)). Verify every preparation column/inverse in the CPU gate-list simulator, and independently compare Qiskit operators against the archived columns in CI. The phase instruction is a global phase only in the absence of controls; otherwise it is a relative phase applied to the matched branch. Deliberately adding pi to the defect branch reverses the centered correction; the sign regression is checked for both bases. All gates and controlled selections, including selector rotations and zero reflection, appear explicitly in the manifest. Logical instruction counts are not native counts.

## D. Cost comparison and scope

For p=b+s h, a single independent flag observation has variance s^2 h(1-h). The direct ambient, direct quotient, coherent ambient and coherent quotient arms are compared with this formula. For separate branches, use the exact weighted stratified variance, including equal allocation and ideal Neyman allocation, per total shots. No variance reduction from different measurement noise or an oracle is assumed. For amplified schedules, report the exact ideal probabilities and number of forward/inverse preparation calls; the query scaling of amplitude estimation requires an estimation procedure and sufficient coherence. A short power schedule alone does not guarantee an advantage or unbiased estimates. The primary comparison is the pi/8 fixture; all angles and all powers are independently verified. The logical receipts record per-gate control arity; a many-controlled instruction is not charged as a native two-qubit gate.

Qiskit is unavailable in the current CPU session. The separate workflow installs pinned Qiskit 2.2.3, checks full matrices and flags, and compiles the primary arms on the same synthetic bidirectional line with native basis RZ,SX,X,CZ, optimization level 3 and seed 2501. The resulting resource table is printed in CI, not assumed in advance. Native circuit timing, actual device calibration, estimator fitting under noise and hardware use remain outside the present audit. The two-cell mask family has an elementary exact formula, so the actual Hadamard sweep is not needed for the comparator; for supported multi-shell sequences in future studies, use pinned HAD-QFT-18 as required by IX-24.

## Replay

    node paper/strategy9/ix25_hadamard_native/audit.js --check
    python paper/strategy9/ix25_hadamard_native/native.py

Summary:
```json
{
  "checks": 6314,
  "maxError": 6.994405055138486e-15,
  "cases": 5,
  "arms": 18,
  "partitionObservableChecks": 1512,
  "largeSymbolicControls": 21
}
```

No new Lean proof or manuscript edit. Numeric validation uses binary64; mathematical count and norm statements are exact, but numerical equality tolerances are not directed-rounding certificates.
