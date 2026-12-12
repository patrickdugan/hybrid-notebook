# TGB-04: a peak-qubit contract for reversible arithmetic

Checked December 11, 2026. This note supports the CPU experiment and its
resource accounting. It distinguishes measured circuit resources, exact
schedule optima within a specified model, and estimates quoted from papers.

## 1. Charge transitions, including temporary arithmetic

Let C be the input registers and other persistent qubits. A configuration S
contains the intermediate registers currently available. Register v occupies
w_v qubits. Computing or uncomputing v needs its parent registers and an
arithmetic implementation with a_v additional scratch qubits. All scratch is
returned to zero by that implementation.

For an out-of-place reversible toggle of v, the transition peak is

\[
Q(S,v)=C+\sum_{u\in S\cup\{v\}}w_u+a_v.
\]

The union charges the result while it is being created and throughout its
erasure. Every branch bit required by an arithmetic circuit belongs in its
register or scratch charge. A classical constant may control gate selection;
a quantum register containing that constant still contributes to Q when the
chosen circuit allocates one.

For schedule pi, record

\[
Q_{\rm peak}(\pi)=\max_{(S,v)\in\pi}Q(S,v),\qquad
G(\pi)=\sum_{(S,v)\in\pi}g_v,
\]

where g_v counts the actual forward or inverse circuit gates. A scheduler can
search the reachable configuration graph with the minimax recurrence

\[
d(S')=\min_{S\to S'}\max(d(S),Q(S,v)).
\]

This gives an exact optimum for the declared dependency graph and arithmetic
implementations. Algebraic rewrites or in-place arithmetic can change that
graph. A claim of global circuit optimality would require a larger search
model.

## 2. Apply the phase while the required register is present

For a clean phase oracle, a computation can reach any configuration holding
the phase predicate, apply the phase, then reverse the exact schedule. All
intermediates may remain present at that turning point. The resulting map is

\[
|x\rangle|0\rangle\longmapsto
(-1)^{h(x)}|x\rangle|0\rangle.
\]

A point-output oracle can also copy its canonical output at a turning point
and reverse its computation. The copy's qubits remain live during cleanup.
Those qubits must appear in the return schedule's peak. The copy is a coherent
computational-basis operation, so its result can be entangled with x.

Write P for the common point-generation peak, R_f for complete point readout
and cleanup, and R_h for phase readout and cleanup. A valid comparison is

\[
Q_f=\max(P,R_f),\qquad Q_h=\max(P,R_h).
\]

A readout improvement changes the complete peak only when these maxima
change. The experiment should record the operation at which each maximum
occurs, together with the live-register list. Repeating a readout count as a
whole-oracle count would lose the cost of building the point.

### Exact peak with retained output and asymmetric cleanup

Let d(S) be the minimum prefix transition peak needed to reach S, including
the persistent inputs C. Let O be the output width allocated during readout
and retained until the oracle finishes. Let R(S) be the complete readout peak,
including its outputs and scratch, at S. Then

\[
Q^*=\min_{S\text{ allows readout}}\max(d(S)+O,R(S)).
\]

This equality holds when each arithmetic transition is cleanly reversible
and the output's only effect on subsequent toggles is its additional O live
qubits. For a lower bound, any cleanup route from S to the empty configuration
has base peak at least d(S), because reversing it is a legal prefix. Its
retained-output peak is at least d(S)+O. For the upper bound, choose a prefix
attaining d(S), apply the readout, and reverse that prefix. This also proves
that allowing a different cleanup route cannot improve minimum peak under
this contract.

Gate optimization at that peak needs an additional step. Let D_B(S) be the
minimum gate sum of a prefix reaching S under peak bound B. The forward
computation can use Q qubits; cleanup has only Q-O available for the same
arithmetic. If inverse toggles have the same gate cost, the minimum gate sum
at capacity Q is

\[
\min_{S:R(S)\le Q}
\left[D_Q(S)+D_{Q-O}(S)+G_{\rm readout}\right].
\]

Reachability in both searches is required. Their routes can differ. On a
seven-node unit-cost path with one retained output bit, minimum peak is four
slots. The best complete route uses 24 toggles; a symmetric forward/reverse
route needs 26. The production scheduler is checked independently against a
single layered state graph whose readout edge changes the persistent output
allocation. Bellman-Ford on that graph verifies the optimum at every tested
capacity, including the entire finite peak/gate frontier.

The full-output baseline requires a canonical point encoding. The scalar
evaluation path can produce different projective representatives of the same
point. Keeping that representation as the measured output can distinguish
inputs that belong in the same hidden-subgroup coset. A phase predicate must
also be invariant under projective rescaling.

## 3. Independent path-pebbling control

`path_pebble_audit.py` exhaustively solves a simpler register model, separate
from the arithmetic scheduler. Node 0 is a permanent available source. Node i
can be placed or removed only when i-1 is present. Every movable node has one
register slot in the unweighted case.

For a path of L positive nodes, the standard reversible pebble result gives
the minimum slots needed to reach any configuration containing L:

\[
r_{\rm apex}(L)=\lceil\log_2(L+1)\rceil.
\]

The largest reachable distance using r slots is 2^r-1. Requiring the final
configuration to contain only L gives the stricter memory wall

\[
r_{\rm clean}(L)=1+\lceil\log_2 L\rceil.
\]

These are statements about this path game. Li, Tromp and Vitanyi explicitly
scope their optimality result to the pebble model. Their paper also discusses
reversible simulations outside that model.

Primary source: [Li, Tromp and Vitanyi, quant-ph/9703009v3](https://arxiv.org/abs/quant-ph/9703009v3),
[full paper](https://arxiv.org/pdf/quant-ph/9703009).

The independent audit verifies both formulas by exploring every configuration
for L=1 through 13, reconstructs attaining schedules, and checks that each
apex schedule followed by its reverse returns to the empty configuration.
For example, L=3 needs two slots to reach node 3, while a clean endpoint needs
three. This is a useful control for a scheduler that treats the phase turn
as a clean-output requirement.

The weighted version charges different register widths and temporary
arithmetic on each transition. The unit control with seven path nodes,
nine-qubit registers, five scratch qubits and eight persistent input qubits
has apex peak 40 and clean-endpoint peak 49. The witness move count is
reported without a shortest-schedule claim.

For L=2^j steps, the usual recursive clean-checkpoint construction performs
3^j transition calls using j+1 movable point registers. If L=O(n), a point
register has O(n) bits, and each clean transition takes polynomial gates and
O(n) scratch, this gives O(n log n) live qubits with polynomial gate count.
It provides a constructive baseline for a sequential arithmetic program.
In-place point updates, a different arithmetic representation, or a different
dependency graph can improve its width.

## 4. Projective Legendre readout and the identity point

Let p be an odd prime with p congruent to 3 modulo 4. On a prime-order odd
subgroup, every finite nonidentity point has nonzero y. The quadratic character
chi satisfies chi(-1)=-1 and chi(z^-1)=chi(z) for nonzero z.

For homogeneous coordinates y=Y/Z,

\[
\chi(y)=\chi(YZ)=\chi(Y)\chi(Z).
\]

For Jacobian coordinates y=Y/Z^3, the same equation holds. Rescaling the
homogeneous coordinates multiplies YZ by a square; rescaling Jacobian
coordinates multiplies it by a fourth power. The product predicate therefore
depends on the represented point. Negating the point changes the sign.

Extend the phase to the identity by setting chi_+(0)=+1. Computing the
product YZ and applying chi_+ handles Z=0 directly. Splitting the readout
requires care:

\[
\chi_+(Y)\chi_+(Z)=\chi(Y)\quad\text{when }Z=0.
\]

The Y coordinate of a projective representative of the identity can change
under rescaling. A split circuit must therefore disable the Y-dependent
phase when Z=0, or establish a canonical-identity invariant in its preceding
arithmetic. A coherent zero test and its controls belong in the cost ledger.
This predicate also needs a separate contract when p is congruent to 1
modulo 4, or the computation includes nonidentity points of order two.

For the prime-order Fourier sampler over Z_q squared, assigning phase +1 to
the identity and opposite phases to inverse pairs gives mean phase 1/q.
The zero Fourier outcome has probability 1/q^2, and the remaining outcomes
give the correct ratio. Thus the ideal recovery probability is 1-1/q^2.
This statement concerns the declared q-dimensional sampler. A finite binary
Fourier register and a different postprocessor need their own replay.

## 5. Primary resource references and a corrected concrete estimate

Chevignard, Fouque and Schrottenloher's revised ePrint abstract explicitly
corrects a swap of the P-224 and P-256 figures. Its P-256 estimate is 1,193
logical qubits, 22 runs, and 2^38.98 Toffoli gates per run. The publisher page
still displays 1,098 and 2^38.10. This corrects the publisher-pinned comparison
in TGB-03.

Their full paper combines small-residue projective arithmetic, reconstruction,
Legendre readout and measurement-assisted pebbling. Its asymptotic space is
3.12n+o(n). Algorithm 1 supplies a useful clean projective-addition baseline:
34 multiply-adds and 8n+t scratch qubits, where t is the chosen multiply-add
circuit's scratch, beyond the input and output registers. Their hash uses the
affine x-coordinate and a randomized point shift, with stated heuristics.

- [Author's corrected ePrint record, last revised June 4, 2026](https://eprint.iacr.org/2026/280)
- [Full author paper via a public mirror](https://opencryptology.org/2026/280.pdf)
- [Publisher record](https://link.springer.com/chapter/10.1007/978-3-032-25291-3_13)
- [Author's publication page](https://andreschrottenloher.github.io/pages/publications.html)
- [Author-linked implementation](https://gitlab.inria.fr/capsule/qarton-projects/compressed-ec-dlog)

The implementation page returned an Anubis access-denied response during this
audit. Its source was not downloaded or independently replayed.

### Native implementation of the eight-register schedule

`rcb_reversible.py` implements the paper's arithmetic schedule using the
TGB-04 native kernels. A temporary holds the result of modular addition;
swapping it with the target and computing the inverse difference clears the
old target. This supplies a clean in-place update from the available XOR
oracles. Multiply-add first computes its product, updates the accumulator,
then clears the product.

For n at least three, the current native multiplication oracle uses 5n+3
scratch bits, and the composed in-place adder uses 3n+6. The multiply-add's
additional product register gives

\[
t=n+\max(5n+3,3n+6)=6n+3.
\]

Eight named point-addition temporaries therefore require at most 14n+3
scratch bits in this implementation. For a nonidentity public point, the
selected Z coordinate equals the scalar control with n-1 clean high bits.
Borrowing that existing input wire makes the selected point occupy 3n-1
additional qubits and gives a controlled-step scratch bound 17n+2. The two
point registers and scalar control give a local total of 23n+3. Z is read-only
at the field-update level, and every native macro restores its source wires.
These bounds count the native arithmetic scratch and its
cleanup. Field multiplication uses a polynomial schoolbook construction.

Fresh intermediate assignments use clean XOR oracles. The implementation
records every update, appends the required reversal of non-output updates,
and reverses the complete schedule for an inverse point step. An inverse
call erases the computed target while its source and scalar control remain
available. The point macro therefore has an explicit direction; calling the
forward map twice would have a different contract.

Native replay checks all point pairs on the three declared curves under
three pairs of nonzero gauges, giving 1,737 addition cases. Another 246
controlled cases include both scalar-bit values. A further identity-public-
point control uses an independently zeroed Z register. Every inverse returns the
target and all scratch to zero, preserves its inputs, and uses the same
native gate counts as the forward call. For the two three-bit fields, the
controlled step's measured extra width is 53 qubits; for the four-bit field
it is 70. The complete oracle scheduler must still include its checkpoint
registers, readout and retained outputs.

### Task-dependent final coordinates

The phase readout uses only Y and Z. The point-addition schedule's output
updates never feed its temporary registers or each other, so its marked X3
updates can be omitted at the final scalar step. All earlier checkpoints
retain complete projective triples. The final step then has a two-register
target, with the same 17n+2 scratch charge, and its explicit inverse clears
both coordinates from the still-present preceding point and scalar bit.

`coordinates=("Y", "Z")` selects this circuit. Native tests compare its
coordinates with the complete point output on every tested input. They also
check its phase against the independent affine predicate, preserve the scalar
wire, and return the partial target and all scratch to zero. Its local width
is 22n+3, including the source point, target coordinates and scalar control.
Only the chosen readout justifies this coordinate omission.

The scheduler therefore permits a separate weight for each checkpoint. An
independent path control with eight scalar steps and three-bit field registers
changes its minimum from 97 to 94 qubits when the final weight changes from
nine to six; its readout needs at most 24 extra qubits. With ten scalar steps
and four-bit field registers, changing the final weight from twelve to eight
leaves the minimum at 128, with at most 40 readout qubits. Earlier arithmetic
sets that second peak. These are exact finite schedule controls under the
recorded macro charges. The complete native-oracle replay provides the
corresponding implementation checks.

A further comparison target is Jo and Lee's September 2026 preprint. It claims
5n/2+o(n) logical qubits and near-quadratic total Toffoli complexity, using an
exact 3n/2+o(n)-qubit modular inverter, measurement-based cleanup and Hua's
identity. These are the authors' asymptotic claims. A concrete 256-bit width
is not inferred by dropping the lower-order term.

- [Jo and Lee, ePrint 2026/2014](https://eprint.iacr.org/2026/2014)

## 6. Claims supported by this experiment

A complete gate trace with verified cleanup supports a peak-qubit upper bound
for the compiled circuit. An exhaustive schedule search supports optimality
within its exact move and macro model. Comparing two fully charged schedules
supports a concrete peak reduction between those implementations.

Scaling to large n requires a polynomial construction and an explicit resource
formula. Native gate decompositions and their ancillas belong in that formula.
The final quantum Fourier stage, state preparation, and any measurement-based
phase corrections need separate terms if they lie outside the compiled oracle.
The recorded acceptance probability belongs to the same sampler and decoder
used to evaluate that resource count.
