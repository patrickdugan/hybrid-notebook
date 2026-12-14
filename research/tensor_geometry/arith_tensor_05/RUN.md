# AT-05 run and reproducibility record

This local campaign started on 14 December 2026 Singapore time at
`17ba5befd3c75c0f692cd6677f586dc9e24156a7`. The branch is
`research/arith-tensor-05`. The 17 starting hashes in [START.json](START.json)
cover the original preparation including its manifest. The previous
studies are unchanged. The [parent pin](PINS.json) includes the
additional stopping and TGB files consumed in the campaign.

## Validation

* The original standard-library checks, standalone traffic, calendar
  and repetition programs, then the full preparation replay passed
  before changing the payload. The original receipt is reproduced
  byte for byte on every campaign replay.
* [The preparation tests](test_preparation.py) and [16 campaign tests](test_campaign.py)
  cover both tariffs, both routes, all 14 resources, serial and concurrent
  timing, sign orthogonality, plan completeness, assignment, interval
  and graph failures, resource ceilings and the decoder estimate.
  Negative controls delete an exit and a triangle, substitute a restricted
  proof, lower a link price, break a mask probability, corrupt a root
  and exercise an off-diagonal effect missed by a product test.
* Exact replay evaluates all twelve first-R covers and both original
  traffic covers using rational arithmetic. The two calendars each
  compare four parameter sets under four schedules. [TGB replay](tgb_check.py)
  loads the pinned implementation, regenerates the parent identity
  receipt, and checks dominance and price selection within each of the
  four chosen controller and timing combinations. Their frontier
  sizes in tariff order are 4, 2, 4, 2.
* Full replay compares serialized solver proposals byte for byte.
  It tests the eight 17-map circuits including forced rejection,
  both preparation channels, the beneficial binary send, the early
  high-gap counterexample and additional matrix diagnostics. These
  include 192 binary price rows, 180 reverse rows and 240 tail
  comparisons. Floating checks supplement the exact inequalities.
* [Kernel replay](kernel.py) builds the parent and ten local modules
  serially. Each local theorem has an explicit axiom report. The
  separation proof uses geometric Hahn–Banach, the terminal assignment
  uses Birkhoff, and the dependent image flags use Gram–Schmidt.
  See [the proof ledger](PROOFS.md) for the exact hypotheses.
* Verify ancestry and blobs with `--parent` in a checkout. Verify
  archive integrity by comparing the detached SHA-256, unpacking to
  an empty directory, replaying there and passing the original archive
  location to `--pack`. Member names, fixed timestamps, permissions,
  ordering and bytes are deterministic. The [manifest](SHA256SUMS)
  omits itself. Trace files, temporary objects, absolute build paths
  and runtime timings are excluded from the computed receipt.

The run used local CPU only, sequential jobs for the full verification,
single-threaded numerical libraries, Lean `-j1 -M 2400` and a sampled
process-tree memory guard below the 4 GiB allowance. No GPU, QPU,
Colab, external communication or changes to training processes were
required. No push or PR update is part of this handoff.

## Open questions

1. A lower price for every elementary private calendar still needs a
   reply argument allowing early disposal and hidden measurements.
   Pay particular attention to silent histories with siblings that
   send again. The [public comparisons](DELIVERY.md) cannot simply be
   applied there.
2. [The graph certificate](MIXED.md) is sufficient for arbitrary finite
   control graphs when supplied with valid tables and transitions.
   The tight adaptive Gram reduction here uses a binary message and
   one exceptional price column. Arbitrary spectra, several exceptional
   columns and automatic discovery of tight certificates remain open.
3. The next kernel step is to build the quantum history semantics,
   instantiate the spectral and terminal hypotheses from concrete
   operators and reflect the rational certificate checker in Lean.
   The hardware axioms, general infinite-round completeness and
   physical calibration lie outside this calculation.
