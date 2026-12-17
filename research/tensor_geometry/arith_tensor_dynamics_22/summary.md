# Local prime variance and certified Toeplitz repair

**Research result.** The arithmetic program gives a sharper reduction and verified finite bounds. It does not independently prove the global estimate or the Riemann hypothesis.

Let \(\Theta(x)\) sum \(\log p\) over primes \(p\le x\), and let \(\delta\) be the supremum of the horizontal distance of a nontrivial zeta zero from the critical line. The manuscript derives
\[
 \lim_{T\to\infty}\frac{\log(1+V(T,w))}{2T}=\delta,\qquad
 V(T,w)=\inf_{c\in\mathbb R}\int_{T-w}^T
 |\Theta(e^u)-e^u-c|^2 e^{-u}\,du
\]
for every \(0<w\le1\) with \(\log(1/w)=o(\log T)\). The constant removes all dependence on primes before the window. The result includes \(w=1/\log T\) for large \(T\). A zero-density estimate isolates a fixed hypothetical off-line frequency without requiring separation among its competitors. The lower bound holds eventually at every height for each fixed target. It gives no effective first violation.

**What is enough.** A subexponential upper bound on this variance on any unbounded sequence would suffice. Even after splitting the interval into dyadic cells, only the weighted squared differences of means at cell lengths above \(\sqrt{e^T}\) require further control. No such independent bound was obtained. The paper discusses external proof reports separately. Its deductions do not rely on them.

**Fewer tests.** The original weighted negative trace and continuum repair have log exponent \(\delta\) on scale \(T\). For the same fixed smoother, order \(T^2\) terminal scalar lags suffice in place of a matrix of order \(T^4\). A different, horizon-dependent filter permits \(O(T/\log T)\) terminal samples at bounded support, or arbitrarily slow growth with widening support. Tilted periodization gives a polynomial bit-cost algorithm in the value of the horizon and accuracy. The experiments use a separate prime sieve.

**Certified computation.** A padded 29,378-node Gram calculation bounds the smoothed continuum negative trace at \(T=12\) by \(1.737\times10^{-24}\), improving the previous arithmetic upper bound by a factor exceeding \(2.575\times10^{19}\). The absolute cost could be zero. All 20 full-kernel matrices at integer horizons 12 through 16 and mesh denominators 16, 32, 64 and 128 have certified positive lower margins. The continuum sign does not follow from them.

**Evidence.** The package contains the manuscript, proof dependencies, research ledger, citation checks, independent model reviews, integer certificates and replay software. Lean checks 22 supporting theorems. The analytic number theory and execution of the numerical enclosures remain outside that formalization. Human expert review is still needed.
