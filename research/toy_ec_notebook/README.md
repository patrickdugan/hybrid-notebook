# TOY-EC-NOTEBOOK-01: synthetic point-cipher retrieval

CPU-only separate pilot. No live QPU requests. Fixed toy curve y² = x³ + 2x + 1 over F_5 has seven points including infinity. Base point (0,1) has order seven. Every nonzero private scalar 1..6 is tested. The point register uses canonical coordinate order in three bits, with the unused eighth encoding fixed. The evaluator generates a tiny EC-ElGamal-style ciphertext (two points) and the solver receives only the public point and phase measurement outcomes. After a single candidate is verified by scalar multiplication, its plaintext point is recovered. No candidate search is used by the decoder.

Compare full two-register Shor Fourier marginal (5+5+3=13 logical qubits) with sequential phase estimation reusing a five-qubit control register (8 logical qubits, same commuting-translation ideal distribution) and single-control semiclassical phase estimation (1+3=4 logical qubits). The latter is simulated by enumerating unnormalized conditional work amplitudes. Classical notebook retains measured control bits and correction phases; the three-qubit work register must remain coherent across both rounds. Fresh-work reset sham factorizes the two marginals and destroys their shared eigenphase information. The full distribution comparison, not a single lucky sample, is the primary CPU correctness gate. All unsuccessful outcomes remain in the denominator; plaintext recovery equals public-key verified candidate recovery.

Historical foundations: [Proos and Zalka, 2003](https://arxiv.org/abs/quant-ph/0301141); [Griffiths and Niu, 1996](https://doi.org/10.1103/PhysRevLett.76.3228); [Quantum Resource Estimates for Computing Binary Elliptic Curve Discrete Logarithms](https://doi.org/10.1109/tqe.2025.3586541) describes sequential phase estimates of commuting point-translation operators. Recycling itself is established prior art. The notebook's proposed contribution is its transparent state-lifetime accounting, public candidate verification and comparison with a reset sham, not a new Shor algorithm.

## Run
```sh
python -m pip install numpy==2.3.5
python research/toy_ec_notebook/pilot.py --out /tmp/toy-ec/pilot.json
```

Scope: only this seven-point synthetic group. The compact enumeration is a deliberately tiny finite encoding, not scalable field arithmetic; the problem is trivial classically. No P-256 or practical cryptography inference. No external keys or ciphertexts. Logical widths do not establish routed hardware width, depth, error rates, or QPU advantage. Next CPU gate would be to compile controlled point-translation truth tables and the dynamic circuit on a fixed topology, verify native resource costs and compare against sequential and standard recycled baselines. A hardware test needs separate review and authorization.
