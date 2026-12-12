# TGB-11 · A terminal-measurement bound for the 120-wire sampler

The [TGB-08 controller](../tg08_fourier_sampler/sampler.py) runs the two
Fourier readouts in sequence. After successful preparation and clean
arithmetic, register B waits through the entire readout of A. The B
decoder uses fresh ancillas and does not use the first result or timing.
That interval supports a [TGB-10](../tg10_coherent_spacetime/THEOREM.md)
cut argument directly from the **joint** terminal distribution.

On the order-17 minimum-width profile at TV tolerance 1/1000, B requires
**five fixed binary wires for at least 388,794 logical ticks**, hence
at least **1,943,970 waiting qubit-ticks** per run entering readout.
This holds for the original arithmetic and the TGB-09 parity lowering.
Their 120-wire peak is an implementation upper bound. The terminal law
alone does not force that peak, entanglement or a particular arithmetic
circuit.

## Operational scope

* Compare the complete law of the two reported labels and abort to
  either the ideal Fourier law or the frozen compiled law. These are
  two separate comparisons. Allow TV error 1/1000 in each comparison.
  No additional error budget is spent at intermediate times.
* Condition the storage clock on entering readout. Time zero is its entry.
  At a cut inside the A readout, the future B result must be generated
  solely from the B memory at the cut, any explicitly counted classical
  label and fresh independent resources. The A and B systems can initially
  be arbitrarily correlated. All correlations used by the B decoder
  must traverse this interface. Any other correlated environment, routed
  copy, shared random seed, input-dependent timing signal or first-label
  feedback used by B counts as an additional channel. The fixed public
  instance is common to all trials.
* Require an allocation of fixed width across the runs present at a given
  cut. A controller that signals by choosing the width must account for
  that signal. The five-wire conclusion applies to a single quantum
  register with no accessible classical bypass, as in the actual schedule.
  An upper bound on branch peak alone cannot be integrated as expected
  occupancy.
* Keep the original serial order and block barriers of the A readout,
  including retirement before B starts. Use TGB-08's unit time per
  finite gate, measurement and reset, allowing parallel operations on
  disjoint wires inside a block. A faster or parallel decoder requires
  a new duration proof. We do not infer physical seconds.

These conditions can be inspected in Plan.measure, program and emit.
Even though the controller stores the first result for eventual reporting,
it never uses that result to produce the second. Preparation retries leave
the same conditional input. The waiting B wires are disjoint from every
probe, probe reset and A retirement. Independent local readouts mean that
the conditional B states below exist even at times before the A result is
known. Local operations on different tensor factors commute. At a cut,
apply the rest of the A instrument mathematically first and condition
the B state on its result. No observer has to predict that result.

## Proposition · Robust dimension witness for a permutation law

Let $P$ be the candidate law on successful pairs plus an abort symbol.
Write $p_i=\sum_j P(i,j)$, without normalizing away abort. Suppose a
target law has each successful row mass at least $a$, and total mass
at most $u$ on pairs outside the graph of a permutation $\pi$ of $q$
letters. If TV from the target is at most $\delta<a$, then at every
such cut with classical labels $z$ and corresponding quantum dimensions
$k_z$,

$$
 \sum_z k_z \ \ge\ q-\frac{u+\delta}{a-\delta}.
$$

In particular $2\delta<a-u$ forces at least $q$ distinguishable slots.
This is a bound on the dimension of the direct sum of the message
spaces. A classical record of $Z$ possible values and a fixed register
of $b$ wires obey $Z2^b\ge q$ in that regime.

**Proof.** Write $\sigma_i$ for the normalized direct-sum state of the
waiting memory conditioned on row $i$, and $E_j$ for the effective
decoder effects on that memory. The effects may include all later local
operations, arbitrary mixed instruments and fresh ancillas. They sum to
identity, or at most identity if some effects are omitted. For positive
$p_i$, put $r_i=P(i,\pi(i))/p_i$. The operator bound $\sigma_i\le I$
and distinct columns imply

$$
 \sum_i r_i=\sum_i \operatorname{Tr}(E_{\pi(i)}\sigma_i)
 \le \sum_i\operatorname{Tr} E_{\pi(i)}
 \le \sum_z k_z .
$$

TV bounds every row event and the single off-graph event. Thus
$p_i\ge a-\delta$ and $\sum_i p_i(1-r_i)\le u+\delta$.
Dividing by the common lower bound proves the claim. No independence
or local approximation hypothesis between cuts is used. The proof
assumes all nonabort branches enter the interval and finish with a
pair, as they do in the frozen program. There is no later postselection.

### Why the actual spectrum suffices

By the [TGB-08 Fourier derivation](../tg08_fourier_sampler/THEOREM.md),
the ideal labels lie on a permutation graph. In its notation write
$g(x)=\phi(xP)$, with $g(0)=1$ and real $g(-x)=-g(x)$ away from zero.
The nonzero-index terms pair into pure imaginary numbers in each sum

$$
 \lambda_i=\frac{1}{q^2}
 \left|\sum_{x=0}^{q-1}g(x)e^{-2\pi \mathrm{i} ix/q}\right|^2.
$$

The index $i$ denotes the first Fourier label. The real part of the
unnormalized sum is exactly one, including at frequency zero. Hence
every row has mass at least $1/q^2$, with equality at zero.
This avoids any assumption of uniform Schmidt weights.

| Reference law | Row lower bound $a$ | Off-graph upper bound $u$ | Strict sufficient radius $(a-u)/2$ |
| --- | ---: | ---: | ---: |
| Ideal | $1/289$ | 0 | $1/578$ |
| Compiled including abort | $s(1-\eta)/289$ | $2s\eta$ | approximately 0.00155421 |

Here $s=(1-(15/32)^{11})^2$ is the probability of entering readout.
The [frozen majority certificate](../tg08_fourier_sampler/resources.py)
gives per-label failure at most $\eta=24029799/137438953472$.
Keeping the first label correct supplies the row bound, and a union
bound on either label being wrong supplies the off-graph bound. The
receipt checks **both** radii with fractions. At $\delta=0.001$ both
force dimension at least 17. Four binary wires offer only 16.

### Sharp role of classical information

| Available classical labels | 1 | 2 | 3–4 | 5–8 | 9–16 | 17 or more |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Minimum fixed waiting wires | 5 | 4 | 3 | 2 | 1 | 0 |

For attainability in the TGB-10 ideal endpoint model, measure the B
Fourier eigenlabel at entry, assign it injectively to a classical label
and an orthogonal code slot, and restore its Fourier eigenstate at
delivery. All B effects are diagonal in that basis by TGB-08. Dephasing
there preserves the joint law of **every** A outcome with every B
outcome, even for entangled inputs. It also leaves the original abort
law unchanged. Thus 17 classical values alone suffice for zero waiting
qubits when that channel is permitted. They need five fixed classical
bits. This construction prices the waiting interval only. A physical
eigenbasis measurement, storage, restoration and erasure must be
charged separately. It makes no exact finite-gate synthesis claim.

Consequently the terminal law witnesses information capacity under
isolation. It cannot certify coherence against an unrestricted classical
controller. With permission to output labels directly and unbounded
classical computation, sampling a known finite law to positive tolerance
has zero quantum volume. The time complexity of that substitution is
outside this bound. A test of just the two marginals is weaker still,
since independent draws match both and need no shared record.

## From a dimension bound to wire-time

The [checker](sampler_cut.py) drives the real controller on both ports
through all $2^6$ majority words, with repetitions (71,71,71,31,31,31).
The number of probes and the next axis depend on the previous majority
decisions alone. Taking all corrected bits equal to the required sign
therefore suffices to exercise the timing of each path. Allowing a word
of zero probability can only weaken a minimum-duration lower bound.

For each finite gate update the clocks of its incident wires to one
plus their maximum incoming clock. Precedence on each wire forces this
time by induction. Running each gate as early as possible attains it,
as proved in [TGB-09](../tg09_depth_preflight/THEOREM.md). Add the
depths across barriers, including every probe reset and the one-tick
retirement of A. Independently relaxing the last four axes to arbitrary
choices yields the same lower endpoint.

| First readout quantity | Value |
| --- | ---: |
| Probe count | 306 |
| Minimum duration | 388,794 |
| Maximum duration | 388,927 |
| Minimum active gate wire-ticks | 850,742 |

At every time up to the minimum duration all successful runs are still
inside the first readout or at its endpoint. With a fixed allocation the
five-wire bound applies throughout that common interval. Integrating as
in TGB-10 Proposition 3 gives

$$
 V_{\rm wait}\ge5(388794)=1{,}943{,}970,\qquad
 \mathbb E V_{\rm wait}\ge s(1{,}943{,}970)
 \simeq 1{,}943{,}036.70.
$$

The expectation uses the frozen preparation. For a different abort
probability replace $s$ by the actual probability of entering readout.
The width bound holds for the stated mission even if the B code varies
deterministically over time. There is no basis for extending this
interval backward through arithmetic where the scalar registers interact.

## Additional bounds for the two frozen circuit templates

Charge one wire-tick per one-wire gate, measurement or reset, and two
per CX. At any tick these incidences occupy distinct wires, so the sum
lower-bounds the live integral even with parallel execution. The waiting
register is additional only during A readout, where it is disjoint from
all gates on the active side. The stages are separated by barriers.
All figures below use the [TGB-09 profile](../tg09_depth_preflight/results/audit.json)
with 120 wires. They allow free idle scratch outside the proved wait.

| Circuit | Arithmetic incidences | Lower bound per success | Expected lower bound including abort |
| --- | ---: | ---: | ---: |
| TGB-08 block barriers | 29,812,335 | 33,458,815 | 33,443,665.33 |
| TGB-09 relaxed parity lowering | 32,521,855 | 36,168,335 | 36,151,884.49 |

A successful preparation takes at least two attempts of 513 incidences
including flag reset. For the mean, let $f=15/32$ and $h=f^{11}$.
Summing the geometric survival probabilities on each started arm gives
$N=(1-h)(2-h)/(1-f)$ expected attempts. Every attempt rejects with
probability $f$ conditional on starting. Each rejection resets five
candidate wires and second-arm exhaustion clears a retained scalar.
Hence the preparation mean is $513N+5fN+5(1-h)h$. Add the arithmetic
incidences, twice the minimum readout incidences and the waiting lower
bound on success. Weight this post-preparation part by $s$ for the mean.
The decimals are rounded, with exact fractions in [receipt.json](receipt.json).
Different lower bounds alone cannot order the actual live volumes.
These totals rely on retaining the respective gate templates. They
are not universal requirements of the terminal measurement.

## CPU reproduction

Starting from the repository root with Python 3.12 and TGB-08 dependencies
installed, run

```bash
python -m unittest discover -s research/tensor_geometry/tg11_sampler_cut -v
python research/tensor_geometry/tg11_sampler_cut/sampler_cut.py
```

The tests include an independent enumeration of preparation histories,
a numerical reconstruction of the compiled joint law and a comparison
against the dephased classical-slot alternative. The proof uses rational
bounds independently of floating-point tolerances. The parent commit is
`9ced7dc71d288074a52f2726eda3fd613e513e29`. QPU seconds used are zero.
