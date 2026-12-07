# IX-21: Nonlinear graph filters and direct Boolean oracle pullback

Parent IX-20 fff50c1eacfeb07f5cae8fefc21be38ebf3354c1. Fixed synthetic Boolean circuits only. No cryptographic inputs, unknown-key experiment, hardware submission, or quantum advantage claim.

## Graph filter theorem

Let t be d free Boolean variables and p=n-d pivots. Let f_i(t) be explicitly supplied algebraic normal forms (ANFs) over F2, in the Boolean quotient t_i^2=t_i. The graph constraints x_i=f_i(t) for i<p, x_(p+j)=t_j define an injective map E(t)=(f(t),t). It is a bijection onto the graph. A uniform label superposition is mapped by the isometry J_E to the uniform graph state. This does not require f to be affine or invertible.

For a residual Boolean ANF g(x), substitute the f_i into g to obtain h(t)=g(E(t)). A phase oracle for h exactly intertwines with g's ambient phase oracle on the graph. Diffusion about the graph state likewise intertwines with ordinary d-qubit diffusion. Consequently, for any number of Grover iterations, the lifted graph-state distribution equals the reduced label distribution under E, up to an irrelevant common phase. If only classical output is required, E can be evaluated on the CPU after measurement. For an opaque ambient oracle, coherent computation of f, the original pivot register and uncomputation may still be necessary. This theorem is a sufficient condition for a direct compiled reduced oracle, not an assertion about arbitrary constraint systems.

The full ambient predicate is g(x) times the Boolean filter product_i (1+x_i+f_i(t)). All valid solutions survive exactly. The compiler constructs the reduced ANF by polynomial substitution and the full ANF by this filter product, with XOR cancellation and square-free monomial multiplication. This construction makes no mark-list enumeration calls. Enumeration in the audit is independent validation and determines the promised marked count for the ideal schedule; the count is not assumed to be freely available in a general search. A graph filter needs to be explicitly given or discovered at charged cost.

Each nonconstant degree-k ANF monomial gives a k-wire controlled phase (Z for k=1, CZ for k=2, etc.), and a constant term is a global phase. For the lifted implementation each f_i monomial gives a multi-controlled toggle into its pivot (X for constant, CNOT for degree one, CCX for degree two). Charge the graph encoder, its inverse, diffusion, residual oracle and final readout. Logical phase arities are not native gate counts. The logical graph encoder may be expensive and need routing. The direct compilation avoids those pivot operations but can also increase polynomial degree or term count.

## Frozen nonlinear controls

Use x0=t0*t1 XOR t2, x1=t1*t2 XOR t0 with t0=x2, t1=x3, t2=x4.

Set g=(x0 XOR x2*x3)(x1 XOR x3*x4), expanded as four ambient ANF terms. Under substitution h=t0*t2. Two marked labels (5,7) in the eight-point graph; the reduced oracle is a single CZ and construction requires only polynomial substitution. A second fixture multiplies g by (1 XOR x3), yielding h=t0*t2*(1 XOR t1), with one marked label. These predicates are specified algebraically, not constructed from a list of known marked states. Their small structure also allows easy classical solution, and no advantage is claimed. Their ideal Grover schedule uses the independently validated mark count, a declared fixture promise.

## Blowup and budget

Substitution in the Boolean quotient is exact but can be exponentially large. Set f_i=t_(2i)+t_(2i+1) for k pivots and residual product_i x_i. The direct ANF contains exactly 2^k distinct monomials, since each factor uses disjoint free variables. This happens even with linear graph constraints. The original factored expression has O(k) size. Therefore expanded ANF size is not a lower bound on all representations; a DAG-preserving compiler is a natural alternative. The implementation uses a fail-closed 4096 live-term cap and 200000 product-attempt cap. The reduced compiler's costs are saved before attempting the optional full ambient polynomial. A full cap does not invalidate an already completed reduced expression. The cap tests do not enumerate large truth tables.

## Audit

The campaign tests 76 synthetic graph/oracle instances including empty and full mark sets, exact Boolean evaluation against direct ambient evaluation, exact scaled-integer Grover amplitude vectors, ideal normalization, agreement with the two-state Grover formula, and lifted/reduced isometry component by component. The full and graph arms use different promised-count schedules. The seeded cases are finite validation, not a sampling claim about general predicates. The large caps are symbolic constructions. No QPU job was submitted.

Reproduce: node paper/strategy9/ix21_nonlinear_notebook/audit.js --check

The optional Qiskit builder constructs phase circuits from the ANFs, not marked-state lists; the marked labels in the receipt are used solely for validation. It uses the explicit graph encoder in the lifted arm and full filter ANF in the full arm. It verifies ideal circuit success and full probability vectors under the graph embedding before hardware use. Hosted Qiskit verification is pending; no actual native-resource or hardware result is claimed. Before any device submission, transpile the three arms, report native costs, freeze matched layouts and shot budget and verify the account's current allocation. The 146 seconds reported after IX-20 are historical. Use the recovered encoder controls rather than spending more time on the old nonreproducing fault hypothesis.
