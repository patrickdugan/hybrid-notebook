# TGB-07: choose point arithmetic under a qubit cap

This study chooses between the TGB-05 eight-temporary point schedule and
the TGB-06 seven-temporary schedule at each public checkpoint transition.
The compiler selects the cheapest feasible choice under a hard logical
qubit cap, then searches checkpoint paths with those transition costs.
[RESULTS.md](RESULTS.md) records the measured circuits and replay coverage.
[THEOREM.md](THEOREM.md) states the correctness and optimization scope.

Both point implementations produce the same exact projective coordinates
and clear their temporary workspace. A value computed by either version
can therefore be erased with either version's inverse on the promised
input domain. The compiler's choice depends on the public allocation
schedule and cap. Its decisions carry no dependence on secret scalar data.

For an odd field prime with bit width $n\ge3$, the nonidentity public-point
steps use $16n+2$ or $15n+2$ additional wires. The seven-temporary version
costs $576n^2+576n+240$ additional CCX per complete point call. Switching to
the faster version wherever space permits removes part of that cost.

The allocator checks the cap at every allocation, including readout and
cleanup. Native receipts record each selected point implementation and its
observed peak, with every scalar input and scratch release checked.

## Reproduce

Use Python 3.12 and the frozen CPU dependencies. From the repository root
or an extraction of [tgb07_cpu_repro.tar.gz](tgb07_cpu_repro.tar.gz), run:

```sh
python -m pip install -r research/tensor_geometry/tg04_qpeak/requirements.txt
python research/tensor_geometry/tg07_budgeted_cfs/verify.py --workers 4
```

The verifier checks the current archive and all three frozen predecessor
archives, runs the baseline and new tests, then regenerates every TGB-07
receipt in memory and compares its exact bytes. `--baseline` additionally
regenerates the complete TGB-04, TGB-05 and TGB-06 studies. Independent
worker processes keep the temporary compiler bindings isolated.

Hosted CI runs the same default verification command with two workers.
All experiments use CPU simulation. QPU seconds are zero.

## Files and provenance

The starting commit is
[`bd462f351c1a3aa63d4c457b92aec526c7f26b6e`](https://github.com/patrickdugan/hybrid-notebook/commit/bd462f351c1a3aa63d4c457b92aec526c7f26b6e).
The three earlier study directories and their existing workflows remain
byte-for-byte fixed. Their indexed files and archives are included here.

`budgeted.py` builds native profiles, chooses point implementations and
enforces the cap during execution. `mixed_scheduler.py` searches public
checkpoint states with the cheapest feasible arithmetic on each edge.
The graph includes the retained readout bits throughout cleanup.

`study.py` checks every original toy key on both its frozen path and the
new minimum-capacity path. It replays the new memory/gate frontier and
compares the earlier paths at their recorded capacities. `peak.json`
includes both the frozen-path and newly optimized order-17 phase traces.

To regenerate the study, run `study.py --write --workers 4` and then
`bundle.py --build` from this directory. `bundle.py --verify` checks the
archive against its external index; `--verify-payload` verifies a clean
extraction against the internal index.

Optimality refers to the declared finite checkpoint graph, available point
implementations and readout choices, using CCX as the cost. The exact graph
search is exponential in its number of checkpoints. Fourier rotation
synthesis, routing and fault tolerance retain their separate scope.
