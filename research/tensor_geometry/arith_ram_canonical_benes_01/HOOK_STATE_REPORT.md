# Sharp nonhomogeneous cycle-state threshold and hook population normalization

## Result

The previous homogeneous obstruction extends to vertex-dependent and orientation-dependent local weights after pair relabeling and polarization. In a precisely defined boundary-state transport model, the exact threshold for a node with 2h wires and signed sectors of dimensions a,b is

    h < (a+1)(b+1).

The ordinary-state case is b=0, so d>=h is necessary and sufficient. The signed-state threshold is sharp even if an arbitrary global linear weighting of boundary configurations is allowed. A balanced signed alphabet therefore needs only Theta(sqrt(h)) states (about half the ordinary state bits), but it still needs Omega(log h) bits. With independent per-node normalization and full-depth transport through the recursive Beneš network, this model cannot give O(n log^2 n) total transported metadata.

Sufficiency comes from an explicit dyadic functional on hook-Schur polynomials in a difference of alphabets. I compiled its finite population tables into trivalent tensors and charged the population circuits, signs, and switch routing. The resulting finite hybrids are slower than the previous Catalan/finite-difference dyadic construction. The unrestricted efficient coefficient-generation problem is open.

Prior dyadic construction and weaker homogeneous obstruction: https://github.com/patrickdugan/hybrid-notebook/blob/0d213367e6fb420d69a3b55cdbec7d4c52426b50/research/tensor_geometry/arith_ram_canonical_benes_01/DYADIC_CYCLE_REPORT.md

This result uses established symmetric-function identities; no claim of literature novelty for those identities or an unrestricted circuit lower bound is made. The new routing-specific argument is the symmetrization reduction and its application to the exact hook threshold.

## 1. Boundary model and symmetrization

At a node with 2h wires, the two child permutations P,Q act on h input/output pairs. For a fixed required permutation pi, exactly one bit per outer pair selects the top/bottom orientation. The 2-regular alternating graph has c components, each with two colorings, hence 2^c possible outer mask pairs with their induced P,Q. Children are assumed to have independently normalized their realizations of P,Q.

The auxiliary alphabet is a direct sum of positive and negative sectors, dimensions a,b. It is carried unchanged along the selected child routes. Local factors can be arbitrary block-preserving matrices A_{i,u} on the two state labels at input pair i and B_{j,v} at output pair j; u,v are the local outer switch bits. Different positions and different orientations may have entirely different matrices. Entries may lie in a commutative rational algebra, with an arbitrary permutation-independent rational-linear functional on the final scalar. A negative-sector component carries one minus sign, i.e. use supertrace. The ordinary model sets b=0. One may also allow arbitrary global rational weights of all boundary masks and labels, independent of the actual demanded permutation and child routing: expand the weight function in products of local delta functions, which are block-preserving on the nonzero allowed assignments, and take a linear combination. This does not allow an extra computation of P,Q, data-dependent weights, internal state updates along child routes, or cross-level coupling through information beyond these boundary assignments.

For a fixed coloring, T=Q^{-1}P. Its cycles are the alternating components. The factor associated with a cycle C is the trace (or signed trace) of the product, in cyclic T order, of the matrices A_{i,u_i}^T B_{P(i),v_{P(i)}}. This follows directly by summing the shared top labels; the bottom label at the next input pair is carried via Q^{-1}P.

Suppose the sum over all outer masks and state assignments, followed by the common functional, equals 1 for every pi. Independently average over (i) the permutations of the input pairs and output pairs, and (ii) the swaps of the two physical wires in each pair. These operations only relabel the demanded permutation and its colorings. The normalization is still 1. Averaging over the physical flips replaces both orientation matrices by their mean at each pair. Permuting pairs makes the product of the remaining position-specific factors symmetric. For any h elements X_i of the local matrix space, polarization gives

    (1/h!) sum_{sigma in S_h} X_{sigma(1)} tensor ... tensor X_{sigma(h)}
      = (1/h!) sum_{S subset [h]} (-1)^(h-|S|) (sum_{i in S} X_i)^(tensor h).

Indeed, inclusion-exclusion retains exactly the expansion terms using every X_i once. Apply this separately to the input and output arrays. The symmetrized normalization is a common linear combination of homogeneous, orientation-independent models. The coefficients of this linear combination do not depend on the demanded permutation. In such a model, put M=A^T B, with positive and negative blocks M_+,M_-. For each alternating cycle type lambda partitioning h, both colorings contribute the same factor, and the complete sum is

    2^(length(lambda)) * product_{r in lambda} p_r,
    p_r = tr(M_+^r) - tr(M_-^r).

All partitions of h occur: for example take P=I and Q inverse to a permutation with that cycle type, then choose the outer masks. Relabeling preserves type and acts transitively on demands of a given type by matching their alternating components (including parallel edges). Therefore there must exist a common linear functional L on the specialized homogeneous trace polynomials satisfying

    L(p_lambda) = 2^(-length(lambda))    for every lambda partitioning h.

This reduction is independent of the sizes of local entries, the number of formal variables, and the number of terms used by the global weighting. It is why simply choosing vertex-specific transfer matrices or orientation weights in this boundary model cannot escape the earlier obstruction. It uses the requirement of exact normalization for *every* demanded permutation, not a promise on particular workloads.

## 2. The sharp threshold

Let X=(x_1,...,x_a), Y=(y_1,...,y_b), and in the ring of symmetric functions set p_r(X-Y)=sum_i x_i^r - sum_j y_j^r. Polynomial identities in these power sums also hold for the traces of arbitrary square matrices of those dimensions: one can prove this over the generic matrix field by diagonalization over its algebraic closure and then regard the equality as a universal polynomial identity over rational commutative algebras.

For an ordinary partition nu, Schur's difference-alphabet identity is

    s_nu(X-Y) = sum_{mu subset nu} (-1)^(|nu|-|mu|) s_mu(X) s_{nu'/mu'}(Y).

This is the hook-tableau rule with Y replaced by -Y in the ordinary-variable sense. The skew term is zero if it has a column taller than b. The first factor is zero if mu has more than a rows. Thus s_nu(X-Y) vanishes identically whenever nu_{a+1}>b. In particular the rectangle rho=(b+1)^(a+1) of degree m=(a+1)(b+1) vanishes. If h>=m, multiply its identity by p_1^(h-m). The degree-h trace monomials are linear combinations of p_lambda. The required L must evaluate that expression as if p_r=1/2. By the hook-content formula (polynomial identity in q continued from integer q),

    s_rho(1^q) = product_{(i,j) in rho} (q+j-i)/hook(i,j).

At q=1/2 no numerator factor is zero, so s_rho(1^(1/2))*(1/2)^(h-m) is nonzero. This contradicts the identity. Hence h<(a+1)(b+1) is necessary.

For sufficiency suppose h<(a+1)(b+1); then every partition nu of h is in the hook. Its lexicographically leading ordered monomial in X,Y is

    m_nu = x_1^(nu_1)...x_a^(nu_a) * y_1^(beta_1)...y_b^(beta_b),
    beta = (nu_{a+1},nu_{a+2},...)'.

Its coefficient is (-1)^|beta|. To see this, the term with mu=(nu_1,...,nu_a) gives the leading X exponents and the remaining transposed tail is an ordinary translated Young shape beta. Any smaller mu produces a strictly smaller leading X tuple; the ordinary Schur leading monomial has coefficient one. These ordered exponent tuples distinguish all hook partitions. Equivalently they come from the canonical hook tableaux. Order the tuples lexicographically. The matrix of coefficients of these monomials in the hook Schur functions is triangular with diagonal +/-1. Hence it can be inverted over the integers. The argument includes a=0 or b=0 with the empty alphabet convention.

The target values s_nu(1^(1/2)) are dyadic. For an explicit common denominator, write

    E_h = 2h - s_2(h),

where s_2 is binary digit sum. Jacobi-Trudi uses h_r(1^(1/2))=binom(2r,r)/4^r, with h_0=1 and h_r=0 for r<0. Legendre's factorial valuation gives v_2(binom(2r,r))=s_2(r). Each nonzero determinant product has indices summing to h, and the sum of their binary digit sums is at least s_2(h). Multiplication by 2^E_h makes the whole determinant integral. The one-row partition (h) attains this denominator exactly. Thus E_h is the minimum common dyadic exponent for an integer-coefficient monomial functional. For power-of-two h it equals 2h-1, the same denominator exponent as the earlier Catalan construction.

Solve the triangular equations for integer weights W_nu such that

    sum_nu W_nu [m_nu] s_mu(X-Y) = 2^E_h s_mu(1^(1/2))

for all partitions mu of h. The unit triangular diagonal guarantees integral weights. Because Schur functions form a basis in degree h over Q, this gives for every cycle type lambda

    sum_nu W_nu [m_nu] p_lambda(X-Y) = 2^(E_h-length(lambda)).

This proves sufficiency with a dyadic coefficient functional, using only a+b states. For implementation each component chooses a common label in X or Y, emits one minus sign if in Y, and contributes its length to the population of that label. The numerator W is a global function of the ordered population histogram. For each fixed coloring the signed sum is 2^(E_h-c). Summing its 2^c colorings yields 2^E_h. Applying this at each independent nonbase node and scaling by 2^(-sum E_h) gives exact routing weight 1 for every demanded permutation.

The optimal total signed dimension d=a+b is the smallest d with (floor(d/2)+1)(ceil(d/2)+1)>h. For h=8192 it is 180 (a=b=90), which fits 8 bits; ordinary dimension 8192 needs 13 bits. For binary labels the compiler uses balanced power-of-two sectors (a=b=128 at h=8192). The dimension is asymptotically Theta(sqrt(h)), so at least Omega(log h) bits still have to travel at a node. If each independent node's state is physically routed unchanged through all its inner switches, there are n/2*(2l-3) such switches summed across all nodes of size 2^l. Their metadata is at least Omega(n sum_l (2l-3) l)=Omega(n log^3 n). This is a lower bound on this particular transported-state architecture, not on general tensor/Boolean circuits or on coupled normalization across recursion.

References for the standard ingredients: Berele and Regev, *Hook Young diagrams with applications to combinatorics and to representations of Lie superalgebras*, Adv. Math. 64 (1987), 118–175, DOI https://doi.org/10.1016/0001-8708(87)90007-7; Macdonald, *Symmetric Functions and Hall Polynomials*, 2nd ed. (1995); hook-tableau and plethystic identities https://www.symmetricfunctions.com/superSymmetricSchur.htm (ordinary-variable Y sign change gives the difference alphabet); Schur basis, Jacobi-Trudi and hook-content https://www.symmetricfunctions.com/schur.htm. The explicit leading-monomial and dyadic integral argument is supplied above.

## 3. Executable population functional

hook_population.js constructs all partitions through degree 16, computes the exact hook-tableau coefficients by adding horizontal strips for positive colors and vertical strips for negative colors, verifies the signed unitriangular diagonal, and solves the triangular equations in BigInt. It independently checks the hook-content values against the scaled Jacobi-Trudi determinants and computes every signed power-sum moment by distributing whole cycles to labels under fixed capacity bounds. It also tests the first rectangle failure for small a,b, the preceding feasible degree, and the exact class-average reduction with random position- and orientation-dependent integer matrices.

| h | a,b | rows | max numerator bits | dyadic exponent |
|---:|---:|---:|---:|---:|
| 2 | 1,1 | 2 | 3 | 3 |
| 4 | 2,2 | 5 | 7 | 7 |
| 8 | 2,2 | 22 | 15 | 15 |
| 16 | 4,4 | 231 | 31 | 31 |

For h=2 the selected histograms are (1,1) with numerator 1 and (2,0) with numerator 4, denominator 8. Two singleton cycles have signed population weight 4-1-1=2 per outer coloring; one length-two cycle has weight 4. Multiplying by 4 or 2 outer colorings respectively yields 8.

At h=16 the table contains 231 nonzero rows. At h=8192, the constructive table's candidate-row count p(h) has 97 decimal digits. This is an enumeration bound for the chosen triangular construction, not a lower bound on every possible functional or a claim that all large weights are nonzero. It makes a direct table at that scale impractical. A compact rule for W or a different global coupling is needed.

## 4. Trivalent circuit and charged performance

hook_circuit.js attaches the fixed-width signed label to both child packets. It reuses the previous restricted-permutation parity computation to produce one minus sign per negative-sector cycle: for the negative subset S, use (-1)^|S| sgn(P|S) sgn(Q|S). This needs no extra transported mask bit because the sign is the most significant color bit.

The local population gadget counts each color by equality tests and balanced sums. A deterministic sparse histogram lookup computes the signed numerator, sharing count-comparison predicates. A free unsigned word u is constrained by u<|W|, giving exactly |W| extensions; SIGN_BIT emits the sign. Absent histograms have zero weight and reject. All other gates are deterministic, and COPY3 fanout is explicit. The table is compiled once at a fixed h, independent of the demanded permutation. The dyadic normalization exponent is the same as the earlier construction.

| h | signed states | population circuit gates |
|---:|---:|---:|
| 2 | 2 | 67 |
| 4 | 4 | 410 |
| 8 | 4 | 1289 |
| 16 | 8 | 12503 |

Literal full recursive/hybrid graphs through n=32 were counted and checked against the exact compositional ledger. The full tensor graph at n=4 was evaluated on every input permutation and all free source assignments (separately for MUX and XOR swap primitives). At n=8 the tests exercise fixed honest routing and arbitrary signed or zero population assignments; not exhaustive all-source n=8 contractions.

The exact per-node absolute-weight audit for the constructed tables maximizes the scaled mass over cycle types including 2^c orientations. In each tested case the maximum occurs at the all-singleton partition. Its log2 is:

| h | max log2 scaled absolute mass |
|---:|---:|
| 2 | 1.584963 |
| 4 | 6.169925 |
| 8 | 16.677074 |
| 16 | 47.850741 |

These are exact finite raw masses divided by the stated dyadic scalar; logarithms are displayed approximations. A recursive upper bound multiplies the per-node maxima; the paper's independent denominator and absolute-weight budgets must still be charged. The method does not restore parsimonious or unscaled-integer witness uniqueness.

For matched G7 costs, the prior dyadic model uses the same strict order check, XOR switch and inherited common RAM term. Pure hook routing, including sign parity and label fanout but *excluding* population weight circuitry, is an optimistic partial ledger. We also charge all population gates for bottom-subtree hybrids with tables up to h=16. The upper nodes keep the previous dyadic method. All tested hybrids lose to the prior baseline.

| accesses | prior dyadic | hook-only routing, population omitted | best tested fully charged bottom hybrid |
|---:|---:|---:|---:|
| 16 | 60689 | 59658 | 60785 |
| 64 | 367325 | 355802 | 367709 |
| 256 | 2086945 | 1973578 | 2088481 |
| 1024 | 11429797 | 10491706 | 11435941 |
| 4096 | 61015574 | 54206250 | 61040150 |
| 16384 | 318633040 | 274235162 | 318731344 |

At n=16,384, prior metadata transport is 12673024 switched-bit units. The signed hook alphabet reduces this to 8044544, a 36.52% reduction. But the full pure-hook population machinery would have only 44397878 gates available to beat the existing 318633040-gate model. The explicit large table is unbuilt. The fully charged h<=16 hybrid costs 325563472, and the h<=2 hybrid costs 318731344. Retain the previous dyadic compiler for practical use. Large counts are calibrated composite models, not actual whole-RAM graph builds or timings.

## 5. Executed evidence

| check | count |
|---|---:|
| Constructed hook functional partitions (h=2,4,8,16) | 260 |
| Independent power-sum coefficient checks in those tables | 53874 |
| Leading-monomial zero checks above triangular diagonal | 26807 |
| First rectangle boundary cases | 14 |
| Zero coefficients in forbidden rectangles | 4291 |
| Preceding feasible degree moments | 193 |
| Nonhomogeneous outer configurations in symmetrization audit | 152192 |
| Class-average equalities | 15 |
| Absolute-mass and signed population cycle types | 260 |
| Explicit label assignments (h<=8) | 95214 |
| Literal hybrid graph/compositional counts | 44 |
| Four-wire complete source assignments | 98304 |
| Eight-wire honest and randomized signed/zero controls | 1280 |

The h=16 label-mass check uses exact capacity DP, not full label enumeration. The nonhomogeneous audit compares actual vertex/orientation-dependent boundary factors averaged over each alternating cycle type against an independently evaluated polarization sum, using exact integer arithmetic. It is a finite check accompanying the algebraic proof, not a proof of the universal theorem by enumeration.

## 6. Decision and next gate

The new theorem closes the constant-width independent-node boundary-state route even if weights vary by position or outer orientation and have arbitrary global linear reweighting at the node. A quadratic-log construction must leave at least one of these assumptions: compute cross-level information, update state within child paths using nonlocal constraints, use a different routing network, or exploit data-dependent structure with a separate uniform proof. The positive hook construction offers a narrower signed alphabet and a well-defined weight-generation problem. It has not yet delivered a charged advantage.

A concrete next task is to seek a compact dyadic population weight generator from the difference-alphabet Schur identities, and to investigate sharing a state across multiple ancestor nodes without requiring independent per-node normalization. Any candidate must report exact signed mass, total gate/description costs, and the new coupling's counterexamples against this lower bound. Compare to the current dyadic compiler, not to the optimistic routing-only subtotal. Retain the original parsimonious scheme for witness-unique consumers.

Replay with Node.js 18+:

```sh
node hook_population.js > replay-hook.json
diff -u HOOK_POPULATION_RECEIPT.json replay-hook.json
node hook_circuit.js > replay-hook-circuit.json
diff -u HOOK_CIRCUIT_RECEIPT.json replay-hook-circuit.json
```

Both new scripts executed in V8 using the pinned trivalent builder. The independent container has Node 22.16.0 but cannot resolve github.com (git ls-remote failed); Lean and Lake were not found. No separate Node CLI replay or Lean kernel proof is claimed. No full RAM integration, actual garbled-circuit timing, or accelerator use.
