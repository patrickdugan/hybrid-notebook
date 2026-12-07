# IX-39: Persistent signed-shift adjoints

Parent IX-38 0189e170d2b9dd29bc26ef9f4a08e75fd7e36b42. This study uses synthetic public signed-shift scalar contractions; no recovery workload, QPU execution, or paid inference. The parent was a negative result for empirical controller admission. Here the operator changes within one process, while the dimension and fixed terminal cosine basis remain constant. All comparators reuse root construction and generate the same deterministic queries and coefficient replacements. The fixed policy comparison has no calibration or admission claim.

## Exact sparse update

Write T for the orthogonal signed shift with T^d=-I, A=sum_i f_i T^i and b=A^t m, where m is the integer doubled midpoint of the directed cosine intervals at scale 2^96. Since (T^i)^t=T^-i, replacing f by f+delta updates b_j by sum_i delta_i sign(i+j) m_(i+j mod d), with negative sign if i+j>=d. For k nonzero changes this is O(kd) integer work, versus a dense Karatsuba rebuild of O(d^log2(3)). A partial cache needs only O(kL) updates for L stored coordinates, and uncached coordinates are evaluated directly from the current operator. No stale cache values are permitted. Large changes may make full rebuilding preferable. Updating eta=sum |f_i| by the absolute-value differences gives the new uniform directed error bound eta*||h||_1*max(root radii). This contains the tighter forward radius by the triangle inequality. The fixed scalar normalization is 2*2^96*max(1,eta*||h||_1), not a probability denominator.

## Frozen comparison

Twelve deterministic cases, dimensions 32..1024, horizons 32/128/512/2048, up to eight epochs with 0..d requested coefficient replacements. Actual changes can be fewer if a replacement repeats the previous value. Four modes: persistent optimized forward, full adjoint rebuild on changes, full incremental adjoint, and incremental lazy coordinate cache. Sparse input kernels may grow under replacements; all arms share the identical sequence. Forward uses the IX-38-style exact Number sparse/Karatsuba convolution with a conservative intermediate bound, followed by BigInt interval arithmetic. Rebuild uses BigInt convolution; both cache arms use BigInt arithmetic. The basis is independently reconstructed in each worker, once, and charged. No global table reuse across different processes is credited.

Run node persistent.js verify to check 79488 exact comparisons across 6624 queries against the persistent forward result. The proof of interval containment is algebraic; these fixtures corroborate the implementation. The deterministic receipt includes update/build counts. No quantum or cryptographic-size claim.

The timing driver runs three fresh processes per case/mode in seeded shuffled order, sequentially. Its solve wall includes initial roots, operator/query generation, updates, cache construction, queries and retained output rows; serialization and independent paired comparison are outside solve time but process wall includes serialization and process startup. The driver retains all worker measurements and output digests. BuildNs and updateNs overlap for rebuilds, so do not add them to infer total time. Linux VmHWM is process peak RSS, not incremental storage. The 512 MiB heap option is not a hard RSS limit; local cgroup limits are reported. All modes have a 25 s subprocess timeout. Timing results are exploratory for one host and fixed shape suite, not an independent family-level confirmation. The initial driver erroneously deleted the forward reference rows before all comparisons; the corrected driver retains the reference separately. The initial failure log is archived.

Replay:

    node persistent.js verify
    python benchmark.py /tmp/ix39-runtime-new.json

The verified mathematical update identity permits a future adaptive update/rebuild dispatcher. The present benchmark compares fixed strategies, so hindsight winners are not online admissions.
