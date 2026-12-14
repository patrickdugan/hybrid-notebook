# ARITH-TENSOR-09 · Execution report

[Proofs and stopping rules](METHODS.md) · [Lean ledger](PROOFS.md) ·
[Exact certificates](EVIDENCE.json) · [Execution hashes](EXECUTION.sha256)

The execution starts at local commit
`923297f682163a663dc339a775fd2cc0a5960581` on
`research/arith-tensor-09`. The [original README](README.md)
describes the preserved preparation. Its 209-member archive,
including AT-04 through AT-08, has SHA-256
`ed3f5999f41b6ef17f6bd1a2e4eddb4a0e06f24f44e95198b75426de68f2021f`.
The execution adds 21 files including its own manifest.

**All new certified intervals have width below 0.001.** The widest
is 0.00049152. The results apply to specified observation laws,
schedules and abstract tariffs. Arbitrary private loops and a
universal adaptive stopping algorithm remain open outside these
classes. There is no new claim about a physical delivery calendar.

## Two controllers

Each party sees its own sequence of noisy bits. A compulsory public
flag follows Bob's observation in each round. At a read, a separate
paid bit can inform Bob of Alice's local record. The policy knows
the appointment and each party's own view. The evaluator sees the
inaccessible reference. All values include the applicable messages.

| Information available | Exact executable score at four rounds | Certified remaining width |
|---|---:|---:|
| Alice alone is scored | 50915749/64000000 | 1/10240 |
| Bob sees the public clock only | 91840049/128000000 | 1/10240 |
| Both observe privately, no Alice report | 789078517/1024000000 | 1/10240 |
| One paid Alice report per read | 13136525089/16384000000 | 1/10240 |
| Public choice by read time | 13136525089/16384000000 | 1/10240 |

The two-party no-report value is separated from the clock-only
upper bound. The paid-report value also exceeds the two-party
no-report upper bound. At the first read, histories $(a,b)=(0,0)$
and $(1,0)$ give Alice different declarations. Without a report
Bob must answer 0 in both. With a report he answers 0 and 1,
respectively. His own bit also matters. With $a=0$ a change of
$b$ from 0 to 1 changes his answer.

The compulsory bit costs $1/200$ per active round, totaling
$14003/2560000$ in expectation. The additional report costs
$1/100$ on every read, totaling $10239/1024000$. The first four
rounds of the public-choice solution use it on every read.
The two-measurement block has maximum survival $1/8$ and its
uniform four-block tail is $1/4096$. The exact failure reduction
is $\mathrm{diag}(9,1)/102400$. Eight instrument slots suffice
plus the scheduled report slot on a read. A fictitious controller
seeing both strings for free would score
$13580127247/16384000000$ at that cutoff. This diagnostic enters
neither bound.

A second game allows indefinite waiting. [The joint-restart
checker](restart09.py) verifies all 81 local prescription pairs.
Its price $3/4$ is the exact supremum, even with arbitrary recall.
The eight-stage executable score is $1171107/1562500$. The gap is
$192/390625$, including timeout mass $256/390625$ valued at $3/4$.
Unilateral waits are failures too. Total failure probability is
$26127/156250$. An always-wait choice defeats a uniform exit test.

## Paid public control

[The layered compiler](layers09.py) permits arbitrary complete paid
actions with a verified positive tariff floor and an upper charge
bound. Both directions of transfer are supported. Each free visible
group must have a constant probability and a verified normalized
reset component. Paid posteriors may steer the entire reference.

The following numeric endpoints are rounded for display. The
machine-readable rationals are in `cases.paid`, `cases.readout`
and `cases.constrained` of [the receipt](EVIDENCE.json). The gap
column gives conservative decimal ceilings.

| Menu | Lower | Upper | Gap below | Exact optimum from separate argument |
|---|---:|---:|---:|---:|
| Steered retries | 0.066631296790 | 0.067028997415 | 0.000397701 | 1/15 |
| Forward, public coin, reverse | 0.374982638746 | 0.375327563632 | 0.000344925 | 3/8 |
| Visible sort | 0.500000000000 | 0.500246822834 | 0.000246823 | 1/2 |
| Hidden sort | 0.140000000000 | 0.140246822834 | 0.000246823 | 7/50 |
| Minimum cost at reward 0.9 | 0.839614715576 | 0.840010923719 | 0.000396209 | 21/25 |

For the first four rows the lower endpoint is an executable program.
For constrained cost the upper endpoint is the feasible lottery.
The separate AT-06 plane checks sharpen the retry and link gaps to
below 0.000035370 and 0.000017362 respectively. The adjusted plane
sharpens the constrained cost gap to below 0.000010924. In the two
sorting controls the finite program already attains the analytical
optimum. A general approximation allowance remains in the layered
upper certificates.

| Quantity | Steered retries | Two directions |
|---|---:|---:|
| Paid cap and window | 3, 2 | 27, 3 |
| Entries and abstract keys | 40, 202 | 14, 28 |
| Shared executable records | 533 | 1025 |
| Longest program path in actions | 135 | 131 |
| Most payments on a path | 3 | 2 |
| Longest free horizon | 44 | 129 |
| Expected reward | 0.999651450378 | 0.999976881419 |
| Expected charges | 0.933020153588 | 0.624994242673 |
| One-sided suffix error | 37/262144 | 679/67108864 |
| Paid tail | 1/4096 | $(3/4)^{28}$ |
| Proven two-sided ledger below | 0.000943958 | 0.000983369 |

The cap of 27 is a general sufficient bound. The transfer example
actually uses at most two payments. The reported depths are computed
from the returned programs. A terminal declaration has depth zero.
The retry failure reduction is diagonal with approximate entries
0.000125474547 and 0.000223075075. The transfer example has a
trivial reference and failure mass about 0.000023059065.
The exact matrices are stored at `run.failed`. Accepted and flagged
matrices recombine exactly. There are 48 zero-mass proxy paid exits
in the retry family. The policy uses legal aborts for those exits
when selected.

In the sorting control, both paid observations leave the same
local state, $I/2$. Their conditional references are orthogonal.
Coarsening the outcomes or replacing the steered references by the
initial marginal removes a score advantage of $9/25$. In a separate
mutation, changing the retry state while preserving **every**
outcome probability invalidates the saved table, even if the menu
hash is updated. A branch of probability $10^{-6}$ demonstrates
order-one movement of a normalized posterior.

The constrained plan mixes the retry program and abort to give exact
reward $9/10$. Expected resource uses are about 0.960012484250
and 0.480006242125, below $11/10$ and $3/5$. The full retry program
supplies a strict witness. The adjusted layered price gives lower
cost $5502499/6553600$. Feasibility is checked on the original
menu with every incurred payment retained.

## Replay and handoff

From this directory use Python 3.12 with assertions enabled and LF
bytes. Keep the adjacent study folders. Standard replay uses no
third-party Python packages. Parent replay also uses Node.js with
the pinned single-thread options. No downloads are required.

```sh
python -B -S receipts09.py
python -B -S finish09.py --verify-only
python -B -S finish09.py --parent --pack ../arith_tensor_09_complete.zip
```

The first command checks the execution receipt against reconstructed
fixtures. It reads the saved price tables without policy iteration,
rebuilds the finite programs, checks the private readout maxima and
executes the lower policies. The second also checks pinned input bytes,
preparation certificates, Lean transcript and execution manifest.
The third regenerates the evidence in memory, runs 171 earlier
tests and 40 new tests, and creates or compares a 230-member ZIP
and its detached SHA-256. Existing differing artifacts are rejected.
Checks run locally. No branch, tag or PR publication is part of replay.

In a checkout add `--git` to check starting blobs and ancestry or
`--committed` to compare every archive member to HEAD as well.
Omit those options in an extracted archive. Set LEAN and LEAN_PATH
as in [the original environment instructions](README.md) and add
`--lean` for the clean build. It checks all 44 execution theorems
and eleven imports. [The ledger](PROOFS.md) identifies the remaining
analytical dependencies. Maintainers can refresh only the execution
outputs with `kernel_study.py --write` followed by
`finish09.py --write`. The original preparation stays immutable.

[The regression suite](test_execution.py) exercises unauthorized
views, missing charges, rate endpoints, hidden splits, stale
posteriors, false freshness, a unit reset, invalid prices, exhausted
budgets and infeasible mixtures. AT-08's public and entangled examples
retain widths below 0.000679 and 0.000386. Its hybrid, mixed and
constrained examples retain zero width. The AT-07 mixed disk
certificate still gives $7/8$. The three AT-09 pilot programs
are checked separately against their original receipt.

For new experiments use `team09.compile_team` for the stated
calendar, `restart09.compile_restart` for the sealed fresh game, or
`layers09.try_compile` for a parsed public menu, reset witnesses,
tariff bounds and a positive rational tolerance. The corresponding
checkers take the trusted problem separately. Missing hypotheses
or an exhausted search budget carry no optimality claim. Increasing
the number of keys can be expensive even where the stopping theorem
holds. A next research step is to certify conditional renewal for
partially remembered private histories without assuming it at every
restart.
