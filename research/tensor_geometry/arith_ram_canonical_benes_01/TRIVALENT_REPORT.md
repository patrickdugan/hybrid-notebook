# Canonical Beneš trivalent preflight

## Result

The root/rank certificate now has an explicit binary trivalent gate realization, including the free sources, shared switch controls, local constraints and COPY3 fan-out. A separate XOR conditional-swap implementation was tested under the same rules as the parent's two-MUX gadget.

Parent: G7 at 27e3ac6ee3b37507c572bd306ea588130e063bc5; exact parent data captured in G7_BASELINE.json. The JS builder independently mirrors the pinned Python builder's primitive tables and degree accounting. This is not execution of the Python builder itself.

For root rank increment the modular increment is sufficient: if it wraps, the next rank is zero, and the explicit root-return disjunct already permits exactly that case. The proof of uniqueness is unchanged. Input labels are fixed-width and root/rank constraints are exact. Free switch sources are included (the original standalone G7 swap calibration used open controls). An explicit strict sorted order check is shared by both families for a fair comparison; this makes tied keys fail closed and requires unique timestamps/padding tags.

## Exact finite tests

- 96 literal graph vs compositional count checks, spanning both switch gadgets, canonical and existential routing, bitonic, with/without strict order, n=2,4,8,16 at two record widths. Every graph audited physical incidence and arity.
- At n=4, for each switch gadget, each of 24 permutations was evaluated against all 1,024 combined switch/label assignments in the compiled tensor graph. Exactly 24 accepted. The 64 raw switch vectors distributed over permutations with histogram {"2":16,"4":8}. A signed cancellation control gives 0 after canonicalization, +2 with existential switching. Tied keys rejected under strict order.
- Contraction is exact conditional on free source bits: deterministic gates uniquely assign each logical output, COPY3 forces physical edges, and every physical tensor entry is multiplied. This is not a brute force enumeration of all physical wire assignments.

## Calibrated composite ledger

Every G7 gate total was reconstructed exactly from the original swap and comparison calibration plus a common RAM term. The new rows count the complete routing graph by composing the literal validated gadgets, including free switch sources, COPY3 glue and strict order with output fan-out. The common memory/input/padding term is inherited from G7; the composite is a modeled gate count rather than a literal whole-RAM circuit at large n. No runtime or proof size comparison is claimed.

| accesses | MUX canonical | MUX bitonic | ratio bitonic/canonical | XOR canonical | XOR bitonic | ratio bitonic/canonical |
|---:|---:|---:|---:|---:|---:|---:|
| 16 | 82372 | 114700 | 1.392 | 61588 | 87020 | 1.413 |
| 64 | 535644 | 908300 | 1.696 | 386716 | 670412 | 1.734 |
| 256 | 3262524 | 6195772 | 1.899 | 2309436 | 4527676 | 1.961 |
| 1024 | 19108396 | 38341420 | 2.007 | 13358636 | 27922220 | 2.090 |
| 4096 | 108558108 | 221818652 | 2.043 | 75253532 | 161435420 | 2.145 |
| 16384 | 600592140 | 1221902092 | 2.034 | 413830924 | 889880332 | 2.150 |

Counted XOR swap: t=(a XOR b) AND s, a'=a XOR t, b'=b XOR t. Both controls produce the required permutation and all auxiliary outputs are forced. The fair XOR arm applies it to both Beneš and bitonic.

Reproduce (Node 18+):
```sh
node trivalent_preflight.js > replay-trivalent.json
diff -u TRIVALENT_RECEIPT.json replay-trivalent.json
```

The receipt was generated in V8. Lean formalization, a separately executed Python port, non-power-of-two canonical padding integration, full RAM compilation and garbled-circuit measurements remain open. The source proof uses cycle induction, not an asymptotic lower bound or a complexity separation.
