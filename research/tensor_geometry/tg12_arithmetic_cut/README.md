# TGB-12 · Arithmetic coherence of the order-17 Fourier sampler

**Seven fixed qubits must cross each qualifying arithmetic cut** at
TV tolerance 0.001. The trusted terminal measurement certifies a minimum
coherence number of **68**, even with unlimited classical mixing. A
nine-component mixture attains it exactly. With adaptive allocations
the mean-width lower bound is **6.09066 qubits** for the ideal target.

[Proofs and scope](THEOREM.md) · [Exact receipts](receipt.json) ·
[Certificate checker](witness.py) · [CPU replay](audit_cut.py) ·
[Tests](test_witness.py)

## What survives a change of algorithm?

* The exit-state claim depends on the joint output law and the trusted
  readout on the canonical subspace. The error budget includes abort.
* The arithmetic memory claim applies wherever the remaining operations
  cannot generate extra computational-basis support from a cut of given
  dimension. This includes phases, reversible basis arithmetic, arbitrary
  recomputation of that kind, basis measurements, resets, classical
  records and the two interleaved decompositions checked here.
* Unrestricted fresh coherent preparation can move the cost to later
  times. A known classical output law by itself has zero quantum cost.
  Requiring the whole phase channel on unknown quantum inputs instead
  gives a separate nine-qubit bound.
* The 120-wire figure is the peak of the profiled implementation.
  Neither seven nor nine is a construction of the whole sampler at
  that width. These bounds do not prove a hardware speedup.

## CPU results

All prices use logical gate ticks and the two minimum-width circuit
templates. The first two numerical columns refer to arithmetic alone
on runs that enter it. The last column adds the [TGB-11](../tg11_sampler_cut/README.md)
preparation and readout lower bound of 3,646,480 qubit-ticks for the
unchanged surrounding stages.

| Arithmetic template | Minimum ticks | Fixed-width lower bound | Whole successful path lower bound |
| --- | ---: | ---: | ---: |
| TGB-08 with block barriers | 13,031,500 | 91,220,500 | 94,866,980 |
| TGB-08 relaxed | 12,974,423 | 90,820,961 | 94,467,441 |
| TGB-09 parity with block barriers | 13,307,202 | 93,150,414 | 96,796,894 |
| TGB-09 parity relaxed | 13,250,180 | 92,751,260 | 96,397,740 |

Use a new compulsory duration if the graph changes. For relaxed parity,
including the frozen probability of preparation abort, the expected
arithmetic bound is approximately 92,706,730.10 qubit-ticks at a
branch-independent allocation. The separate variable-width bound is
approximately 80,663,713.39 if that same duration is still compulsory.
The arithmetic gate incidences from TGB-11 overlap the new arithmetic
charge and are excluded from the sum. The original ten continuously
allocated scalar wires already cost more under a fixed reservation.
The new bound addresses the possibility of compressing those registers.

## Reproduce

Run from the repository root using Python 3.12 and the TGB-08 CPU
dependencies. The parent is `c9c5b74c13cdf2fbd4c6f063651e9f809fc4ac90`.

```bash
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python -m unittest discover -s research/tensor_geometry/tg12_arithmetic_cut -v
python research/tensor_geometry/tg12_arithmetic_cut/audit_cut.py
```

The replay checks the archived inputs, the phase sign table on all
1,024 padded pairs, clean releases and the 120-wire peak. It recomputes
the four dependency profiles with the TGB-09 block summaries. The
receipt uses rational strings. The checker verifies the mixture by
integer autocorrelations and the adaptive spectral bound by positive
rational pivots. Independent tests include a discrete optimization over
coset occupancies, the two compiled readout channels, and all 31 and
34 possible prefix sets of the two local decompositions. These
floating-point regressions supplement the analytical proofs.

The verifier makes no network requests. QPU seconds used are zero.
