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

## Local Node 22 timing and replay

The local runtime had no DNS for raw.githubusercontent.com. The kernel was copied into the runtime and checked against Git blob 9838a9c3a821fee18f40b75684a333eb18e7318f; its parent product function was extracted verbatim from the fetched IX-71 journal (only that function is required for this pilot). Native Node 22.16.0 replay produced Git blob 2771cbfd9f2973aab1fbb0f6d87f1ad3b2b46c11, matching the committed receipt. Independent V8 replay used the complete pinned parent module. These are kernel tests, not a full journal replay.

On one AMD EPYC 9V74 host, 486 recorded samples across 18 fixtures (three layouts, nine repetitions) had matching descriptor checksums. The compact and wide layouts each won 15/18 fixtures, including all six 15q fixtures. Dense 15q at 2,048 labels/gate: parent 8.886747 ms, compact 2.283197 ms, wide 2.233793 ms (3.89x/3.98x). At four qubits there are regressions. Timing includes compilation and descriptor generation plus checksum hashing; small-case dispersion and JIT effects are present. The archived timing-ns.json retains every measured duration and setup duration in integer nanoseconds and each fixture checksum. SHA-256 b4281c15c394da84a48c2f8401d1402ace755ea9ec111e7d026c2b3894fd2861.

Decision: advance compact to an integrated matched-schedule pilot, retain wide as ablation. No change to default IX-69. Charge setup, preserve visits/hits and exact values, test interrupted probes and fallback reserve, and measure complete journal wall time and peak process memory. No dedicated hosted CI for IX-72a or hardware acceleration measurement yet. Zero QPU time.
