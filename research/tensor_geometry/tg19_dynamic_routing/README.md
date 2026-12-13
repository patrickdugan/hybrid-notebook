# TGB-19 · Dynamic routing for the order-17 sampler

**CPU only.** Start with [the findings and proof](REPORT.md). The default recommendation is the paired Toffoli rewrite followed by Qiskit level 3. Consider the separate router for the large point step and central phase readout.

The study uses [the TGB-18 revision](https://github.com/patrickdugan/hybrid-notebook/tree/856b4ac025d2f9e7bf0f3c12f62e448435dad495/research/tensor_geometry/tg18_physical_cost_geometry) and its frozen dependencies. The archive contains the needed source tree, SHA-256 manifest, data, and tests. No IBM account, provider, hardware connection, API token or QPU is used.

## Reproduce locally

Extract `tgb19_cpu_repro.tar.gz` into an empty directory and enter `research/tensor_geometry/tg19_dynamic_routing`. The same commands work in the repository. Use Python 3.12 with the packages pinned in `requirements.txt`, and Node on PATH. The run used Python 3.12.10 and Node 24.24.0. Install the dependencies in an isolated environment or use a local wheelhouse. Avoid Python's `-O` flag because the checks use assertions.

```text
python bundle.py
python -m unittest -v
python verify19.py --native
python verify19.py --routes
lean Phase.lean
```

The last command independently checks the phase lemma with Lean 4.35.0 and its standard library. Lean is optional for the CPU experiment. The tests regenerate the logical checks in memory, recompute the tables from archived runs, check the reported comparisons and perform fresh native smoke tests. The two longer audits check 126 small statevectors and independently parse all 392 custom routes.

For a quick fresh comparison with the archived benchmark, use a new checkpoint directory.

```text
python bench.py quick --names adder probe mirror16 range row0 --seeds 1901
python ledger.py --compare quick
```

For all 1,463 compilations, run the following commands. The point step can require several GB per worker. Use one worker on a memory-constrained machine.

```text
python bench.py fresh --workers 2
python ledger.py --compare fresh
```

The runner resumes existing JSON checkpoints. Use a fresh directory if code, tools or inputs change. The comparison validates the runs, reports any CZ count or makespan drift, and recomputes paired wins. To regenerate the frozen CSV and JSONL files in a separate copy, use `python ledger.py --build fresh`. To rebuild the source archive, use `python bundle.py --build`. These two build commands replace the corresponding files.

The ledger is exact for the saved circuits' metrics. The archive stores the inputs, compiler, seeds, counts, layouts and classical destinations. It omits the large native gate streams. Regenerate a circuit in memory with `bench.compile_one("point", "joint", 1901)`. Its return values are the circuit, initial and final logical-to-site maps, and the custom SWAP count when applicable. Native heuristics can vary with machine and version. Equivalent placements of idle wires can also differ. The runner sets four Rayon threads, disables Qiskit's outer parallelism and uses one BLAS and OpenMP thread per process.

## Files

| File | Use |
|---|---|
| [rewrite.py](rewrite.py) | Regenerate sampler calls, remove inverse pairs and certify relative-phase matches |
| [router.py](router.py) | Place tokens, route along permitted edges and track output locations |
| [bench.py](bench.py) | Compile, check native instructions and schedule each circuit |
| [verify19.py](verify19.py) and [Phase.lean](Phase.lean) | Check full logical sections, selected native states, routed traces and phase arithmetic |
| [results/inputs.csv](results/inputs.csv) | Input fingerprints, gate counts and pairs across calls |
| [results/summary.csv](results/summary.csv) | Median, minimum and maximum by case and method |
| [results/pairs.csv](results/pairs.csv) | Matched-seed wins, ties and relative changes |
| [results/runs.csv](results/runs.csv) | Every native count, makespan and fixed-port sensitivity result |
| [results/layouts.jsonl](results/layouts.jsonl) | Physical permutations and local measurement destinations per run |
| [results/logical.json](results/logical.json) | Verification scope and phase digest |
