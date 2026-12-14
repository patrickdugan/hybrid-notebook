# Carry tensors separate sector width from contraction complexity

**Companion note, 14 December 2026.** Baseline: PR #105 head
eb5c8d2327b184d10556548720b1a24944059c86, including the
[nonlinear-center obstruction](https://github.com/patrickdugan/hybrid-notebook/blob/17f948db141c075f3ef97d97374d5b2af10b4128/paper/coherent_width/FIBER_SEPARATORS.md#51-nonlinear-sector-transport-through-four-alternating-adders).
We retain the previous proof and audit. No prior experiment is repeated.

## 1. A constructive separation

Let A_m be the reversible modular addition on two m-bit registers,

    A_m |x,y> = |x,x+y mod 2^m>,

and let H_all be the Hadamard on all 2m physical qubits. Write U_{m,L}
for L copies of A_m separated by H_all (the first and last macro are
adders). Order the sites by significance, pairing the two corresponding
bits: site j is (x_j,y_j), a physical index of dimension four.

The four-adder chain has the maximal total active width 2m under the
Pauli-projector algebra certificate of Section 5.1 of
[FIBER_SEPARATORS.md](FIBER_SEPARATORS.md). We give a different,
constructive representation:

**Theorem.** In this paired ordering the exact matrix product operator
(MPO) bond dimension of U_{m,L} is at most 2^L. With explicitly supplied
product inputs across the m sites, its exact expectation of any product
observable can be computed deterministically using

    O(L 4^L + m 8^L)

fixed-field arithmetic operations, with polynomial bit complexity per
operation for the usual finite algebraic gate set and product input
coefficients of polynomial bit size. Thus all L=O(log m) chains admit
polynomial-time strong simulation of their single-bit decision
probabilities for computational-basis inputs, including an arbitrary
efficiently supplied final Clifford. For L=4 the bond dimension is at
most 16, independently of m. The same circuit has no nontrivial
transported commuting Pauli-projector algebra at the specified macro
boundaries, for all m>=2.

This distinguishes the restricted sector certificate from the
optimal complexity of a classical contraction. It also separates
total active width from physical cut communication (Section 4).
It does not establish a BQP complexity separation.

## 2. Exact carry construction

Use the local symbol a=x_j+2 y_j. One adder has a binary carry
c_j entering site j. Set

    s = x_j+y_j+c_j,
    o = x_j+2(s mod 2),
    c_{j+1} = floor(s/2).

The local tensor is the indicator of these two output equations.
The left boundary fixes c_0=0; the right boundary sums over the
last carry, which is discarded by arithmetic modulo 2^m. Given
the input, the entire carry trajectory is unique. This establishes
an exact bond-two MPO without any ancillary output or loss of phase.

A Hadamard on both bits of a site has matrix

    h_{b,a} = (-1)^{popcount(a & b)}/2.

It is a bond-one operator in the same ordering. Stacking L adder
MPOs and L-1 local Hadamards gives one binary carry per layer across
each spatial cut. Group these into a single virtual index

    c=(c^(1),...,c^(L)),  D=2^L.

Let T_alpha denote the resulting D-by-D local tensor matrix for
alpha=(out,in), with local index alpha=4*out+in. Strip the
normalization 2^{-(L-1)} from every site, leaving T_alpha integral.
The full operator matrix entry is

    <out|U_{m,L}|in>
       = 2^{-m(L-1)} e_0^T T_{alpha_0} ... T_{alpha_{m-1}} 1.

All signs are included. In the local dynamic program, for each
incoming carry vector and input symbol, advance through the adders,
appending the outgoing carry and summing the four local Hadamard
transitions at each intermediate layer. At layer j there are at most
4*2^j states. Constructing the single common tensor costs O(L 4^L)
arithmetic operations (the L factor accommodates dense scratch
allocation). The result is uniform in m and L, not a lookup table
exponential in the register bit length.

The argument extends to site-local unitaries between the adders.
If their matrices vary by site, build the corresponding local tensor
at each site, adding at most O(m L 4^L) construction work. The
same stacking bound holds for any arithmetic macro that has an
explicit bounded-carry MPO in a common ordering; for bond sizes D_j
the composite bond is at most product_j D_j.

## 3. Classical simulation

For a supplied product input with coefficients v_j(a), contract
the input index of each local MPO tensor to obtain the state MPS

    B_j^s = sum_a v_j(a) T_{4s+a}.

The global factor 2^{-m(L-1)} is tracked separately. For
O=tensor_j O_j, contract the doubled chain by maintaining a
D-by-D matrix E, initially e_0 e_0^T, and updating

    E <- sum_{s,t} (O_j)_{s,t} (B_j^s)^dagger E B_j^t.

Sum the entries at the final boundary and apply the squared global
normalization. The identity observable checks the norm. There
are only 16 terms per update, each a product of D-by-D matrices.
Ordinary matrix multiplication costs O(D^3), so the scalar-operation
bound is O(L 4^L + m 8^L).

For exact algebraic input, one may work in Q(zeta_8) or another
fixed number field containing the local gate entries and input
coefficients. Common denominators and the coefficient magnitudes
gain at most polynomially many bits over the construction and
the m local contractions: each multiplication adds the existing
coefficient bit sizes and each summed index contributes at most
its logarithmic size to a magnitude bound. The number of contracted
sites is m and the local integral tensor entries have magnitude at
most 4^{L-1}. This supplies an exact polynomial bit-time algorithm
when L=O(log m) and the input data have polynomial bit size.

For an arbitrary final Clifford followed by a single Z readout,
conjugate that Z back using its stabilizer tableau. The observable
is a Pauli product with the known scalar phase, so the exact
expectation gives the decision probability. For a computational
basis measurement of all sites, sequentially sample one local
symbol at a time using the conditional doubled-chain contractions.
Right environments can be precomputed; each sample of a complete
word needs O(m D^3) arithmetic operations after construction.
Algebraic conditional probabilities admit polynomial-bit rounding
to an arbitrarily prescribed inverse-polynomial total error for
L=O(log m), with the per-site errors added by coupling. This is a
weak sampler in the specified local measurement basis, not a
strong simulator of arbitrary global output postprocessing.

If the input is given as an explicit MPS of bond B, applying the
MPO produces a state MPS of bond at most B D. The same expectation
calculation applies with that bond. The theorem does not assert
that an arbitrary stabilizer input, or an arbitrary circuit, can
be converted to a small MPS in this ordering.

For L=4 and product inputs, every intermediate macro boundary also
has a state MPS of bond at most 16. Across any paired prefix/suffix
cut its Schmidt rank is at most 16 and its entanglement entropy at
most four bits. All 2m active bits required by the restricted center
certificate can coexist with this bounded spatial entanglement.
This supplies a direct counterexample to treating that certificate
lower bound as a lower bound on classical simulation.

## 4. Exact operator rank and coherent crossing price

The upper bound of 2^L can be tight. Operator Schmidt rank across
a cut after t sites is the matrix rank of the operator with the
input/output indices of sites 0,...,t-1 grouped on the left and
all other indices grouped on the right. Define reachable row and
column spaces over a field:

    L_t = span{ e_0^T T_{a_1} ... T_{a_t} },
    R_u = span{ T_{b_1} ... T_{b_u} 1 }.

The flattening factors into the matrix of prefix row vectors and
the matrix of suffix column vectors. If both spaces have dimension
D, this product has rank D. A full span at any positive length
persists for all larger lengths: the next span is the sum of the
images under the local matrices, and the preceding full span was
already contained in the sum of their row spaces (or column spaces,
respectively).

The [exact checks](carry_tensor_checks.js) use integer local tensors
and ordinary elimination in F_1009. Full rank in this field
certifies full rank over Q and C by a nonzero integer minor.
For each tested L, the resulting exact operator Schmidt rank is
2^L on *every* cut satisfying the listed prefix and suffix sizes,
at arbitrarily large m. The rank table is a finite set of depth
certificates, not an extrapolation to unbounded L.

| Adders L | Exact rank | Sufficient prefix sites | Sufficient suffix sites |
|---:|---:|---:|---:|
| 1 | 2 | 1 | 1 |
| 2 | 4 | 1 | 1 |
| 3 | 8 | 2 | 1 |
| 4 | 16 | 2 | 1 |
| 5 | 32 | 3 | 2 |
| 6 | 64 | 3 | 2 |
| 7 | 128 | 4 | 2 |
| 8 | 256 | 4 | 3 |

For the four-adder, three-site instance, an explicit 16-by-16 minor
uses the following prefix words (each symbol alpha=4*out+in):

    (0,0),(0,1),(0,3),(0,4),(0,5),(0,7),(0,8),(0,9),
    (0,11),(0,15),(2,3),(2,4),(2,7),(3,6),(4,0),(4,3).

Use all 16 possible suffix symbols, in ascending order. Its
unnormalized integer determinant, computed with fraction-free
elimination, is

    124615124604835863084731911901282304 = 3 * 2^115,

which is 54 modulo 1009. After restoring the global normalization,
the determinant is 3 * 2^{-29}, nonzero. The prefix and suffix span
persistence then proves exact rank 16 for every m>=3 and every
cut with at least two low sites and at least one high site.
This also certifies minimum exact MPO bond dimension 16 for this
ordering at all m>=3: an MPO's bond at any cut is at least the
operator Schmidt rank there.

**Operational interpretation.** Split both registers at the same
bit position t, grouping the low parts in one module and the high
parts in the other. The required operation is the full exact unitary
channel on unknown inputs, with local reference systems allowed.
Assume no preshared entanglement or free nonlocal gates and count
all transmitted quantum wires, with classical communication free.

Each adder can be implemented using one binary quantum crossing.
The low module adds its own bits reversibly and computes the carry
into a clean ancilla. The carry is computable from its retained
outputs x_low and y'_low by the comparison y'_low < x_low.
Send the ancilla to the high module, which performs its own modular
addition and the controlled increment. Measure the ancilla in X
and send the one-bit result z back classically. The low module
applies the known correction (-1)^{z*c} using its retained outputs.
For each z the Kraus operator is A_m/sqrt(2), including when the
inputs are entangled with references. Scratch can be cleaned locally.
All Hadamards are local. This gives a hard upper budget of L
binary crossings for the full chain.

For the lower bound use local maximally entangled input-reference
pairs. The resulting pure Choi state has Schmidt rank equal to
the operator Schmidt rank of the unitary across the two modules.
Refine local instruments and discarded environments into Kraus
branches. Each local map cannot increase Schmidt rank; each binary
crossing multiplies it by at most two. Exact output purity requires
the target rank on every nonzero-probability refined branch.
Consequently the hard and mean communication costs are both at
least log2 of the operator Schmidt rank. Combining with the upper
construction gives exact cost L for the cuts certified in the table.

In particular, the four-adder family exhibits simultaneously:

* restricted Pauli-center total active width 2m;
* exact coherent crossing cost four, at the specified paired cut
  for m>=3;
* exact classical product-observable simulation with constant bond 16.

The four crossings here concern a different unitary and cut from the
earlier five-crossing prime-order phase verification contract.
There is no conflict. Even the exact cost of preserving this unitary
on arbitrary unknown inputs places no general lower bound on
simulating its specified classical-input decision task.

## 5. The remaining asymptotic question

The finite rank certificates suggest the following precise question.
For arbitrary L, do the two reachability spaces of the carry tensor
reach full dimension 2^L when the prefix and suffix are sufficiently
long (for example each at least L)? A proof would establish that
the 2^L bound is sharp for the exact paired-order MPO representation
and give an exact L-crossing unitary channel price across those
cuts. A failure would identify a further algebraic cancellation
among the temporal carry histories.

The depth dependence matters: when L grows faster than log m, the
present classical algorithm is not a polynomial-time guarantee.
Even an all-depth exact MPO rank lower bound would concern this
ordering and exact operator representation. It would not exclude
approximate contractions, a different ordering, circuit identities,
or efficient decision algorithms. The wider problem of an efficient
classical simulation for polynomial-depth arithmetic/Clifford
compositions remains open.

We would therefore use the carry tensor as a positive simulation
certificate before trying to strengthen sector-width lower bounds.
The concrete family that motivated Problem B2 has a classical
simulation under the stated product-input/product-observable
contract. There is no need to spend further inference on attempting
to find a nontrivial center for it.

## 6. Reproduction and limits

From this directory with Node.js 18 or later:

    node carry_tensor_checks.js > regenerated_carry.json
    cmp carry_tensor_receipt.json regenerated_carry.json

The checks cover 100 product-input fixtures at L=1,...,4 and
m=2,...,5, including every computational-basis input at m=2.
They compare all 17,152 unnormalized amplitudes, 500 Pauli-monomial
overlaps and 100 norms against a dense oracle using direct integer
addition and an independent Walsh-Hadamard transform. The scalar
i^popcount(X&Z) can be restored for Hermitian Paulis. Amplitude
and expectation tests use exact BigInt arithmetic. The rank
certificates cover L=1,...,8 using modular elimination and the
four-adder minor also uses exact integer Bareiss elimination.
The local tensor construction and general simulation complexity
are justified analytically above. The code is a bounded verifier,
not a large-scale benchmark or a hardware implementation.

This companion does not change the nonlinear-center proof or its
published bundle. The argument for bond bounds uses the standard
MPO composition rule and the elementary binary carry automaton;
we make no novelty claim for those standard techniques. For
background see [Markov and Shi, *Simulating Quantum Computation by
Contracting Tensor Networks*](https://arxiv.org/abs/quant-ph/0511069).
The specific comparison with the previous obstruction and the
finite exact rank certificates are the focus here. Independent
review, formal proof checking, arbitrary-depth rank saturation,
and extension to the full Hybrid Notebook sampler remain open.
No QPU use or native compiler runs.
