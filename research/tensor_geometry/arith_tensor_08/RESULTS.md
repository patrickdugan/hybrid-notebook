# ARITH-TENSOR-08 · Effective stopping on cyclic menus

[Mathematical proofs and counterexamples](METHODS.md) ·
[Lean ledger](PROOFS.md) · [Exact certificates](EVIDENCE.json) ·
[Verifier](verify08.py) · [Execution hashes](EXECUTION.sha256)

The study starts at `2f4c27bc876ddf3477ea41a6d359e18655d8b300`
over AT-07 `17011dac74b2a5a860f4fd7fb41e6feedd38c5b3`.
The eight prepared files including [README.md](README.md) and
[REPORT.md](REPORT.md) retain their original bytes. This report
describes the completed execution.

## Results

The compiler supplies a finite program and a bound on the saving
or score improvement available to any finite policy in the declared
menu. All twelve example brackets have width below 0.001. Six are
exact. Proofs use operator and graph hypotheses specific to each
class. The general termination obstruction remains.

| Receipt key | Method | Depth searched or implemented | Certified width |
|---|---|---:|---:|
| rotation | AT-07 disk at the mixed input | 0 | 0 at 1/2 |
| mixed | AT-07 disk, send and turn, return allowed | 2 | 0 at 7/8 |
| hybrid | Phase plus a commuting nonunital reset | 1 | 0 at 3/4 |
| alternating | Diagonal Choi and support, complete horizon | 21 | 1/1024 |
| entangled | Joint reset, paid readout, retry and rejection | 27 | 101/262144 |
| short | Same menu, independent matrix plane | 4 | 1/8192 |
| retry | AT-07 retry, complete horizon | 103 | $(7/8)^{52}$ |
| retry_planes | Same menu, independent matrix plane | 21 | 3/8192 |
| lobes | Two qubit vertices, union of convex pieces | 1 | 0 at 3/4 |
| qutrit | Eight-coordinate purity bound | 1 | 0 at 1/2 |
| public | Distinct visible coin channels, suffix MDP | 92 | < 0.000678095 |
| constrained | Minimum charge, fidelity 3/4 and two ceilings | 1 | 0 at 13/48 |

The public certificate stores the exact rational gap under
`programs.public.gap`. Its upper price is $12291/16384$. There
are 15 abstract states, suffix error $1/4096$ and a 727-record
finite program. Coarsening the visible coin fixes the initial density
and changes the value to 1/2. Arbitrarily observed instruments are
outside the solver's contract.

The entangled example has a Bell input, a free damped preparation
with reset mass 15/16 and a charged three-outcome instrument.
Success, retry and rejection have separate public continuations.
The 27-step calculation checks 511 reachable state-depth entries.
Its achieved score is $1/8-1/(2\cdot16^{26})$. The four-step policy
uses three cooling steps, pays 7/8 once and scores 1023/8192.
The rejected reference mass is 1/8192, and both reductions together
give $I/2$. The matrix upper 1/8 holds at every depth.

The original 1,119-action arithmetic example reproduces exactly.
Using the stronger AT-04 bound at that same horizon reduces its
certified error from $15081660710843/18014398509481984$ to
$52701045358385/72057594037927936$. No exhaustive search at this
horizon is claimed. For the mixed-direction example the new
conservative horizon at tolerance 0.001 is 2,493,145,913. The
two-action solution uses the independent disk proof. On the retry
example the parent used depth 116. At the same requested tolerance
the sharper paid cutoff gives depth 103. The independent plane
alone already bounds all retries by 3/4.

The constrained example mixes three priced forward sends and
flagged abort with equal weights. The two expected resources
are both 1/4. The strict plan is the safe transfer with slack
1/4 on all three requirements. Its uniform support horizon is 503.
The exact cost follows directly from the feasible mixture and
the independently checked Lagrange plane with multipliers
$(1/2,1/4,1/6)$. Endpoint tests turn off the strict stopping rule.

## Audit findings

* The pair and all-row bad graphs have the same eventual cutoff
  existence. A binary merging argument converts a pair window to
  a reset window with at most a logarithmic factor in alphabet size.
  The Python checker rejects out-of-alphabet cycle roots accepted
  by the prepared standalone validator. On 120 seeded graphs
  including 79 larger alphabets it agrees with the generator on
  204 windows and 36 lassos. Independent exact products confirmed
  every positive length and its minimality.
* A six-label stochastic example has classical coefficient 2/3,
  yet a rational joint measurement separates two outputs by 4/5
  on a fixed reference fiber. The quantum checker requires a
  complete-channel reset proof. Its residual may be singular.
* A product-dominated simulator gives a nonflat private-history
  cap of $\max_i p_i q_i$ for aligned diagonal weights. The
  qutrit cap 16/81 is attainable and exceeds the flat 1/9.
  All hidden rows, actual reference mass and eight tape budgets
  are checked. The old-seed postselection counterexample persists.
* The sealed automaton audit checks 364 words on each side of
  the amplification promise, including malformed-looking delimiter
  patterns and unfinished trials. It does not assume access to
  hidden records. The [source and proof](METHODS.md) distinguish
  strict cutpoints, promised gaps and per-instance menus.

The [AT-07 physical calendar](../arith_tensor_07/REPORT.md) retains
its conditional widths at most 0.000996608642 and 0.000988440630.
This abstract study claims no change to the tariffs or the
analytical scheduling obligations.

## Replay

Preserve the adjacent AT-04 through AT-08 folders with LF bytes.
Use Python 3.12 with assertions enabled, and Node.js 18 or newer
with support for the single-thread flags. There are no Python
package dependencies. From the AT-08 folder run

```sh
python -B -S verify08.py
python -B -S run08.py --parent --pack ../arith_tensor_08_complete.zip
```

The first command verifies the twelve stored lower and upper
certificates without running the optimization. For a separate trusted
problem and untrusted candidate, extract the problem and certificate
fields of one example into distinct JSON files, or supply your own
data matching the same schema. Pin the intended menu separately.
A bundled example alone cannot authenticate a user's task.

```sh
python -B -S verify08.py --kind menu problem.json certificate.json
python -B -S verify08.py --kind constrained --contract contract.json problem.json certificate.json
```

The other kinds are `regions` and `public`. A failed obligation
rejects the proposal. It does not prove infeasibility. The command
expects bounded data with integers, rational strings and pairs
of rational scalars for complex entries. It rejects duplicate keys
and floating literals. Use [examples08.py](examples08.py) and
[compiler08.py](compiler08.py) to generate proposals. For a menu the
compiler returns a status, a finite program, the checked interval,
and a certificate with any prices needed to justify the upper bound.
A fixed search budget can yield UNKNOWN with a valid wider interval.

The second replay includes 98 parent tests, the 20 preparation
tests, 36 new tests, the stored Lean transcript, deterministic
receipts and a self-contained ZIP with detached SHA-256. Existing
archive and checksum files are compared byte for byte. Use
`--git` with history through AT-06. Omit it on extraction.
For a fresh kernel build set LEAN to Lean 4.35.0 and LEAN_PATH
to the compiled mathlib and dependency directories listed in
[PROOFS.md](PROOFS.md), then run

```sh
python -B -S run08.py --git --parent --lean
```

Maintainers can regenerate the axiom transcript with
`python -B -S kernel08.py --write` and then regenerate the
receipt and execution hashes with `python -B -S run08.py --refresh`.
The archive excludes itself, object files, external toolchains and
temporary data. The work is CPU only with serial proof compilation.
No accelerator, hardware experiment or hosted compute is required.
