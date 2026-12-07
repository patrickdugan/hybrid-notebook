# IX-23: Linear quotient of Boolean observables

Base IX-22 b6dc6dcbdcfb654b917e46c426176bdfd0894617. All inputs are known synthetic Boolean predicates or linear-form networks. No cryptographic circuit, unknown-key search, hardware submission, or speedup claim.

## General translation quotient

For h:F2^n -> F2 define K={v: h(x+v)=h(x) for every x}. K is a linear subspace (closure follows by composing translations). Pick a basis of K and extend it to a basis of F2^n with a complementary column matrix C. Each x has a unique representation x=C z+D w, where D spans K and z has d=n-dim K bits. Set g(z)=h(Cz). Then h(Cz+Dw)=g(z) for all z,w. A uniform preparation and phase oracle factor in these coordinates. The full reflection about the uniform product state restricts to the reflection on z on the invariant subspace whose w register is |+>. Hence every Grover iterate starting from uniform preparation is isometric to the d-wire Grover state tensored with |+> on w. Measuring z, sampling independent fair w bits classically and reconstructing x yields the same ideal distribution. This requires only classical output and exact invariance of the *Boolean predicate*; a sign-changing translation is not a period, even though its phase oracle differs by a global sign. Discovery of K and compilation of g must be charged. The number of marks, when needed for a fixed schedule, remains an independent promise or cost.

## Exact quadratic period certificate

Write h(x)=c+l(x)+Q(x), with Q homogeneous square-free degree two. Its polar form B(x,v)=Q(x+v)+Q(x)+Q(v) is bilinear, represented by the symmetric zero-diagonal matrix of quadratic coefficients. The derivative is B(x,v)+h(v)+h(0). It vanishes identically iff v is in the radical of B and h(v)=h(0). On the radical, h(v)+h(0) is a linear function: Q(v+w)=Q(v)+Q(w) when B(v,w)=0. Gaussian elimination gives a radical basis. Evaluate that linear function on each basis vector; if it is nonzero, choose one vector with value one, XOR it into the other basis vectors with value one and remove it. The resulting basis spans exactly K. Thus d=rank(B) or rank(B)+1 according as that linear function is zero or nonzero. This uses polynomial bit operations in n and the explicit polynomial description. The reference chooses a complement using repeated Gaussian elimination on standard basis vectors (polynomial but not optimized). Substitute C z into h with exact Boolean ANF arithmetic; degree stays <=2 and at most O(n^2) terms occur. No truth-table enumeration is needed for the certificate or construction.

For higher-degree expanded predicates the reference uses only the sound syntactic certificate of absent coordinate variables. Its small truth-table enumeration is an independent diagnostic of the full period group, not a general polynomial-time method. The linear quotient is maximal among translation-invariant linear-coordinate reductions when K is fully computed; it does not rule out nonlinear reparameterization.

## General supplied linear-form DAG

If h(x)=F(l_1(x),...,l_s(x)) where l_i are supplied affine linear forms and F is an explicit Boolean expression, let A have their linear coefficients as rows. ker A consists of periods of h regardless of F. Factor through any complement C of ker A. Replace each linear form by its restriction l_i(Cz); constants remain unchanged. The active dimension is rank A. The certificate need not find additional periods introduced by F. A linear-coordinate change can thus remove directions even when every original variable appears syntactically. The algorithm uses Gaussian elimination and bit-vector matrix arithmetic, retaining the factored expression, and never expands products. Linear algebra, constructing F and its reversible circuit, state preparation, decoding and any coherent workspace are separate charged costs. For an opaque ambient oracle this reduction does not automatically remove its wires.

IX-22's disjoint-sum stress family h(x)=product_i (x_(2i)+x_(2i+1)) has rank k on 2k input bits. Take z_i=x_(2i)+x_(2i+1) and w_i=x_(2i+1), so x_(2i)=z_i+w_i. The predicate becomes AND(z_i), with one active marked label. This is a known easy classical problem; running Grover on it would be wasteful. The certificate demonstrates representation compression only. At k=64 the original ANF has 2^64 terms, the factored expression has 193 DAG nodes including leaves, and the quotient requires only 64 active coordinates. The stress audit never enumerates its 2^128 inputs; it checks the supplied linear algebra and deterministic sampled evaluations. It does not claim that a 64-wire Grover circuit is practically runnable.

## Validation

Replay all 76 prior reduced ANFs. Exhaust every quadratic coefficient choice at widths 1..3; add seeded quadratic choices through width 7. For each case independently enumerate all translation periods at small width, verify the certified basis and complement, check every Boolean input under the coordinate change, and verify exact scaled-integer Born probabilities for 0,1,2,3 Grover iterations. The original domain includes all free bits; a reduced probability is divided by the number of spectator labels when compared with each corresponding original output. Include constant predicates and an example where a sign-changing translation is invalid. For explicit linear-form networks through 128 bits, certify kernel and rank algebraically and check 128 seeded label pairs per instance. Logical rank-test and XOR counters are not elapsed time, native gate cost or hardware performance.

```json
{
  "priorCases": 76,
  "quadraticCases": 340,
  "controls": 5,
  "truthChecks": 15240,
  "probabilityChecks": 60960,
  "priorWithSpectators": 57,
  "priorBeyondSyntactic": 13,
  "priorQuadraticExact": 43,
  "priorConservativeGap": 1,
  "linearFormChecks": 50688,
  "largestStress": {
    "n": 128,
    "rank": 64,
    "expandedTerms": "18446744073709551616",
    "dagNodes": 193
  }
}
```

No QPU was used. Next suggested task: a separate residual-estimation study charging conditional preparation, coherent oracle, inverse, sampling and normalization cost. Avoid spending hardware on predicates already solved by the symbolic compiler.

Reproduce: node paper/strategy9/ix23_linear_quotient/audit.js --check
