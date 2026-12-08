# TOY-EC-NATIVE01: matched native width/cost study

CPU-only and limited to the earlier fixed seven-point synthetic elliptic curve. This is a native implementation of the already simulated semiclassical technique. It is not a claim of a new quantum algorithm or scalable elliptic-curve arithmetic. The six public toy instances are exhaustively tested; a general external key or ciphertext is unsupported.

## Frozen comparison

The full two-register (13-wire), sequential coherent (8-wire), one recycled control (4-wire), and reset-work sham (4-wire) arms use five phase bits per estimate. Measure the two outputs in the same order and check the full joint 32 by 32 distribution. Full controls are disjoint in the first arm; measurements are explicitly deferred until both rounds complete, ensuring a coherent baseline and avoiding an expensive 13-wire trajectory expansion. The remaining operations commute with the earlier control's measurement. The 8-wire arm resets just the controls after the first estimate. The 4-wire arm keeps the three work wires coherent and stores measured bits in classical registers. Its reset-work sham resets the work to infinity between estimates.

Every controlled translation has a verified 16-column matrix in the canonical coordinate encoding (unused eighth work label fixed). Compare dense synthesis and a deterministic finite weighted reversible-gate search on eight labels. Its X/CX/CCX costs 1/6/14 are heuristic, not calibrated native costs. The search never uses the private scalar or a discrete-log ordered point encoding. Compile every arm on a bidirectional path of its declared width with identical native basis and optimizer settings and three fixed seeds. The path topology gives more routing resources to larger widths; no claim of equal hardware noise. Select by CZ, conservative depth, seed and synthesis. The width comparison is against sequential coherent phase estimation; recycled control itself is standard prior art.

A separate ideal native replay enumerates unnormalized classical-record trajectories, measures and resets explicitly, and applies conditional phases using the classical bits. For static circuits, final measurement deferral is allowed only if there is no later use of the measured physical site. The retained-work and reset-work distributions must match the frozen independent reference, including all failed-recovery outcomes. Report maximum TV and discarded probability mass. The native depth proxy charges measurements, resets and conditionals globally; it is not wall time or a hardware schedule. The 500 CZ / 2500 depth CPU resource screen is a conservative inherited diagnostic from the previous finite study. It is not an execution admission or expected recovery guarantee.

```sh
python -m pip install qiskit==2.6.2 numpy==2.3.5
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/toy_ec_notebook/native01/study.py --out /tmp/toy-ec-native01
```

No provider access, QPY job export, external cryptographic inputs or hardware authorization. Keep the finished order-finding manuscript separate. Preserve negative results and all compilation trials. Further work requires analysis of actual CPU results.
