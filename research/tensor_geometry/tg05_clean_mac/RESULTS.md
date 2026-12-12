# TGB-05 results · clean modular multiply-accumulate

The order-17 product-phase circuit reaches **124 live logical qubits and
1,260,680 arithmetic CCX gates** through cleanup. The identical TGB-04 path
used 128 and 2,242,840. This saves four wires and 982,160 CCX gates
(43.79%). The public-point-verified ideal Fourier recovery remains 288/289.
The changes include the direct modular adder as well as both fused products.
The gate savings refer to the combined arithmetic policy.

Read the [general proof](THEOREM.md), [native generator](clean_mac.py) and
[scoped adapter](candidate.py). The supplied README, seed and projection
describe the historical handoff at
[5fd1af4](https://github.com/patrickdugan/hybrid-notebook/commit/5fd1af4bfc3b3755080c4f4362c9e089bfa78b8e).
The reference [TGB-04 tree](https://github.com/patrickdugan/hybrid-notebook/tree/ec2013c1d8e8026cc686412d3e676856b0e8e820/research/tensor_geometry/tg04_qpeak)
has Git tree ID `2d11f6bf920a4179cf58d1f244c3ab4b90fb735f`.

## Fixed comparison

The fixture is $y^2=x^3+2x+4$ over $F_{11}$ with $P=(0,2)$,
$Q=3P=(8,9)$, $q=17$. Both phase variants use the recorded 16 forward
and 16 cleanup toggles, apex mask 840, and history readout. Only Y and Z
are computed in the final checkpoint. Each row covers 1,024 padded scalar
pairs. Phase and output hashes match the frozen receipts for all 16
nonzero public keys. The other two rows retain their original output bits
during cleanup.

| Readout at Q=3P | Old peak | Peak | Old CCX | CCX | CX | X | Z | CZ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Product phase | 128 | 124 | 2,242,840 | 1,260,680 | 605,700 | 64,066 | 1 | 0 |
| Split phase | 128 | 124 | 2,249,886 | 1,267,726 | 608,348 | 64,394 | 2 | 1 |
| Affine | 136 | 132 | 2,261,680 | 1,274,960 | 611,152 | 64,720 | 0 | 0 |
| Compressed | 133 | 129 | 2,272,250 | 1,285,530 | 615,108 | 65,216 | 0 | 0 |

The unchanged TGB-04 allocator runs native gates on packed basis columns.
Every release checks all scratch columns for zero. The scheduler charges
each actual profile and the simulator checks the complete native gate
histogram and peak. The two phase circuits finish with only the original
ten scalar wires. Their readout peaks are 93 and 89.

### First 124-wire event

At forward step 4 the first XOR multiplication reaches the maximum.
Wire IDs below are inclusive. The scalar control on wire 3 doubles as the
low bit of selected Z. It is restored before reuse.

| Wires | Live register | Size |
|---|---|---:|
| 0–4, 5–9 | Scalar registers | 10 |
| 10–21, 22–33, 34–45, 46–57 | Checkpoints 1–4 in XYZ order | 48 |
| 58–61, 62–65, 66–68 | Selected X, Y and Z high bits | 11 |
| 69–100 | t0 through t7 in four-wire blocks | 32 |
| 101–108, 109–116 | Product and constant | 16 |
| 117–121, 122, 123 | Quotient, carry, control helper | 7 |

[peak.json](results/peak.json) records **every** maximum allocation, including
cleanup. Each variant has 240 events referencing 12 exact layouts by
zero-based index. Repeated scalar and coordinate labels follow allocation
order. The fused translation places quotient before constant. Its adder
pool uses the ordered constant, carry and helper wires as specified in the
proof. The step charge falls from 70 to 66. The first selection uses zero
extra wires. Other full steps cost 44,780 CCX and the YZ step costs 41,160.

## Coverage

* [Arithmetic](results/arithmetic.json) checks 3,241 two-input and 131,411
  public-coefficient cases **per sign**, with both inverse compositions,
  full-state comparison and clean reuse checks. All triples and all public
  coefficients and canonical pairs are exhausted at 3, 5, 7 and 11. At
  19, 31, 61, 127 and 251 each arity uses the boundary grid on
  0, 1 and $p-1$ plus 256 seeded draws. Every coefficient is tested.
  The width-two fallback uses 14 scratch bits. At 11 the MAC costs
  23 scratch, 1,860 CCX, 752 CX and 87 X.
* [Point replay](results/points.json) covers 17 sources including infinity,
  10 nonzero gauges, 16 nonidentity public points and both control bits,
  giving 5,440 forward/inverse cases each for XYZ and YZ. Checks include
  exact projective coordinates, the affine law, preserved ports, canonical
  calls and zero scratch. Call-count keys give update type and scratch width.
* [Fixed runs](results/fixed.json) cover all 264 original curve, key and
  readout combinations, 202,752 padded pairs and 525,953,998 emitted gates
  summed once per circuit. The 66 known fixture indices are verifier data.
  The compiler receives public points and curve parameters. Decoder checks
  use the frozen ideal transform on the valid square and require absolute
  residual at most $2\times10^{-12}$. The saved targets are exact fractions.
* The original TGB-04 suite passed 67 tests, its full receipt replay and
  bundle verification. TGB-05 adds 12 focused tests. QPU time was zero.

| Field prime | Order | Keys | Old product peak | Peak | Product CCX | Ideal recovery |
|---:|---:|---:|---:|---:|---:|---:|
| 7 | 11 | 10 | 94 | 91 | 572,944 | 120/121 |
| 7 | 13 | 12 | 94 | 91 | 547,344 | 168/169 |
| 11 | 17 | 16 | 128 | 124 | 1,260,680 | 288/289 |
| 31 | 29 | 28 | 157 | 152 | 1,894,272 | 840/841 |

## Memory and gate frontier

After fixed-path verification, the baseline optimizer searched every
checkpoint configuration, combining eager and history readouts plus
checkpointed phase readout. [frontier.json](results/frontier.json)
contains all 81 nondominated schedules across four readouts on the four
representative $Q=3P$ fixtures. Every listed circuit passed native replay
and the decoder check. For order 17 the phase tradeoff is

| Logical peak | Product CCX | Split CCX |
|---:|---:|---:|
| 124 | 1,260,680 | 1,267,726 |
| 132 | 1,171,120 | 1,178,166 |
| 144 | 1,081,560 | 1,088,606 |
| 156 | 992,000 | 999,046 |
| 168 | 902,440 | 909,486 |
| 180 | 812,880 | 819,926 |

Optimality is confined to the frozen clean-toggle graph and available
readouts. The exact finite scheduler search is exponential. The polynomial
preprocessing theorem concerns the arithmetic generator. Fourier rotations
have the baseline's separate finite width certificate. Native counts omit
their synthesis, routing and fault tolerance. These small CPU simulations
establish no physical runtime advantage or cryptographic-scale result.

## Reproduction

Use Python 3.12 and NumPy. The frozen CPU requirements pin NumPy 2.3.5
and Matplotlib 3.10.8. Local verification also used NumPy 2.5.4.
From the repository root or a clean extraction of
[tgb05_cpu_repro.tar.gz](tgb05_cpu_repro.tar.gz), run

```sh
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg05_clean_mac/verify.py --baseline
```

Omit `--baseline` to skip only the slow original TGB-04 study. The workflow
checks payload hashes, the frozen archive, the historical seed, both test
suites and exact candidate receipt bytes. Independent workers isolate the
temporary CFS dispatch binding. Adjust `--workers` to control CPU use.
The original seed's status message refers to the original seed alone.

To regenerate in a checkout, use `study.py --write` followed by
`bundle.py --build` in this directory. Run `bundle.py --verify` for the
[external archive index](BUNDLE_MANIFEST.json) and `bundle.py --verify-payload`
after extraction for the internal source and payload hashes.
