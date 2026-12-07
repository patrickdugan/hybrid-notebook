# IX-28 · Certified event-specific Hadamard contraction

IX-28 adds a directed-rounding certificate for the probability of a finite
projector event. The experiment used CPU simulation and zero QPU seconds.
The input is a finite Weyl dictionary and a unitary schedule. The main
campaign uses the six pinned HAD-QFT-18 workloads through the sweep and
hybrid entry points in IX-27. The code also tests the Strategy IX Fourier
decoders on their existing synthetic curves.

| Bound at absolute radius 0.005 | Nonstructural events, 192 | Intermediate proxy probabilities, 50 |
| --- | ---: | ---: |
| Universal state-norm conversion | 0 | 0 |
| One projector norm | 81 | 0 |
| Two complementary projector norms | 131 | 0 |
| Angular certificate | 134 | 3 |

The intermediate band is ([0.10,0.90]) on the normalized proxy. All three
intermediate passes were frequency-basis unions on admitted hybrid states:
`admitted511/three-level-union` (radius 0.004960),
`admitted511/seeded-minority` (0.004862), and
`fresh511/seeded-minority` (0.004812). The difficult `strong` fixture passed
2 of 16 nonstructural events in each execution mode. Four hybrid runs
admitted the candidate. The ternary and strong controls rejected at
admission and paid for the split, shadow ledger and fallback.

[Frozen events](fixtures.json) were committed before execution at
`b65245fd476e7ba148071a3876015048578d8be0`. Both bases receive the same event
families. Each seeded event uses the manifest hash rule independently of the
state and keeps all disjoint cosets proposed by that rule. The 48 empty/full
structural controls remain in the receipt and have known exact answers.
The balanced stress control missed the target at radius 0.019195. The
zero-proxy control returned the entire probability range. The near-empty
control tolerated a 0.02 state-radius while certifying a probability
radius below 0.000447.

## Certificate

Let \(\|\psi\|=1\), \(\|\psi-\phi\|\le\delta\), and let \(P\) be an
orthogonal projector with \(Q=I-P\). Write

\[
(x,y)=(\|P\psi\|,\|Q\psi\|),\quad
(a,b)=(\|P\phi\|,\|Q\phi\|),\quad
r=\|\phi\|.
\]

Reverse triangle in each summand and orthogonality imply
\((x-a)^2+(y-b)^2\le\delta^2\), while \(x^2+y^2=1\) and
\(a^2+b^2=r^2\). For positive \(r\), put \(A=a/r, B=b/r\).
A certified lower endpoint of \((1+r^2-\delta^2)/(2r)\) serves as \(c\)
when positive. Take \(s=\sqrt{1-c^2}\). In coordinates rotated along
\((A,B)\), \(d=Ax+By\ge c\) and \(g=Bx-Ay\) satisfy \(d^2+g^2=1\).
Consequently \(-s\le g\le s\), and inversion gives

\[
\max(0,Ac-Bs)^2\le\Pr[P]\le
1-\max(0,Bc-As)^2.
\]

This is the clipped angular interval expressed by algebraic operations.
The outer branch returns `[0,1]` for an unresolved positive norm or
nonpositive lower correlation. The baselines use \(a^2\pm\delta(2+\delta)\),
the interval \(x\in[a-\delta,a+\delta]\), and the intersection with the
complement-derived interval \(y\in[b-\delta,b+\delta]\), respectively.
They use the same directed proxy masses and state-error ledger. Half-widths
round up. The center is the real midpoint of the recorded interval.

[StrategyIXAngular.lean](../../../lean/StrategyIXAngular.lean) proves the
probability bounds, the implication from the displacement bound, and the
composition from reverse-triangle inputs and the orthogonal error budget.
Lean 4.34.1 compiled it with warning-as-error. `leanchecker` replayed the
module. Each theorem depends on `propext`, `Classical.choice`, and
`Quot.sound`. The theorem scope is the real geometric certificate.
The Python rounding implementation and the Weyl identities are verified
separately by derivation, independent CPU tests and replay.

## Directed arithmetic and state ledger

The upstream schedule angles and coefficients are the exact dyadic values of
the JSON binary64 words produced by the pin. The mathematical target starts
from the unit normalization of that initial Weyl state. The normalization
cost is bounded by \(|\|\phi_0\|-1|\). The schedule uses exact trigonometric
phases of the dyadic angles, including exact integer multiplication of
the radial angle. This contract applies to the frozen upstream fixtures.

`rounding.py` uses 44-digit decimal floors and ceilings for every arithmetic
operation. Correct rounding of decimal square root to nearest and its adjacent
representable neighbors give outward square roots. Rational alternating-series
bounds for Machin's formula enclose π. Each trigonometric evaluation checks
its period-reduced argument against magnitude four and uses a degree-63
Taylor polynomial with remainder bounded by \(4^{64}/64!\). Integer Weyl
labels and root-of-unity reductions use exact integers.

For an atom \((\ell,a,b)\), its amplitude is
\(p^{-(n-\ell)/2}e^{2\pi i b j/p^{n-\ell}}\) at \(x=a+p^\ell j\).
The support intersection of two atoms is empty unless their residues agree
at the smaller depth. On an intersection at depth \(k\), character
orthogonality requires that the frequencies agree modulo \(p^{n-k}\).
The surviving overlap is the relative phase at the deeper residue times
\(p^{-|\ell_1-\ell_2|/2}\). The Gram enclosure sums diagonal terms and
twice the real upper-triangle contributions. Projection onto a finer
coset restricts the character and contributes
\(p^{-(h-\ell)/2}\) times its phase at the new residue. The signed Fourier
map sends \((\ell,a,b)\) to \((n-\ell,-\mathrm{sign}\,b,
\mathrm{sign}\,a)\) with the respective residue reductions and multiplier
\(e^{2\pi i\,\mathrm{sign}\, a a'/p^n}\). Disjoint cosets give a sum
of squared projected norms. This charges each projection and Gram
evaluation while reusing a full Gram and each basis conversion.

**Sweep and fallback.** On a zero-residue atom the radial operator
telescopes over nested zero cosets. After retaining \(R\) increments,
the remainder is supported on the next coset and the two phases differ
by at most two. This yields the directed tail bound
\(2|c_i|p^{-(R+1)/2}\) when the atom has a deeper coset.
The replayer applies each phase mask as \(I+(e^{i\theta}-1)P\).
At each recorded checkpoint it charges the full upper sum of omitted
coefficient magnitudes and the coefficient difference to the dyadic
checkpoint. This covers pruning decisions and binary64 evaluation.
Checkpoint construction and matching to the pinned entry point are in
`trace.mjs`.

**Admitted hybrid.** A Gram enclosure charges the initial split against
the input. Each split atom has scalar radial evolution. A mask covers
fraction \(f\) of its support in the mask basis. The validator uses the
unit phase of \(1-f+fe^{i\theta}\), or phase one when the average cannot
be certified nonzero. The squared per-atom error is
\((1-f)|1-\lambda|^2+f|e^{i\theta}-\lambda|^2\).
Unit scalars preserve each atom's weight. An upward sum over layers
and atoms bounds the total mask approximation. A final Gram encloses
the difference to the actual binary64 endpoint. All these component
costs telescope under the exact unitary schedule by the triangle
inequality. Admitted final radii ranged from 0.006259 to 0.006536.
Sweep and fallback radii ranged from 0.020087 to 0.025849.

The upstream hybrid receipt charges shadow admission, executed split
projections, candidate execution when attempted, and the executed legacy
fallback. The candidate forecast remains separately visible. The CPU
validator then charges its own checkpoint, projection, Fourier, Gram,
phase-cache and probability-box work. These counts have distinct units.
The certificate construction produces no measured end-to-end speedup.

## Transfer to actual Strategy IX predicates

The order-7 and order-19 toy tests call the original
[ideal Fourier verifier](../sampling_audit.py) and the original
[binary rounded verifier](../binary_sampling_audit.py) at both radii.
All 24 ideal cases reproduced the exact verified-bit masses. The
nonempty ideal masks are lines with one accepted point in each occupied
row and column. Aligning the line by its slope would use information
the unknown-input problem asks the verifier to recover.

The 30 binary fixtures produced 312 verified and verified-bit events.
The directed cell law builds the public oracle-code fibres and sums their
within-fibre Fourier lag counts using the pinned integer root enclosures.
The fixture-labeled reference is computed and charged separately for
cross-checking. Two explicit bit packings test whether the masks have
compact low-digit coset covers. Across the 60 verified recovery events,
10,255 accepted cells required 8,169 packed cosets or 8,245 interleaved
cosets. Each packing had 6,779 singleton cosets. All covers were constructed
from the complete predicate table and checked for exact membership.

The transfer control treats the square roots of the measured law as
amplitudes of a normalized real vector. It drops the one eighth of
cells with smallest directed probability upper endpoints and charges
their square-root mass to the state ledger. Every computed interval
contained the directed reference. Zero of 60 verified recovery events
met radius 0.005 with any bound. The reference already required the
complete publicly enumerated table. Efficient public mask compilation
and an upstream state certificate for the full Strategy IX circuit
remain open.

## Structured adjoints and total work

The Walsh butterfly takes \(O(m\log m)\), and a dyadic output suffix
can skip unused branches. For a shell kernel, let \(m=n+1\),
\(N=p^n\), \(\phi_0=1\), and \(\phi_j=(p-1)p^{j-1}\) for positive
\(j\). In shell row \(i\), the matrix application uses

\[
\sqrt{\phi_i/N}
\left(\sum_{j=0}^{n-i}\sqrt{\phi_j}x_j -
 \frac{p^{n-i}}{\sqrt{\phi_{n-i+1}}}x_{n-i+1}\right).
\]

The second term is absent in row zero. One prefix scan computes all
rows in \(O(m)\). A final output suffix needs only the corresponding
short prefix. Both transforms are real and self-adjoint. Each layered
trajectory checks against its dense reference. In the adjoint pass the
full and tail-only variants agree numerically. Ranked truncation pays
its sorting, norm and vector work. For terminal projector \(F\), the
quadratic remainder is bounded in exact arithmetic by
\(\tfrac12(\sum_t\|d_t\|)^2\) after centering \(F\) at one half.
Truncated reverse propagation also charges its linear-error sum.

The benchmark also crops the terminal output of the structured direct
baseline. No adjoint variant beat direct compressed evolution on the
16 cases. Even the cheaper tail-only adjoint still paid the forward
candidate, defect and certificate construction, reverse multiplication
and the direct fallback whenever the attempt failed accuracy or cost.
These are binary64 diagnostics with a transparent operation score.
The measurements establish neither bit complexity nor a general lower
bound on structured adjoints.

## Reproduction and receipts

Run from the repository root with Python 3.12, Node 24 and the Lean
toolchain in `lean/lean-toolchain`. A Bash reproduction of the CPU audit
follows. The workflow runs the same checks on Linux.

```sh
set -eu
bundle=paper/strategy9/ix28_certified_hadamard
parent=paper/strategy9/ix27_adjoint_hadamard
replay=$(mktemp -d)
git init "$replay/tensor-lab"
git -C "$replay/tensor-lab" fetch --depth=1 https://github.com/patrickdugan/tensor-lab.git 14e902728a77fe5fdb6a8292664e415a1d042151
git -C "$replay/tensor-lab" checkout --detach FETCH_HEAD
node "$parent/adjoint.mjs" > "$replay/parent-adjoint.json"
node "$parent/event.mjs" "$replay/tensor-lab" > "$replay/parent-events.json"
node "$parent/verify.mjs" "$replay/parent-adjoint.json" "$replay/parent-events.json"
python -m unittest discover -s "$bundle" -v
node "$bundle/trace.mjs" "$replay/tensor-lab" > "$replay/trace.json"
python "$bundle/certify.py" "$replay/trace.json" > "$replay/certificate.json"
python "$bundle/certify.py" "$bundle/receipts/trace.json.gz" > "$replay/archived-certificate.json"
python "$bundle/transfer.py" > "$replay/transfer.json"
python "$bundle/kernels.py" > "$replay/kernels.json"
python "$bundle/verify.py" --replay "$replay"
```

For the proof and axiom audit, run from `lean/`.

```sh
set -eu
lake exe cache get Mathlib.Basic.Real.Basic Mathlib.Tactic.Linarith Mathlib.Tactic.Ring
mkdir -p .lake/build/lib/lean
lake env lean -DwarningAsError=true -o .lake/build/lib/lean/StrategyIXAngular.olean StrategyIXAngular.lean > ix28-axioms.txt
lake env leanchecker -v StrategyIXAngular
python ../paper/strategy9/ix28_certified_hadamard/verify.py --axioms ix28-axioms.txt
```

[Receipts](receipts/) include every event interval and layer ledger, the
lossless binary64 ingress trace, both transfer tables and the kernel
cost ledger. The archived trace requires exact JSON agreement after
directed replay. Fresh binary64 diagnostics use a 2e-12 archive
comparison tolerance. Each fresh interval is independently outward
rounded. [Provenance](receipts/provenance.json) records the parent checks,
toolchain, hashes and zero QPU use.
