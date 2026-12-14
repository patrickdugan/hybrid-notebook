# AT-05 preparation results

**The two physical delivery gaps are now below 0.0068.** Under the
same two AT-04 tariffs, almost all the remaining width comes from
operations and time omitted in the universal traffic lower bound.
Both circuits meet the original 0.9 all-run fidelity threshold.
The table gives exact cost floors and outward-rounded upper bounds.

| Tariff | AT-04 gap, rounded | New floor | Feasible cost at most | Gap at most |
|---|---:|---:|---:|---:|
| Calendar | 0.0305273843 | 0.95540842647 | 0.962189256350 | 0.006780830 |
| Higher distance | 0.1732650416 | 1.11553873140 | 1.122285085253 | 0.006746354 |

For calendar the preferred route has distance four and delay two.
For higher distance it has distance three and delay three. The
traffic-only gaps are below 0.000000021 and 0.000000023 respectively.
These are **not** full physical optimality gaps. See the
[exact receipt](PREFLIGHT.json) for the two score bounds and
separate trusted test charges.

## What changed

* The [converse](THEOREM.md) couples the distance and energy price
  for each reverse route. It verifies 12,240 and 12,510 rational
  Bernstein coefficients across 136 and 139 triangles. The proof
  covers arbitrary finite competing protocols in the parent menu.
* The [circuit](calendar05.py) implements the joint instrument in
  21 two-level slots instead of 99. Direct correlated preparation
  and two-slot corrections bring the continued path from 108 gates
  to 26. The skip is valid, and the unused word rejects with no
  retry. The input reference remains inaccessible. One extra
  forced-rejection check keeps its mass in the full ensemble.
* The [repeated-link test](repeated.py) certifies that adding
  arbitrarily reusable binary links of gap 7.1 with zero fee in
  both directions **after** the first original paid send preserves
  the AT-04 benchmark price interval. This separate experiment
  uses entry and fees only. It checks 3,744 quadratic coefficients.
  The same proof fails at gap 7. The general Gram test is a
  sufficient inequality for one step at any occupied dimension.
  A complete automatic solver for general repeated menus is open.

## Evidence and remaining work

[Operators.lean](Operators.lean) proves seven finite complex-matrix
lemmas. The [axiom output](AXIOMS.txt) lists only propext,
Classical.choice and Quot.sound.

| Declaration | Checked implication |
|---|---|
| pullback | Compress a complementary projection using the image condition |
| reverseFlag | Sum the projected Gram inequalities over message levels |
| localFlag | Transport one threshold through a complete local Kraus split |
| reverseTail | Charge non-ground mass and transport the ground image |
| combine | Sum positive semidefinite inequalities with nonnegative weights and a budget |
| inverseTangent | Complete the matrix square given Hermitian inverse identities |
| midpoint | Deduce the inverse midpoint inequality on positive matrices with the stated inverse data |

The basis construction, terminal assignments, trace and spectral
steps, layer decomposition, network induction, numerical certificate
data and separation argument remain outside this kernel check.
Ten standard-library tests verify the frozen preparation and
negative controls. Full replay also regenerates the two covers,
replays both 16-map instruments, and compares 180 reverse row
bounds and 240 projection bounds on 60 noncommuting examples.
These numerical checks are diagnostics. Their samples do not
certify a continuum of instruments.

The next campaign should work from [the execution brief](CONTINUATION.md).
The immediate target is a global delivery gap below 0.001 per tariff.
This preparation leaves that target open.
