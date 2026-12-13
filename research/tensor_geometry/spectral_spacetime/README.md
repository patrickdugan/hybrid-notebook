# Spectral price and coherent qubit-time

[Research note with proofs](THEOREM.md) · [Typeset PDF](Spectral-spacetime.pdf) · [All paths, costs and bounds](receipt.json)

A specified terminal law alone admits direct classical sampling. Here the device must preserve computational-basis labels and return a quantum system to a trusted Fourier measurement. On the TGB-04 order-17 fixture at TV 0.001 the necessary and sufficient fixed storage dimension is **68**, or seven qubits. The minimum mean number of binary wires in an ideal delay lies in **[6.206726591, 6.206726601]**. Unlimited classical transcripts are allowed. The note also proves a version with a private input check in place of the preservation promise.

These are storage results. The separate checkpoint calculation uses one tick for each serial arithmetic X, CX, CCX or Z gate and actual allocator lifetimes. At cap 128 the fixed storage lower bound is 25,605,335 qubit-ticks. The exact graph optimum is 406,475,474, with 2,242,840 Toffolis. The graph reserves ten scalar wires even before counting workspace. Its minimum duration is a property of this implementation class. It cannot be imposed on an arbitrary sampler.

## Run the checks

Start in `research/tensor_geometry/spectral_spacetime` in the checkout or extracted archive. Python 3.12.10 was used. The pure geometry proof checker uses only the standard library.

```sh
python -B geometry.py
```

With NumPy installed, run the independent tests and full packed replay.

```sh
python -B -m unittest -v
python -B frontier.py --full
```

Without `--full`, the frontier checker still profiles the arithmetic macros, searches the entire graph, checks optimality and compares the stored receipt. It omits packed simulation of the reconstructed paths. Only `--write` replaces the receipt. Full replay covers 18 distinct schedules and 54,093,590 native gates with 1,024 simultaneous basis inputs each. No QPU is used.

## Recreate the witnesses

The optional numerical search uses NumPy 2.5.4 and SciPy 1.18.1 in the tested environment. A different optimizer version may select other active vectors. The supplied witnesses can be checked without SciPy.

```sh
python -B discover.py
```

The search uses linear programming and separation by a largest eigenvector. It validates the rounded candidate by calling the exact checker and reports whether it recovered the supplied data. An optional path argument writes a new JSON file exclusively. The discovery program is unnecessary for verification.

## Reading the evidence

* [geometry.py](geometry.py) checks positive definiteness by integer elimination and mixtures over rational numbers. It checks 22,549 extreme supports, both adaptive rates and the private audit. [certificates.json](certificates.json) contains every proposed witness.
* A score, cap, offset or envelope entry is stored in units of the global integer scale. The score and envelope give lags 0 through 8 of a symmetric 17-element row. Each atom stores its support size, coset indices, amplitudes and, for inexact laws, a positive weight normalized by the sum. Exact mixtures solve for their weights using all independent autocorrelation lags.
* [frontier.py](frontier.py) reuses the original gate emitter and checks each signed toggle. It charges the gate counter increment at the live allocation before each allocation or release. Costs of unrelated checkpoints are added for their actual duration. The reference schedules used for comparison are in the original [TGB-04 receipt](../tg04_qpeak/results/native.json) under the order-17 example, product Legendre readout.
* [receipt.json](receipt.json) lists every change in optimal CCX, duration or volume. A positive route number places a checkpoint. A negative one erases it. A string gives the phase evaluation policy at the apex. The two floor columns use the minimum feasible duration at that cap. The mean floor is rounded down.
* [test_study.py](test_study.py) checks the terminal distribution with a direct two-dimensional FFT, compares all atoms against that calculation, checks adverse cases, regenerates the original compiler frontier, and verifies minimum volume by an independent one-layer relaxation.

The baseline is Hybrid Notebook commit `c9c5b74c13cdf2fbd4c6f063651e9f809fc4ac90`. The source receipt SHA-256 is `8cc772ec061ae67bc124965fbde9be4225170bd06beba2f6ddd850129ca78672`. No previous study has been edited. The logical clock excludes preparation, the final Fourier transforms and hardware overhead. The analytic proofs have computer-checked finite certificates, without formal proof-assistant verification.
