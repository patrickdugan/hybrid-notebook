# TGB-18 · Physical cost geometry

**A 20-wire adder used 8,822 adjacent CX equivalents instead of 10,130 even
though its logical CX count increased from 586 to 730.** Exact phase-sensitive
replay covered all 289 canonical input pairs. The result depends on the layout,
allowed synthesis family and prices. It is a routed circuit comparison on CPU.

[Report and proofs](REPORT.md) · [Logical and physical ledger](results/ledger.csv)
· [Price sweep](results/prices.csv) · [Exact frontiers](results/exact.json)
· [Full receipts](results/physical.json) · [Offline experiment](HARDWARE.md)

This branch joins the original [TGB-17](https://github.com/patrickdugan/hybrid-notebook/commit/036ed2c3f8a8b406e3475d69e55339bb75fbad21)
and [randomized reflections](https://github.com/patrickdugan/hybrid-notebook/commit/f6bd12de041e5f649b89fe046e8295794e5306db).
The gauge preflight and reflection study both used number 16. They remain
separate source directories. All predecessor files are unchanged.

## Replay

Use Python 3.12, Node 22 or 24 and Lean 4.35.0 with Std. Python dependencies
are pinned in [requirements.txt](requirements.txt). After installing them
and the toolchain the full campaign needs no network or QPU credentials.
From the study directory run

```sh
python -m pip install -r requirements.txt
python replay.py
```

The replay checks every payload hash, compiles the parent and new Lean proofs
and runs 15 tests, including regeneration of the ledgers and QASM files.
The environment variable LEAN can specify an absolute Lean executable.
Keep Python assertions enabled. For receipts alone run
`python campaign.py --verify`.

## Independent archive replay

From this directory in a checkout, or with the [archive](tgb18_cpu_repro.tar.gz)
and its [external digest](BUNDLE.sha256) together, use an empty destination.

```sh
sha256sum -c BUNDLE.sha256
mkdir clean
tar -xzf tgb18_cpu_repro.tar.gz -C clean
cd clean/research/tensor_geometry/tg18_physical_cost_geometry
python replay.py
```

The self-contained source archive mirrors the required repository paths.
[SHA256SUMS](SHA256SUMS) uses paths relative to the repository or extraction
root. On systems without sha256sum the Python checker verifies the outer
digest whenever the archive is present. The bundle excludes surrounding
paper assets and includes the small calibration record used by the study.

To intentionally regenerate after source changes, use `python campaign.py --write`
and `python bundle.py --build`. The archive normalizes member names, modes,
order and timestamps. Identical compressed bytes were checked with the same
Python and zlib. Different solver or compression releases can change ties or
archive bytes.

## Implementation

* [pareto.py](pareto.py) performs exact matrix search and frame elimination.
  [scaling.py](scaling.py) benchmarks four methods on held-out chains.
* [Geometry.lean](Geometry.lean) checks the junction composition, packing and
  price inequalities. [junctions.py](junctions.py) computes the graph examples.
* [parity.py](parity.py) certifies the three-wire phase library.
  [sampler18.py](sampler18.py) replays the original arithmetic and instruments.
* [economics.py](economics.py) prices fixed-layout schedules.
  [emit18.py](emit18.py) constructs the routed gate stream and native kernels.
  Its `emit_sampler()` generator accepts a bit via `.send(bit)` on each M,
  yields barriers and returns the decoded pair or None. The operation indices
  refer to the ordered 120-site layout in the physical receipt.
