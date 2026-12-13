# ARITH-TENSOR-04 preparation report

The new stopping bound controls the scalar score alpha*f-cost. For a
positive per-action lower tariff delta it uses B=alpha/delta and the
sharp residual-count probability envelope p_B. The pre-action condition
improves the score gap to (alpha-delta) p_(B-1)(K) for alpha>delta,
and zero otherwise. This is
stronger than the earlier block Markov estimate. With alpha=1 and a
score tolerance 1/1000:

| Minimum tariff | Block-Markov cutoff | New cutoff |
|---:|---:|---:|
| 1/2 | 40 | 10 |
| 1/4 | 80 | 27 |
| 1/10 | 200 | 74 |
| 1/100 | 2000 | 786 |

The count envelope is sharp under its conditional moment constraints;
we have not established optimality of the score-gap bound itself.
A tariff on transmissions does not bound unpriced classical rounds.
A scalar objective permits pruning to free flagged abort; a hard
fidelity-constrained problem need not permit that pruning.

The reference-weighted passive certificate gives a strict energy
converse at source weights (3/4,1/4), binary costs (0,1), and required
fidelity 17/20. The exact lower witness is 193/6000, over twice the
free-known-target optimum (at most 2/125), though below the exact
fixed-reference forward optimum. The general proof uses a positive
reference operator, and the preflight only verifies diagonal scalar
arithmetic. An exact unlimited-menu example gives score 19/50 for a
rank-three nonflat reference with two reusable port types, checking
only three count vectors. Measuring the input Schmidt label and
classically reconstructing it attains that value.

Nine CPU tests and deterministic local replay passed. Python is stdlib
only. No GPU, QPU, Colab or training runs; Lean/Lake were unavailable.
All quantum operator/network statements are analytical proofs pending
independent audit. The preparation does not solve the original free
classical-round stopping problem, give a tight general energy witness,
or establish a physical gravitational energy operator. The next
campaign is specified in README.md.
