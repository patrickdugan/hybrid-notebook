# IX-72a: original-gauge word-parallel phase pilot

Parent IX-71: 32a4e5926aa29034672e44fdaf1296810e267399. This is a descriptor-kernel audit; the IX-69 cache, acquisition controller and fallback remain unchanged.

For a two-bit physical label with low and high planes l,h (even positions), a fixed generator has planes L,H. The sitewise anticommutation mask is A=(l & H) XOR (h & L). Let Xg=L & ~H and Yg=H & ~L. On anticommuting sites the negative orientation mask is N=A & ((l & Xg) XOR (h & H) XOR Yg). The product phase exponent modulo four is popcount(A)+2 parity(N), and the output physical label is the XOR. The original Hermitian gauge needs neither a root sign conversion nor a gauge bit. The descriptor preserves the parent's signed recurrence including zero cosine and sine arms.

The compact table stores L,H (8 typed bytes per gate); the wide table precomputes Xg,Yg (16 bytes per gate). Both use the same word-parallel phase formula. A SWAR count assumes only even positions are set. Domain: n<=15 as in IX-71.

## Exact audit

270,880 phase and 270,880 descriptor comparisons passed against the pinned IX-71 product, covering all pairs at n=1..4 and seeded pairs at n=8,15. The two layouts each cover 135,440 pairs. Receipt generated in a V8 isolate; native Node replay and timing are pending. No end-to-end journal integration, reserve proof change, or acceleration claim. No QPU time.

Run from repository root:

```sh
node paper/strategy9/ix72_hermitian_phase/kernel.js > /tmp/ix72.json
cmp /tmp/ix72.json paper/strategy9/ix72_hermitian_phase/receipt.json
node paper/strategy9/ix72_hermitian_phase/kernel.js --timing > /tmp/ix72-timing.json
```

Timing harness compares parent descriptors with both table layouts across n=4,8,15, dense/single-site generators and three demand horizons (8,128,2048 labels per gate), including setup and nine rotating-order repetitions. All checksums must match. Timing is exploratory: same process, no independent host, no full journal. Next gate: demonstrate setup-inclusive speedup, integrate the original-gauge kernel with IX-69 under exact same schedules and charge its setup before publication, then test reserve and full process timing. The table layouts and test grid are experimental choices.
