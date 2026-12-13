# Nonlinear Pauli centers: independent audit and the two-adder rigidity theorem

Audit target: [Section 5.1 at 17f948d](https://github.com/patrickdugan/hybrid-notebook/blob/17f948db141c075f3ef97d97374d5b2af10b4128/paper/coherent_width/FIBER_SEPARATORS.md#51-nonlinear-sector-transport-through-four-alternating-adders), with its [text bundle at 539e5fb](https://github.com/patrickdugan/hybrid-notebook/blob/539e5fb3b8463cff5073ff3fb92a0a168de214e1/paper/coherent_width/fiber_repro_bundle.json). This is a separate companion; the original proof and its pinned bundle are unchanged. All three original bundled texts were compared with their committed contents and Git blob identifiers.

## 1. Result

For m >= 2, let A_s map (x,y) to (x,y+s x mod 2^m), with s in {-1,+1}. Between every successive pair insert a Hadamard on all 2m wires. Allow arbitrary commuting Pauli projector algebras at the declared boundaries and arbitrary permutations of their minimal projectors. Moving Clifford frames are absorbed by pulling the algebras back to physical coordinates.

**Rigidity theorem.** For any chain of L >= 2 such adders, every admissible algebra is transported generator-wise as Paulis through every adder, up to scalar Pauli phases. The signs s can vary independently.

Consequently the entire nonlinear frontier is:

| L | Max independent commuting charges | Max complex algebra dimension | Min total active width |
|---|---:|---:|---:|
| 1 | 2m | 2^(2m) | 0 |
| 2 | 1 | 2 | 2m-1 |
| 3 | 1 | 2 | 2m-1 |
| >=4 | 0 | 1 | 2m |

At the first output (before H), for L=2 the three nontrivial admissible algebras are precisely span(I,P) with P in {X_x,e, Y_x,e, Z_x,e}, where e=2^(m-1) denotes the high bit. For L=3 only span(I,X_x,e) remains. For m=1 all gates are Clifford and the maximum algebra dimension is four at every length.

## 2. Proof

Use the notation of Sections 4.1 and 5.1. In particular we use their fixed-displacement classification and carry/borrow lemma. The fixed-displacement classification applies to either sign: the inverse of A_+ maps the same transportable Pauli space W bijectively to itself; for unsigned displacement alone, reversing a fixed XOR translation gives a fixed XOR translation again.

Every endpoint of every adder in a chain of length at least two has pure diagonal masks with second component in {0,1}. Here is why. A pure Z with a higher second-port bit forces both low-bit pure Z charges at both ends of that adder by the leading carry/borrow polynomial. At a neighboring adder H converts those into two low-bit pure X charges, which cannot jointly transport through that adder in either direction (the four-point XOR difference in Section 5.1 is nonzero). Thus at any cut touching H, the pure X masks also have second component in {0,1}.

### Lemma 1: pure translations at a cut touching H

Let C be one of the two algebras on the sides of a Hadamard layer, and U=A_s or its inverse transport C to the other endpoint C' of its incident adder. Write pi for the corresponding basis permutation.

If a pure X with mask (a,b) belongs to C, every attained displacement

    pi(w xor (a,b)) xor pi(w)

is a pure X mask in C'. This follows from the strictly positive Pauli coefficients of a pure permutation at each attained shift, as in Section 5.1. The first port of each displacement is a.

We first show that any nonzero pure second-port X at either endpoint would force X_y,e at both endpoints. For a pure second-port mask t, the displacement at x=0 is exactly (0,t), so the same mask occurs at the other endpoint, using either direction. If t != e, the displacement cannot be constant by the fixed-displacement classification. Let j be the least set bit of t. For every displacement second component d, the unchanged lower bits and the flip of bit j imply that d has least set bit j as well: the two modular values differ by 2^j modulo 2^(j+1). Choose d != t. The product of the two pure translations with masks d and t gives a nonzero pure second-port mask d xor t with strictly higher least set bit. It is carried back to the first endpoint as an attained shift at x=0. Repetition terminates at e. But X_y,e at the cut touching H is forbidden, since e>1 and the second component of a pure X there must belong to {0,1}. Therefore neither endpoint of this incident adder contains any nonzero pure second-port X.

Now if the pure X with mask (a,b) at C had two different displacements, their product at C' would be a nonzero pure second-port X, already excluded. Its displacement is constant, so a,b lie in {0,e}. Since b also lies in {0,1}, b=0. Hence the pure X part of C is contained in span(I,X_x,e).

Apply the same argument on the other side of H and exchange X and Z. At each of the two sides of every Hadamard the pure diagonal part is contained in span(I,Z_x,e). This conclusion uses the neighboring incident adder, and holds for arbitrary signs.

### Lemma 2: displacement indicators force generator-wise transport

Fix any adder in the chain. Choose the endpoint touching H as the source C and transport in the appropriate direction U to C'. (An endpoint touching H exists for every adder when L>=2.) By Lemma 1, the pure diagonal subalgebra of C is contained in span(I,Z_x,e). Since U preserves the full computational diagonal algebra in both directions, and fixes Z_x,e by conjugation, the same is true of C'.

Take any Pauli P in C. Suppress its scalar phase and write P=X^v Z^u in the real signed-permutation basis. The matrix M=UPU^dagger is a signed permutation and belongs to C'. Split its Pauli expansion into terms of fixed XOR shift d, calling each part B_d. Every B_d lies in C' by Pauli orthogonality. The matrix B_d is precisely the restriction of M to entries whose row and column differ by XOR d. Consequently B_d^dagger B_d is diagonal, with entry 1 at a column where the displacement of M is d, and 0 elsewhere.

Pulling that diagonal projection back by U gives a diagonal element of C. As a function of the source basis word w it is

    I_d(w) = 1[pi(w xor v) xor pi(w) = d].

It depends at most on the high bit of x. On the other hand for t=(e,0),

    pi(w xor t) = pi(w) xor (e,e),

since addition or subtraction of e has the same effect modulo 2^m, namely XOR of the high bit. Thus I_d(w xor t)=I_d(w), including when v has that bit set. A function depending only on the high bit of x and invariant under its flip is constant. Exactly one displacement occurs. This step also covers mixed X/Z Paulis, with no positivity requirement for their phases.

It remains to examine the sign of M. All nonzero Pauli terms in its expansion now have the same shift. The quotient of any two such terms is a pure diagonal Pauli in C'. There are at most two labels, whose phase masks differ by the high bit of x. If there are two, in the real basis the sign of M on each column q has the form

    (-1)^(u' dot q) [c0+c1 (-1)^(q_x,high)].

The coefficients c0,c1 are real; M is a real signed permutation. Both c0+c1 and c0-c1 belong to {-1,+1}, which forces c0=0 or c1=0. There is therefore just one nonzero Pauli label. This proves generator-wise transport in the chosen direction. Equality of the two algebra dimensions and injectivity of conjugation give a bijection of their Pauli labels, so the reverse direction also transports generator-wise.

Since every adder has a source touching H, this proves the rigidity theorem.

## 3. Exact frontier

The entire transportable space W from Section 4.1 is invariant under A_+ and A_-, with the same action modulo phase:

    (a,b,l,r) -> (a,a xor b,l xor r,r).

The overlap W intersect H W is the two-dimensional plane generated by X_x,e and Z_x,e. Its symplectic form is nondegenerate, so its maximal isotropic subspaces are its three lines. These yield the three admissible nontrivial centers for L=2.

At the second input of a three-adder chain, the only nonzero Pauli that remains inside this plane after the adder is Z_x,e. H maps it to X_x,e at the third input. At the first output it also equals X_x,e (undo H at the first shared cut). A fourth adder excludes this last line because the third adder adds a high-bit X shift to the y port, which H converts to a forbidden high-bit Z there. Further gates cannot restore a transported nontrivial algebra. A single adder always transports the full computational diagonal algebra, whose dimension is 2^(2m), the maximal possible for a commutative Pauli algebra on 2m wires.

These are statements about total active width with boundaries fixed. The Lambda=1 reduction in Section 5.1 continues to apply. Small active factors, fused macros, approximate sectors and unrestricted classical simulation are separate problems.

## 4. Independent audit and executable finite verification

Section 5.1's proof was inspected at the pinned commit, including its pure-translation commutation identity, leading carry/borrow polynomial, middle-adder argument and distinct-shift argument. No mathematical defect was identified in that scoped reading. The two-adder rigidity proof above reuses the carry/borrow and fixed-shift results but makes a different reduction for mixed charges.

The new Python test does not use the analytic classifier or assume generator-wise transport. For any Pauli it computes the full support of its conjugate in the Pauli basis with an exact integer Walsh-Hadamard transform, including nonlinear multi-term images. At each boundary a legal algebra must contain every label in these supports. Starting at the first output with a candidate seed, the algorithm closes under conjugation in both directions across every edge. It rejects an anticommuting pair at any boundary. Only linearly independent generators need to be processed: conjugation is multiplicative on their products. Every surviving closure is an admissible family of commuting Pauli algebras, because both inclusions along each edge have been enforced. Taking sums of mutually commuting closures enumerates all admissible centers; the algebra at the seed boundary uniquely determines its transported algebras.

Run with Python 3.10+ (standard library only):

    python nonlinear_center_audit.py > regenerated_nonlinear_center_receipt.json
    cmp nonlinear_center_receipt.json regenerated_nonlinear_center_receipt.json

The local run passed for m=1,2,3; L=2,3,4; all 84 width/length/sign-pattern configurations, comprising 122,220 nonidentity seed closures. For m=2,3 and L=2,3,4 respectively, the total number of admissible centers including the scalars is 4,2,1. All counts include nonlinear candidates. Finite checks corroborate the theorem; the proof establishes the general m result. No Lean formalization, external review, quantum hardware, or compiler benchmark is claimed.

The new proof should undergo independent semantic review before publication. The next substantive problem is approximate transport with a fixed operational metric and a quantified error budget, followed by active-block factorization. Exact sector rigidity alone implies neither a noise-robust obstruction nor a classical runtime lower bound.
