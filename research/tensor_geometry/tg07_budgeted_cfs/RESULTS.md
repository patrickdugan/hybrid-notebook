# TGB-07 results: choose point arithmetic under a qubit cap

The optimized order-17 product-phase circuit uses **120 live logical qubits
and 1,354,760 arithmetic CCX gates** through complete cleanup. It saves
235,200 CCX, or **14.79%**, against TGB-06 at the same peak. Ideal Fourier
recovery remains **288/289**. QPU time is zero.

| Construction | Logical peak | Arithmetic CCX | Ideal recovery |
|---|---:|---:|---:|
| TGB-04 | 128 | 2,242,840 | 288/289 |
| TGB-05, eight temporaries throughout | 124 | 1,260,680 | 288/289 |
| TGB-06, seven temporaries throughout | 120 | 1,589,960 | 288/289 |
| TGB-07, choose arithmetic on the frozen path | 120 | 1,401,800 | 288/289 |
| TGB-07, choose arithmetic and optimize the path | 120 | 1,354,760 | 288/289 |

Against TGB-04, the final row saves eight wires and 888,080 CCX, a 39.60%
gate reduction. Its gate count exceeds TGB-05 by 94,080, or 7.46%, while
using four fewer wires. The frontier retains the 124-qubit TGB-05 option.

## Where the saving comes from

The eight-temporary point macro uses $16n+2$ extra wires for a nonidentity
public point. The seven-temporary version uses $15n+2$, with an additional
$576n^2+576n+240$ CCX per complete call. At field bit width four, the extra
cost is 11,760 CCX. Both versions compute the same exact projective
coordinates and clear their workspace.

On the frozen order-17 path, 16 of its 28 point calls have enough space for
the faster version. Selecting it on those calls saves 188,160 CCX. The
remaining 12 calls use seven temporaries to respect the 120-qubit cap.

The new checkpoint search finds a cheaper path with 20 fast calls and
eight seven-temporary calls. It recreates the first checkpoint more often,
using four additional direct selections. Those selections use X and CX
gates, whose costs appear in the native histogram below. This changes the
available memory at subsequent calls and saves another 47,040 CCX.

| Order-17 path | Direct selections | Eight-temporary calls | Seven-temporary calls | Total toggles |
|---|---:|---:|---:|---:|
| TGB-06 | 4 | 0 | 28 | 32 |
| TGB-07 frozen path | 4 | 16 | 12 | 32 |
| TGB-07 optimized path | 8 | 20 | 8 | 36 |

The final product-phase cost can be checked directly:

$$
18(44{,}780)+2(41{,}160)+8(56{,}540)+14{,}080
=1{,}354{,}760.
$$

The first two terms cover the fast XYZ and YZ calls. All eight compact
calls produce XYZ. The final term is the product-phase readout. Direct
first-checkpoint selections contribute zero CCX.

## Correctness and the optimization problem

The [proof](THEOREM.md) establishes that a point computed by one version
can be erased with the other's inverse on the canonical, fresh-target
domain. Exact coordinate equality includes the projective gauge. The
compiler can therefore choose independently at every call without leaving
an arithmetic history that constrains later choices.

For a checkpoint mask $S$, a toggled point $j$, and retained readout width
$r$, each available macro $a$ has peak

$$
B+w(S\cup\{j\})+r+s_{j,a},
$$

where B counts scalar input wires, w counts checkpoint wires, and s is the
macro's measured additional workspace. At cap Q the edge cost is the
smallest CCX count among macros whose peak fits Q. Every decision depends
on this public allocation state and the public cap.

`mixed_scheduler.py` runs shortest-path searches for compute and cleanup,
charging retained outputs throughout cleanup. The readout peak constrains
the allowed apex masks. Enumerating every macro-transition and readout
peak finds every capacity where the best CCX count can change. Independent
tests compare the result with a two-layer graph that retains all macro
edges and uses Bellman-Ford at every integer capacity.

For the declared order-17 model, 119 wires is infeasible and the minimum
at 120 is 1,354,760 CCX. This optimum concerns the current checkpoint
transitions, both available point macros and the declared readout choices.
The graph has $2^{2n_s}$ checkpoint states, where $n_s$ is the scalar
register width, so this exact search remains exponential. Polynomial
public arithmetic compilation and the inherited constructive checkpoint
schedule retain their earlier bounds.

## Native circuit measurements

The display fixture is $y^2=x^3+2x+4$ over $\mathbb F_{11}$, with
$P=(0,2)$, $Q=3P=(8,9)$ and subgroup order 17. Each full replay executes
all 1,024 padded scalar pairs. Both phase variants finish with only the
original ten scalar wires live.

| Readout, optimized at minimum capacity | Peak | CCX | CX | X | Z | CZ |
|---|---:|---:|---:|---:|---:|---:|
| Product phase | 120 | 1,354,760 | 646,896 | 68,582 | 1 | 0 |
| Split phase | 120 | 1,361,806 | 649,544 | 68,910 | 2 | 1 |
| Affine | 128 | 1,333,760 | 636,898 | 67,542 | 0 | 0 |
| Compressed | 125 | 1,344,330 | 640,854 | 68,038 | 0 | 0 |

The product-phase total is 2,070,239 native gates when all listed gate
types are counted. The objective used by the optimizer is CCX count.

[peak.json](results/peak.json) records both the frozen and optimized paths,
including every maximum-width event, full per-call plans and observed
native dispatch logs. The optimized phase variants each have 100 events
at the 120-wire maximum. The frozen mixed paths have 132 each.

The first optimized maximum occurs during the XOR product into Y3 at
compute step 7. It contains ten scalar wires, 48 checkpoint wires, 11
selected-point wires, 28 field-temporary wires and 23 arithmetic wires.

The optimized product-phase point calls reach these independent local
peaks, including all other live registers:

| Selected macro | Whole-circuit live peak during call | Calls |
|---|---:|---:|
| Eight temporaries | 100 | 6 |
| Eight temporaries | 112 | 12 |
| Eight temporaries | 120 | 2 |
| Seven temporaries | 120 | 8 |

The two fast calls at 120 produce or erase the terminal YZ checkpoint.
That smaller target leaves enough room for the extra temporary register.
`BudgetAuditCircuit` rejects every allocation that would exceed the cap,
including allocations in readout and cleanup.

## Verification and receipt scope

All **103 unit tests** passed: 67 TGB-04, 12 TGB-05, eight TGB-06,
eight native budget tests and eight independent scheduler tests.

The native composition test covers all four compute/erase combinations
of the seven- and eight-temporary macros. It checks 46,240 forward basis
cases and their native inverses across every order-17 source point,
nonzero gauge, control bit and public point, including infinity, with XYZ
and YZ outputs. Every case preserves its input ports and clears scratch.

The study has separate receipts for the two complete key censuses:

| Receipt | Circuit family | Coverage |
|---|---|---:|
| [fixed.json](results/fixed.json) | Frozen TGB-06 paths, with per-call macro selection | 264 circuits, 66 keys, 202,752 padded inputs |
| [optimized.json](results/optimized.json) | New minimum-capacity paths, compiled for each public key | 264 circuits, 66 keys, 202,752 padded inputs |

Together they cover 528 complete circuit executions and 405,504 padded
input cases. Each execution matches the frozen phase/output hashes,
preserves its scalar registers, clears its scratch and checks every native
call against the full compiled plan. Fourier recovery uses the inherited
ideal order-q transform with residual at most $2\times10^{-12}$.

The saved call tables use named columns for the selected macro, inverse
flag, context, live base, scratch width and actual peak. The verifier
checks the full plan and per-call gate histogram before serializing these
compact tables. Display traces retain the full plans and native logs.

| Field prime | Subgroup order | Keys | Product-phase peak | TGB-06 CCX | Optimized TGB-07 CCX | Ideal recovery |
|---:|---:|---:|---:|---:|---:|---:|
| 7 | 11 | 10 | 88 | 715,984 | 587,248 | 120/121 |
| 7 | 13 | 12 | 88 | 690,384 | 561,648 | 168/169 |
| 11 | 17 | 16 | 120 | 1,589,960 | 1,354,760 | 288/289 |
| 31 | 29 | 28 | 147 | 2,384,832 | 2,034,432 | 840/841 |

The displayed gate counts use Q=3P. The key labels are verifier data;
compilation receives curve parameters and public points.

## Memory and gate frontier

[frontier.json](results/frontier.json) contains **162 nondominated
schedules** across four fixtures and four readouts. It also covers every
one of the 82 TGB-06 and 81 TGB-05 frontier paths at its original capacity.
These checks require **199 distinct native frontier replays** after
deduplicating exact path, readout and capacity matches. All pass the native
output, Fourier and clean-workspace checks.

The frontier replays cover 145,408 padded input cases. Across both key
censuses and the frontier campaign, the study executes **727 complete
circuits and 550,912 basis-input evaluations**. These totals count each
execution, including inputs exercised under different paths or capacities.

The order-17 product-phase frontier now includes:

| Logical peak | CCX |
|---:|---:|
| 120 | 1,354,760 |
| 124 | 1,260,680 |
| 128 | 1,194,640 |
| 132 | 1,171,120 |
| 140 | 1,105,080 |
| 144 | 1,081,560 |
| 152 | 1,015,520 |
| 156 | 992,000 |
| 164 | 925,960 |
| 168 | 902,440 |
| 176 | 836,400 |
| 180 | 812,880 |

The frontier includes the established fast-macro options and lower-memory
points enabled by mixed choices. Every reported point includes complete
cleanup. Global circuit lower bounds remain outside this finite model.

## Reproduction and provenance

The starting commit is
[`bd462f351c1a3aa63d4c457b92aec526c7f26b6e`](https://github.com/patrickdugan/hybrid-notebook/commit/bd462f351c1a3aa63d4c457b92aec526c7f26b6e).
TGB-04, TGB-05 and TGB-06, their archives and existing workflows remain
byte-for-byte fixed. The new bundle includes their indexed payloads and
archives alongside the current source, proof and receipts.

Use Python 3.12 and the frozen CPU dependencies:

```sh
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg07_budgeted_cfs/verify.py --workers 4
```

The same command works from a clean archive extraction. The new hosted
workflow uses two workers and runs every archive check, all test suites
and the complete study. `--baseline` additionally regenerates every
predecessor study. The local environment uses Python 3.12.16 and NumPy 2.3.5.

`study.py --verify` requires exact saved receipt bytes. `bundle.py --build`
creates the deterministic archive and its external index; `--verify`
compares every member with the source tree. A clean extraction uses the
internal index through `--verify-payload`.

The resource counts cover reversible arithmetic and phase marking on the
declared toy fixtures. Fourier rotation synthesis retains its separate
baseline certificate. Physical runtime, routing and error correction need
additional models.
