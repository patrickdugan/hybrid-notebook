# Factoring: compression at an oracle boundary

The CPU study simulates public order-finding oracles for `(N,a)=(15,2)`,
`(21,2)`, `(33,2)` and `(35,2)`. It uses an ordinary power-of-two Fourier
register with precision `Q=2^(2 ceil(log2 N))`. The work basis has dimension
`D=2^ceil(log2 N)`. Modular multiplication acts on every valid residue and
fixes the out-of-range encodings, so each controlled work operation is a full
permutation.

The factor postprocessor receives the measured bin, Q, N and a. It computes
continued-fraction convergents, verifies each even period candidate through
modular exponentiation, and verifies every returned factor through a gcd.
It receives no order and searches no list of candidate multiples. The audit
precomputes the accepted bins for probability evaluation; one execution of
the algorithm processes its observed bin only.

Classical outcomes select the conditional decoder. The fixed factor
postprocessor uses the Fourier bin and public parameters; it does not use
the intermediate measurement record. The reported recovery probabilities
describe this protocol. Optimizing recovery from the complete joint record
would define a broader task.

The executable is [period_cpu.py](period_cpu.py), with ten focused tests in
[test_period_cpu.py](test_period_cpu.py). `run_study()` returns a deterministic
JSON receipt. The study records four cases, twelve intermediate boundaries,
48 channel arms and 176 public hash masks. QPU usage is zero seconds.

## 1. An intermediate compression boundary

Split the exponent into `x=u+L v`, with `0<=u<L`, for `L=2,4,8`. Compute
`a^u mod N` in the work register. A channel with composite Kraus matrices
`K_j` acts there, and controlled multiplication by `a^(L v)` follows.
The full control register then undergoes its Fourier transform.

For each Kraus matrix, the simulated amplitudes before the Fourier transform
are

\[
A_j(u+Lv,w)=\frac1{\sqrt Q}
\langle w|U_a^{Lv}K_j|a^u\bmod N\rangle.
\]

The measured distribution sums the squared Fourier amplitudes over work
labels and hidden Kraus indices. An independent explicit basis-path test
checks the vectorized implementation with a complex unitary intervention.
Identity-channel runs match a separately generated direct modular oracle.

The source at the boundary has eigenvalues `count(w)/L`, where `count(w)`
counts occurrences of residue w in the prefix. The receipt saves these
rational probabilities and the resulting entanglement fidelity. This lets
the experiment compare state preservation and the actual factoring score.

### A prefix codec with an explicit synthesis ledger

The public prefix table contains `a^u mod N` for `u<L`. Let its distinct
residues form S and let `k=2^ceil(log2 |S|)`. Add unused basis labels to obtain
a code support of size k. The main Kraus operator projects onto that support.
Every outside basis label has a hidden encoding Kraus operator into the
first code level, within the same actual outcome. The decoder embeds the
code in the full residue basis.

This is a trace-preserving one-outcome codec. It acts as the identity on the
actual prefix source and therefore preserves every subsequent Fourier
statistic. The receipt charges L public table entries and records whether
that table already shows a return to one. At `(N,a,L)=(21,2,8)`, the table
exposes the order through `a^6=1`. At smaller prefixes a repeated residue
can be absent. The encoder's explicit inputs are N, a and L; any order
information revealed by enumeration remains visible in the ledger.

The decoder restores the full residue width before the remaining controlled
arithmetic. The simulation retains `2 ceil(log2 N)` control qubits. Its
bulk peak, excluding arithmetic ancillas, stays at `3 ceil(log2 N)` qubits
for every tested bridge. These measurements certify smaller storage at the
boundary. A reduction in the maximum live qubits would require a new way to
perform the continuation inside the smaller code.

### Coordinate measurements can damage later interference

Coordinate-block channels measure a prefix of the residue bits and retain
the remaining bits coherently. With capacity k, their declared alphabet is
D/k outcomes. The receipt additionally gives the outcomes that have positive
probability for the particular source.

For `N=21,a=2,Q=1024,L=8`, the baseline verified-factor probability is
`0.3308432181936216`. The results are:

| Intermediate channel | Quantum bits retained at boundary | Declared classical bits | Entanglement fidelity at boundary | Verified-factor probability |
|---|---:|---:|---:|---:|
| Public prefix codec | 3 | 0 | 1 | 0.3308432181936216 |
| Coordinate blocks of size 16 | 4 | 1 | 0.78125 | 0.2689674048116998 |
| Coordinate blocks of size 8 | 3 | 2 | 0.46875 | 0.1865146310825058 |
| Full residue measurement | 0 | 5 | 0.1875 | 0.1246388177005840 |

The width before continued modular arithmetic is five residue qubits in
every row. At `N=15,a=2`, all tested coordinate measurements leave the final
Fourier distribution unchanged, including interventions with entanglement
fidelity 1/4. Its dyadic order supplies a useful control for a benign
measurement boundary. For `N=21`, later controlled multiplications can bring
previously different prefix residues together, and the measured record has
already removed their interference.

## 2. Discarding the final work register

After the last controlled modular multiplication, the algorithm applies a
Fourier transform and measurement to the control register alone. Every
trace-preserving work channel leaves its reduced state unchanged:

\[
\operatorname{Tr}_W[(\operatorname{id}\otimes\Lambda_W)(\rho)]
=\operatorname{Tr}_W\rho.
\]

The replay explicitly discards the final residue and prepares the basis
state one. It uses one actual outcome, zero retained work qubits and D hidden
Kraus indices. The complete control distribution is unchanged in all four
cases. Its full-source entanglement fidelity can be small. The discarded
register had already been present during modular exponentiation, so the
peak width in this experiment is unchanged.

## 3. One-bit output hashes

Let `f(x)=a^x mod N`, represented by an n-bit residue word, and choose an
independent uniform n-bit mask s. Define the public hash

\[
h_s(w)=s\cdot w\pmod2.
\]

For a clean computational-output oracle `|x>|h_s(f(x))>`, the control density
matrix has coefficient `1[h_s(f(x))=h_s(f(x'))]/Q`. Uniform linear masks obey

\[
\mathbb E_s\,1[h_s(w)=h_s(w')]
=\frac12+\frac12\,1[w=w'].
\]

Consequently, at every finite Q, including Q that fails to divide the order,

\[
\boxed{\mathbb E_s p_{\rm bit}(y)
=\frac12p_{\rm full}(y)+\frac12\,1[y=0].}
\]

The fixed postprocessor rejects y=0. The mean verified-factor probability
is therefore exactly half the ordinary modular-oracle score. The output has
one qubit. The protocol samples one public mask; exhaustive enumeration of
all masks is used only by the CPU audit. Every mask, including zero, receives
equal weight. The reported average has no selection based on recovered factors.

## 4. Public phase hashes preserve the average Fourier experiment

A clean phase oracle prepares

\[
|\phi_s\rangle=\frac1{\sqrt Q}\sum_x
(-1)^{h_s(f(x))}|x\rangle.
\]

Character orthogonality gives

\[
\mathbb E_s(-1)^{h_s(w)+h_s(w')}=1[w=w'].
\]

Its average control density matrix equals that of the full modular-output
oracle. Thus

\[
\boxed{\mathbb E_s p_{\rm phase}(y)=p_{\rm full}(y).}
\]

This equality covers every fixed postprocessing rule, including the verified
continued-fraction factor recovery used here. The logical oracle output is
a scalar phase. A phase-kickback implementation can use a one-qubit target
in a fixed state; reversible workspace for evaluating the hash is a separate
resource.

| Public instance | Full modular output | Mean one-bit hash | Mean phase hash |
|---|---:|---:|---:|
| N=15, a=2 | 0.5 | 0.25 | 0.5 |
| N=21, a=2 | 0.3308432181936216 | 0.1654216090968108 | 0.3308432181936216 |
| N=33, a=2 | 0 | 0 | 0 |
| N=35, a=2 | 0.3306860958261767 | 0.1653430479130884 | 0.3306860958261767 |

Entries are probabilities of returning verified nontrivial factors in one
run. The base-two instance at N=33 is a retained negative control: its
half-order power is minus one, so the prescribed gcd step fails. The largest
absolute distribution error in the 176-mask audit is below `2.8e-17`.

These hash formulas specify the required clean oracle. A standard
implementation can compute the full residue, evaluate its hash, and uncompute
the residue. That implementation reaches the full arithmetic width. The CPU
study computes an explicit oracle table with Q entries to inspect the final
state; its table size is recorded. Efficient synthesis of a clean hashed
modular-exponentiation oracle with a smaller maximum workspace remains an
additional task. The hash calculation and its connection to prior work are
covered in the main TGB-03 source notes.
