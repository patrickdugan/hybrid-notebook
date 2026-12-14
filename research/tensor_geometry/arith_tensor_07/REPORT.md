# ARITH-TENSOR-07 · Calendar audit, private histories and free loops

[Calendar proof](PRIVATE_AUDIT.md) · [Free-loop results](CYCLIC.md) ·
[Lean scope](KERNEL.md) · [Exact results](STUDY.json) ·
[Execution manifest](EXECUTION.sha256)

The local run began at `8f2287a762b8bce02de660e4fe7a6d3e5ab98475` on
`research/arith-tensor-07`. The [preparation](README.md) and its
[brief](CONTINUATION.md) remain byte-for-byte reproducible. This
report gives the completed run. AT-06 remains at
`264c84ec078ae29f82c3c4cff98df6b845690336`.

## Physical delivery at all-run fidelity 9/10

The audit reproduced the AT-06 lower-endpoint arithmetic for both
tariffs and both initializations. Its original skip path holds a
spare output without a priced operation moving it onto the fixed
output rails. The AT-07 circuit reinitializes the **actual B rails**
on skip. It uses a paid prefix reply on continuation and now releases
Alice's input at the skip readout. The reference is inaccessible.
The failure flag, two CX charges, early disposal, private
observations, both routes and repeated-link competitors are retained.

| Tariff | Initialization | Analytical lower | Feasible cost | Width | With destructive test |
|---|---|---:|---:|---:|---:|
| Calendar | Cached | 0.95712240108 | 0.958119009722 | 0.000996608642 | 2.071890282328 |
| Calendar | Fresh | 0.95721240108 | 0.958209009722 | 0.000996608642 | 2.072040282328 |
| Higher distance | Cached | 1.11730326414 | 1.118291704770 | 0.000988440630 | 2.411654048190 |
| Higher distance | Fresh | 1.11739326414 | 1.118381704770 | 0.000988440630 | 2.411804048190 |

Lower endpoints are exact. Upper prices and widths round upward.
Only the final column includes external validation. The two exact
widths in either initialization are

* Calendar $49830432093861761340985048291/50000000000000000000000000000000$.
* Higher distance $1930548103673283249530072373/1953125000000000000000000000000$.

Both widths are below 0.001 **conditional on the operational
reductions in the calendar audit**. They upper-bound the possible
cost saving. Neither is an asserted optimality value. In particular
the lower endpoints rely on a receiver-predictable appointment
interface, common prepaid probe cohorts, the timed gate model and
the crossed-row accounting. The kernel checks substantial parts of
these arguments. It does not take an arbitrary laboratory circuit
and verify the entire lower bound.

The earlier preparation charged a redundant two wire-ticks
on a skip. Removing them saves $2k/100000$ at skip probability
$k$, leaving all 17 maps and their ideal fidelity unchanged.
Dropping the prefix optimization while retaining the original
prepared skip timing would give calendar width 0.001002035665
rounded up. The [schedule checker](intervals.py) verifies the
weighted reply length by a separate Huffman calculation.

### Sensitivity of the lower bound

| Assumptions | Calendar lower, cached / fresh | Higher distance lower, cached / fresh |
|---|---:|---:|
| First reverse flight, arbitrary local instruments | 0.95547916017 / 0.95547916017 | 1.11564302306 / 1.11564302306 |
| Elementary wires, no private debit | 0.95577977051 / 0.95577977051 | 1.11597327344 / 1.11597327344 |
| Private debit except crossing | 0.95701240108 / 0.95710240108 | 1.11719326414 / 1.11728326414 |
| All audited reductions | 0.95712240108 / 0.95721240108 | 1.11730326414 / 1.11739326414 |

The comparison without crossing charges up to eleven fewer local
units. Its two widths are at most 0.001106608642 and 0.001098440630.
The wire widths range from 0.002318431330 to 0.002429239212
when individually rounded up. [STUDY.json](STUDY.json) reports
every width as an exact fraction, including the flight-only fallback.

### What changed in the proof

* A fixed-tape comparison keeps each hidden Bob row separate.
  Projecting a selected ensemble onto its adjoint target gives a
  single column carrying all the reward. Two scalar Cauchy
  inequalities give the fourth-power bound even on singular support.
* For an early decision based on a new private Bob readout,
  count the mandatory decision message and its elapsed time.
  They pay 24 units with the measurement. This covers both the
  operation and the eleven-unit shortfall. Only the other early
  histories require the crossing or poor-seed argument. The audit
  includes a counterexample to using the original seed after
  privately selecting a later outcome.
* The code rechecks 60,570 AT-06 coefficients including waivers
  and 47,880 fallback coefficients. The timing regressions cover
  30 dispatch rows, 8,402 one-bit support cases, staggered
  crossings and premature use of a result. Finite enumerations
  test the analytical arguments. They do not exhaust arbitrary
  private protocols.

## Convergence and its limits

[CYCLIC.md](CYCLIC.md) proves uniform convergence of finite-policy
values in bounded dimension for free actions and uniformly positive
bounded paid actions, with free abort. The proof allows arbitrary
repetitions of free local loops. A reduction from probabilistic
automata rules out a universal computable stopping test with a
guaranteed small two-sided error for arbitrary supplied menus.
The negative result already holds for free local actions alone.

[Disk witnesses](cones.py) certify exactly 1/2 on the one-qubit
rotation and 7/8 on a two-direction example with dephasing and
paid transfers. The original finite-plane family has an irreducible
1/2 gap on the rotation. For free phase cycles and descending
irreversible steps between paid edges, [modulus.py](modulus.py)
also checks a computable uniform horizon bound and searches for
a witness given a desired tolerance. These are worst-case bounds.
The actual example policies use one and three records.

## Evidence and replay

The [Lean ledger](KERNEL.md) maps the 69 execution theorems and
18 preparation theorems to their hypotheses and unresolved
interfaces. [KERNEL.txt](KERNEL.txt) includes the 41 imported
declarations used in this build. The complete regression run
has 26 execution tests, 15 preparation tests and 57 earlier tests.
All work uses CPU. No training job, accelerator or remote service
is needed to replay the study.

Keep the four adjacent stage directories with LF bytes. Use Python
3.12 with assertions enabled. From `arith_tensor_07` run

```sh
python -B -S finish.py
python -B -S finish.py --parent --pack arith_tensor_07_complete.zip
```

The first command verifies the original 134-file preparation,
stored dependency log, current exact receipt, manifests and 41
AT-07 tests. The second includes ancestor regressions and builds
or compares the self-contained ZIP and detached SHA-256.
Neither downloads dependencies. For a clean kernel build use
Lean 4.35.0 with mathlib
`56a005855ea17e0b0958f73ec801ae140b0a1679` built locally.
Set `LEAN` to the executable and `LEAN_PATH` to the absolute
compiled library directories. With Git history present run

```sh
python -B -S finish.py --git --parent --lean
```

Omit `--git` after extraction. Use `kernel_run.py --write` to
deliberately regenerate the dependency log after a proof edit and
`finish.py --refresh` to regenerate the execution receipt and
manifest. The original `replay.py` remains the preparation verifier.
Its archive digest is
`30472bab3e02732595b45114fbb8c409dafd032c3ebd5dc6c34002f11c64db4b`.

### Machine-readable evidence

* `endpoints` lists the original and revised prices, exact lower
  endpoints, fidelity floors, scalar score improvement bounds and
  widths. `cases` contains fallback tables and adversarial counts.
* `intervals` compares both routes. Its `prompt` entry overrides
  the skip interval and totals in the prepared program. Response
  codes use the original [overlay](PREPARATION.json), with the
  complete gate data in [AT-06](../arith_tensor_06/RESULTS.json).
  Forced rejections keep the accepted and failed reference parts.
* `records` is the hidden-output comparison. `hidden` contains an
  illegal plan that would gain information by separating hidden
  Kraus labels. `feedback` includes the earliest paid decision.
* `cones` contains problems, certificates, executable lower
  policies and verified prices. `rates` and `adaptive` give the
  fixed and automatically chosen horizon witnesses. `search` and
  `retry` contain the finite-search results, including the charged
  renewal example with a free return. `blind` is
  the rational automaton regression.

The main remaining formal task is the translation from arbitrary
timed wire histories to the proved record and cost interfaces.
The effective graph theorem also leaves general singular energy
tolls on moving supports and richer decidable free components open.
