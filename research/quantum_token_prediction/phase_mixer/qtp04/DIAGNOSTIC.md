# Exploratory check after inspecting primary results

Seeds 3012, 3024 and 3029 fitted angles closer to ±π than zero and had
large frozen deletion losses. RZZ(kπ) is a product of local Z gates up to
global phase. For every seed, split θ = kπ + δ with k the nearest integer
to θ/π. Compare full against retaining the local part kπ while removing
only δ. Implement this by changing each RZ bias by kπ and omitting RZZ.
Verify against directly setting RZZ to kπ and against zero concurrence.
This is a separate sensitivity check. The original frozen deletion and
refit results remain unchanged. No seed exclusions.

Also compare full with the product of its two exact measurement marginals.
This separates the role of output correlation in the final greedy decision.
Marginals are obtained from the full scores and do not supply a resource
saving or a physically independent method. This check removes classical
correlations as well and cannot serve as an entanglement witness.
Reuse the paired bootstrap and keep these intervals exploratory.
