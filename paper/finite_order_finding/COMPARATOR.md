# Reviewer-requested CPU permutation comparator

Freeze this retrospective comparison before execution. Reuse the original SHOR-01 public N=7, base-two, four-counting-bit fixture, exact inverse QFT, seven-wire graph, native gate basis, optimizer and three seeds. For the work unitary, all eight encodings are specified (0 through 6 and fixed unused 7); the controlled matrix has 16 columns. The exact full-table test includes all columns.

Compare original dense and structured arms with (a) a generic output-label transposition synthesis using cube paths and controlled bit flips and (b) the stock Qiskit wire permutation synthesizer applied to the verified public-table wire permutation. The latter is a strong special-form comparator and may duplicate or outperform the proposed structured synthesis. It uses no precomputed order. Neither arm establishes the best possible arithmetic compiler. Select each arm with the historical lexicographic CZ/depth/seed rule and preserve every trial. Check identical ideal full-circuit and compiled marginals. No live hardware runs or new frozen execution payload. This later CPU comparison cannot change the historical hardware contrast or gate.

Run `OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python paper/finite_order_finding/review_comparator.py` with Qiskit 2.6.2.
