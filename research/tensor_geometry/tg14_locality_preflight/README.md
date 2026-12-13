# TGB-14 locality preflight

Independent CPU follow-up to TGB-10 (9ced7dc71d288074a52f2726eda3fd613e513e29, draft PR #85).
The reported TGB-11, TGB-12 and TGB-13 commits c9c5b74, edcf7f5 and
7f40c52 were local to the originating machine. The final short SHA
returned GitHub API 422 ("No commit found"). Those studies have not been
replayed or published here; this branch preserves the public parent.

## Results

Start from local product quantum states (shared classical randomness
allowed) and no preshared entanglement. Local operations, arbitrary basis
changes and classical communication are unrestricted. Charge each quantum
message of b binary wires its distance times b. Require a trusted pure-target
projector to pass with probability at least 1-eta, counting every branch.

For a spatial cut C, let L_C(k) be the top-k squared Schmidt mass of the
target and define h_C as the finite LP minimizing mean b subject to mean
L_C(2^b) >= 1-eta. Fine-grained local Kraus maps cannot increase Schmidt
rank; crossing b quantum wires increases it by at most a factor 2^b.
The top-rank overlap bound and branch averaging therefore imply that
expected crossing width is >= h_C. A hard crossing cap B requires
L_C(2^B) >= 1-eta.

Gaussian hyperplane integration, with cut measure
sqrt(pi/2) dGaussian(g) du, gives

    E L_Q >= integral h_C dnu.

A message crossing contribution integrates to its Euclidean length.
For a shared-label target on S this is W(S) h_p, where
W(S) = sqrt(2*pi) E max_{x in S} g dot x. For exact flat rank 2^m,
this reproduces W(S)*m. This is an operational cut relaxation, not a
general additive spectral point or proof of simultaneous attainability.
A line of terminals attains the shared-bit bound; an equilateral triangle
with unit edges, only binary messages and no extra sites requires cost
2 rather than the mean-width relaxation 1.5.

With travel speed bounded by v and quantum messages charged throughout
their residence in flight, E V_transit >= E L_Q/v.

For a fixed cut and horizon T, let M(t) be the smaller side's live
width and N the cumulative crossing charge measure. Conditional ceil(log2
Schmidt rank) is bounded by M(t), and can increase only by charged
crossings. Thus

    E integral M(t) dt + E integral s dN(s) >= T h_C.

If expected suffix capacity is <= R(T-t), the smaller-side memory volume
is bounded below by h_C^2/(2R) when T>=h_C/R. Count twice this quantity
when both sides' wires are included. This rate envelope is an assumption,
not a measured hardware parameter. Do not add overlapping volume bounds.

## Order-17 toy phase state

The TGB-08 phase state's squared Schmidt weights satisfy
lambda_k >= 1/289 and lambda_0 = 1/289, exactly, because the nonidentity
Legendre signs are odd under negation. For a NEW trusted phase-state
projector at eta=0.001:

| Quantity | Result |
|---|---:|
| Hard binary crossing cap | 5 qubits |
| Exact optimal expected binary communication in two-site free-state preparation | 4.711 qubits |
| Rank-16 truncation probability in attaining mixture | 0.289 |
| Full rank-17 preparation probability | 0.711 |

Indeed the fidelity attainable with b bits is <=
1-max(17-2^b,0)/289. Since 17-2^b>=5-b for b<=5,
averaging gives E b>=5-289 eta. The truncation/full-state mixture
attains the bound when local preparation is free.

The original Fourier POVM is diagonal in the two local Fourier bases.
A separable mixture of the correlated Fourier-basis products reproduces
its exact joint law. It also reproduces the uniform computational-basis
distribution. The trusted projector is a stronger contract. The
preflight does not prove a quantum communication floor for the unchanged
sampler or the necessity of its 120-qubit allocation.

Under a different model with zero initial shared correlations and
fixed, fully charged message slots, mutual information increases by at
most c+2b across a cut, for c classical bits and b quantum bits. The
unchanged order-17 output law within TV 0.001 then yields a numerical
diagnostic lower bound about 3.662 bits on c+2b, from Fano and entropy
continuity. Classical traffic alone can satisfy it.

## Verification

The archive contains THEOREM.md (full arguments and scope), GOAL.md,
verify.py, receipt.json and SHA256SUMS. The local and clean-extraction
runs each passed ten tests and the deterministic receipt comparison.
The toy verifier covers all 16 nonzero scalar fixtures, exact rational
communication LPs, rate bounds and finite network controls. The numerical
Schmidt-spectrum and entropy values are double-precision diagnostics.
QPU usage zero. No predecessor native replay or hardware test was run.

```sh
echo 'f5048f6cf8afa8dfaf60eb7a40ccdf23caae9cd29473cee0ceed093337bcd8dd  tgb14_locality_cpu_repro.tar.gz' | sha256sum -c -
mkdir -p replay
tar xzf tgb14_locality_cpu_repro.tar.gz -C replay
cd replay
sha256sum -c SHA256SUMS
python verify.py -v
python verify.py --receipt
```

The next research problem is to construct a cheap trusted terminal
measurement family that certifies meaningful cross-cut correlations
without using a full target projector. GOAL.md in the archive contains
the scope, controls, and required publication steps.

References: Terhal–Horodecki, A Schmidt number for density matrices
(https://arxiv.org/abs/quant-ph/9911117); OpenAI, Euclidean geometry in the
asymptotic spectrum of tensors, Nov 24 2026
(https://github.com/openai/math/blob/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/README.md).
