# Shor observables across a compressed hybrid boundary

## Contract and prior work

TGB-03 applies the compression contract from
[TGB-02](https://github.com/patrickdugan/hybrid-notebook/tree/f47641c28bd9d7b591f8bb12f8bd7cc34c48f904/research/tensor_geometry/tg02_finite_transcript)
to specified cuts in order finding and elliptic-curve discrete logarithms.
The resource ledger distinguishes quantum systems held at the cut from
peak live qubits during the complete reversible computation. It also charges
classical outcomes, repeated samples and the construction of each oracle.

For an elliptic-curve subgroup of prime order q, write `Q=dP`, with
`1<=d<q`. Identifying the point `xP` with the label `x in Z_q` is a
mathematical coordinate convention. A CPU can build this table on toy
groups. An implementation must account for the cost of the table or an
efficient circuit replacing it. The logical subgroup dimension is q;
affine or projective point encodings have their own physical width.

The formulas below use exact Fourier transforms over `Z_q`. A binary quantum
circuit must charge the implementation of those transforms or the finite
power-of-two approximation used by its registered algorithm. The statements
about the standard ratio decoder require prime q and nonzero d. They concern
the specified circuit and decoder, with their classical data recorded.

Compression of period-finding output through hashing has prior literature.
May and Schlieper,
[Quantum Period Finding is Compression Robust](https://arxiv.org/abs/1905.10074),
study one-bit hashed outputs in an oracle model. Their displayed computational
output construction doubles the expected sample cost. Section 7 below also
records the elementary phase-kickback realization of the same collision
kernel, under a clean reversible XOR oracle. Publication priority for that
identity is outside this study.

All simulations and exact checks in this study use CPUs. QPU seconds: zero.

## 1. A terminal work register can be discarded

Let `rho_CW` be a joint state of controls C and work W. Every trace-preserving
channel `Lambda` acting only on W satisfies

\[
\operatorname{Tr}_{W'}[(\operatorname{id}_C\otimes\Lambda)(\rho_{CW})]
=\operatorname{Tr}_W\rho_{CW}.
\tag{1}
\]

For a Kraus representation `Lambda(X)=sum_j K_j X K_j^dagger`, this follows
from `sum_j K_j^dagger K_j=I` and the defining property of partial trace.
Equivalently, every control observable `M_C` has the same expectation before
and after the channel.

Thus a local compression channel applied after the last controlled group
operation leaves the complete Fourier measurement distribution on the
controls unchanged. Discarding W attains zero retained work qubits at that
cut. The circuit still paid for W when it performed the earlier arithmetic.
Conditioning on a recorded work measurement outcome changes the conditional
control state; equation (1) concerns the outcome-averaged state.

This supplies a useful implementation check: applying a trace-preserving
work-only channel at a terminal cut must preserve the control distribution
to numerical tolerance. A fidelity loss for the joint state is compatible
with unchanged terminal control statistics.

## 2. Source preservation at an arithmetic cut

After coherently computing `aP` from a uniform q-dimensional register, the
state is

\[
|\Phi_q\rangle=
\frac1{\sqrt q}\sum_{a=0}^{q-1}|a\rangle_A|aP\rangle_W.
\tag{2}
\]

Its reduced work state is uniform on the subgroup, so its Schmidt rank is q.
For a one-way codec carrying a quantum system of dimension k and at most Z
actual classical outcomes, TGB-02 gives

\[
F_e\le\min\left(1,\frac{k}{q},\frac{Zk^2}{q^2}\right).
\tag{3}
\]

All hidden Kraus indices remain inside their actual transmitted outcome.
With `k=2^b`, a target squared entanglement fidelity `1-epsilon` implies

\[
b\ge\left\lceil\log_2\left\lceil(1-\varepsilon)q\right\rceil\right\rceil.
\tag{4}
\]

This is a bound on preserving the joint state at this cut. The subsequent
algorithm measures a particular observable, and its success can survive
substantial loss of joint-state fidelity. Sections 3 and 4 calculate that
observable explicitly.

### Finite-window integer order finding

For a base g modulo N with order r and an exponent register of dimension M,

\[
|\Psi\rangle=\frac1{\sqrt M}\sum_{x=0}^{M-1}|x\rangle|g^x\bmod N\rangle.
\]

The nonzero Schmidt probabilities are `c_j/M`, where `c_j` counts exponents
congruent to j modulo r. Write `M=ur+v`, with `0<=v<r`; v probabilities are
`(u+1)/M` and the remaining positive probabilities are `u/M`.

Any output of Schmidt number at most k has overlap with this pure source at
most the sum of its k largest Schmidt probabilities. The claim follows by
the best rank-k approximation of the source coefficient matrix for a pure
output, then by convexity for mixed outputs. Every composite codec Kraus
operator has rank at most k, so this bound applies to the codec output:

\[
F_e\le\frac{k u+\min(k,v)}M,
\qquad k\le\min(M,r).
\tag{5}
\]

When r divides M this reduces to `k/r`. It is also bounded by
`k ceil(M/r)/M`. The order and its spectral basis are mathematical parameters
in this expression; constructing a codec from an already known order would
charge that knowledge separately.

## 3. The exact mid-oracle Fourier observable

Place a work channel between the two additions of the discrete-log oracle.
After (2), prepare a uniform register B, apply a work channel with composite
Kraus matrices `K_alpha`, and then coherently add `bQ=bdP` to W.

Use `omega=exp(2 pi i/q)` and the Fourier convention

\[
F_-|a\rangle=\frac1{\sqrt q}\sum_s\omega^{-sa}|s\rangle.
\]

Define group-character states and the channel matrices in that basis by

\[
|\chi_\nu\rangle=\frac1{\sqrt q}\sum_u\omega^{\nu u}|uP\rangle,
\qquad
\widehat K_\alpha(\nu,\mu)
=\langle\chi_\nu|K_\alpha|\chi_\mu\rangle.
\]

For a single Kraus matrix, the amplitude after the two control transforms is

\[
A_\alpha(s,t,w)
=\frac1{q^2}\sum_{a,b}\omega^{-sa-tb}
K_\alpha(w-db,a).
\]

Changing variables `u=w-db` and using the inverse of d modulo q gives

\[
A_\alpha(s,t,w)
=\frac1q\omega^{-td^{-1}w}
\widehat K_\alpha(-td^{-1},-s).
\]

Summing over the unmeasured work label and hidden Kraus indices yields

\[
\boxed{
\Pr(s,t)=\frac1q\sum_\alpha
\left|\widehat K_\alpha(-td^{-1},-s)\right|^2.}
\tag{6}
\]

The ideal relation is `t=ds`. Its retained probability is

\[
\boxed{
S(\Lambda)=\Pr(t=ds)
=\frac1q\sum_{\nu,\alpha}
\left|\widehat K_\alpha(\nu,\nu)\right|^2.}
\tag{7}
\]

This is average survival probability of the q orthogonal character states.
The registered ratio decoder discards `s=0` and outputs `t s^(-1) mod q`.
Its success probability is

\[
P_{\rm ratio}
=S(\Lambda)-\frac1q\sum_\alpha
|\widehat K_\alpha(0,0)|^2.
\tag{8}
\]

The source entanglement fidelity is

\[
F_e=\frac1{q^2}\sum_\alpha
\left|\sum_\nu\widehat K_\alpha(\nu,\nu)\right|^2
\le S(\Lambda),
\tag{9}
\]

where Cauchy-Schwarz gives the inequality for every Kraus matrix.

A fixed nonzero point translation gives a direct example. Let
`T_c|xP>=|(x+c)P>`, with `c!=0`. Its trace vanishes, so the work unitary
channel has `F_e=0` against the original purification. Every character state
is its eigenvector, giving `S=1` and `P_ratio=1-1/q`. The added public point
offset leaves the Fourier relation intact.

For a channel with Kraus matrices diagonal in the point-label basis,
`Khat_alpha(nu,nu)=Tr(K_alpha)/q` for every nu. Hence

\[
S=F_e,\qquad
P_{\rm ratio}=\left(1-\frac1q\right)F_e.
\tag{10}
\]

The Schur reduction in TGB-02 permits arbitrary hidden mixed branches within
that point-basis Schur class. General channels can give strict inequality
in (9), because the selected algorithmic observable uses fewer constraints
than preservation of the entire source purification.

## 4. The charged relation frontier

For arbitrary encoders and decoders through dimension k and Z classical
outcomes,

\[
\boxed{S^*(q,k,Z)=\min\left(1,\frac{Zk}{q}\right).}
\tag{11}
\]

To prove the upper bound, let

\[
\sigma_{zi}=\mathcal E_z(|\chi_i\rangle\langle\chi_i|),
\qquad
B_{zi}=\mathcal D_z^*(|\chi_i\rangle\langle\chi_i|).
\]

Trace-nonincreasing encoding gives `0<=sigma_zi<=I_k`. A trace-preserving
decoder gives `B_zi>=0` and `sum_i B_zi=I_k`. Therefore

\[
qS=\sum_{z,i}\operatorname{Tr}(B_{zi}\sigma_{zi})
\le\sum_{z,i}\operatorname{Tr}B_{zi}=Zk.
\]

The bound is attainable by preserving a subset of `min(q,Zk)` character
labels. Partition that subset into Z blocks of size at most k, extract each
block into the quantum message and decode it back to the corresponding
character subspace. Route every remaining character basis vector through a
hidden Kraus operator into an already represented label. Exactly the chosen
subset survives. If `Zk>=q`, partition all labels.

Restricting the sum to the `q-1` nonzero character labels proves the parallel
frontier for the registered ratio decoder:

\[
\boxed{P^*_{\rm ratio}(q,k,Z)=\frac{\min(q-1,Zk)}q.}
\tag{12}
\]

These frontiers allow arbitrary character-basis transformations. Their gate
and workspace cost must accompany any application. They describe the
registered relation test and ratio decoder; other postprocessing can use
different information from the circuit and its transcript.

### A direct control for the distinction

At `q=7,k=3`, character blocks of sizes `3,3,1` use three outcomes and give

\[
S=1,\qquad P_{\rm ratio}=6/7,\qquad F_e=19/49.
\]

Character-basis dephasing is the case `k=1,Z=q`. It has `S=1` and
`F_e=1/q`, while carrying the character label entirely in the classical
record. Its encoder measures the group-character basis; its decoder prepares
the selected character state in the arithmetic work register.

If a known nonzero character state `|chi_nu>` is supplied freely, constant
preparation of it gives an even simpler task-specific control. The second
addition contributes phase `omega^(-nu d b)`, so its Fourier result is
`t=-nu d`. A decoder using known nu recovers d without the first Fourier
register. The standard ratio decoder in (8) remains a different registered
procedure. This observation makes character-state preparation a necessary
entry in the resource ledger. On physical elliptic-curve points the required
basis conversion is a computation, and a toy enumeration supplies no scalable
implementation claim.

## 5. A hashed oracle gives a different cut

Let `h:Z_q -> Y` be any deterministic function of the subgroup point, with
fibers `C_j={u:h(u)=j}` and counts `c_j=|C_j|`. Suppose the oracle directly
prepares

\[
|\Psi_h\rangle=
\frac1q\sum_{a,b}|a,b\rangle|h(a+db)\rangle.
\tag{13}
\]

The amplitude after the control Fourier transforms is

\[
A_h(s,t,j)
=\frac{\mathbf1_{t=ds}}q
\sum_{u\in C_j}\omega^{-su}.
\]

Consequently every Fourier result obeys the desired relation, and

\[
\Pr_h(s,t)=
\frac{\mathbf1_{t=ds}}{q^2}
\sum_j\left|\sum_{u\in C_j}\omega^{-su}\right|^2.
\tag{14}
\]

Only the zero frequency fails the prime-order ratio decoder. Its probability
is `sum_j(c_j/q)^2`, yielding

\[
\boxed{
P_{\rm ratio,h}=1-\sum_j(c_j/q)^2.}
\tag{15}
\]

A balanced binary hash on odd q therefore gives

\[
P_{\rm ratio,h}=\frac{1-q^{-2}}2.
\]

The source rank of (13) across the control-output cut equals the number of
nonempty hash fibers. Directly preparing this state changes the oracle's
output. Applying a trace-preserving local channel to an already prepared
full point output would leave the averaged control marginal unchanged by
equation (1), so these two placements have distinct mathematical contracts.

## 6. A small hash usually cannot continue group arithmetic

Suppose a deterministic point label h supports exact reversible continuation
of addition by P through a permutation V of its labels:

\[
h(x+1)=V(h(x))\quad\text{for every }x\in Z_q.
\tag{16}
\]

The image of h is one orbit of V. Its orbit length divides q because
`V^q(h(0))=h(0)`. For prime q, that length is either one or q. Thus h is
constant or injective.

For a composite cyclic order r, compatible quotient sizes divide r. This
theorem concerns deterministic labels with a reversible update rule. General
quantum encodings have their own continuation conditions and oracle costs.

The prime-order statement pinpoints a difficulty with placing a cheap
coordinate hash in the middle of point arithmetic: the small label alone
cannot implement an exact reversible shift unless it retains every point.
A hash of the completed group function can still serve the Fourier sampler,
as established in Section 5.

## 7. Random phase hashing preserves the full Fourier ensemble

Let `enc(u)` be any public injective w-bit encoding of function outputs. For a
uniform mask `m in {0,1}^w`, including the zero mask, define

\[
h_m(u)=m\cdot\operatorname{enc}(u)\pmod2.
\]

Character orthogonality on the binary mask group gives

\[
\mathbb E_m(-1)^{h_m(u)+h_m(v)}=\mathbf1_{u=v},
\qquad
\mathbb E_m\mathbf1_{h_m(u)=h_m(v)}
=\tfrac12(1+\mathbf1_{u=v}).
\tag{17}
\]

These identities apply to any function f and any normalized input amplitudes
`alpha_x`. The full-output oracle has reduced input density matrix

\[
(\rho_f)_{xy}=\alpha_x\overline{\alpha_y}\mathbf1_{f(x)=f(y)}.
\]

The average reduced state from a computational one-bit hash output is

\[
\boxed{\mathbb E_m\rho_{h_m\circ f}
=\tfrac12\rho_f+\tfrac12|\alpha\rangle\langle\alpha|.}
\tag{18}
\]

For uniform Fourier input, the second term becomes the zero Fourier result.
This supplies the expected factor of two in nonzero samples for the displayed
computational-output hashed construction.

A clean reversible XOR oracle can instead act on a target initialized in
`|->`, inducing phase `(-1)^{h_m(f(x))}`. Its target remains unentangled, and
the input state is

\[
|\phi_m\rangle=\sum_x\alpha_x(-1)^{h_m(f(x))}|x\rangle.
\]

Equation (17) proves

\[
\boxed{\mathbb E_m|\phi_m\rangle\langle\phi_m|=\rho_f.}
\tag{19}
\]

Every subsequent input-only measurement therefore has exactly the full-oracle
distribution after averaging over masks. This includes finite power-of-two
order-finding registers. For the prime-order discrete-log toy model and a
fixed binary hash, write

\[
\mu_h=\frac1q\sum_u(-1)^{h(u)}.
\]

The phase sampler has zero-frequency probability `mu_h^2` and

\[
P_{\rm ratio,phase}=1-\mu_h^2=2P_{\rm ratio,h}.
\tag{20}
\]

For a balanced binary hash on odd q this is `1-q^(-2)`. Over the complete
linear-mask family, the average is `1-1/q`, exactly the full point-output
success probability. The mask is part of the charged classical record. The
equality is an ensemble statement; a fixed hash can have a different spectrum.

### A public affine-sign hash is balanced on every odd subgroup

Take a short Weierstrass curve over an odd prime field, with an odd-order
subgroup of size q. Its nonidentity points occur in distinct pairs
`P=(x,y)` and `-P=(x,p-y)`. A nonidentity point with `y=0` has order two,
which excludes it from this odd subgroup. Since p is odd, the canonical
integer representatives y and p-y have opposite parity.

Set `h(O)=0` and, on nonidentity points, use either affine-y parity or its
complement. Every point pair contributes one zero and one one. The identity
contributes the remaining zero, so the fiber sizes are exactly

\[
c_0=(q+1)/2,\qquad c_1=(q-1)/2.
\]

This public point predicate requires no discrete-log table or orbit-dependent
choice. The point encoding used by the CPU replay,
`enc(O)=0` and `enc(x,y)=1+2x+(y mod 2)`, is injective on these points; its
lowest bit is one such affine-sign hash. Equations (15) and (20) give

\[
\boxed{
P_{\rm computational\ sign}=\frac{1-q^{-2}}2,
\qquad
P_{\rm phase\ sign}=1-q^{-2}.}
\tag{21}
\]

The success claim uses the prime-order ratio decoder and exact q-dimensional
control transforms described above. The balance argument itself holds for
every odd subgroup size. Computing the predicate from projective coordinates
requires obtaining the affine sign; the parity of a projective Y coordinate
depends on its scale. A circuit must charge its chosen modular inversion,
conversion or alternative direct predicate algorithm.

The clean XOR promise is an implementation requirement. A reversible route
that first computes f into a large work register, applies the hash to the
phase target, and uncomputes f realizes (19). Its peak workspace still
contains the full arithmetic register and its scratch space. It also charges
the forward computation and its inverse. A direct small-workspace circuit for
`h_m composed with f` is the useful algorithmic target for width reduction.

## 8. How to use the bounds

The notebook can record the following fields for each proposed boundary:

| Field | Meaning |
|---|---|
| `Q_cut` | Quantum systems retained or transmitted at the boundary |
| `Q_peak` | Maximum simultaneous live qubits during encoding, arithmetic and decoding |
| `Z` | Actual transmitted classical outcomes or selected hash masks |
| `oracle_work` | Reversible gates and scratch registers needed by the selected oracle |
| `P_registered` | Probability of the explicitly registered Fourier event or decoder success |
| `F_source` | Squared fidelity to the specified joint source state |

Equations (3) and (5) constrain source preservation. Equations (11) and (12)
constrain the registered mid-cut relation experiment with free basis access.
Equation (19) preserves the full output ensemble for a hashed phase oracle.
Each claim has an explicit location in the circuit and a distinct cost
contract. A proof of a reduced complete-circuit width requires an oracle
implementation, including its temporary workspace, under the same ledger.
