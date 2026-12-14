# Three starting certificates for AT-09

[Replay](README.md) · [Next research questions](CONTINUATION.md) ·
[Exact programs, prices and reference reductions](PREPARATION.json)

The objective is expected all-run reward in $[0,1]$ minus expected
charges. A policy may abort with a failure flag. We take the supremum
over finite terminating policies. All examples use abstract menus.
They imply no reduction in any physical calendar tariff.

## 1. Privately observed instrument with a uniform exit bound

[The checker](private09.py) fixes one active owner, Alice, until a
terminal test. Bob is idle with a one-dimensional register. There
are no public decisions conditioned on Alice's data. A local report
is an outcome that Alice can read. Several hidden Kraus alternatives
contributing to one report must be summed first. The local controller
can use the entire record of reports. Its internal node names in the
graph are not public broadcasts. There is no observer who can infer
a message from how long Alice waited.

In the waiting node every instrument is free and Alice-local. A branch
either returns to waiting or reaches a readout node with only stops.
For each action check the full joint inequality
$$
 \sum_{j\text{ returns}}\sum_\ell K_{j\ell}^*K_{j\ell}\preceq rI,
 \qquad 0\le r<1.
$$
It bounds the total mass of all returning reports by $r$ times the
incoming mass. Sum the inequality on the actual private history tree.
After $N$ steps at most $r^N$ mass can still need a further action.
Immediate terminal decisions remain available at depth $N$. Replacing
any continuing work there by abort forfeits at most this mass. If
$L_N$ is the exact finite optimum, then
$$
 L_N\le V\le \min(1,L_N+r^N).
$$
A verified finite upper table can substitute for $L_N$ on the right.
This argument allows state-dependent report probabilities and
conditional steering of an entangled reference. No equality of the
individual branches' reference states is required. The conclusion
depends on the location of the controller. Two independently acting
observers would need a separate proof that each prescription is legal.

### Bell input, two information structures

Start with a Bell pair on the reference and Alice. The probe is
diagonal in the local computational basis, with separate hidden
Kraus rows for labels 0 and 1. Both labels have prior mass $1/2$.
Click hazards are $1/4$ and $1/2$. A no-click updates the
unnormalized reference diagonal to $(3/8,1/4)$. At a click a
binary report is correct with probability $3/4$. Alice declares a
guess. The external evaluator tests the corresponding reference
projector. Alice never operates on the reference.

After $t$ previous no-clicks the masses clicking at this step are
$x_t=(3/4)^t/8$ and $y_t=(1/2)^t/4$. With the private report the best
contribution is
$$
 [\max(3x_t,y_t)+\max(x_t,3y_t)]/4.
$$
Coarsening the two reports into one click gives $\max(x_t,y_t)$.
Click time remains observable in both cases. Since $x_t/y_t=(3/2)^t/2$,
both private guesses are zero starting at $t=5$. The coarsened choice
becomes zero at $t=2$. Sum the finite prefix and the remaining
geometric tail of $x_t$ to obtain the two suprema. The tail can be
approached by finite policies, and no continuation can do better
than the per-time maximum. Reading the hidden label itself would
instead give supremum one.

| Observation at click | Supremum | Executable depth-25 reward | Certified interval width |
|---|---:|---:|---:|
| Private noisy bit | 6291/8192 | 1728409623975261/2251799813685248 | $(3/4)^{25}$ |
| Click only | 21/32 | 1476896339121501/2251799813685248 | $(3/4)^{25}$ |

In each program the flagged reference reduction is
$\operatorname{diag}((3/4)^{25},(1/2)^{25})/2$. Adding the completed
part recovers $I/2$. A wrong guess earns zero with its work retained.
The analytical suprema provide an independent check on the computed
intervals. They are not inputs to the finite Bellman verification.

## 2. A public suffix certificate with a paid return

[The second checker](paid09.py) starts from the
[AT-08 fair public instrument](../arith_tensor_08/public08.py).
It removes the free terminal reward and adds a paid attempt. At
the root the qubit is $I/2$. The two public results update its
zero population by
$$
 x\longmapsto x/16+(15/16)f,\qquad f\in\{3/4,1/4\}.
$$
Each occurs with probability $1/2$ on every input. Attempting costs
$d=3/16$ before any result. Success pays one with probability $x$.
Otherwise the retry map is exactly $(1-x)I/2$. All four hidden
failure Kraus rows share one continuation. The verifier checks this
map on all four matrix units. Preserving the failure probability
alone is insufficient. The fixture has trivial external reference.
A reset of local memory would not, by itself, reset a steered
reference at a charged boundary.

### Upper certificate

Compute the AT-08 suffix abstraction on the free subproblem using
a synthetic population test. This test bounds attempt success and
is never made available as a free stop in the actual program.
For each key $i$ let $\hat x_i$ be its proxy population, $e_i$ the
certified error and $b_i=\min(1,\hat x_i+e_i)$. The entry is key
zero. Require prices $0\le v_i\le1$ satisfying every free-outcome
expectation inequality and
$$
 v_i\ge b_i+(1-b_i)v_0-d .
$$
This last expression is increasing in success probability. The
failure channel returns exactly the input, so induction on any
finite policy proves the upper bound $v_0$. The policy can retain
its full history even though the proof prices have finite memory.

At window three there are 15 keys. The largest proxy population
is $3/4-1/(4\cdot16^3)$, and the long-key error is $1/16^3$.
The constant price $1-d/\max_i b_i=3073/4097$ works. Separately,
$x\le3/4$ is an exact forward invariant. Substituting that value
for the cap gives the sharper analytical upper $3/4$.

### Executable policy and effective limit

Wait for three consecutive favorable announcements, allowing 108
coin actions per attempt and at most six attempts. Abort if a streak
can no longer fit. A failure starts a new waiting period, preserving
the paid count. The forward executor checks 1,898 shared program
records. The interval width from the suffix certificate is below
0.000416. This value includes every failed attempt's charge.

For a streak of length $n$, the attempt population is at least
$F-m$ where $F=3/4$ and $m=1/(2\cdot16^n)$ because even the
lowest reachable population is $1/4$. Let $s$ be the probability
of no such streak in $h$ fair tosses. The exact recurrence tracks
the current run length until absorption. Independently,
$s\le(1-2^{-n})^{\lfloor h/n\rfloor}$ by disjoint blocks.
Write $v=1-d/F$, $q=1-F+m$. The deficit after allowing $k$
attempts is at most
$$
 q^k+\frac{s+(1-v)m}{1-q}.
$$
At a timeout the loss is at most one. Otherwise replacing the ideal
population by the actual one loses at most $(1-v)m$, and the
remaining deficit is paid on mass at most $q$. Iterating gives the
displayed bound. Increase $n$, then $k$ and $h$ to approach $v$.
The suffix upper also tends to $v$. This proves effective stopping
for this family. General paid outcomes can steer the next entry
state and require the extension in the continuation brief.

## 3. Lean proof boundary

[Lift.lean](Lift.lean) imports the unchanged [AT-08 reset
module](../arith_tensor_08/Reset.lean). The six new theorems are

* **jointComplete** lifts a local completeness equation across an
  arbitrary finite spectator by the Kronecker identity.
* **sliceAction** computes every spectator block after a local
  Kraus action, including the off-diagonal blocks.
* **preserve** uses trace cyclicity to prove exact marginal
  preservation for the entire ensemble.
* **liftedReset** obtains the joint effect bound from local
  completeness and the earlier complete reset theorem.
* **mixPreserve** proves preservation of the marginal for the
  mixture with a unit-trace reset state.
* **repeatedReset** inducts the common marginal and the factor
  $(1-t)^n$ together for repeated uses of the same reset mixture.

The physical interpretation uses nonnegative mixture weights and a
positive reset density. Some algebraic lemmas require fewer assumptions.
All six new and five imported declarations were built from source.
[The transcript](AXIOMS.txt) lists propext, Classical.choice and
Quot.sound. The Choi-to-Kraus construction, trace-distance duality,
recognition of a legal private control interface, survival induction,
paid suffix comparison and exact executable arithmetic remain outside
this kernel proof.
