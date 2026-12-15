# ATD-20 · Padded continuum reconstruction

The fixed smoother and normalization are those of the pinned ATD-17 through ATD-19 work. The improved T = 12 bound uses arithmetic out to 13 so that the centered reconstruction has enough nodes at both ends. Sections 7–10 of [the manuscript](../arith_tensor_dynamics_22/paper.pdf) give the analytic contracts. The [verification entry point](../arith_tensor_dynamics_22/README.md) runs this stage using ATD-21 data.

- `gram.cjs` calculates an explicit backward error for a rounded rank-two displacement iteration. An unresolved pivot has no sign implication.
- `reconstruct.cjs` accepts a cache directory, the smoother digest, period grid size, stencil half-width and decimal shift exponent. Append `upper` to charge coefficient widths in the continuum. The choices are recorded in `medium.json` and `high.json` in the ATD-22 receipts.
- `strict.cjs` takes a cache directory and the final smoother digest. It returns whole-interval center controls and a second list named `lower` for the stronger tests using a common lower coefficient endpoint and folded prime tail. A zero bound with no certificate means unresolved. Table 4 uses only the stronger tests on their designated horizons.

The main displacement calculation stores two active generators and uses n(n−1)/2 pairs of updates with integer multiplication, shifts and a square root per pivot. The lag FFT adds O(P log P) operations. Computing only the one-sided repair cost avoids storing an n-by-n factor. The full smoothed continuum sign remains undetermined by these enclosures.
