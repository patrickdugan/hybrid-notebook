# Independent audit of both delivery tariffs

The audit examines [AT-06](../arith_tensor_06/DELIVERY.md) at
`264c84ec078ae29f82c3c4cff98df6b845690336`. The checker treats the
JSON tables as proposals. [audit07.py](audit07.py) and
[fixed_port.py](fixed_port.py) import no earlier verifier or solver.
They use Python integers and fractions. The physical interpretation of
a table still requires the arguments listed below.

## Finding and corrected feasible program

The parent requires the same two physical output rails and forbids free
switching. Its circuit names `B1 B0` for the signed correction. Its
skip path prepares an extra zero pair, discards and resets the seed
pair on receipt, and holds two live wires for one tick. There is no
event moving the spare into `B1 B0`. Switching to the spare for free
would require an additional interface assumption. This affects the
upper endpoint under the stated contract. The parent numerical ledger
reproduces exactly, including those spare events.

Use the same source, skip filter, seed, route, 16-outcome Walsh
instrument and signed corrections. Make the following changes.

1. Delete the spare initialization and its reset. At the request
   receipt, tick 8 for cached resources and 11 for fresh ones, a
   skip discards and resets the seed on B and M in one tick. Use
   three more ticks for setup and zero initialization **on B**.
   Release B at 12 or 15. Those four ticks have no live coherent
   rails. The reference is inaccessible throughout. The skip is a
   valid output on label zero. Extra elapsed charge is six units
   and two units of live memory are saved, net four on skip.
2. On continuation keep B and transmit M as before. Use the fixed
   announcement slot of three ticks with this complete prefix code
   for $i=4u+h$, mask $u$ and phase $h$. The first skip/continue
   bit remains compulsory and separate.

| Indices in the listed order | Codewords |
|---|---|
| 5, 6, 7 | `000`, `001`, `010` |
| 4, 8, 9, 10, 11, 12, 13, 14, 15 | `0110` through `1110` in binary order |
| 0, 1, 2, 3 | `111100` through `111111` |

The receiver uses the code tree, with no timing channel, extra delimiter
or inferred absence. Count every bit. Each original readout is still
measured, and the decoder uses the original gate even on the identity
outcome. The skip/continue decision never changes the port. Keep the
no-retry failure semantics. The code has no unused ideal result.
There is no claim of optimality among all feasible physical circuits.

For skip mass $k$ and unconditional outcome masses $p_i$, the change
in expected delivery price is exactly
$$
10^{-5}\left(4k+3\sum_i p_i (|w_i|-4)\right).
$$
With the old four-bit reply the calendar width after the port repair
exceeds 0.001. The prefix code brings it back under. The actual
resource vectors, release instructions and per-branch probabilities in
[PREPARATION.json](PREPARATION.json) are an overlay on the four
`delivery[tariff][machine].circuit` programs of
[AT-06](../arith_tensor_06/RESULTS.json). The code also updates
the separate destructive test for the increased reference hold.
The destination charges cover both CX operations and both routes
remain legal for competitors.

The implementation propagates nine input cells through the XOR and
the three diagonal rotations into 12 mask slots. It checks that each
signed decoder maps its three columns to distinct output rows with
the same final sign. The corrected maps are diagonal. Summing their
squared entries with the skip map gives the original three reference
populations and identity Kraus completeness. Flooring each radical at
31 decimal places independently verifies the all-run target 9/10.
The proof uses ideal operations. The check rederives probabilities,
does not treat the old expected price as a gate specification and
retains the original response validity flags.

## Lower endpoint arithmetic

Rebuild both routes from distance, latency, entry, fees and the energy
spectrum. The two timing cases within a tariff must use one common
slope. A separate check for the fresh and cached costs is necessary
even though the premium difference is unchanged. The verifier
checks the no-send and forward tests, the unconditioned product
tables, the fallback price, the minimum rank loss and the concave
second-send tangent with a 0.06 reserve. The unconditional auxiliary
tables are transcribed as numbers and subjected to their inequalities.

For each cover the quaternary addresses are prefix-free with Kraft
sum one. Every used vertex is present exactly once in the table and
all rows satisfy the ordering and positivity constraints. On a
triangle, let $p(t)$ and $z_j(t)$ denote the linear homogeneous
extensions of the seed and the three denominators for a fixed row.
With $d_i=a\lambda_i$, route price $b$ including the premium and
energy coefficient $s$, the polynomial to check is

$$
P(t)=((y_i+b)\sum t+s E\cdot p(t))\prod_j z_j(t)
-d_i(\sum t)\sum_j p_j(t)\prod_{k\ne j}z_k(t).
$$

Evaluate it on the 35 nonnegative integer triples with total at most
four. For $|\alpha|=4$, the forward difference
$\Delta^\alpha P(0)/4!$ equals the Bernstein coefficient. A degree
four monomial other than $t^\alpha$ has at least one exponent too
small to survive. This is independent of the parent's grouping of
ordered monomials. The factor $\sum t$ on the cubic subtraction is
essential off the simplex. The regression with constant negative
residual catches accidental deletion of this factor. The parent
normalizes by $s$, so the comparison restores that scale.

| Tariff | Timing | Primary coefficients | Strong triangles | Waivers | Extra splits at most |
|---|---|---:|---:|---:|---:|
| Calendar | Ready | 12,510 | 129 | 46 | 3 |
| Calendar | Later | 12,780 | 131 | 50 | 3 |
| Higher distance | Ready | 11,700 | 115 | 18 | 1 |
| Higher distance | Later | 11,700 | 118 | 18 | 2 |

All 48,690 primary coefficients are nonnegative. On strong triangles
the geometry check exhausts the six permutations at every vertex and
intersects the allowed singular-value tangent parameters across the
whole triangle. Otherwise test the original fee with the premium
removed, subdividing as needed. The 132 waiver leaves account for
11,880 further nonnegative coefficients. The checks reproduce the
four parent lower endpoints. The scalar budget uses $6661/8400$ of
the price slack, conditionally on the mass and scheduling hypotheses.

## What the arithmetic does not decide

* Show from causal prescriptions that the receiver can simulate every
  relevant path from one fixed guess tape, including impossible
  histories and nonuniform code lengths. An actual controlling record
  must stay dephased. Verify that different simulated subsets can
  charge the same price defect only through the stated fractional
  budget.
* Justify use of the same transported frame across grouped Bob
  records. Do not merge different hidden Bob Kraus labels or use
  unconditional no-signalling on a privately selected leaf.
* Prove a disjoint first-incompatibility construction for staggered
  two-level couplings. Account for a changed later choice of Alice
  gate, additional sends and discarded wires. The numerical crossing
  tests alone do not imply a disjoint mass charge.
* Derive the slot lower bounds and the readiness dichotomy directly
  from a timed circuit. Audit stock used as a gate input, especially
  just before tick 8 or 11. The existing common-slope test does not
  establish the physical independence of the conditioning.

These are explicit proof obligations. The widths in this study are
conditional on the AT-06 analytical lower-bound argument. A failed
obligation should trigger a revised bound for its affected class.
