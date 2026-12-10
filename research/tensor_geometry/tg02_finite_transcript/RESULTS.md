# TGB-02 results

## Main finding

Allowing noncommuting code subspaces can reduce the classical record needed
to preserve correlations through a fixed quantum memory. The construction
has four outcomes at every size in an infinite family. Exact rational
certificates verify the first members, and exhaustive support searches give
finite-error comparisons against every population-preserving Schur protocol
for two small sources.

The resource contract is one forward quantum message of dimension `k`, at
most `Z` transmitted classical labels, and independently prepared local
ancillas. Hidden encoder and decoder Kraus indices are permitted. The source
is known and has an inaccessible reference. All fidelities below are squared
entanglement fidelities. See [GENERAL_PROOFS.md](GENERAL_PROOFS.md).

## 1. A certified gap above 99% fidelity

Take an eight-dimensional source with spectrum

\[
p=(99/100,1/700,1/700,1/700,1/700,1/700,1/700,1/700).
\]

Its quantum message has dimension four, occupying two qubits. Four
noncommuting code subspaces attain

\[
F_{\rm general}=
\left(\frac{99}{100}+\frac1{100}\sqrt{\frac37}\right)^2
\approx0.9931049998228751.
\]

For all Schur protocols with four outcomes, the exact global bracket is

\[
0.9930785200197951\le F^*_{\rm Schur,4}
\le0.9930785344758077.
\]

The decimal endpoints round rational certificate bounds outward. Their
numerators and denominators appear in
[results/diagonal.json](results/diagonal.json), key
`high_fidelity_rank8_capacity4_outcomes4`. The certified gap is greater than
`0.0000264653470672`, equivalent to `0.00264653470672` percentage points.

At the target `99309/100000`, or 99.309%, every four-outcome Schur protocol
fails. A saved five-outcome Schur instrument passes, so five is its exact
minimum alphabet. The general four-outcome protocol passes using two fixed
classical bits. The Schur minimum occupies three fixed bits. The minimum
general outcome count at this finite threshold remains unresolved.

### Why the restricted upper bound is global within the Schur model

A Schur channel preserves each source basis state while multiplying its
off-diagonal coefficients. The positivity of each actual outcome forces
that outcome to return any surviving basis label unchanged. Its decoder
must distinguish the encoded surviving labels perfectly. A `k`-dimensional
message can support at most `k` such labels per outcome.

For all hidden composite Kraus operators within one outcome, collect their
diagonal entries into a vector for each surviving label. Replacing those
vectors by their norms produces one nonnegative diagonal Kraus operator,
preserves the outcome probabilities on every input, and increases fidelity.
The support remains at most `k`. This proves that the diagonal optimization
covers arbitrary mixed Schur branches under the same communication contract.
The premise is a Schur channel, equivalently exact shared-label output on a
full-support purified source. Preserving a single diagonal density matrix
alone supplies a weaker premise.

The support search includes branches that omit the heavy head label. It
enumerates 52,394 anchored families of four four-element subsets, finds
30,626 that cover the source, and reduces them to 269 verified orbits under
tail relabeling. Each orbit has a frozen rational primal/dual certificate.
Numerical optimization supplied candidate weights during discovery; exact
arithmetic decides every reported bound during replay.

## 2. The flat seven-dimensional example

For a flat rank-seven source and quantum dimension three, four general
outcomes attain `3/7`. Every Schur protocol with four outcomes obeys

\[
0.4268336647334686\le F^*_{\rm Schur,4}
\le0.4268338818571726.
\]

The certified gap from `3/7` exceeds `0.0017375467142561`, about
`0.17375467142561` percentage points. One near-optimal Schur support family
is `012, 013, 234, 456`. The exhaustive search covers 5,984 anchored families,
including 2,608 covering families, in 46 checked orbits. Five Schur outcomes
attain the exact optimum. Both a direct incidence proof and exhaustive
rational enumeration establish its minimum of five.

## 3. Four outcomes across an infinite family

For every `k>=1`, rank `R=2k+1` admits four rank-`k` projectors with

\[
\frac{2k+1}{4k}\sum_{z=1}^4P_z=I_{2k+1}.
\]

The induction starts from tetrahedral lines in dimension three. A spatial
complement followed by a Naimark complement advances `k` by one. These are
established fusion-frame operations, credited in
[FUSION_PROOFS.md](FUSION_PROOFS.md). The study applies them to the transcript
budget and constructs rational metric certificates for the resulting
projectors. Every outcome has probability `1/4` on the flat source and
attains `F=k/(2k+1)`.

For `k>=2`, four is the minimum general outcome count at this exact optimum.
Equality in the source-fidelity bound forces a weighted rank-`k` projector
resolution, even with hidden Kraus indices. A three-outcome resolution would
have a Naimark complement of dimension `k-1`, which contradicts the rank of
its nonzero diagonal blocks. At `k=1`, three coordinate outcomes attain the
optimum.

Commuting projectors obey an additional arithmetic condition. Set
`q=k/gcd(R,k)`. A minimum-support binary incidence matrix has an invertible
square row minor. Cramer's rule makes `q` divide that minor's determinant;
bordering it and applying Hadamard's inequality yields

\[
q^2 4^Z\le(Z+1)^{Z+1}.
\]

For `R=2k+1`, `q=k`, so the required commuting alphabet grows without bound.
The displayed inequality gives `Omega(log(k)/log(log(k)))` as a necessary
growth rate. At `R=9,k=4`, four commuting outcomes violate `4096<=3125`, and
an explicit five-outcome witness attains the optimum.

The family also admits a high-fidelity lift. Give a distinguished head level
probability `1-epsilon` and spread `epsilon` across the `2k+1` tail labels.
Quantum dimension `k+1` and the same four outcomes attain

\[
\left(1-\varepsilon+\varepsilon\sqrt{\frac{k}{2k+1}}\right)^2.
\]

Equality in the source dual transfers the tail projector-resolution
requirement to the lifted protocol. With `epsilon=1/100`, every family member
exceeds 99% fidelity. The unbounded alphabet separation concerns the exact
optimal value. Its fidelity gap may shrink with dimension. The finite-error
certificates in Sections 1 and 2 cover their stated finite sources.

## 4. A finite-transcript upper bound for all channels

For a flat source, arbitrary mixed encoding and decoding branches satisfy

\[
F_e(R,k,Z)\le\min\left(\frac{k}{R},\frac{Zk^2}{R^2}\right).
\]

The second term charges each actual message. The encoder Choi matrix obeys
`J_z<=k I`, and the decoder matrix has trace `k`; thus each outcome contributes
at most `k^2/R^2`. This proof keeps hidden Kraus multiplicity inside its
actual outcome.

When `Zk<=R`, disjoint code subspaces attain `Zk^2/R^2`. Extra source labels
are sent through hidden Kraus operators in an existing outcome and contribute
zero trace overlap. The replay covers 190 such exact cases and 56 genuinely
mixed random controls.

For `R=5,k=2,Z=3`, the current general bound remains

\[
\frac{7+2\sqrt2}{25}\le F^*_{\rm general}<\frac25.
\]

The lower endpoint is the exact Schur optimum at that budget. A weighted
Naimark obstruction excludes equality with `2/5` for general channels.
Determining the intervening general optimum is an open problem in this study.

## 5. Coherence support can require a larger record

For positive diagonal optimal instruments on a flat source, operator Schmidt
rank is `R+2m`, where `m` counts distinct unordered label pairs covered by at
least one support. The exact frontier at quantum dimension three includes:

| Source rank | Outcome budget | Maximum operator Schmidt rank at optimal fidelity |
|---:|---:|---:|
| 6 | 2 or 3 | 18 |
| 6 | 4 or 5 | 30 |
| 6 | at least 6 | 36 |
| 7 | 5 or 6 | 37 |
| 7 | at least 7 | 49 |

The replay checks 282,132 support families and 59 exact integer Farkas
separators. The rank-six five-outcome and rank-seven six-outcome plateaus
follow from exhaustive exclusion certificates. For quantum dimension two,
the graph structure gives a closed characterization of feasible support
counts. See [COHERENCE_PROOFS.md](COHERENCE_PROOFS.md).

These counts measure which coherences survive. Their size depends on tiny
nonzero coefficients, so approximate simulation and fidelity budgets require
the additional spectral calculations already present in TGB-01.

## Verification and scope

The receipts record 1,323 general-channel assertions, 2,700 fusion-frame
checks, and 44,996 diagonal cases and certificate checks, with their categories
listed separately. Coherence enumeration counts are reported separately
above. Independent integration reconstructs the seven flat fusion protocols
through the general encoder/decoder API and checks the high-fidelity threshold
against exact rational bounds. The study used zero QPU seconds.

Unit-test, BLAS portability and extracted-archive replay status appear in
[results/verification.json](results/verification.json). The archive and all
payload hashes are recorded in [BUNDLE_MANIFEST.json](BUNDLE_MANIFEST.json).

The mathematical proofs are written in Markdown and backed by exact rational
certificates plus floating CPU replays. Formal verification in a proof
assistant remains future work. Gate synthesis, finite-shot estimation and
hardware noise have separate costs. The source-fidelity optimum is credited
to Farber and Gour; fusion-frame transformations are credited to their
established literature. This study makes no claim about publication priority.
