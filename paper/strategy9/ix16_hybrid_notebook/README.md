# IX-16: Notebook architecture limits and certified hybrid search controls

Base IX-15 (after noncomputable-definition fix): ce9c81540a42be3c9741d40e420d30b88d899d22. Scope: elementary information-interface lower bounds, signed residual-estimation contracts, and ideal synthetic affine-constrained Boolean search. No EC oracle, real key search, cryptographic security estimate, or hardware submission. This branch addresses the P versus BQP question separately from restricted hybrid improvements.

## A. Linear and nonlinear notebook limits

Fix n, N=2^n, and the prefix/suffix family: prefix prepares |x> from zero, suffix uses CNOTs for selected x bits according to y, with a final parity ancilla. Accept when x dot y=0 modulo two. Its acceptance matrix is K=(J+H)/2, H[x,y]=(-1)^(x dot y). The computation is classical-reversible and easy with ordinary random access. Pad descriptions if needed to a common prefix length. A notebook model must encode the prefix independently of the suffix and the suffix must access the prefix only through its notebook; access to the original prefix, external scratch or input-dependent code is outside the model.

Suppose the prefix encodes x as r real numbers z_x and the suffix returns affine a_y dot z_x+b_y. A uniform additive error delta in K gives Hhat=2 Khat-J of rank at most r+1 and squared Frobenius error <=4 delta^2 N^2. (The bias term absorbs -J.) The rows of H are orthogonal with squared norm N, hence all N singular values equal sqrt(N). Every rank-d matrix has squared Frobenius distance at least N(N-d) from H, e.g. project onto the complement of its column space. Therefore r+1 >= (1-4 delta^2)N. At delta=1/6 this is r+1 >= 8N/9. This is an obstruction for fixed affine decoders; it makes no assertion about arbitrary nonlinear encodings.

For a deterministic b-bit notebook and arbitrary decoder, exact threshold answers for every x,y require injectivity of the prefix map, since a unit y distinguishes any unequal prefixes. Thus b>=n. For randomized encodings/decodings, allow shared randomness independent of x,y and condition on all coins. There are at most M=2^b messages and each deterministic message partitions the uniform x's into sets A_i. For that fixed coin string, the maximal correlation of a predicted sign with H under independent uniform x,y is

N^-2 sum_i sum_y |sum_(x in A_i) H[x,y]|.

For each i the inner Fourier transform has squared l2 norm N |A_i| by orthogonality. Cauchy-Schwarz bounds its l1 norm by N sqrt(|A_i|); applying Cauchy-Schwarz again gives total correlation <=sqrt(M/N). The same bound holds after averaging coins. Worst-case error eta implies average correlation >=1-2 eta, so

b >= n + 2 log_2(1-2 eta).

This holds for finite-bit representations, arbitrary nonlinear update/readout, and randomized worst-case correctness in the stated communication model; it does not rule out n bits or polynomial memory. A constant number of real numbers with unbounded information is not a finite-bit notebook. The lower bound does not establish any superpolynomial time lower bound for P, BPP or arbitrary classical simulators. P is contained in BQP; a polynomial-time classical deterministic additive estimator below 1/6 for every uniformly generated BQP circuit suffices for equality. A rigorous separation would require a BQP problem outside P; randomized simulation raises the separate BPP question. These are open in this work.

## B. Residual estimator with charged coherent preparation

Suppose an acceptance expectation p has a certified decomposition p=a+sum_j c_j E[X_j], where real c_j are known, |X_j|<=B_j, and a can be evaluated classically. Let R=sum |c_j| B_j. Remove zero terms. A normalized index distribution with probabilities |c_j| B_j/R, conditional sampling of X_j, and a signed flag with conditional success (1+sgn(c_j) X_j/B_j)/2 give flag probability h. Then p=a+R(2h-1). For R=0 or R<=epsilon the residual may be set to zero at that absolute budget. Otherwise, bounded independent classical samples of the signed variable have Hoeffding cost O((R/epsilon)^2 log(1/alpha)), and coherent amplitude estimation of h has O(R/epsilon) query cost at constant confidence, amplified by repetition for failure probability alpha (Brassard et al., https://arxiv.org/abs/quant-ph/0005055). These are query-model bounds only.

Explicitly charge preparing the weighted index law, conditional sampler, flag rotation, their inverse and controlled versions where needed, numerical rounding and state-preparation error. If preparation is approximate and the flag probability differs by at most beta, the induced residual error is <=2R beta; add the certified error on a and any discarded terms. Gate count includes per-query construction and application costs. A small residual mean does not imply small R: two equal expectations with coefficients +K,-K have zero mean but R=2K in that decomposition.

For a bounded Boolean payoff f and a coupling of original/proxy distributions, p-p0=E[f(X)-f(Y)]. If a known gamma is the probability of disagreement and we can directly sample/prepare the disagreement-conditioned coupling, this becomes gamma times a conditional signed mean, so R=gamma. If that conditioned state is itself obtained by postselection or amplitude amplification, charge its full preparation cost (potentially 1/sqrt(gamma) queries for a coherent good-state preparation). TV alone neither constructs that coupling nor supplies coherent conditional access. This is a testable sufficient contract for hybrid savings, not an end-to-end claim.

## C. Exact affine filtering and Grover

For a public affine filter Ax=b over F2 of rank r on n bits, row-reduce to an affine encoding E(t)=x0+B t of the solutions, with d=n-r free bits and M=2^d candidates (or detect inconsistency). For a residual Boolean oracle f, search for g(x)=1[Ax=b] f(x). The affine map is injective, and its uniform superposition is an isometric image of the d-bit uniform state. Build an encoder using X/CNOT from free bits into zero pivot bits. A black-box phase oracle on n wires can be conjugated by the encoder to a phase oracle on the encoded labels, with n original data wires and any oracle ancillas still required. Alternatively a direct compiled reduced oracle f(E(t)) may avoid those pivot wires; charge the cost and resources of that compilation rather than assume it for an opaque black box.

With t marked labels, N=2^n and 0<t<=M, uniform full Grover has success sin^2((2k+1) arcsin sqrt(t/N)). Constrained diffusion about the affine uniform state and reduced label Grover have success sin^2((2k+1) arcsin sqrt(t/M)). This follows by the usual two-dimensional marked/unmarked rotation (Boyer et al., https://arxiv.org/abs/quant-ph/9605034). Conjugating the reduced diffusion through the affine encoder gives the lifted subspace diffusion; on the subspace the oracle action agrees exactly. Under the marked-count promise and small marked fraction the leading query count drops from O(sqrt(N/t)) to O(sqrt(M/t)), a factor 2^(r/2) in this model. Classical search without replacement also benefits from the same filter: its success after k distinct queries is 1-binomial(M-t,k)/binomial(M,k), with the numerator zero for k>M-t. For a unique mark its expected query count is (M+1)/2. No-mark and all-mark controls use zero Grover iterations and explicit verification; no-mark detection in an unknown case would require an appropriate search/decision procedure. The fixed schedule used here depends on the promised t; unknown-count search needs its own schedule. Count oracle evaluations, encoder/preparation/diffusion and verification separately. The exact filter is available before the oracle; it cannot be credited for information learned by enumerating the oracle.

The finite benchmark creates arbitrary seeded Boolean truth tables with explicitly chosen marked-label counts and unrelated outside-filter bits. This is a synthetic oracle fixture, not a demonstration of computational advantage: constructing the marked lists in this fixture already exposes the answers. The direct compiled reduced oracle uses those lists only for a hardware sanity experiment. The full-state and lifted CPU arms use an integer scaled amplitude vector. Starting with integer ones on M active basis states and denominator sqrt(M), a phase oracle flips marked signs and a diffusion update sends a_i to 2 sum_j a_j-M a_i on the active set; the common amplitude denominator is multiplied by M. Norm is checked exactly after each iteration. Compare reduced and lifted states component-by-component, and all arm probabilities with the independent two-dimensional formula. The receipt records full truth-table construction, row XOR counts, ideal query counts, exact marked mass and classical query budget for success 2/3. No physical gate count or advantage is inferred from oracle counts.

An approximate filter is a different proposition. Removing one point from a uniform N-point preparation changes TV by 1/N yet can remove the unique marked item entirely. A constant additive error bound on arbitrary acceptance probabilities gives no relative guarantee for rare-event search. For a preparation with TV error delta and good mass p, one can guarantee good mass >=p-delta only, requiring delta<p for a nontrivial worst-case lower bound. If the exact filter's retained support is used, completeness is established by construction; for a learned filter, certify retained marked mass or use a fallback search and charge it.

## D. Executed audit and hardware pilot

Partition tests exhaust small message maps and use seeded maps through n=8. All tests check the exact Fourier/Parseval bounds; rank result is a written proof, not an empirical SVD inference. Signed residual controls use exact rational flag arithmetic; coupling and missing-unique-mark controls are explicit constructions. Affine tests verify enumeration equivalence and injection; ideal statevector tests use the above exact integer arithmetic. For reproducibility, recorded floating analytic success values are rounded only by the JavaScript number implementation; comparisons of lifted versus reduced use exact integers.

```json
{
  "partitionChecks": 7530,
  "orthogonalityChecks": 87380,
  "residualChecks": 65,
  "searchInstances": 26,
  "idealArms": 78,
  "affineEmbeddingChecks": 26,
  "filterControls": 14,
  "hardwareFixtures": [
    {
      "name": "single",
      "n": 5,
      "d": 3,
      "markedLabels": [
        5
      ],
      "markedFull": [
        23
      ],
      "fullIterations": 4,
      "fullIdealSuccess": 0.999182315543294,
      "reducedIterations": 2,
      "reducedIdealSuccess": 0.9453125,
      "classicalFullTwoThirds": 22,
      "classicalReducedTwoThirds": 6
    },
    {
      "name": "double",
      "n": 5,
      "d": 3,
      "markedLabels": [
        1,
        6
      ],
      "markedFull": [
        4,
        24
      ],
      "fullIterations": 3,
      "fullIdealSuccess": 0.9613189697265625,
      "reducedIterations": 1,
      "reducedIdealSuccess": 1,
      "classicalFullTwoThirds": 14,
      "classicalReducedTwoThirds": 4
    },
    {
      "name": "zero",
      "n": 5,
      "d": 3,
      "markedLabels": [],
      "markedFull": [],
      "fullIterations": 0,
      "fullIdealSuccess": 0,
      "reducedIterations": 0,
      "reducedIdealSuccess": 0,
      "classicalFullTwoThirds": null,
      "classicalReducedTwoThirds": null
    },
    {
      "name": "all",
      "n": 5,
      "d": 3,
      "markedLabels": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ],
      "markedFull": [
        1,
        4,
        11,
        14,
        18,
        23,
        24,
        29
      ],
      "fullIterations": 1,
      "fullIdealSuccess": 1,
      "reducedIterations": 0,
      "reducedIdealSuccess": 1,
      "classicalFullTwoThirds": 4,
      "classicalReducedTwoThirds": 1
    }
  ]
}
```

The separate `build_grover.py` provides three Qiskit circuit arms from the frozen five-bit fixtures. The full arm searches 32 labels; the lifted arm uses the five-wire affine subspace; the reduced arm uses three wires and eight labels. Single and double mark controls plus zero/all-mark sanity cases. This script is a local circuit-builder with optional Statevector checks, not an IBM service runner. Qiskit and Lean were unavailable in the session, so the Qiskit builder has not yet been executed; the hosted JS exact replay is supplied by CI. Before a hardware run, execute the Qiskit statevector checks, transpile all arms against the selected backend, freeze the same declared shot budget and seed, compare native two-qubit counts/depth/layouts, and request the current remaining QPU allocation. Use the smallest feasible shot count consistent with a predeclared precision/confidence target, record measured success, invalid affine outcomes and gate/readout errors. Do not infer a physical speedup or query complexity from the synthetic mark-list test. No account calls or hardware submission are made here.

Reproduce:
```sh
node paper/strategy9/ix16_hybrid_notebook/audit.js --check
# Optional, when Qiskit is installed:
python paper/strategy9/ix16_hybrid_notebook/build_grover.py --check
```

Existing manuscript and previous theorem inventories are unchanged.
