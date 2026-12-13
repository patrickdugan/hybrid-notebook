# ARITH-TENSOR-01 · Spectral limits on coherent interfaces

**A unique vacuum can coexist with infinite capacity at every positive
energy cutoff.** A finite spectral subspace bounds the rank transmitted
through one port. For several adaptive crossings, multiply the actual
admitted dimensions along each history and average the resulting
Schmidt fidelity limits, keeping failures. Approximate cuts admit a
correction controlled by the total discarded probability.

[Results and negative controls](REPORT.md) · [Interface theorem](THEOREM.md)
· [Mathematical derivations](GEOMETRY.md) · [Assumptions and sources](ASSUMPTIONS.md)
· [Lean proofs](Capacity.lean) · [Axioms](AXIOMS.txt)
· [Receipt](RECEIPT.json) · [Offline ZIP](arith_tensor_01.zip)
· [Archive hash](BUNDLE.sha256)

## Reproduce on CPU

Use CPython 3.12 in this directory. Standard library only for the
deterministic Python replay. Do not use optimized mode.

```sh
python -B replay.py
```

This runs the original eight tests and 23 new tests, rebuilds both
experimental receipts in memory, checks [SHA256SUMS](SHA256SUMS) and
compares every archive byte. With the adjacent TGB-15 directory, add
`--parent` to check the three parent input hashes. To work offline
from the ZIP, verify `BUNDLE.sha256` against the downloaded archive,
extract into an empty directory and run there

```sh
python -B replay.py --payload
```

The ZIP uses sorted allowlisted paths, stored entries, fixed timestamps
and Unix modes. It includes the payload manifest. The archive and its
external checksum are excluded from the payload to avoid self-reference.
Only `python -B replay.py --build` writes generated receipts, the
manifest, ZIP and external checksum. Rebuilding reuses the frozen
timing observation, source audit and axiom record.

## Verify the formal subset

In an existing mathlib environment at commit
`56a005855ea17e0b0958f73ec801ae140b0a1679` with Lean 4.35.0 on PATH
and the environment's compiled library paths in `LEAN_PATH`, run
`python -B replay.py --lean` (or `--payload --lean` in the ZIP).
The optional `LEAN` variable selects an explicit compiler executable.
The check runs `lean -j1 -M 2400 Capacity.lean` and compares all
17 axiom reports. From the matching mathlib checkout an alternative is

```sh
lake env lean -j1 -M 2400 /absolute/path/to/Capacity.lean
```

Without `--lean` the replay audits only the recorded dependencies
and declarations. The compiler, library and source manuscripts are
external inputs. See [SOURCES.json](SOURCES.json) for pins.
The optional `python -B timing.py` requires NumPy and threadpoolctl,
uses one BLAS thread and prints a fresh machine-dependent sample.

## Lineage

[Prepared plan and four original files](https://github.com/patrickdugan/hybrid-notebook/tree/9196566355594c73ada6beda70632060e0614f85/research/tensor_geometry/arith_tensor_01)
· [TGB-15 trusted verification](https://github.com/patrickdugan/hybrid-notebook/tree/9c9b78d2f9c78bd1a5ed506ec5e3ee089fb121ba/research/tensor_geometry/tg15_terminal_locality).
The original preflight script and receipt remain byte-identical.
The current manifest covers the expanded study. No accelerator,
external account, device session or source PDF is required.
