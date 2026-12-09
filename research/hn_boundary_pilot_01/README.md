# HN Boundary Pilot 01

CPU-only graph-state audit, independent of cryptographic algorithms and physical hardware. Fixed natural wire order. The exact cut rank over GF(2) of the crossing adjacency matrix equals the base-two logarithm of Schmidt rank. Compare an exact full statevector with a sequential SVD tensor representation, then restrict bond dimension. The rank bounds apply to exact sequential pure-state preparation in this order; they exclude an active output qubit, ancillas, gate synthesis, error correction, and hardware scheduling. They do not estimate resource requirements for any cryptographic algorithm. Four local Pauli measurement patterns are audited, not all possible measurements.

## Reproduce

Requires Python 3 and NumPy. From this directory:

```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python boundary_pilot.py
```

The script asserts every Schmidt rank, amplitude and measurement probability check, plus the fidelity upper bound for truncated states. It writes `receipt.json`. Degenerate singular subspaces can lead to different truncated-state results across BLAS versions; exact rank/reconstruction assertions are invariant within tolerance.

## Local run

15 instances; 165 cut checks; 1,397,760 exact outcome-probability comparisons. Maximum amplitude error 1.9177368026923602e-15. Exact boundary widths (natural ordering):

| Graph | 8 sites | 12 sites | 16 sites |
|---|---:|---:|---:|
| Path | 1 | 1 | 1 |
| Complete | 1 | 1 | 1 |
| Ladder | 2 | 2 | 2 |
| Crossing matching | 4 | 6 | 8 |
| Seeded random | 4 | 5 | 7 |

At 16 sites and a bond cap of four (two coherent memory qubits), the first three families reconstruct with unit fidelity. The crossing matching and random family have fidelities 0.009649771294 and 0.002534086814, respectively. Their maximum total variation distances over the four tested bases are 0.924940487978 and 0.855412740758. These are achieved values under a sequential SVD heuristic, not optimal approximations. Two runs in the same local environment produced byte-identical receipts. No device calls.
