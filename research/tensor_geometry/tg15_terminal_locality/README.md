# TGB-15 · How much quantum communication do terminal measurements certify?

**Yes, if the verifier controls both ports and chooses the setting after
handoff.** On the order-17 phase state a single added fixed product
setting certifies **four** binary crossings in the worst case. A stronger
one-way alternative certifies **five**, with an expected capacity lower
bound of **4.1296**. Both keep the original Fourier and computational
settings. Neither requires a bipartite target projector.

The claim is about a trusted quantum interface. Merely matching a
supplied classical distribution can cost zero coherent memory. The old
separable replacement still passes the original two settings exactly.
The fixed addition rejects it with probability $2240/4913$ when that
setting is selected. The setting can be checked with public point
arithmetic, a controlled reflection and local measurements.

[Witness proofs and circuit prices](THEOREM.md) ·
[Networks, latency and action](NETWORKS.md) ·
[Exact receipt](receipt.json) ·
[Archive](tgb15_terminal_locality_cpu_repro.tar.gz) ·
[SHA-256 manifest](BUNDLE_MANIFEST.json)

## What is measured

A source delivers two canonical registers, with no further control.
The trusted verifier chooses uniformly among F, Z and **one** addition.
F reports local Fourier labels. Z reports the computational pair.
Mirror reports a pair with a parity bit. Alternatively row reports
pass/fail after Alice sends her computational label to the Bob verifier.
Reject invalid inputs and count abort in the joint law. Use TV at most
$0.001$ from the ideal tagged reference. The table includes finite
readout errors in the soundness proof.

Assume a conditionally product start, arbitrary local adaptive quantum
operations, free classical communication, and no direct nonlocal gates.
Entries give a necessary maximum cumulative number of transmitted binary
wires, a lower bound on their mean, and a lower bound on the **joint**
rejection probability of any separable input. Means and rejection
bounds are rounded down. A repeated transmission counts again.

| Order | Mirror hard | Mean | Separable rejection | Row hard | Mean | Separable rejection |
|---|---:|---:|---:|---:|---:|---:|
| 11 | 4 | 3.58689 | 0.07825 | 4 | 3.87894 | 0.26704 |
| 13 | 4 | 3.93849 | 0.08533 | 4 | 3.98198 | 0.29136 |
| 17 | 4 | 3.96886 | 0.08543 | 5 | 4.12960 | 0.29065 |
| 29 | 5 | 4.91294 | 0.08860 | 5 | 4.97428 | 0.29996 |

At order 17, row rejects every four-wire strategy with probability
at least $5/4352$. Compared with the **compiled** reference the certified
strict error threshold remains above $0.0010323$, allowing a smaller
mean bound of $4.02814$ at $0.001$. Extra calibration error uses this
margin. With arbitrary free preshared entanglement or free nonlocal
gates the transmission conclusion can vanish. The proof includes the
corresponding credits, an isolated-reference test and a leaked-tag attack.

## Which verifier to use

* **Mirror for a low incremental cost.** At order 17 it adds a setting
  of 192 logical operations, peak 17 live wires and no communication
  between the measuring devices before reporting. It scales without a
  table of group elements.
* **Row for the fifth wire.** The bounded circuit takes at most 8777
  logical operations, peak 21 wires, a five-bit message and five qubits
  held through its latency. This specializes the one-way protocol of
  [Li, Han and Zhu](https://arxiv.org/abs/1901.09783). Its bounded sign
  table is practical at these toy orders. The proof prices a reversible
  alternative separately.
* **The full budget matters.** At order 17 the inherited F readout costs
  up to 1184380 operations. Including two range checks, the uniform
  mean operation upper bounds are $1186658/3$ and $1195243/3$.
  [Section 6](THEOREM.md#6-verifier-resources-and-inference-costs)
  separates verifier work, classical latency and a finite test of a
  hard cap. No hardware timing, noise resilience beyond the stated
  error budget, or cryptographic-scale consequence is inferred.

## Locality and time

A five-slot one-way schedule with three ticks of latency and a twelve-tick
horizon forces at least **50.8512 expected qubit-ticks** under finite row
verification at order 17. For a different, ideal binary experiment the
exact minimum is **57.284**, realized by a four/five-wire mixture. The
[calendar](NETWORKS.md#4-a-finite-calendar-with-matching-protocol) splits
endpoint and in-flight volumes and gives a zero-flight gate control.
The continuum calculation assumes a prescribed additive demand and a
dense rate-limited calendar.

For the synthetic shared-bit target, exact graph cut relaxations are
tight on the line and star. On the triangle and square, expected costs
must exceed the fractional optima even with adaptive classical records.
[The connected-branch proof](NETWORKS.md#2-a-network-experiment-with-an-exact-integer-obstruction)
gives matching physical protocols. Euclidean cuts can also miss a relay
detour on the star.

## Provenance

The parent is the pinned [TGB-14 preflight](https://github.com/patrickdugan/hybrid-notebook/tree/8c47bf3ed24dc6fcf8b3bc13d2b8249b6384a958/research/tensor_geometry/tg14_locality_preflight).
Its nested archive contains THEOREM.md, GOAL.md, the verifier and receipt.
It compares against a full target projector and gives an order-17 mean
of 4.711. Its ten tests and receipt are replayed here.

The three original commits were recovered from the originating checkout,
tested and published intact on `research/tgb11-13-recovered-20261213`
before using their results. They share the [TGB-10 parent](https://github.com/patrickdugan/hybrid-notebook/commit/9ced7dc71d288074a52f2726eda3fd613e513e29)
with the preflight. Their directories are included from the exact Git
objects inside the reproduction archive. The branch diff leaves all
earlier directories untouched.

| Recovered work | Distinct operational assumption |
|---|---|
| [TGB-11 · c9c5b74](https://github.com/patrickdugan/hybrid-notebook/tree/c9c5b74c13cdf2fbd4c6f063651e9f809fc4ac90/research/tensor_geometry/tg11_sampler_cut) | The second decoder waits in isolation. Its five fixed wires for 388794 ticks require the specified serial schedule and no classical bypass. |
| [TGB-12 · edcf7f5](https://github.com/patrickdugan/hybrid-notebook/tree/edcf7f520c9aecb26c3eeb348fe0df28ac54ff01/research/tensor_geometry/tg12_arithmetic_cut) | The 68-coordinate coherence witness uses the computational basis. Locally coherent products can be spatially separable. |
| [TGB-13 · 7f40c52](https://github.com/patrickdugan/hybrid-notebook/tree/7f40c52d9a1e7a757e645dd31d0a3a5efdc50786/research/tensor_geometry/tg13_storage_generation) | Its storage and generation prices count changes of basis. Here only cut-crossing resources raise the spatial rank budget. |

The three bounds cannot simply be added to this one. None of the
terminal witnesses forces the original implementation's 120-wire peak.

## CPU reproduction

Use Python 3.12 with NumPy from [requirements.txt](requirements.txt).
Run in `research/tensor_geometry/tg15_terminal_locality` from a checkout.

```sh
python -m pip install -r requirements.txt
python bundle.py --replay
```

The replay verifies the index, deterministic rebuild, current source
bytes, the four inner preflight hashes and the recovered receipts. It
runs the 10 preflight tests, the original 9, 10 and 13 tests, then the
17 new tests and the new exact receipt. It uses a fresh temporary
directory, one CPU math thread and zero QPU seconds. An extracted archive
can instead run `python bundle.py --payload` from its study directory.
No Git checkout or network is needed for the extracted replay after
installing NumPy.

For focused checks run `python -m unittest discover -v` and
`python verify.py`. [bounds.py](bounds.py) isolates the Schmidt masses
by rational intervals and certifies the LP duals. The gate checks cover
all 66 nonidentity public points and 1350 rows at the four listed
orders. Independent matrix checks use NumPy only as diagnostics. The
bound uses integer identities and outward rational enclosures.

To compare the archive against original objects, ensure the recovery
history is locally present. From a single-branch checkout run
`git fetch origin research/tgb11-13-recovered-20261213`, then
`python bundle.py --check-git`. Use `python verify.py --write` and
`python bundle.py --build` only to regenerate outputs. Sorted regular
files, fixed modes, zero timestamps, an internal manifest and a separate
archive hash make the build checkable. CI repeats both the Git comparison
and the clean replay.
