# Resource and literature checkpoints for the Shor bridge

Checked on December 10, 2026. The local baseline is
`f47641c28bd9d7b591f8bb12f8bd7cc34c48f904`. The estimates below are the
authors' stated circuit results. Independent reconstruction of those large
circuits lies outside the TGB-03 CPU experiment.

## Problem size and the resource ledger

Integer factoring takes a public composite `N`; its size is
`n=ceil(log2 N)`. Elliptic-curve key recovery takes public points `P,Q` with
`Q=dP` in a subgroup of order `q`. The unknown scalar has approximately
`ceil(log2 q)` bits. Elliptic-curve resource papers usually parameterize their
circuits by the prime-field size `n=ceil(log2 p)`. Field size, subgroup order
and classical security strength are distinct parameters.

The notebook should record the largest number of simultaneously live logical
qubits, including arithmetic workspace. It can also record a smaller retained
state or communication register at a boundary. Decoding that register into a
larger point representation before the next addition restores the wider live
allocation. A claim about total width therefore needs an implementation of
the next operation inside the encoded representation, or a full schedule
whose arithmetic workspace fits the claimed peak.

Logical qubits describe a fault-tolerant circuit. Physical qubit counts depend
on error correction, factories, connectivity, operation rates and the allowed
failure probability. The present CPU replay charges ideal register dimensions.

## Established mechanisms that use a classical record

Griffiths and Niu show that a QFT followed by measurement can use successive
measurements and classical feedforward. Their result supplies the basis for
the notebook's counting-register recycling. Beauregard provides a general
factoring circuit using `2n+3` qubits and `O(n^3 log n)` elementary gates.
These are historical baselines for register economy.

- [Griffiths–Niu, quant-ph/9511007](https://arxiv.org/abs/quant-ph/9511007)
- [Beauregard, quant-ph/0205095v3](https://arxiv.org/abs/quant-ph/0205095v3)

The existing notebook manuscript already combines a special invariant-sector
encoding with counting-register recycling. For modulus 7 and base 2, it
certifies `UE=EV` for a parity-sector representation that reduces three work
qubits to two. Two-bit counting recycling then gives four active sites in
place of seven for that finite fixture. Its encoder comes from the public
permutation table and its special symmetry. A new TGB-03 compression claim
must charge construction of a usable representation for the new arithmetic.
See the [pinned notebook methods](https://github.com/patrickdugan/hybrid-notebook/blob/f47641c28bd9d7b591f8bb12f8bd7cc34c48f904/paper/finite_order_finding/MANUSCRIPT.md).

## Task-directed output compression is established prior work

May and Schlieper's *Quantum Period Finding is Compression Robust* studies
embeddings of hashed periodic functions. With access to the required hashed
oracles, one output qubit suffices, with twice as many measurements in
expectation. Their general `t`-bit theorem uses an overhead
`1/(1-2^-t)` under its cancellation condition.

For the ordinary uniform-input QFT sampler, an exactly pairwise-balanced
hash family gives a particularly transparent identity:

\[
\mathbb E_h P_{h\circ f}(y)
=(1-2^{-t})P_f(y)+2^{-t}\mathbf1_{y=0}.
\]

Thus averaging over the hash seed rescales the useful nonzero outcomes and
adds weight at zero. Implementing `h(f(x))` directly with little workspace is
the next circuit-level requirement. Computing a wide `f(x)`, hashing it, and
then uncomputing still incurs the wide register during the computation.

The same clean binary XOR oracle supports a phase version when its target
starts in `|->`. For an exactly balanced universal binary hash family,

\[
\mathbb E_h(-1)^{h(u)+h(v)}=\mathbf1_{u=v}.
\]

Consequently, averaging the input state over a fresh classical hash seed
reproduces the uncompressed control marginal exactly. This follows from the
random-phase representation of its dephasing kernel. The `2x` sample factor
above belongs to the displayed value-output circuit initialized in `|0>`.
May–Schlieper Section 2 specifies a reversible embedding on arbitrary target
values, which permits the phase construction at the oracle level. An
implementation that leaves garbage correlated with the input requires its
own channel analysis. Literature priority for this phase specialization has
not been investigated in this study.

Combining a small hashed output with a single recycled input control requires
a sequentially compatible implementation. May–Schlieper Section 9 supplies
such a route under a homomorphic-hash condition. A general global hash oracle
can retain its whole input register during evaluation, so its width ledger
must include those live inputs.

- [May–Schlieper, arXiv:1905.10074v4](https://arxiv.org/abs/1905.10074v4)
- [Authors' institutional publication page, ToSC 2022](https://casa.rub.de/forschung/publikationen/detail/quantum-period-finding-is-compression-robust)
- [Institutional full text, Theorems 7 and 8](https://casa.rub.de/fileadmin/img/2_Forschung/2.1_Publikationen_PDFs/2022_Quantum_Period_Finding_is_Compression_Robust_Publication_ClusterofExcellence_CASA_Bochum.pdf)

Chevignard, Fouque and Schrottenloher build a low-workspace modular
exponentiation method using residue number systems. Coupled to truncation
and the Ekerå–Håstad variant, their factoring result reaches
`n/2+o(n)` logical qubits with polynomial gate complexity. This existing
construction establishes the need to distinguish a state-preservation bound
at one cut from a lower bound on the width of all factoring algorithms.

- [Reducing the Number of Qubits in Quantum Factoring, ePrint 2024/222](https://eprint.iacr.org/2024/222.pdf)
- [Author's publication page lists the CRYPTO 2025 version and code](https://andreschrottenloher.github.io/pages/publications.html)

Their elliptic-curve follow-up uses residue number systems for projective
coordinates and a Legendre symbol to obtain a one-bit output without modular
inversion. The EUROCRYPT 2026 publisher abstract gives `3.12n+o(n)` logical
qubits and `O-tilde(n^4)` gate complexity. Its concrete 256-bit example uses
1,098 qubits, 22 runs and `2^38.10` Toffoli gates per run. Some indexed ePrint
mirrors show revised concrete figures; the numbers here are pinned to the
publisher's version.

- [EUROCRYPT 2026 publisher abstract, DOI 10.1007/978-3-032-25291-3_13](https://link.springer.com/chapter/10.1007/978-3-032-25291-3_13)

## Elliptic-curve logical circuit comparisons

| Source | Logical qubit estimate | Gate or scope information |
|---|---|---|
| Roetteler et al., 2017 | `9n+2 ceil(log2 n)+10`, giving 2,330 at `n=256` | Generic prime-field arithmetic; upper bound on a particular circuit |
| Chevignard et al., EUROCRYPT 2026 publisher version | `3.12n+o(n)`; 1,098 at `n=256` | 22 runs, `2^38.10` Toffolis per run; residue arithmetic and one-bit output |
| Babbush et al., PRX Quantum 2026 | At most 1,200 or 1,450 for secp256k1 | At most 90 million or 70 million Toffolis respectively |
| Luo et al., arXiv:2607.13816v3 | `3n+6 floor(log2 n)+O(1)`; 835 at `n=256` | `1056n^3/log2 n+O(n^2)` Toffolis; smaller reversible inversion workspace |

Roetteler et al. give an explicit reversible arithmetic construction and
simulate its Toffoli networks for the NIST prime curves. The expression
2,330 follows directly from their qubit formula at `n=256`.

- [Roetteler–Naehrig–Svore–Lauter, arXiv:1706.06752v3](https://arxiv.org/abs/1706.06752v3)

Babbush et al.'s 2026 result specifies secp256k1. Their physical estimates
assume a particular superconducting architecture and noise model, including
physical error rate `10^-3` and planar connectivity. They report logical
circuit validation through a zero-knowledge proof. The table uses the
published logical bounds independently of those physical estimates.

- [Google Research publication page](https://research.google/pubs/securing-elliptic-curve-cryptocurrencies-against-quantum-vulnerabilities-resource-estimates-and-mitigations-2/)
- [PRX Quantum 7, 031001, DOI 10.1103/j3xf-bw18](https://journals.aps.org/prxquantum/abstract/10.1103/j3xf-bw18)

Luo et al.'s September 5, 2026 revision is a preprint. It reduces the
reversible modular-inversion workspace by sharing registers and tracking
variable lengths and positions. The v3 Toffoli coefficients differ from
earlier versions, so the version identifier is part of this comparison.

- [Luo et al., arXiv:2607.13816v3](https://arxiv.org/abs/2607.13816v3)

Schrottenloher also publishes an explicit 2026 point-addition architecture
with performance close to the Google logical bounds. It gives a concrete
generic-prime-field circuit target for a future compiler comparison.

- [Optimized Point Addition Circuits for Elliptic Curve Discrete Logarithms, arXiv:2606.02235v1](https://arxiv.org/abs/2606.02235v1)

## Interpretation for TGB-02

The TGB-02 bound `F_e<=k/R` concerns preserving a rank-`R` purified source
through a `k`-dimensional quantum message, with classical assistance. At a
flat order-finding or discrete-log cut, demanding fidelity at least
`1-epsilon` requires `k>=(1-epsilon)R` under that preservation contract.
An algorithm can choose a weaker task observable. Hashed period finding
illustrates this choice and already has specialized arithmetic realizations.

The notebook can use TGB-02 to certify a proposed channel or to optimize the
classical outcome alphabet at a fixed boundary. A reduction in the total
qubit requirement needs an accompanying arithmetic schedule. Useful CPU
comparators therefore include a directly computed hash oracle, an exact
invariant-sector oracle where available, and a conventional reversible
implementation with the same recovery rule. Encoding a full orbit using its
discrete-log labels also requires charging the classical work or quantum
computation that creates that map.
