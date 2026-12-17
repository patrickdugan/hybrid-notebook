# ATD-21 · Checkpointed arithmetic

Run the [ATD-22 verifier](../arith_tensor_dynamics_22/README.md) for the manuscript. To run an individual experiment from here use

```sh
node run.cjs ./scratch-cache 13 16384 21 64
```

The arguments after the cache are integer horizon, first cutoff, requested decimal places in the Fourier trace-tail bound, and mesh denominator. The JSON summary goes to standard output. Progress and process measurements go to standard error. Use a trusted local directory. Repeating a command resumes at completed stages. Each atom block covers 65,536 consecutive integers, even when the last block reaches beyond the cutoff. Only atoms strictly inside the period boundary are used. Blocks overlap between horizons at common precision. Atomic writes protect completed records on interruption. Payloads are identified by SHA-256, and code-dependent names index the payloads. A hash comparison against an independently pinned digest is needed to detect a substituted index.

Supported inputs have horizons 3 through 17, powers of two from 512 through 131072, decimal targets 1 through 23, and dyadic mesh denominators 16 through 512. The finite range limits exact integer indices and the elementary error budgets. A request may still stop on insufficient precision, convergence, positivity, memory or cutoff. Only the workloads in the receipts and the small controls have been validated here. The initial scale is 10 raised to max(32, target + 16). If the raw moment width check fails the scale exponent increases by two up to 40. The degree is selected separately by factorial decay and the cutoff doubles on excess trace tail. Changing the implementation invalidates the relevant index keys.

## Resource model

Let X be the rounded-up exponential of the arithmetic horizon plus 9/16, B the block length, P the number of prime powers, D the Taylor degree, K the cutoff, a the direct audit count, and n the largest finite matrix dimension. With X rounded out to whole blocks, the segmented marking work is O(X log log X + (X/B) sqrt(X) log X), a conservative bound including repeated base sieves and prime powers. At fixed working precision there are O(P) atom evaluations and O(P) stored records. There are O(PD + DK log K + aP) synthesis operations, O(K) special-function calls at bounded prefix length and expansion order, and O(K + n²) work for folded sampling and each fixed number of Schur trials. The precision-dependent integer cost matters. At operand length p, charge multiplication by its bit cost M(p), with separate division, square root and serialization costs. The Schur precision grows with dimension. The recorded maximum generator and rotation sizes quantify intermediate growth in the displacement calculation.

Live storage for the transform is O(B + sqrt(X) + DK) scalar slots plus block identifiers and serialized payloads. The Schur algorithm uses O(n) integers with a growing precision budget. Larger cutoffs reuse atoms but repeat the moment synthesis. The measured timings are in ATD-22/receipts/benchmarks.json. They include shared-cache effects. The direct method remains exponential in the horizon because of enumeration. Section 5 of the paper gives a different algorithm avoiding enumeration and proves a polynomial bit bound. It has not been benchmarked.
