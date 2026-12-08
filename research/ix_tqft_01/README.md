# IX-TQFT-01: exact topology-aware contraction pilot

Inspired by Jacob Lurie, *On the Classification of Topological Field Theories* (2009), https://arxiv.org/abs/0905.0465. This is an ordinary oriented 2D Frobenius-algebra calculation, not an implementation of the fully extended cobordism hypothesis.

## Reproduce

Node.js 18+; no dependencies, credentials, GPU or QPU.

    node pilot.js > /tmp/ix-tqft-01.json
    diff -u receipt.json /tmp/ix-tqft-01.json

The exact source function was executed in a JavaScript isolate before commit. All comparisons use dyadic BigInt arithmetic; decimal error summaries are display-only.

## Design

Two rank-two commutative Frobenius algebras over Q: split algebra Q[x]/(x^2-1) with trace (3,-1), and dual numbers Q[x]/(x^2) with trace (0,1). The split primitive idempotent weights are 1 and 2. The dual-numbers handle maps 1 to 2x and x to 0. The independent closed-form values are 1+2^(1-g) and (2 if g=1, otherwise 0).

Generate 32 seeded traces per genus 0..6, with maximum active width five. Each starts with the unit, randomly splits a live circle or merges two live circles, then ends with the counit. The surface remains connected; each merge creates a handle. The complete query sequence repeats once, cold caches per algebra. The literal key includes the algebra fingerprint and full ordered operations; the topology key includes the algebra fingerprint, connected-closed-oriented boundary class and validated genus. The cache replay charges dense contraction on misses, using the independently evaluated dense value for each query to audit hits. This is a restricted grammar of decompositions, not an arbitrary graph canonicalizer.

Work counts exclude cache keys, scheduling, arithmetic bit complexity and final scalar contraction. These are kernel arithmetic counts, not wall-clock speedups or measured RSS. The direct closed-form evaluation is the strongest baseline here; no speed advantage over it is claimed.

## Results

- split-Q2-w1-2: 448 queries, 327 literal hits, 441 topology hits, kernel work 28968 uncached / 12744 literal / 348 topological.
- dual-numbers-Q: 448 queries, 327 literal hits, 441 topology hits, kernel work 2722 uncached / 988 literal / 34 topological.
- 3065 exact assertions passed, including indexed Frobenius identities and malformed trace rejection.
- 896 exact perturbation bounds checked. Same-genus false-hit witnesses occur for each algebra and scale; see receipt for traces and exact gap.
- Initial preflight perturbation R(1,1)=x alone failed the required associativity-breaking check on dual numbers. Revised R adds R(x,x)=1; no first-run quantitative performance result is retained.

## Residual certificate

Replace only m by m+delta R, where R(1,1)=x, R(x,x)=1, R(1,x)=R(x,1)=0. The product rule computes the derivative D at delta=0 by propagating a second tensor state. The exact scalar remainder obeys

    |Z(delta)-Z(0)-delta D|
      <= ||eps||_infty ||Delta||_1^g [(1+|delta|)^g-1-g|delta|].

Here ||m||_1=||R||_1=||eta||_1=1, wire permutations preserve l1 norm, and each term contains g copies of Delta. Expand over the g perturbed multiplications; bound terms of order >=2 using submultiplicativity. The bound is a full remainder certificate for this grammar and perturbation, with no stochastic assumptions. Derivative work is charged separately; its acceleration over direct contraction has not been established.

Unsafe reuse after perturbation is demonstrated by explicit same-genus counterexamples. A future approximate cache needs additional diagram-specific information and a directed error budget.

## Limits and next gate

No generic quantum circuit complexity result, arbitrary bordism implementation, or hardware experiment. Random traces deliberately share a small set of genera. Advance to open boundaries, multiple connected components, arbitrary acyclic tensor DAGs, and a mixed exact/perturbed workload; charge canonicalization, arithmetic precision, memory and elapsed time against direct formula, tensor contraction and literal caching. Require zero incorrect exact hits and a measured all-in win over the strongest applicable baseline.
