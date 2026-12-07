# IX-30: Certified event-spectrum contraction on binary Fourier toy fixtures

CPU-only extension of IX-29 (PR #112). No QPU usage. This experiment transfers
an observable-specific Fourier contraction to the actual **frozen synthetic
order-7 and order-19 binary recovery predicates** from IX-28. It is an
exhaustive finite audit, not an unknown-scalar recovery algorithm or a
cryptographic-scale simulator. The group lookup table itself enumerates the
toy subgroup; the oracle and verified predicate tables are fully constructed.
All computations enforce the existing toy dimensions: L = 8, 16, 32, n = 7, 19.

## Mathematical identity

Let L=2^m, G=(Z/L)^2, N=L^2, and f be the public point-code oracle on G.
Define the circular fibre autocorrelation

    C(h) = #{(x,y) : x-y=h and f(x)=f(y)}.

C(0)=N, C(-h)=C(h). With omega=exp(2 pi i/L), the probability law is

    p(k) = N^-2 sum_h C(h) omega^(h dot k).

For a verified recovery event E, define its character sum

    K_E(h) = sum_(k in E) omega^(h dot k).

The pullback of the event projector through the two-register Fourier map
is a convolution operator, with matrix entry N^-1 K_E(y-x) up to the
Fourier sign convention. Its expectation depends on the fibre
autocorrelation through the exact identity

    p(E) = |E|/N + N^-2 sum_(h != 0) C(h) Re K_E(h).

This follows by swapping the two finite sums; inverse lag pairs have
equal real character sums. It makes event structure visible before
constructing a joint probability table.

All transforms run in the integer cyclotomic ring Z[z]/(z^(L/2)+1),
using radix-2 butterflies whose twiddle factors are signed monomial
shifts. The real-part coefficient vector folds cosines by exact
quadrant identities. Square-root half-angle enclosures use integer
isqrt at scale 2^96, with outward floors and ceilings. The final
probability interval uses exact BigInt numerator and denominator.
Every integer coefficient in the JS ring replay is checked to be a safe
integer; these small caps are essential. Intermediate integer magnitudes
are bounded by the sum of absolute input coefficients and the exact
transform length. The interval computation uses arbitrary-precision
integer arithmetic rather than binary64 trigonometry.

## Observable-specific pruning

For nonzero h, character orthogonality implies
K_E(h)=-K_(G\\E)(h). Therefore |K_E(h)| <= min(|E|,N-|E|).
A retained paired-lag set S gives an interval for p(E) by adding
the exact directed contributions on S and the symmetric remainder

    B_generic = N^-2 min(|E|,N-|E|) sum_(h omitted) C(h).

The conditioned version replaces the cardinality envelope by directed
upper bounds on |Re K_E(h)|. Its ordering uses the full mask spectrum
and pays for its construction. The generic streaming implementation
does not need the full spectrum: rank by public lag multiplicity,
evaluate character sums on the smaller of E and its complement, and
stop when the clipped probability box reaches the target half-width.
The audit also runs an independent full sparse contraction with no
cutoff. It compares exact cyclotomic coefficient vectors to the full
law transform and the event transform, then checks that every retained
partial interval encloses the entire direct exact probability interval.

## Executed results

| Metric | Value |
|---|---:|
| Public toy fixtures | 30 |
| Verified recovery events | 60 |
| Exact directed target passes at radius 0.005 | 60/60 |
| IX-28 square-root proxy angular passes | 0/60 |
| Largest exact interval width | 1.70274e-29 |
| Nonzero paired lag terms across all events | 4572 |
| Exact algebraic zero event terms | 7 |
| Generic streaming retained terms | 4452 |
| Event-conditioned retained terms | 3276 |
| Generic median retained fraction | 98.32% |
| Conditioned median retained fraction | 73.58% |
| Exact sparse coefficient matches | 60/60 |
| Independent online cutoff matches | 60/60 |

The archived IX-28 reference intervals overlap the new exact intervals
in every fixture; the direct-law, event-transform and sparse-contraction
cyclotomic numerators agree exactly. The new result uses richer information
than the earlier square-root-proxy state-radius experiment. It does not
repair that proxy or show that its 60 failed bounds were incorrect.

## Cost and admission

Shared full oracle construction, group table lookup, fibre-pair visits,
decoder candidates and mask enumeration are retained in every receipt.
The full direct-law transform is charged once per fixture for both masks.
Event-side full transforms are charged once per mask.

* Direct law FFT plus event accumulation: 4733164 integer coefficient operations.
* Event FFT plus lag contraction: 9430912 integer coefficient operations.
* Full sparse event contraction: 890917 phase-index visits.
* Generic streaming cutoff: 880514 phase-index visits.

The full event-side transform costs about 1.99 times the shared full-law transform in this coefficient model. Generic pruning saves only 1.17% of the matched sparse phase visits. It adds sorting, interval accumulation and stopping checks, so there is no demonstrated net advantage. The receipt separately records root products, sort sizes and common costs. Coefficient operations and phase-index visits have different units; do not divide them to infer speedup. No wall-clock or bit-complexity result is claimed. The event-aware truncation looks better in retained term count, but requires the full event spectrum.

The scope is strictly toy verification with exhaustive public tables.
Efficient compact representations of the fibre autocorrelation and
verified event mask at large dimensions remain open. Neither the
position-domain transport from IX-29 nor the full large-scale circuit
state certificate has been established. A new Lean theorem is not included
in this iteration.

## Reproduction

    node paper/strategy9/ix30_event_spectrum/audit.mjs > /tmp/ix30.json
    cmp /tmp/ix30.json paper/strategy9/ix30_event_spectrum/results.json

The full receipt is committed. GitHub Actions repeats the exact CPU
calculation and bytewise comparison. Zero QPU jobs and seconds.
