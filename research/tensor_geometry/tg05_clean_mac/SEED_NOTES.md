# Verified adder ingredient and conditional peak projection

Baseline: `ec2013c1d8e8026cc686412d3e676856b0e8e820`.

`adder_seed.py` implements one ingredient for the proposed fused modular
multiply-add. The fused kernel, reduced CFS point macro and 124-qubit native
phase oracle remain unimplemented. The committed receipt labels their
scheduler consequence as a conditional projection.

## Clean in-place modular addition

For distinct n-bit registers containing canonical residues `0 <= a,t < p`,
the emitted X/CX/CCX circuit performs

\[
|a,t,0^{n+5}\rangle\mapsto
|a,(a+t)\bmod p,0^{n+5}\rangle.
\]

It first forms `S=a+t` in n+1 bits. A borrow comparison computes the flag
`f=[S>=p]`; conditional subtraction produces `R=S-pf`. Canonical inputs give

\[
[S\ge p]=[R<a].
\]

When `S<p`, R=a+t>=a. When `S>=p`, R=a+t-p<a because t<p. A second borrow
comparison therefore clears the flag while preserving R. Reversing all gates
implements modular subtraction. The native circuit is a permutation on every
binary assignment; the clean arithmetic guarantee uses the canonical domain.

Scratch comprises an n-bit public modulus, one target high bit, one shared
zero top-padding bit, one carry, one flag and one control-decomposition bit.
The padding bit is reused as the top bit of the addend and public modulus
during separate ripple-adder calls. Every call restores it before reuse.

Exact emitted counts are 20(n+1) CCX, 20(n+1)+2 CX and 2 popcount(p)+1 X.
The seed reuses the already checked Cuccaro ripple-adder substrate from
TGB-04. It exhausts all canonical pairs for p=3,5,7,11,19,31 and checks 256
fixed-seed pairs for each of p=61,127,251, totaling 2,294 cases. Every result
checks input preservation, the canonical sum, complete scratch cleanup and
the explicit inverse.

## Proposed fused multiply-add budget

The current multiplier computes a full 2n-bit product, reduces it while
retaining n+1 quotient flags, copies the residue into a separate target,
then reverses the work. Its scratch peak is 5n+3.

The research target uses the reduced product directly as the source of the
in-place modular adder. After reduction, its 2n-bit constant register, carry
and control scratch are clean and can be released; the product and quotient
flags occupy 3n+1 bits. The addition stage would then use

\[
(3n+1)+(n+5)=4n+6
\]

scratch bits. Restoring the released clean workspace and reversing reduction
and multiplication would give the proposed peak

\[
\max(5n+3,4n+6)=5n+3\quad(n\ge3).
\]

This composition still needs an implemented lifetime schedule and native
verification for every canonical target. It assumes distinct multiplicand
and accumulator registers. Aliased squaring needs a separate contract and
space count.

The public scale-add path needs the same fusion. For product width
`w=bit_length((p-1)c) <= 2n`, its proposed peak is
`max(3w-n+3, 2w+6) <= 5n+3` for n>=3. Constants 0,1,p-1 use identity,
addition and subtraction. Keeping the old materialized scale-add product can
leave the previous peak in place.

Current CFS updates then have proposed arithmetic scratch at most 5n+3:
XOR multiplication already uses that bound; XOR subtraction uses 2n+6;
public XOR scaling uses at most 5n+3; direct modular addition uses n+5;
the fused multiply-add and scale-add remain the new obligations. The CFS
schedule has distinct multiply-add operand registers. It does not require
the aliased-square case for this proposed point-step bound.

Together with eight CFS field temporaries and the 3n-1 bits for the selected
public point, the proposed point-step extra allocation is

\[
(3n-1)+8n+(5n+3)=16n+2.
\]

The CFS point API is a fresh-target computation with an explicit inverse.
Its existing field XOR kernels preserve arbitrary initial XOR targets. These
are separate contracts; the fused modular accumulator uses canonical targets.

## Order-17 counterfactual

The recorded p=11,q=17,Q=3P phase schedule peaks at
`10 scalar bits + 48 point-checkpoint bits + 70 step-extra bits = 128`.
Assuming the new 16n+2 bound changes the last contribution to66, the same
forward/cleanup schedule peaks at124. An exact minimum-width search
within the same path model also returns124. Product and split readout remain
below this allocation. This calculation supplies an acceptance target for
the complete native implementation; it is not a new native circuit result.

Reproduce from the repository root:

```sh
python research/tensor_geometry/tg05_clean_mac/adder_seed.py --verify
```
