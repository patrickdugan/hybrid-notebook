# TGB-13 · Joint bounds on coherence storage and generation

How much quantum memory can a later change of basis replace?
For the order-17 fixture and the same trusted readout as TGB-12, the
answer depends on how much coherence later operations can supply and
when they supply it. The TV tolerance remains 0.001 including abort.

[Proofs and conditions](THEOREM.md) · [Resource receipts](receipt.json) ·
[Reference calculations](tradeoff.py) · [Independent finite search](study_joint.py) ·
[Tests](test_tradeoff.py)

## Results

**Counting support.** A generation bit allows a doubling of the
number of computational amplitudes a basis input can produce.
Any single-qubit basis change costs at most one bit in this accounting.
At least one output trajectory must meet a seven-bit requirement at
every cut, counting the qubits held there and the binary expansion still
available after it. Seven comes from the [proved 68-coordinate threshold](../tg12_arithmetic_cut/THEOREM.md).

**Counting amplitudes.** For a unitary, the second price is twice the
base-two logarithm of its maximum absolute column sum. It charges
weak rotations less than Hadamards and is defined for full instruments
as well. The hard and average requirements differ because rare branches
can generate disproportionately large coherence.

| Applicable lower bound on storage plus future generation | Ideal target | Compiled target |
| --- | ---: | ---: |
| Support, worst-case path in binary units | 7 | 7 |
| Support, expected binary units | 6.09066 | 6.10259 |
| Amplitude, hard cap in log units | 5.9121 | 5.9169 |
| Amplitude, expected log units | 5.4711 | 5.4735 |

The entries are rounded down. Apply each row in its own units.
For a five-qubit cut with all later generation restricted to the
weak rotation whose first column is (100, 1) divided by sqrt(10001),
the necessary maximum count is at least **32** for the ideal comparison
and **33** for the compiled comparison. Counting nonzero entries alone
would only require two. The tests check the integer inequalities on
both sides of each threshold.

## The role of time

For an ideal code register the exact minimum worst-case volume over
D layers with a generation budget G and a rate r in binary units per
layer is

$$
 V_{\min}=\sum_{a=0}^{D-1}\max(0,7-\min(G,ra)).
$$

The calculation prices a supplied input code, fresh zero wires and
arbitrary block unitaries with bounded expansion. Input preparation and
the final basis injection are outside that timed window. The available
input code must have sufficient dimension. See Theorem 1 and Section 3
for necessity and the matching abstract construction.

The following sensitivity study borrows only the duration of the
relaxed TGB-09 parity schedule, 13,250,180 logical ticks. It uses one
binary generation bit per tick as an illustrative limit.

| Total generation allowed | Minimum input wires | Minimum code qubit-ticks |
| ---: | ---: | ---: |
| 0 | 7 | 92,751,260 |
| 1 | 6 | 79,501,081 |
| 3 | 4 | 53,000,726 |
| 5 | 2 | 26,500,375 |
| 6 | 1 | 13,250,201 |
| 7 | 0 | 28 |

The 28 qubit-ticks cover only the final staircase of code widths one
through seven. They exclude implementing the arithmetic, initial
preparation, port expansion and the readout. They are **not a new
implementation cost for the 120-wire sampler**.

The frozen elementary arithmetic actually contains 2,709,520 Hadamards.
They each carry unit generation price individually. The remaining
elementary gates are basis permutations or phases. This gross count
already exceeds seven, so a total budget alone cannot recover the
duration-proportional TGB-12 bound on this stream. That earlier proof
uses the extra structure of completed basis permutations and rotations
on wires already live inside split gates. Joint prices apply more
broadly when that structure is unavailable.

Under a continuous generation rate limit R, the mean amplitude
requirement h implies a volume of at least h²/(2R) over a window of
length at least h/R, even with unlimited total generation at that rate.
The receipt illustrates this with h rounded down, R = 1 and duration
eight in abstract units. No hardware rate was assumed or measured.
[Section 6](THEOREM.md) derives the rate from a Hamiltonian, including
the extra term for moving bases.

## Reproduce on CPU

Use Python 3.12 with the earlier CPU dependencies installed. From
the repository root run

```bash
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python -m unittest discover -s research/tensor_geometry/tg13_storage_generation -v
python research/tensor_geometry/tg13_storage_generation/study_joint.py
```

The checker verifies the frozen TGB-09 and TGB-12 receipt hashes,
integer autocorrelations, positive rational pivots, logarithm brackets,
and 31 forward optimization cases. Thirteen tests include matrix and
timing checks. Run `python research/tensor_geometry/tg12_arithmetic_cut/audit_cut.py`
to repeat the parent phase replay. The baseline is
`edcf7f520c9aecb26c3eeb348fe0df28ac54ff01`. All verification is offline
after dependency installation. QPU usage is zero.
