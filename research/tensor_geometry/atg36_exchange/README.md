# ATG-36 | Exchange under rank error and paid quantum communication

20 December 2026 · Hybrid Notebook · [base c8ae519](https://github.com/patrickdugan/hybrid-notebook/tree/c8ae5197ef5802b3af43424bed598f63ab76b24e)

For an exact public calendar, the cost of approximating SWAP can be calculated by a scalar recursion. In a separate algebraic model, a conditional finite inequality excludes exchange even with a fixed positive rank error. These results answer different cost questions. Start with [the dependency ledger](DEPENDENCIES.md) for the links to the arithmetic manuscripts.

| Work | Result | Evidence |
|---|---|---|
| Finite algebraic exchange | An elementary strip bound over any field and a contraction bound attained by partial swaps | [Derivations](EXCHANGE.md) and [exact sweep](receipt.json) |
| Conditional finite geometry | Under Euclidean prices, $m\ge64$ and $\sum u_i p_i+(2/m)\sum w_i/u_i\le1/8$ exclude error rank fraction at most $1/64$ in the equal-register model | [Calculator](exchange.py) and [independent checks](test_exchange.py) |
| Operational SWAP | Tight expected transmission cost with an optional peak cap and pre-shared Bell pairs | [Proof](CHANNELS.md) and [Pauli checks](channels.json) |
| Public scheduling | Exact cost versus diamond error with optional links and public observations. Adaptive advantage of $1/32$ at one test budget | [Calendar code](calendar_cut.py) and [frontiers](calendar.json) |

## What changes in this repository

**CHS-03.** Treating an operator as a four-index tensor exposes a blind spot of the recovered quadratic invariant. [The archived polynomial](https://github.com/patrickdugan/hybrid-notebook/blob/c8ae5197ef5802b3af43424bed598f63ab76b24e/research/compactness_height_synthesis_03/receipt.json) evaluates to 2 on both identity and SWAP. The three binary flattening ranks, with indices ordered as input A, input B, output A, output B, are $(4,1,4)$ and $(4,4,1)$. The middle flattening distinguishes the communication cuts. The receipt evaluates every reversible two-bit table and an independent sweep covers every binary linear operator on the four-dimensional joint vector space. In noisy data a nonzero determinant needs an error margin. The test says nothing about the complete CHS invariant ring.

**AT-09.** Use the [original interval endpoints](https://github.com/patrickdugan/hybrid-notebook/blob/15330ec61dd8266b36007565f831970da68e8049/research/tensor_geometry/arith_tensor_09/EVIDENCE.json). If two true scores lie in intervals $[L_1,U_1]$ and $[L_2,U_2]$, independent changes of magnitude less than $(L_1-U_2)/2$ preserve strict ordering when the numerator is positive. The choice policy keeps its advantage over Alice alone for changes below $20098669/6553600000$ per arm. Choice and report share an interval, so the same test cannot separate them. A paid private controller would need a local-observation implementation of the public scheduling policy.

**CBS-20.** Reprice the two composed orders in the [controller receipts](https://github.com/patrickdugan/hybrid-notebook/blob/abf7e0398fc7955ccff300cf0dbfb496155410bd/research/tensor_geometry/compactness_bound_synthesis_20/GATES.json). Let a Bellman action visit cost one unit and a gzip byte cost $x\ge0$. Positive differences below favor mutual reduction first. The comparison includes context and table, for one build and one transmission at the recorded horizon.

| Controller | Visits saved | Gzip bytes saved | Choice |
|---|---:|---:|---|
| cap3-serial | 1,216 | 816 | Mutual first |
| cap3-full | 1,472 | 876 | Mutual first |
| cap4-strict-full | 60,480 | 6,173 | Mutual first |
| cap4-full | 384 | −498 | Mutual first below $64/83$ |
| phase-two-slot | 2,496 | −998 | Mutual first below $1248/499$ |

At either threshold the two orders tie. This compares only composed orders. It leaves the earlier negative result on amortizing the entire compression route intact. For repeated evaluations sharing the same bytes multiply the visit differences by the number of evaluations that incur them.

## Reuse decisions

| Direction | Decision and condition |
|---|---|
| Tensor send schedules and TGB routing | Use a coherent SWAP cut only on designated live messages. A sampled marginal can be cheaper. A count of cross-device gates needs a separate conversion to transmitted systems. |
| Dyadic observables and cached adjoints | For a fixed operator and chosen output functional, prove annihilation of every discarded direction or charge a norm residual. A low relative rank alone leaves the measured coordinate unconstrained. |
| Compactness and height synthesis | Search for a separating flattening before synthesizing another invariant. A nonzero polynomial witness over a finite field needs a valid reduction map to say anything over characteristic zero. |
| Calendar optimization and CBS | Use the exact hull while offers are public and stored pairs remain perfect. Add state for deadlines or observed degradation. Account for a paid classical path before applying the result to private controllers. |
| TranscendgramReals | For the companion ATG-36 work, a scalar Gram bound supplies a numerical norm certificate. Periodic phase labels and token decisions use independent observable guarantees. |
| Device pilots | This work establishes a resource bound and a simulator. Hardware calibration, quantum execution and a net speed gain remain outside the evidence. |

## Reproduce offline

Run from this directory with Python 3.12. No package installation is needed.

```sh
python bundle.py
python -m unittest -v
python replay.py
python channels.py
python calendar_cut.py
python bundle.py --zip atg36-exchange.zip
```

The three generators print JSON. Tests compare their data structures to the committed receipts, enumerate adversarial cases, and check the conditional inequalities against an independent floating calculation. The manifest covers every research member except itself using LF-normalized bytes. The ZIP command creates a new deterministic uncompressed audit archive and verifies its contents. Use a fresh output name for each run.

[inputs.json](inputs.json) contains the small source projections and the commit and blob IDs. To repeat the source check independently, place the three pinned raw files under names `chsd.json`, `ate.json` and `cbgate.json` in a directory and call `python bundle.py --upstream DIRECTORY`. That check validates each Git blob and reconstructs the projection. The included data suffice for all normal offline tests.

The tests verify finite witnesses and reference algorithms. The proofs in the notes are mathematical arguments awaiting independent review. No Lean compilation or external arithmetic proof replay took place.
